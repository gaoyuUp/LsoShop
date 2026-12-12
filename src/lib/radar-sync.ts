import "server-only";
import { createHash } from "node:crypto";
import { access, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { env } from "@/lib/env";

const API = "https://prodclub.ai/api/v1/radar";
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const HEADERS = {
  "User-Agent": UA,
  Accept: "application/json",
  Referer: "https://prodclub.ai/radar/news",
  "Sec-Fetch-Mode": "cors",
  "Sec-Fetch-Site": "same-origin",
};

const { radarCategories, radarAuthors, radarPosts, codexResets, settings } = schema;

type UpstreamMedia = { url: string; kind?: string; width?: number; height?: number };
type UpstreamPost = {
  id: string;
  vendor: string;
  category: string;
  author_handle: string;
  author_name: string;
  author_role_zh?: string;
  author_role_en?: string;
  author_company?: string;
  author_avatar_url?: string;
  title_zh?: string;
  title_en?: string;
  lead_zh?: string;
  lead_en?: string;
  summary_zh?: string;
  summary_en?: string;
  original_text?: string;
  tags?: string[];
  media?: UpstreamMedia[];
  sources?: { url?: string }[];
  published_at: string;
  event_at: string;
};
type UpstreamReset = { id: string; type: string; text?: string; url?: string; announced_at: string };
/** 上游的「已预告、尚未确认生效」的重置（例如公告说 8pm PST 重置） */
type UpstreamScheduledReset = {
  id: string;
  type: string;
  text?: string;
  url?: string;
  announced_at: string;
  scheduled_for: string;
};

const CODEX_SCHEDULED_KEY = "radar.codexScheduled";

export type SyncResult = {
  ok: boolean;
  message: string;
  postsAdded: number;
  postsUpdated: number;
  authorsAdded: number;
  resetsAdded: number;
  syncedAt: Date;
};

const VENDOR_FALLBACK: Record<string, { name: string; color: string }> = {
  openai: { name: "OpenAI", color: "#10a37f" },
  anthropic: { name: "Claude", color: "#d97757" },
  google: { name: "Gemini", color: "#4285f4" },
  xai: { name: "Grok", color: "#52525b" },
  qwen: { name: "Qwen", color: "#615ced" },
  deepseek: { name: "DeepSeek", color: "#4d6bfe" },
  open_source: { name: "其他模型", color: "#0ea5e9" },
};

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: HEADERS, cache: "no-store", signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`上游返回 ${res.status}`);
  return (await res.json()) as T;
}

function extOf(url: string) {
  const match = /\.(webp|png|jpe?g|gif|avif)(?:\?|$)/i.exec(url);
  return match ? `.${match[1].toLowerCase()}` : ".webp";
}

async function exists(file: string) {
  try {
    await access(file);
    return true;
  } catch {
    return false;
  }
}

/**
 * 把远程图片落到本地，返回站内路径；失败返回空串（前台会跳过图片）。
 * 优先复用 public 下随项目打包的图片（初次导入的那批），没有再下载到 UPLOAD_DIR。
 */
async function saveRemoteImage(url: string, name: string, reusePublicDir?: string): Promise<string> {
  if (!url) return "";
  const ext = extOf(url);

  if (reusePublicDir) {
    const publicFile = path.join(process.cwd(), "public", reusePublicDir, `${name}${ext}`);
    if (await exists(publicFile)) return `/${reusePublicDir}/${name}${ext}`;
  }

  const dir = path.join(env.uploadDir, "radar");
  const file = path.join(dir, `${name}${ext}`);
  const publicPath = `/uploads/radar/${name}${ext}`;
  if (await exists(file)) return publicPath;
  try {
    await mkdir(dir, { recursive: true });
    const res = await fetch(url, {
      headers: { "User-Agent": UA, Referer: "https://prodclub.ai/" },
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) return "";
    const buffer = Buffer.from(await res.arrayBuffer());
    if (buffer.byteLength < 200) return "";
    await writeFile(file, buffer);
    return publicPath;
  } catch {
    return "";
  }
}

function safeName(raw: string) {
  return raw.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40) || Date.now().toString(36);
}

/** 与初次导入脚本一致的命名：图片 URL 的 md5 前 12 位 */
function urlHash(url: string) {
  return createHash("md5").update(url).digest("hex").slice(0, 12);
}

async function ensureCategory(vendor: string, sortHint: number) {
  const [existing] = await db.select().from(radarCategories).where(eq(radarCategories.slug, vendor)).limit(1);
  if (existing) return existing.id;
  const fallback = VENDOR_FALLBACK[vendor] ?? { name: vendor, color: "#52525b" };
  await db
    .insert(radarCategories)
    .values({ slug: vendor, name: fallback.name, color: fallback.color, sort: sortHint })
    .onDuplicateKeyUpdate({ set: { name: fallback.name } });
  const [row] = await db.select({ id: radarCategories.id }).from(radarCategories).where(eq(radarCategories.slug, vendor));
  return row.id;
}

async function ensureAuthor(post: UpstreamPost, categoryId: number, sortHint: number) {
  const handle = post.author_handle;
  const [existing] = await db.select().from(radarAuthors).where(eq(radarAuthors.handle, handle)).limit(1);
  if (existing) return existing.id;

  const avatar = await saveRemoteImage(post.author_avatar_url ? `https://prodclub.ai${post.author_avatar_url}` : "", safeName(handle), "radar/avatars");
  await db
    .insert(radarAuthors)
    .values({
      handle,
      name: post.author_name,
      roleZh: post.author_role_zh ?? "",
      roleEn: post.author_role_en ?? "",
      company: post.author_company ?? "",
      avatar,
      categoryId,
      sort: sortHint,
    })
    .onDuplicateKeyUpdate({ set: { name: post.author_name } });
  const [row] = await db.select({ id: radarAuthors.id }).from(radarAuthors).where(eq(radarAuthors.handle, handle));
  return row.id;
}

/** 拉取一次最新数据并写入数据库（后台按钮 / 前台刷新共用） */
export async function syncRadar({ maxPages = 15 }: { maxPages?: number } = {}): Promise<SyncResult> {
  const syncedAt = new Date();
  let postsAdded = 0;
  let postsUpdated = 0;
  let authorsAdded = 0;
  let resetsAdded = 0;

  try {
    // 1. 动态：cursor 翻页
    const categoryIds = new Map<string, number>();
    const authorSort = new Map<string, number>();
    let cursor: string | null = null;
    let page = 0;

    do {
      const url: string = `${API}/news?limit=20${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`;
      const payload = await fetchJson<{ data: { items: UpstreamPost[]; next_cursor: string | null } }>(url);
      const items = payload.data.items ?? [];

      for (const item of items) {
        const vendor = item.vendor || "open_source";
        if (!categoryIds.has(vendor)) {
          categoryIds.set(vendor, await ensureCategory(vendor, categoryIds.size + 1));
        }
        const categoryId = categoryIds.get(vendor)!;

        const [author] = await db.select({ id: radarAuthors.id }).from(radarAuthors).where(eq(radarAuthors.handle, item.author_handle)).limit(1);
        let authorId = author?.id;
        if (!authorId) {
          authorId = await ensureAuthor(item, categoryId, authorSort.size);
          authorSort.set(item.author_handle, authorSort.size);
          authorsAdded++;
        }

        // 一条动态可能带多张图（最多 4 张），全部落到本地
        const mediaItems: { url: string; kind: string; width: number; height: number }[] = [];
        for (const asset of item.media ?? []) {
          const local = await saveRemoteImage(asset.url, urlHash(asset.url), "radar/media");
          if (!local) continue;
          mediaItems.push({
            url: local,
            kind: asset.kind ?? "photo",
            width: asset.width ?? 0,
            height: asset.height ?? 0,
          });
        }
        const media = mediaItems[0];

        const values = {
          externalId: item.id,
          authorId,
          categoryId,
          postCategory: item.category || "update",
          title: item.title_zh || item.title_en || "",
          lead: item.lead_zh || item.lead_en || "",
          body: item.summary_zh || item.summary_en || "",
          originalText: item.original_text || "",
          tags: item.tags ?? [],
          mediaUrl: media?.url ?? "",
          mediaKind: media?.kind ?? "",
          mediaWidth: media?.width ?? 0,
          mediaHeight: media?.height ?? 0,
          mediaItems,
          originalUrl: item.sources?.[0]?.url ?? "",
          publishedAt: new Date(item.published_at || item.event_at),
        };

        const [dup] = await db.select({ id: radarPosts.id }).from(radarPosts).where(eq(radarPosts.externalId, item.id)).limit(1);
        if (dup) {
          // 已存在的只更新内容，不动 status / featured / sort（后台可能已经人工调整过）
          await db.update(radarPosts).set(values).where(eq(radarPosts.id, dup.id));
          postsUpdated++;
        } else {
          await db.insert(radarPosts).values(values);
          postsAdded++;
        }
      }

      cursor = payload.data.next_cursor;
      page++;
    } while (cursor && page < maxPages);

    // 2. Codex 重置
    const codex = await fetchJson<{
      data: {
        fetched_at?: string;
        resets: UpstreamReset[];
        scheduled_reset?: UpstreamScheduledReset | null;
        stats?: { avg_interval_days?: number; total?: number; last_reset_at?: string };
      };
    }>(`${API}/codex`);
    for (const reset of codex.data.resets ?? []) {
      const [dup] = await db.select({ id: codexResets.id }).from(codexResets).where(eq(codexResets.externalId, reset.id)).limit(1);
      const values = {
        externalId: reset.id,
        type: reset.type,
        text: reset.text ?? "",
        url: reset.url ?? "",
        announcedAt: new Date(reset.announced_at),
      };
      if (dup) {
        await db.update(codexResets).set(values).where(eq(codexResets.id, dup.id));
      } else {
        await db.insert(codexResets).values(values);
        resetsAdded++;
      }
    }

    // 2.1 预告中的重置：上游会先给 scheduled_reset（公告已发、时间未到），
    // 等真正生效后它会出现在 resets 里，那时再把预告清掉。
    const scheduled = codex.data.scheduled_reset;
    if (scheduled?.id && scheduled.scheduled_for && scheduled.announced_at) {
      const [dup] = await db.select({ id: codexResets.id }).from(codexResets).where(eq(codexResets.externalId, scheduled.id)).limit(1);
      if (dup) {
        await db.delete(settings).where(eq(settings.key, CODEX_SCHEDULED_KEY));
      } else {
        const snapshot = JSON.stringify({
          id: scheduled.id,
          type: scheduled.type || "regular",
          text: scheduled.text ?? "",
          url: scheduled.url ?? "",
          announcedAt: scheduled.announced_at,
          scheduledFor: scheduled.scheduled_for,
        });
        await db
          .insert(settings)
          .values({ key: CODEX_SCHEDULED_KEY, value: snapshot })
          .onDuplicateKeyUpdate({ set: { value: snapshot } });
      }
    } else {
      await db.delete(settings).where(eq(settings.key, CODEX_SCHEDULED_KEY));
    }

    // 2.2 官方统计原样存下来（平均间隔等数字不再本地推算，避免和来源站对不上）
    const stats = codex.data.stats;
    if (stats && typeof stats.avg_interval_days === "number") {
      const snapshot = JSON.stringify({
        avgIntervalDays: stats.avg_interval_days,
        total: Number(stats.total) || 0,
        lastResetAt: stats.last_reset_at ?? "",
        fetchedAt: codex.data.fetched_at ?? syncedAt.toISOString(),
      });
      await db
        .insert(settings)
        .values({ key: "radar.codexStats", value: snapshot })
        .onDuplicateKeyUpdate({ set: { value: snapshot } });
    }

    // 3. 记录同步时间
    const iso = syncedAt.toISOString();
    await db
      .insert(settings)
      .values({ key: "radar.lastSyncAt", value: iso })
      .onDuplicateKeyUpdate({ set: { value: iso } });

    return {
      ok: true,
      message: postsAdded + resetsAdded + authorsAdded === 0 ? "已是最新" : `新增 ${postsAdded} 条动态、${resetsAdded} 条重置记录`,
      postsAdded,
      postsUpdated,
      authorsAdded,
      resetsAdded,
      syncedAt,
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? `同步失败：${error.message}` : "同步失败",
      postsAdded,
      postsUpdated,
      authorsAdded,
      resetsAdded,
      syncedAt,
    };
  }
}

/** 同步冷却：10 分钟内不重复请求上游，前台刷新按钮与后台同步接口共用 */
export const SYNC_COOLDOWN_MS = 10 * 60_000;

/** 上次同步时间（前台展示「x 分钟前更新」） */
export async function getLastSyncAt(): Promise<Date | null> {
  const [row] = await db.select().from(settings).where(eq(settings.key, "radar.lastSyncAt")).limit(1);
  if (!row) return null;
  const date = new Date(row.value);
  return Number.isNaN(date.getTime()) ? null : date;
}
