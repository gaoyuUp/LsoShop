/** 前后台共用的雷达常量与视图类型（不能引入 server-only） */

export const POST_CATEGORY_LABEL: Record<string, string> = {
  update: "动态与观点",
  new_feature: "新功能",
  model_release: "模型发布",
  pricing_quota: "价格额度",
};

/** 一张配图 */
export type RadarMedia = {
  url: string;
  kind: string;
  width: number;
  height: number;
};

/** 前台卡片用的扁平结构，publishedAt 用 ISO 字符串便于序列化传给客户端组件 */
export type RadarPostView = {
  id: number;
  title: string;
  lead: string;
  body: string;
  /** 英文原文（用于「查看原文」切换） */
  originalText: string;
  postCategory: string;
  tags: string[];
  /** 首图，兼容旧字段 */
  mediaUrl: string;
  mediaKind: string;
  mediaWidth: number;
  mediaHeight: number;
  /** 全部配图（0~4 张） */
  media: RadarMedia[];
  originalUrl: string;
  publishedAt: string;
  featured: boolean;
  authorName: string;
  authorHandle: string;
  authorRole: string;
  authorAvatar: string;
  categoryName: string;
  categorySlug: string;
  categoryColor: string;
};

/** 把数据库里的 mediaItems json 洗成强类型数组 */
export function normalizeMedia(raw: unknown, fallback?: Partial<RadarMedia>): RadarMedia[] {
  const list = Array.isArray(raw) ? raw : [];
  const cleaned = list
    .map((item) => {
      const row = item as Record<string, unknown>;
      return {
        url: typeof row?.url === "string" ? row.url : "",
        kind: typeof row?.kind === "string" ? row.kind : "photo",
        width: Number(row?.width) || 0,
        height: Number(row?.height) || 0,
      };
    })
    .filter((item) => item.url);
  if (cleaned.length > 0) return cleaned;
  // 旧数据只有单图字段
  if (fallback?.url) {
    return [
      {
        url: fallback.url,
        kind: fallback.kind || "photo",
        width: Number(fallback.width) || 0,
        height: Number(fallback.height) || 0,
      },
    ];
  }
  return [];
}

/** 雷达图中心展示用的作者信息（每个产品线最多取 3 位不同作者） */
export type RadarAuthorMini = {
  id: number;
  name: string;
  handle: string;
  avatar: string;
};

/** Codex 重置记录（前台时间线用，时间已转字符串，相对时间在服务端算好） */
export type CodexResetView = {
  id: number;
  type: string;
  text: string;
  url: string;
  announcedAt: string;
  /** 距今：刚刚 / 3 小时前 / 7 天前 */
  agoLabel: string;
  /** 与下一次（更早一次）相隔多久；没有下一条时为空 */
  gapLabel: string;
};

/** 重置日历固定画最近 53 周（371 天），统计口径与网格区间保持一致 */
export const CODEX_CALENDAR_WEEKS = 53;

const BEIJING_OFFSET_MS = 8 * 3_600_000;

/** 按北京时间（UTC+8）取自然日 YYYY-MM-DD，重置日历分组与「今天」都按北京时间算 */
export function beijingDateKey(value: Date | string | number): string {
  const ms = (typeof value === "number" ? value : new Date(value).getTime()) + BEIJING_OFFSET_MS;
  return new Date(ms).toISOString().slice(0, 10);
}

/**
 * 重置日历网格的起始日（UTC 周一）。
 * 服务端统计「这段时间重置了 N 次」与客户端画格子共用这一个公式，避免两边差几天。
 */
export function codexCalendarStartDate(today: string, weeks = CODEX_CALENDAR_WEEKS): Date {
  const todayDate = new Date(`${today}T00:00:00Z`);
  const weekday = (todayDate.getUTCDay() + 6) % 7; // 周一=0
  const start = new Date(todayDate);
  start.setUTCDate(start.getUTCDate() - weekday - (weeks - 1) * 7);
  return start;
}
