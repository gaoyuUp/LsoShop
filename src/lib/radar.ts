import "server-only";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { beijingDateKey, codexCalendarStartDate, normalizeMedia, type CodexResetView, type RadarAuthorMini, type RadarPostView } from "@/lib/radar-shared";

export { POST_CATEGORY_LABEL } from "@/lib/radar-shared";
export type { CodexResetView } from "@/lib/radar-shared";

const { radarCategories, radarAuthors, radarPosts, codexResets, settings } = schema;

export type RadarCategory = {
  id: number;
  slug: string;
  name: string;
  color: string;
  count: number;
};

export type RadarPost = RadarPostView;

/** 厂商分类 + 各自已发布条数（用于筛选栏） */
export async function getRadarCategories(): Promise<RadarCategory[]> {
  const rows = await db
    .select({
      id: radarCategories.id,
      slug: radarCategories.slug,
      name: radarCategories.name,
      color: radarCategories.color,
      count: sql<number>`COUNT(${radarPosts.id})`.mapWith(Number),
    })
    .from(radarCategories)
    .leftJoin(radarPosts, and(eq(radarPosts.categoryId, radarCategories.id), eq(radarPosts.status, "published")))
    .where(eq(radarCategories.enabled, true))
    .groupBy(radarCategories.id)
    .orderBy(asc(radarCategories.sort), asc(radarCategories.id));
  return rows;
}

const postColumns = {
  id: radarPosts.id,
  title: radarPosts.title,
  lead: radarPosts.lead,
  body: radarPosts.body,
  originalText: radarPosts.originalText,
  postCategory: radarPosts.postCategory,
  tags: radarPosts.tags,
  mediaUrl: radarPosts.mediaUrl,
  mediaKind: radarPosts.mediaKind,
  mediaWidth: radarPosts.mediaWidth,
  mediaHeight: radarPosts.mediaHeight,
  mediaItems: radarPosts.mediaItems,
  originalUrl: radarPosts.originalUrl,
  publishedAt: radarPosts.publishedAt,
  featured: radarPosts.featured,
  authorName: radarAuthors.name,
  authorHandle: radarAuthors.handle,
  authorRole: radarAuthors.roleZh,
  authorAvatar: radarAuthors.avatar,
  categoryName: radarCategories.name,
  categorySlug: radarCategories.slug,
  categoryColor: radarCategories.color,
};

export type RadarPostPage = { rows: RadarPost[]; total: number };

/**
 * 每个产品线最近活跃的至多 3 位不同作者（优先有头像的），
 * 用于 AI 雷达图选中分类后中心展示作者头像。
 */
export async function getRadarCategoryAuthors(): Promise<Record<string, RadarAuthorMini[]>> {
  const rows = await db
    .select({
      slug: radarCategories.slug,
      id: radarAuthors.id,
      name: radarAuthors.name,
      handle: radarAuthors.handle,
      avatar: radarAuthors.avatar,
      hasAvatar: sql<number>`(${radarAuthors.avatar} <> '')`.mapWith(Number),
      lastAt: sql<string>`MAX(${radarPosts.publishedAt})`,
    })
    .from(radarPosts)
    .innerJoin(radarAuthors, eq(radarPosts.authorId, radarAuthors.id))
    .innerJoin(radarCategories, eq(radarPosts.categoryId, radarCategories.id))
    .where(and(eq(radarPosts.status, "published"), eq(radarCategories.enabled, true), eq(radarAuthors.enabled, true)))
    .groupBy(radarCategories.slug, radarAuthors.id, radarAuthors.name, radarAuthors.handle, radarAuthors.avatar)
    .orderBy(radarCategories.slug, desc(sql`(${radarAuthors.avatar} <> '')`), desc(sql`MAX(${radarPosts.publishedAt})`));

  const out: Record<string, RadarAuthorMini[]> = {};
  const seenAvatars: Record<string, Set<string>> = {};
  for (const row of rows) {
    const list = (out[row.slug] ??= []);
    if (list.length >= 3) continue;
    const avatar = row.avatar || "";
    // 同一个人按 author id 聚合已保证不重复；再兜底避免不同账号共用同一张默认头像
    if (avatar) {
      const seen = (seenAvatars[row.slug] ??= new Set());
      if (seen.has(avatar)) continue;
      seen.add(avatar);
    }
    list.push({ id: row.id, name: row.name, handle: row.handle, avatar });
  }
  return out;
}

/** 前台动态列表：按厂商筛选 + 分页 */
export async function listRadarPosts({ categorySlug = "", page = 1, pageSize = 20 }: { categorySlug?: string; page?: number; pageSize?: number }): Promise<RadarPostPage> {
  const where = categorySlug ? and(eq(radarPosts.status, "published"), eq(radarCategories.slug, categorySlug)) : eq(radarPosts.status, "published");

  const [rows, [countRow]] = await Promise.all([
    db
      .select(postColumns)
      .from(radarPosts)
      .innerJoin(radarAuthors, eq(radarPosts.authorId, radarAuthors.id))
      .innerJoin(radarCategories, eq(radarPosts.categoryId, radarCategories.id))
      .where(where)
      .orderBy(desc(radarPosts.featured), desc(radarPosts.publishedAt), desc(radarPosts.id))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db
      .select({ total: sql<number>`COUNT(*)`.mapWith(Number) })
      .from(radarPosts)
      .innerJoin(radarCategories, eq(radarPosts.categoryId, radarCategories.id))
      .where(where),
  ]);

  return {
    total: countRow?.total ?? 0,
    rows: rows.map(toPostView),
  };
}

/** 数据库行 → 前台视图（时间转 ISO 字符串，便于传给客户端组件） */
function toPostView(row: {
  id: number;
  title: string;
  lead: string;
  body: string | null;
  originalText: string | null;
  postCategory: string;
  tags: unknown;
  mediaUrl: string;
  mediaKind: string;
  mediaWidth: number;
  mediaHeight: number;
  mediaItems: unknown;
  originalUrl: string;
  publishedAt: Date;
  featured: boolean;
  authorName: string;
  authorHandle: string;
  authorRole: string;
  authorAvatar: string;
  categoryName: string;
  categorySlug: string;
  categoryColor: string;
}): RadarPostView {
  return {
    id: row.id,
    title: row.title,
    lead: row.lead,
    body: row.body ?? "",
    originalText: row.originalText ?? "",
    postCategory: row.postCategory,
    tags: Array.isArray(row.tags) ? (row.tags as string[]) : [],
    mediaUrl: row.mediaUrl,
    mediaKind: row.mediaKind,
    mediaWidth: row.mediaWidth,
    mediaHeight: row.mediaHeight,
    media: normalizeMedia(row.mediaItems, {
      url: row.mediaUrl,
      kind: row.mediaKind,
      width: row.mediaWidth,
      height: row.mediaHeight,
    }),
    originalUrl: row.originalUrl,
    publishedAt: row.publishedAt.toISOString(),
    featured: row.featured,
    authorName: row.authorName,
    authorHandle: row.authorHandle,
    authorRole: row.authorRole,
    authorAvatar: row.authorAvatar,
    categoryName: row.categoryName,
    categorySlug: row.categorySlug,
    categoryColor: row.categoryColor,
  };
}

/** 前台「加载更多」：按偏移量取下一页，供客户端原地追加 */
export async function loadRadarPostsPage({ categorySlug = "", offset = 0, limit = 20 }: { categorySlug?: string; offset?: number; limit?: number }): Promise<{ rows: RadarPostView[]; total: number }> {
  const where = categorySlug ? and(eq(radarPosts.status, "published"), eq(radarCategories.slug, categorySlug)) : eq(radarPosts.status, "published");

  const [rows, [countRow]] = await Promise.all([
    db
      .select(postColumns)
      .from(radarPosts)
      .innerJoin(radarAuthors, eq(radarPosts.authorId, radarAuthors.id))
      .innerJoin(radarCategories, eq(radarPosts.categoryId, radarCategories.id))
      .where(where)
      .orderBy(desc(radarPosts.featured), desc(radarPosts.publishedAt), desc(radarPosts.id))
      .limit(limit)
      .offset(offset),
    db
      .select({ total: sql<number>`COUNT(*)`.mapWith(Number) })
      .from(radarPosts)
      .innerJoin(radarCategories, eq(radarPosts.categoryId, radarCategories.id))
      .where(where),
  ]);

  return { total: countRow?.total ?? 0, rows: rows.map(toPostView) };
}

/** 单条动态（后台编辑 / 详情用） */
export async function getRadarPost(id: number) {
  const [row] = await db.select().from(radarPosts).where(eq(radarPosts.id, id)).limit(1);
  return row ?? null;
}

/* ---------------------------- Codex 重置 ---------------------------- */

export type CodexReset = {
  id: number;
  type: string;
  text: string;
  url: string;
  announcedAt: Date;
  observed: boolean;
  /** 距现在多久：刚刚 / 3 小时前 / 7 天前（服务端算好，避免渲染时读时钟） */
  agoLabel: string;
};

export type CodexOverview = {
  resets: CodexReset[];
  /** 全员重置次数 */
  regularCount: number;
  /** 重置卡次数 */
  bankedCount: number;
  /** 总次数 */
  total: number;
  /** 最近一次重置时间 */
  lastResetAt: Date | null;
  /** 平均间隔（天），直接取来源站 stats.avg_interval_days，不在本地推算 */
  avgIntervalDays: number;
  /** 近 30 天次数 */
  last30Days: number;
  /** 再往前 30 天次数 */
  prev30Days: number;
  /** 日历 53 周区间内的重置事件数（与日历高亮格子口径一致） */
  calendarCount: number;
  /** 距上次重置已过的毫秒数（服务端算好，避免组件渲染时读时钟） */
  elapsedMs: number;
  /** 今天（UTC 日期字符串），日历渲染用 */
  todayKey: string;
  /** 上游已预告、尚未确认生效的重置（没有则为 null） */
  scheduled: CodexScheduledReset | null;
  /** 服务端计算这批数据时的时间戳，页面避免在渲染里读时钟 */
  nowMs: number;
};

/** 上游 scheduled_reset：公告已发、时间未到 */
export type CodexScheduledReset = {
  id: string;
  type: string;
  text: string;
  url: string;
  announcedAt: Date;
  scheduledFor: Date;
};

/** 来源站 /api/v1/radar/codex 返回的 stats，同步时原样落库 */
export type CodexStatsSnapshot = {
  avgIntervalDays: number;
  total: number;
  lastResetAt: string;
  fetchedAt: string;
};

const CODEX_STATS_KEY = "radar.codexStats";
const CODEX_SCHEDULED_KEY = "radar.codexScheduled";

/** 读同步时保存的「预告重置」（没有就返回 null） */
export async function getCodexScheduled(): Promise<CodexScheduledReset | null> {
  const [row] = await db.select().from(settings).where(eq(settings.key, CODEX_SCHEDULED_KEY)).limit(1);
  if (!row?.value) return null;
  try {
    const parsed = JSON.parse(row.value) as Partial<Record<keyof CodexScheduledReset, unknown>>;
    const scheduledFor = typeof parsed.scheduledFor === "string" ? new Date(parsed.scheduledFor) : null;
    const announcedAt = typeof parsed.announcedAt === "string" ? new Date(parsed.announcedAt) : null;
    // 两个时间都要校验有效性：Invalid Date 是 truthy 的，只判空会让 NaN 一路传到
    // 倒计时的进度环（React 会报 "Received NaN for the strokeDashoffset attribute"）
    if (!scheduledFor || Number.isNaN(scheduledFor.getTime()) || !announcedAt || Number.isNaN(announcedAt.getTime())) return null;
    return {
      id: String(parsed.id ?? ""),
      type: String(parsed.type ?? "regular"),
      text: String(parsed.text ?? ""),
      url: String(parsed.url ?? ""),
      announcedAt,
      scheduledFor,
    };
  } catch {
    return null;
  }
}

/** 读同步时保存的官方统计（没有就返回 null） */
export async function getCodexStatsSnapshot(): Promise<CodexStatsSnapshot | null> {
  const [row] = await db.select().from(settings).where(eq(settings.key, CODEX_STATS_KEY)).limit(1);
  if (!row?.value) return null;
  try {
    const parsed = JSON.parse(row.value) as Partial<CodexStatsSnapshot>;
    if (typeof parsed.avgIntervalDays !== "number") return null;
    return {
      avgIntervalDays: parsed.avgIntervalDays,
      total: Number(parsed.total) || 0,
      lastResetAt: parsed.lastResetAt ?? "",
      fetchedAt: parsed.fetchedAt ?? "",
    };
  } catch {
    return null;
  }
}

/** Codex 重置全量数据与统计（前台 /radar/codex 一次取回） */
export async function getCodexOverview(): Promise<CodexOverview> {
  const [rows, snapshot, scheduledRaw] = await Promise.all([
    db
      .select({
        id: codexResets.id,
        externalId: codexResets.externalId,
        type: codexResets.type,
        text: codexResets.text,
        url: codexResets.url,
        announcedAt: codexResets.announcedAt,
        observed: codexResets.observed,
      })
      .from(codexResets)
      .orderBy(desc(codexResets.announcedAt), desc(codexResets.id)),
    getCodexStatsSnapshot(),
    getCodexScheduled(),
  ]);

  const nowMs = Date.now();

  // 预告兜底：正常情况下同步时就把过期的预告删掉了，这里再防一层。
  // 同步失败 / 进程重启 / settings 残留时，不能让前台一直挂着「预告重置」。
  const scheduled = (() => {
    if (!scheduledRaw) return null;
    // 预告 id 已正式落库 → 不再是预告
    if (rows.some((r) => r.externalId === scheduledRaw.id)) return null;
    const forMs = scheduledRaw.scheduledFor.getTime();
    // 本地已有不早于预告时间的正式重置 → 说明已经重置过了
    if (rows[0] && rows[0].announcedAt.getTime() >= forMs - 60_000) return null;
    // 到点超过 6 小时还没确认，上游基本不会再补了
    if (nowMs - forMs > 6 * 3_600_000) return null;
    return scheduledRaw;
  })();

  const resets: CodexReset[] = rows.map((r) => {
    const diff = Math.max(0, nowMs - r.announcedAt.getTime());
    const hours = Math.floor(diff / 3_600_000);
    const days = Math.round(diff / 86_400_000);
    return {
      ...r,
      text: r.text ?? "",
      agoLabel: diff < 3_600_000 ? "刚刚" : hours < 24 ? `${hours}小时前` : `${Math.max(1, days)}天前`,
    };
  });
  const regular = resets.filter((r) => r.type === "regular");
  const now = nowMs;
  const day = 86_400_000;

  // 平均间隔：优先用来源站 stats 里的官方值（避免自己算出口径不一致的数字）。
  // 只有没同步过时才退化成「全部历史相邻间隔均值」。
  let avgIntervalDays = snapshot?.avgIntervalDays ?? 0;
  if (!avgIntervalDays && resets.length >= 2) {
    const gaps: number[] = [];
    for (let i = 0; i < resets.length - 1; i++) {
      const gap = (resets[i].announcedAt.getTime() - resets[i + 1].announcedAt.getTime()) / day;
      if (gap > 0) gaps.push(gap);
    }
    if (gaps.length > 0) avgIntervalDays = Math.round((gaps.reduce((a, b) => a + b, 0) / gaps.length) * 10) / 10;
  }

  const last30Days = resets.filter((r) => now - r.announcedAt.getTime() <= 30 * day).length;
  const prev30Days = resets.filter((r) => {
    const diff = now - r.announcedAt.getTime();
    return diff > 30 * day && diff <= 60 * day;
  }).length;
  // 日历画最近 53 周（371 天），「这段时间重置了 N 次」必须按同一个网格区间统计，
  // 不能按 365 天算，否则和格子里的高亮数量对不上（会少算落在第 366~371 天的事件）。
  // 日期统一按北京时间自然日分组，和页面时间线展示的日期一致。
  const todayKey = beijingDateKey(now);
  const calendarStartKey = codexCalendarStartDate(todayKey).toISOString().slice(0, 10);
  const calendarCount = resets.filter((r) => beijingDateKey(r.announcedAt) >= calendarStartKey).length;

  return {
    resets,
    regularCount: regular.length,
    bankedCount: resets.length - regular.length,
    total: snapshot?.total || resets.length,
    lastResetAt: resets[0]?.announcedAt ?? null,
    avgIntervalDays,
    last30Days,
    prev30Days,
    calendarCount,
    elapsedMs: resets[0] ? now - resets[0].announcedAt.getTime() : 0,
    todayKey,
    scheduled,
    nowMs: now,
  };
}

/** 后台：分页查询重置记录 */
export async function listCodexResets({ page = 1, pageSize = 30 }: { page?: number; pageSize?: number } = {}) {
  const [rows, [countRow]] = await Promise.all([
    db
      .select()
      .from(codexResets)
      .orderBy(desc(codexResets.announcedAt), desc(codexResets.id))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.select({ total: sql<number>`COUNT(*)`.mapWith(Number) }).from(codexResets),
  ]);
  return { rows, total: countRow?.total ?? 0 };
}

function relativeLabel(diffMs: number) {
  const diff = Math.max(0, diffMs);
  if (diff < 3_600_000) return "刚刚";
  const hours = Math.floor(diff / 3_600_000);
  if (hours < 24) return `${hours}小时前`;
  return `${Math.max(1, Math.round(diff / 86_400_000))}天前`;
}

function gapText(current: Date, previous: Date) {
  const days = (current.getTime() - previous.getTime()) / 86_400_000;
  if (days < 1) return `隔 ${Math.max(1, Math.round(days * 24))} 小时`;
  return `隔 ${Math.round(days)} 天`;
}

/**
 * 前台「加载更多」用：按偏移量取重置记录。
 * 多取一条用来算最后一条和下一次的间隔，不会因为分页断在中间而少显示「隔 N 天」。
 */
export async function loadCodexResetsPage({ offset = 0, limit = 12 }: { offset?: number; limit?: number }): Promise<{ rows: CodexResetView[]; total: number }> {
  const [raw, [countRow]] = await Promise.all([
    db
      .select()
      .from(codexResets)
      .orderBy(desc(codexResets.announcedAt), desc(codexResets.id))
      .limit(limit + 1)
      .offset(offset),
    db.select({ total: sql<number>`COUNT(*)`.mapWith(Number) }).from(codexResets),
  ]);

  const now = Date.now();
  const rows = raw.map((row, index) => {
    const next = raw[index + 1];
    return {
      id: row.id,
      type: row.type,
      text: row.text ?? "",
      url: row.url ?? "",
      announcedAt: row.announcedAt.toISOString(),
      agoLabel: relativeLabel(now - row.announcedAt.getTime()),
      gapLabel: next ? gapText(row.announcedAt, next.announcedAt) : "",
    };
  });

  return { rows: rows.slice(0, limit), total: countRow?.total ?? 0 };
}

/* ---------------------------- 后台管理 ---------------------------- */

export type AdminRadarPost = Omit<RadarPost, "publishedAt"> & {
  publishedAt: Date;
  status: string;
  sort: number;
  views: number;
  authorId: number;
  categoryId: number;
};

/** 后台动态列表：关键词 + 分类 + 状态筛选 */
export async function listAdminRadarPosts({
  q = "",
  categoryId = 0,
  status = "all",
  page = 1,
  pageSize = 20,
}: {
  q?: string;
  categoryId?: number;
  status?: string;
  page?: number;
  pageSize?: number;
} = {}) {
  const conditions = [];
  if (q) conditions.push(sql`(${radarPosts.title} LIKE ${`%${q}%`} OR ${radarPosts.lead} LIKE ${`%${q}%`} OR ${radarAuthors.name} LIKE ${`%${q}%`})`);
  if (categoryId) conditions.push(eq(radarPosts.categoryId, categoryId));
  if (status !== "all") conditions.push(eq(radarPosts.status, status));
  const where = conditions.length ? and(...conditions) : undefined;

  const [rows, [countRow]] = await Promise.all([
    db
      .select({
        ...postColumns,
        status: radarPosts.status,
        sort: radarPosts.sort,
        views: radarPosts.views,
        authorId: radarPosts.authorId,
        categoryId: radarPosts.categoryId,
      })
      .from(radarPosts)
      .innerJoin(radarAuthors, eq(radarPosts.authorId, radarAuthors.id))
      .innerJoin(radarCategories, eq(radarPosts.categoryId, radarCategories.id))
      .where(where)
      .orderBy(desc(radarPosts.publishedAt), desc(radarPosts.id))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db
      .select({ total: sql<number>`COUNT(*)`.mapWith(Number) })
      .from(radarPosts)
      .innerJoin(radarAuthors, eq(radarPosts.authorId, radarAuthors.id))
      .where(where),
  ]);

  return {
    total: countRow?.total ?? 0,
    rows: rows.map((row) => ({
      ...row,
      tags: Array.isArray(row.tags) ? (row.tags as string[]) : [],
      body: row.body ?? "",
      originalText: row.originalText ?? "",
      media: normalizeMedia(row.mediaItems, {
        url: row.mediaUrl,
        kind: row.mediaKind,
        width: row.mediaWidth,
        height: row.mediaHeight,
      }),
    })) as unknown as AdminRadarPost[],
  };
}

/** 后台：分类与账号全量（含停用），用于下拉与维护页 */
export async function getRadarTaxonomy() {
  const [categories, authors] = await Promise.all([
    db.select().from(radarCategories).orderBy(asc(radarCategories.sort), asc(radarCategories.id)),
    db.select().from(radarAuthors).orderBy(asc(radarAuthors.sort), asc(radarAuthors.id)),
  ]);
  return { categories, authors };
}
