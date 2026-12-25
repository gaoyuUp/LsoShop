import "server-only";
import { createHash } from "node:crypto";
import { access, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { eq, sql } from "drizzle-orm";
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
const CODEX_STATS_KEY = "radar.codexStats";
/** Codex 重置有自己独立的同步时间戳，动态同步失败不会连累它 */
const CODEX_SYNC_AT_KEY = "radar.codexSyncAt";
const POSTS_SYNC_AT_KEY = "radar.lastSyncAt";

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

/**
 * 把上游给的资源地址补成完整 URL。
 * 上游早期返回相对路径（/radar/avatars/xxx.webp），后来改成绝对地址
 * （https://media.prodclub.ai/radar/avatars/xxx.webp），两种都要兼容；
 * 以前无脑拼 https://prodclub.ai 会把绝对地址拼成非法 URL，头像直接下载失败。
 */
function upstreamUrl(raw?: string): string {
  const value = (raw ?? "").trim();
  if (!value) return "";
  if (/^https?:\/\//i.test(value)) return value;
  if (value.startsWith("//")) return `https:${value}`;
  return new URL(value.startsWith("/") ? value : `/${value}`, "https://prodclub.ai").toString();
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

async function downloadAuthorAvatar(post: UpstreamPost): Promise<string> {
  return saveRemoteImage(upstreamUrl(post.author_avatar_url), safeName(post.author_handle), "radar/avatars");
}

async function ensureAuthor(post: UpstreamPost, categoryId: number, sortHint: number) {
  const handle = post.author_handle;
  const [existing] = await db.select().from(radarAuthors).where(eq(radarAuthors.handle, handle)).limit(1);
  if (existing) {
    // 以前头像下载失败（或上游改域名拼错 URL）入库成了空串，后面同步不再重试会一直空着
    if (!existing.avatar) {
      const avatar = await downloadAuthorAvatar(post);
      if (avatar) await db.update(radarAuthors).set({ avatar }).where(eq(radarAuthors.id, existing.id));
    }
    return existing.id;
  }

  const avatar = await downloadAuthorAvatar(post);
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

/* ---------------------------- settings 小工具 ---------------------------- */

async function readSetting(key: string): Promise<string | null> {
  const [row] = await db.select({ value: settings.value }).from(settings).where(eq(settings.key, key)).limit(1);
  return row?.value ?? null;
}

async function writeSetting(key: string, value: string) {
  await db.insert(settings).values({ key, value }).onDuplicateKeyUpdate({ set: { value } });
}

function parseDate(value: string | null): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/* ---------------------------- Codex 重置同步 ---------------------------- */

export type CodexSyncResult = {
  ok: boolean;
  message: string;
  resetsAdded: number;
  resetsUpdated: number;
  /** 上游 stats 里的最新重置时间（自检用） */
  officialLastResetAt: Date | null;
  /** 上游本次返回的重置条数 */
  upstreamTotal: number;
};

/**
 * 同步 Codex 重置（单次 GET，几秒内完成）。
 *
 * 单独拆出来是因为动态那边要翻十几页、还要逐张下载图片，动辄几十秒甚至超时。
 * 以前两块塞在同一个 try 里，动态一抛错 Codex 就完全没跑 —— 表现就是
 * 「来源站都重置了，我们这边还挂着上一轮」，每次都得手动补。
 */
export async function syncCodexResets(): Promise<CodexSyncResult> {
  let resetsAdded = 0;
  let resetsUpdated = 0;
  try {
    const payload = await fetchJson<{
      data: {
        fetched_at?: string;
        resets?: UpstreamReset[];
        scheduled_reset?: UpstreamScheduledReset | null;
        stats?: { avg_interval_days?: number; total?: number; last_reset_at?: string };
      };
    }>(`${API}/codex`);

    const upstreamResets = payload.data.resets ?? [];
    const stats = payload.data.stats;

    // 1. 重置记录：上游是全量返回，逐条 upsert（文字 / 类型可能被补全）
    for (const reset of upstreamResets) {
      if (!reset?.id || !reset.announced_at) continue;
      const announcedAt = new Date(reset.announced_at);
      if (Number.isNaN(announcedAt.getTime())) continue;

      const values = {
        externalId: reset.id,
        type: reset.type || "regular",
        text: reset.text ?? "",
        url: reset.url ?? "",
        announcedAt,
      };
      const [dup] = await db.select({ id: codexResets.id }).from(codexResets).where(eq(codexResets.externalId, reset.id)).limit(1);
      if (dup) {
        await db.update(codexResets).set(values).where(eq(codexResets.id, dup.id));
        resetsUpdated++;
      } else {
        await db.insert(codexResets).values(values);
        resetsAdded++;
      }
    }

    // 2. 预告重置的存 / 清
    //
    // 上游 scheduled_reset 只是一条「公告」：真正生效后 resets 里出现的是**另一条 id**。
    // 所以不能拿「预告 id 有没有入库」当判断依据（旧逻辑那个分支永远走不到，
    // 结果预告一直挂着不消失）。改成看时间线：
    //   · 上游不再给预告           → 清
    //   · 官方 last_reset_at 已到预告时间之后 → 重置已生效 → 清
    //   · 预告 id 意外出现在 resets 里        → 清
    const scheduled = payload.data.scheduled_reset;
    const scheduledFor = scheduled?.scheduled_for ? new Date(scheduled.scheduled_for) : null;
    const announcedAt = scheduled?.announced_at ? new Date(scheduled.announced_at) : null;
    const officialLastResetAt = stats?.last_reset_at ? new Date(stats.last_reset_at) : null;

    const hasForecast = Boolean(scheduled?.id) && scheduledFor !== null && !Number.isNaN(scheduledFor.getTime()) && announcedAt !== null && !Number.isNaN(announcedAt.getTime());

    const landed = hasForecast && officialLastResetAt !== null && !Number.isNaN(officialLastResetAt.getTime()) && officialLastResetAt.getTime() >= scheduledFor!.getTime() - 60_000;
    const inResets = Boolean(scheduled?.id) && upstreamResets.some((r) => r.id === scheduled!.id);

    if (hasForecast && !landed && !inResets) {
      await writeSetting(
        CODEX_SCHEDULED_KEY,
        JSON.stringify({
          id: scheduled!.id,
          type: scheduled!.type || "regular",
          text: scheduled!.text ?? "",
          url: scheduled!.url ?? "",
          announcedAt: announcedAt!.toISOString(),
          scheduledFor: scheduledFor!.toISOString(),
        }),
      );
    } else {
      await db.delete(settings).where(eq(settings.key, CODEX_SCHEDULED_KEY));
    }

    // 3. 官方统计原样存下来（平均间隔等数字不再本地推算，避免和来源站对不上）
    if (stats && typeof stats.avg_interval_days === "number") {
      await writeSetting(
        CODEX_STATS_KEY,
        JSON.stringify({
          avgIntervalDays: stats.avg_interval_days,
          total: Number(stats.total) || 0,
          lastResetAt: stats.last_reset_at ?? "",
          fetchedAt: payload.data.fetched_at ?? new Date().toISOString(),
        }),
      );
    }

    await writeSetting(CODEX_SYNC_AT_KEY, new Date().toISOString());

    // 4. 自检：上游条数和本地条数对不上就记一笔，方便排查「又没拉到」
    const [countRow] = await db.select({ total: sql<number>`COUNT(*)`.mapWith(Number) }).from(codexResets);
    const localTotal = countRow?.total ?? 0;
    if (upstreamResets.length !== localTotal) {
      console.warn(`[radar] Codex 重置条数不一致：上游 ${upstreamResets.length} / 本地 ${localTotal}`);
    }

    return {
      ok: true,
      message: resetsAdded > 0 ? `新增 ${resetsAdded} 条重置记录` : "重置记录已是最新",
      resetsAdded,
      resetsUpdated,
      officialLastResetAt,
      upstreamTotal: upstreamResets.length,
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? `Codex 同步失败：${error.message}` : "Codex 同步失败",
      resetsAdded,
      resetsUpdated,
      officialLastResetAt: null,
      upstreamTotal: 0,
    };
  }
}

/* ---------------------------- 动态同步 ---------------------------- */

export type PostsSyncResult = {
  ok: boolean;
  message: string;
  postsAdded: number;
  postsUpdated: number;
  authorsAdded: number;
};

/** 同步 AI 动态：cursor 翻页 + 图片落本地 */
export async function syncRadarPosts({ maxPages = 15 }: { maxPages?: number } = {}): Promise<PostsSyncResult> {
  let postsAdded = 0;
  let postsUpdated = 0;
  let authorsAdded = 0;

  try {
    const categoryIds = new Map<string, number>();
    const authorSort = new Map<string, number>();
    /** 本轮已尝试补过头像的 handle，避免同一作者多条动态重复下载 */
    const avatarAttempted = new Set<string>();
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

        const [author] = await db.select({ id: radarAuthors.id, avatar: radarAuthors.avatar }).from(radarAuthors).where(eq(radarAuthors.handle, item.author_handle)).limit(1);
        let authorId = author?.id;
        if (!authorId) {
          authorId = await ensureAuthor(item, categoryId, authorSort.size);
          authorSort.set(item.author_handle, authorSort.size);
          authorsAdded++;
        } else if (!author.avatar && !avatarAttempted.has(item.author_handle)) {
          // 老作者头像为空（之前下载失败）→ 每轮同步顺手补一次，同一作者只试一次
          avatarAttempted.add(item.author_handle);
          await ensureAuthor(item, categoryId, authorSort.size);
        }

        // 一条动态可能带多张图（最多 4 张）。并行下载，避免串行等图把整轮同步拖长
        const downloaded = await Promise.all(
          (item.media ?? []).map(async (asset) => {
            const local = await saveRemoteImage(upstreamUrl(asset.url), urlHash(asset.url), "radar/media");
            if (!local) return null;
            return { url: local, kind: asset.kind ?? "photo", width: asset.width ?? 0, height: asset.height ?? 0 };
          }),
        );
        const mediaItems = downloaded.filter((x): x is { url: string; kind: string; width: number; height: number } => x !== null);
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

    await writeSetting(POSTS_SYNC_AT_KEY, new Date().toISOString());

    return {
      ok: true,
      message: postsAdded > 0 ? `新增 ${postsAdded} 条动态` : "动态已是最新",
      postsAdded,
      postsUpdated,
      authorsAdded,
    };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? `动态同步失败：${error.message}` : "动态同步失败",
      postsAdded,
      postsUpdated,
      authorsAdded,
    };
  }
}

/* ---------------------------- 组合 ---------------------------- */

export type SyncResult = {
  ok: boolean;
  message: string;
  postsAdded: number;
  postsUpdated: number;
  authorsAdded: number;
  resetsAdded: number;
  resetsUpdated: number;
  /** 动态部分是否成功（Codex 独立，互不影响） */
  postsOk: boolean;
  /** Codex 重置部分是否成功 */
  codexOk: boolean;
  syncedAt: Date;
};

/**
 * 完整同步（后台按钮 / 定时器 / 前台兜底共用）。
 * Codex 先跑：一次 GET，先落库先安心；动态后跑，两块互不牵连。
 */
export async function syncRadar({ maxPages = 15 }: { maxPages?: number } = {}): Promise<SyncResult> {
  const syncedAt = new Date();
  const codex = await syncCodexResets();
  const posts = await syncRadarPosts({ maxPages });

  const added: string[] = [];
  if (posts.postsAdded > 0) added.push(`${posts.postsAdded} 条动态`);
  if (codex.resetsAdded > 0) added.push(`${codex.resetsAdded} 条重置记录`);

  const problems = [codex.ok ? "" : codex.message, posts.ok ? "" : posts.message].filter(Boolean);
  const message = problems.length > 0 ? problems.join("；") : added.length > 0 ? `新增 ${added.join("、")}` : "已是最新";

  return {
    ok: codex.ok && posts.ok,
    message,
    postsAdded: posts.postsAdded,
    postsUpdated: posts.postsUpdated,
    authorsAdded: posts.authorsAdded,
    resetsAdded: codex.resetsAdded,
    resetsUpdated: codex.resetsUpdated,
    postsOk: posts.ok,
    codexOk: codex.ok,
    syncedAt,
  };
}

/** 同步冷却：10 分钟内不重复请求上游，前台刷新按钮与后台同步接口共用 */
export const SYNC_COOLDOWN_MS = 10 * 60_000;

/** 上次动态同步时间（前台展示「x 分钟前更新」） */
export async function getLastSyncAt(): Promise<Date | null> {
  return parseDate(await readSetting(POSTS_SYNC_AT_KEY));
}

/** 上次 Codex 重置同步时间（和动态分开，动态失败不影响它） */
export async function getCodexSyncAt(): Promise<Date | null> {
  return parseDate(await readSetting(CODEX_SYNC_AT_KEY));
}
