"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { flashRedirect } from "@/lib/flash";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth/admin";
import { getCodexSyncAt, getLastSyncAt, syncRadar, SYNC_COOLDOWN_MS } from "@/lib/radar-sync";

const { radarCategories, radarPosts, codexResets } = schema;

function text(fd: FormData, key: string, max = 4000) {
  return String(fd.get(key) ?? "")
    .trim()
    .slice(0, max);
}
function int(fd: FormData, key: string, fallback = 0) {
  const n = Number(fd.get(key));
  return Number.isFinite(n) ? Math.trunc(n) : fallback;
}
function bool(fd: FormData, key: string) {
  return fd.get(key) === "1" || fd.get(key) === "on" || fd.get(key) === "true";
}
/** datetime-local 的值统一按北京时间（UTC+8）解析，避免服务器时区不同导致 8 小时偏差 */
function date(fd: FormData, key: string) {
  const raw = String(fd.get(key) ?? "").trim();
  if (!raw) return null;
  const normalized = raw.length === 16 ? `${raw}:00` : raw;
  const d = new Date(`${normalized}+08:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function refresh() {
  revalidatePath("/radar");
  revalidatePath("/radar/codex");
  revalidatePath("/admin/radar");
  revalidatePath("/admin/radar/codex");
  revalidatePath("/admin/radar/taxonomy");
}

/* ------------------------------ 动态 ------------------------------ */

function postPayload(fd: FormData) {
  const mediaUrl = text(fd, "mediaUrl", 300);
  const mediaKind = text(fd, "mediaKind", 16);
  const mediaWidth = int(fd, "mediaWidth");
  const mediaHeight = int(fd, "mediaHeight");
  return {
    authorId: int(fd, "authorId"),
    categoryId: int(fd, "categoryId"),
    postCategory: text(fd, "postCategory", 24) || "update",
    title: text(fd, "title", 300),
    lead: text(fd, "lead", 500),
    body: text(fd, "body", 20000),
    originalText: text(fd, "originalText", 20000),
    tags: text(fd, "tags", 600)
      .split(/[,，\s]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 12),
    mediaUrl,
    mediaKind,
    mediaWidth,
    mediaHeight,
    originalUrl: text(fd, "originalUrl", 500),
    publishedAt: date(fd, "publishedAt"),
    status: text(fd, "status", 16) || "published",
    featured: bool(fd, "featured"),
    sort: int(fd, "sort"),
  };
}

export async function createRadarPostAction(fd: FormData) {
  await requireAdmin();
  const data = postPayload(fd);
  if (!data.title) return await flashRedirect("/admin/radar/new", "error", "请填写标题");
  if (!data.authorId) return await flashRedirect("/admin/radar/new", "error", "请选择发布账号");
  if (!data.categoryId) return await flashRedirect("/admin/radar/new", "error", "请选择厂商分类");
  if (!data.publishedAt) return await flashRedirect("/admin/radar/new", "error", "请填写发布时间");

  const [row] = await db
    .insert(radarPosts)
    .values({
      ...data,
      publishedAt: data.publishedAt!,
      mediaItems: data.mediaUrl ? [{ url: data.mediaUrl, kind: data.mediaKind || "photo", width: data.mediaWidth, height: data.mediaHeight }] : [],
    })
    .$returningId();
  refresh();
  return await flashRedirect(`/admin/radar/${row.id}`, "ok", "动态已创建");
}

export async function updateRadarPostAction(fd: FormData) {
  await requireAdmin();
  const id = int(fd, "id");
  if (!id) return await flashRedirect("/admin/radar", "error", "参数错误");
  const data = postPayload(fd);
  if (!data.title) return await flashRedirect(`/admin/radar/${id}`, "error", "请填写标题");
  if (!data.authorId) return await flashRedirect(`/admin/radar/${id}`, "error", "请选择发布账号");
  if (!data.categoryId) return await flashRedirect(`/admin/radar/${id}`, "error", "请选择厂商分类");
  if (!data.publishedAt) return await flashRedirect(`/admin/radar/${id}`, "error", "请填写发布时间");

  // 后台只改首图：首图没变就保留同步进来的多图数组，别把多图压成一张
  const [existing] = await db.select({ mediaUrl: radarPosts.mediaUrl, mediaItems: radarPosts.mediaItems }).from(radarPosts).where(eq(radarPosts.id, id)).limit(1);
  const keepMulti = existing && existing.mediaUrl === data.mediaUrl && Array.isArray(existing.mediaItems);
  const mediaItems = keepMulti ? existing.mediaItems : data.mediaUrl ? [{ url: data.mediaUrl, kind: data.mediaKind || "photo", width: data.mediaWidth, height: data.mediaHeight }] : [];

  await db
    .update(radarPosts)
    .set({ ...data, mediaItems, publishedAt: data.publishedAt! })
    .where(eq(radarPosts.id, id));
  refresh();
  return await flashRedirect(`/admin/radar/${id}`, "ok", "动态已保存");
}

export async function deleteRadarPostAction(fd: FormData) {
  await requireAdmin();
  const id = int(fd, "id");
  if (!id) return;
  await db.delete(radarPosts).where(eq(radarPosts.id, id));
  refresh();
  return await flashRedirect("/admin/radar", "ok", "动态已删除");
}

/* ---------------------------- 重置记录 ---------------------------- */

function resetPayload(fd: FormData) {
  return {
    type: text(fd, "type", 16) || "regular",
    text: text(fd, "text", 2000),
    url: text(fd, "url", 500),
    announcedAt: date(fd, "announcedAt"),
    observed: bool(fd, "observed"),
  };
}

export async function updateCodexResetAction(fd: FormData) {
  await requireAdmin();
  const id = int(fd, "id");
  if (!id) return await flashRedirect("/admin/radar/codex", "error", "参数错误");
  const data = resetPayload(fd);
  if (!data.announcedAt) return await flashRedirect(`/admin/radar/codex/${id}`, "error", "请选择公告时间");
  await db
    .update(codexResets)
    .set({ ...data, announcedAt: data.announcedAt! })
    .where(eq(codexResets.id, id));
  refresh();
  return await flashRedirect(`/admin/radar/codex/${id}`, "ok", "Codex 重置记录已保存");
}

export async function deleteCodexResetAction(fd: FormData) {
  await requireAdmin();
  const id = int(fd, "id");
  if (!id) return;
  await db.delete(codexResets).where(eq(codexResets.id, id));
  refresh();
  return await flashRedirect("/admin/radar/codex", "ok", "Codex 重置记录已删除");
}

/* ---------------------------- 分类管理 ---------------------------- */

/** 分类拖拽排序：按传入的 id 顺序重排 sort（步长 10，方便以后插队） */
export async function reorderRadarCategoriesAction(ids: number[]) {
  await requireAdmin();
  const clean = ids.map((id) => Number(id)).filter((id) => Number.isInteger(id) && id > 0);
  if (clean.length === 0) return { ok: false, error: "没有可排序的分类" };
  await db.transaction(async (tx) => {
    for (let i = 0; i < clean.length; i++) {
      await tx
        .update(radarCategories)
        .set({ sort: (i + 1) * 10 })
        .where(eq(radarCategories.id, clean[i]));
    }
  });
  refresh();
  return { ok: true };
}

/* ---------------------------- 一键同步 ---------------------------- */

/** 后台「获取最新数据」：直接拉上游并写库，完成后回到列表 */
export async function syncRadarAction() {
  await requireAdmin();

  // 与前台刷新共用 10 分钟冷却，避免重复请求上游（动态 / Codex 各自判断）
  const [lastPosts, lastCodex] = await Promise.all([getLastSyncAt(), getCodexSyncAt()]);
  const fresh = (d: Date | null) => d !== null && Date.now() - d.getTime() < SYNC_COOLDOWN_MS;
  if (fresh(lastPosts) && fresh(lastCodex)) {
    const elapsed = Math.max(Date.now() - (lastPosts?.getTime() ?? 0), Date.now() - (lastCodex?.getTime() ?? 0));
    const waitMin = Math.ceil((SYNC_COOLDOWN_MS - elapsed) / 60_000);
    return await flashRedirect("/admin/radar", "warn", `距上次同步不到 10 分钟，请 ${Math.max(1, waitMin)} 分钟后再试`);
  }

  const result = await syncRadar();
  refresh();
  if (!result.ok) return await flashRedirect("/admin/radar", "error", result.message);
  return await flashRedirect("/admin/radar", "ok", `同步完成：新增 ${result.postsAdded} 条，更新 ${result.postsUpdated} 条，重置 ${result.resetsAdded} 条`);
}
