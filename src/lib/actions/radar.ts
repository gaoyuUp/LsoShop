"use server";

import { and, eq, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth/admin";
import { syncRadar } from "@/lib/radar-sync";

const { radarCategories, radarAuthors, radarPosts, codexResets } = schema;

function text(fd: FormData, key: string, max = 4000) {
  return String(fd.get(key) ?? "").trim().slice(0, max);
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
function backTo(path: string, params: Record<string, string>): never {
  const sp = new URLSearchParams(params);
  redirect(`${path}?${sp.toString()}`);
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
  if (!data.title) backTo("/admin/radar/new", { error: "请填写标题" });
  if (!data.authorId) backTo("/admin/radar/new", { error: "请选择发布账号" });
  if (!data.categoryId) backTo("/admin/radar/new", { error: "请选择厂商分类" });
  if (!data.publishedAt) backTo("/admin/radar/new", { error: "请填写发布时间" });

  const [row] = await db
    .insert(radarPosts)
    .values({
      ...data,
      publishedAt: data.publishedAt!,
      mediaItems: data.mediaUrl
        ? [{ url: data.mediaUrl, kind: data.mediaKind || "photo", width: data.mediaWidth, height: data.mediaHeight }]
        : [],
    })
    .$returningId();
  refresh();
  redirect(`/admin/radar/${row.id}?created=1`);
}

export async function updateRadarPostAction(fd: FormData) {
  await requireAdmin();
  const id = int(fd, "id");
  if (!id) backTo("/admin/radar", { error: "参数错误" });
  const data = postPayload(fd);
  if (!data.title) backTo(`/admin/radar/${id}`, { error: "请填写标题" });
  if (!data.authorId) backTo(`/admin/radar/${id}`, { error: "请选择发布账号" });
  if (!data.categoryId) backTo(`/admin/radar/${id}`, { error: "请选择厂商分类" });
  if (!data.publishedAt) backTo(`/admin/radar/${id}`, { error: "请填写发布时间" });

  // 后台只改首图：首图没变就保留同步进来的多图数组，别把多图压成一张
  const [existing] = await db
    .select({ mediaUrl: radarPosts.mediaUrl, mediaItems: radarPosts.mediaItems })
    .from(radarPosts)
    .where(eq(radarPosts.id, id))
    .limit(1);
  const keepMulti = existing && existing.mediaUrl === data.mediaUrl && Array.isArray(existing.mediaItems);
  const mediaItems = keepMulti
    ? existing.mediaItems
    : data.mediaUrl
      ? [{ url: data.mediaUrl, kind: data.mediaKind || "photo", width: data.mediaWidth, height: data.mediaHeight }]
      : [];

  await db.update(radarPosts).set({ ...data, mediaItems, publishedAt: data.publishedAt! }).where(eq(radarPosts.id, id));
  refresh();
  redirect(`/admin/radar/${id}?saved=1`);
}

export async function deleteRadarPostAction(fd: FormData) {
  await requireAdmin();
  const id = int(fd, "id");
  if (!id) return;
  await db.delete(radarPosts).where(eq(radarPosts.id, id));
  refresh();
  redirect("/admin/radar?deleted=1");
}

export async function toggleRadarPostStatusAction(fd: FormData) {
  await requireAdmin();
  const id = int(fd, "id");
  if (!id) return;
  const [row] = await db.select({ status: radarPosts.status }).from(radarPosts).where(eq(radarPosts.id, id));
  if (!row) return;
  await db
    .update(radarPosts)
    .set({ status: row.status === "published" ? "hidden" : "published" })
    .where(eq(radarPosts.id, id));
  refresh();
}

export async function toggleRadarPostFeaturedAction(fd: FormData) {
  await requireAdmin();
  const id = int(fd, "id");
  if (!id) return;
  const [row] = await db.select({ featured: radarPosts.featured }).from(radarPosts).where(eq(radarPosts.id, id));
  if (!row) return;
  await db.update(radarPosts).set({ featured: !row.featured }).where(eq(radarPosts.id, id));
  refresh();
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

export async function createCodexResetAction(fd: FormData) {
  await requireAdmin();
  const data = resetPayload(fd);
  if (!data.announcedAt) backTo("/admin/radar/codex", { error: "请选择公告时间" });
  await db.insert(codexResets).values({ ...data, announcedAt: data.announcedAt! });
  refresh();
  redirect("/admin/radar/codex?created=1");
}

export async function updateCodexResetAction(fd: FormData) {
  await requireAdmin();
  const id = int(fd, "id");
  if (!id) backTo("/admin/radar/codex", { error: "参数错误" });
  const data = resetPayload(fd);
  if (!data.announcedAt) backTo(`/admin/radar/codex/${id}`, { error: "请选择公告时间" });
  await db.update(codexResets).set({ ...data, announcedAt: data.announcedAt! }).where(eq(codexResets.id, id));
  refresh();
  redirect(`/admin/radar/codex/${id}?saved=1`);
}

export async function deleteCodexResetAction(fd: FormData) {
  await requireAdmin();
  const id = int(fd, "id");
  if (!id) return;
  await db.delete(codexResets).where(eq(codexResets.id, id));
  refresh();
  redirect("/admin/radar/codex?deleted=1");
}

/* ---------------------------- 分类管理 ---------------------------- */

export async function createRadarCategoryAction(fd: FormData) {
  await requireAdmin();
  const slug = text(fd, "slug", 32).toLowerCase().replace(/[^a-z0-9_-]/g, "");
  const name = text(fd, "name", 40);
  if (!slug || !name) backTo("/admin/radar/taxonomy", { error: "分类标识和名称都要填" });
  const [dup] = await db.select({ id: radarCategories.id }).from(radarCategories).where(eq(radarCategories.slug, slug));
  if (dup) backTo("/admin/radar/taxonomy", { error: `分类标识「${slug}」已存在` });
  await db.insert(radarCategories).values({
    slug,
    name,
    color: text(fd, "color", 16) || "#52525b",
    sort: int(fd, "sort"),
  });
  refresh();
  redirect("/admin/radar/taxonomy?saved=1");
}

export async function updateRadarCategoryAction(fd: FormData) {
  await requireAdmin();
  const id = int(fd, "id");
  if (!id) return;
  await db
    .update(radarCategories)
    .set({
      name: text(fd, "name", 40),
      color: text(fd, "color", 16) || "#52525b",
      sort: int(fd, "sort"),
      enabled: bool(fd, "enabled"),
    })
    .where(eq(radarCategories.id, id));
  refresh();
  redirect("/admin/radar/taxonomy?saved=1");
}

export async function deleteRadarCategoryAction(fd: FormData) {
  await requireAdmin();
  const id = int(fd, "id");
  if (!id) return;
  const [used] = await db
    .select({ n: sql<number>`COUNT(*)`.mapWith(Number) })
    .from(radarPosts)
    .where(eq(radarPosts.categoryId, id));
  if ((used?.n ?? 0) > 0) backTo("/admin/radar/taxonomy", { error: "该分类下还有动态，先把动态换到别的分类" });
  const [authorUsed] = await db
    .select({ n: sql<number>`COUNT(*)`.mapWith(Number) })
    .from(radarAuthors)
    .where(eq(radarAuthors.categoryId, id));
  if ((authorUsed?.n ?? 0) > 0) backTo("/admin/radar/taxonomy", { error: "该分类下还有账号，先调整账号归属" });
  await db.delete(radarCategories).where(eq(radarCategories.id, id));
  refresh();
  redirect("/admin/radar/taxonomy?saved=1");
}

/* ---------------------------- 账号管理 ---------------------------- */

export async function createRadarAuthorAction(fd: FormData) {
  await requireAdmin();
  const handle = text(fd, "handle", 64).replace(/^@/, "");
  const name = text(fd, "name", 80);
  const categoryId = int(fd, "categoryId");
  if (!handle || !name) backTo("/admin/radar/taxonomy", { error: "用户名和显示名都要填" });
  if (!categoryId) backTo("/admin/radar/taxonomy", { error: "请选择所属分类" });
  const [dup] = await db.select({ id: radarAuthors.id }).from(radarAuthors).where(eq(radarAuthors.handle, handle));
  if (dup) backTo("/admin/radar/taxonomy", { error: `账号 @${handle} 已存在` });
  await db.insert(radarAuthors).values({
    handle,
    name,
    roleZh: text(fd, "roleZh", 120),
    roleEn: text(fd, "roleEn", 120),
    company: text(fd, "company", 80),
    avatar: text(fd, "avatar", 300),
    categoryId,
    sort: int(fd, "sort"),
  });
  refresh();
  redirect("/admin/radar/taxonomy?saved=1");
}

export async function updateRadarAuthorAction(fd: FormData) {
  await requireAdmin();
  const id = int(fd, "id");
  if (!id) return;
  const handle = text(fd, "handle", 64).replace(/^@/, "");
  const [dup] = await db
    .select({ id: radarAuthors.id })
    .from(radarAuthors)
    .where(and(eq(radarAuthors.handle, handle), ne(radarAuthors.id, id)));
  if (dup) backTo("/admin/radar/taxonomy", { error: `账号 @${handle} 已被占用` });
  await db
    .update(radarAuthors)
    .set({
      handle,
      name: text(fd, "name", 80),
      roleZh: text(fd, "roleZh", 120),
      roleEn: text(fd, "roleEn", 120),
      company: text(fd, "company", 80),
      avatar: text(fd, "avatar", 300),
      categoryId: int(fd, "categoryId"),
      sort: int(fd, "sort"),
      enabled: bool(fd, "enabled"),
    })
    .where(eq(radarAuthors.id, id));
  refresh();
  redirect("/admin/radar/taxonomy?saved=1");
}

export async function deleteRadarAuthorAction(fd: FormData) {
  await requireAdmin();
  const id = int(fd, "id");
  if (!id) return;
  const [used] = await db
    .select({ n: sql<number>`COUNT(*)`.mapWith(Number) })
    .from(radarPosts)
    .where(eq(radarPosts.authorId, id));
  if ((used?.n ?? 0) > 0) backTo("/admin/radar/taxonomy", { error: "该账号下还有动态，先删除或改归属" });
  await db.delete(radarAuthors).where(eq(radarAuthors.id, id));
  refresh();
  redirect("/admin/radar/taxonomy?saved=1");
}

/* ---------------------------- 一键同步 ---------------------------- */

/** 后台「获取最新数据」：直接拉上游并写库，完成后回到列表 */
export async function syncRadarAction() {
  await requireAdmin();
  const result = await syncRadar();
  refresh();
  if (!result.ok) backTo("/admin/radar", { error: result.message });
  backTo("/admin/radar", {
    synced: "1",
    added: String(result.postsAdded),
    updated: String(result.postsUpdated),
    resets: String(result.resetsAdded),
  });
}
