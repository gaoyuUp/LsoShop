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
