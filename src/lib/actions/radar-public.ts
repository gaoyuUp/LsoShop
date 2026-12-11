"use server";

import { loadCodexResetsPage, loadRadarPostsPage } from "@/lib/radar";

/** 前台「加载更多」：只返回下一页数据，由客户端原地追加 */
export async function loadMoreRadarPostsAction({ vendor, offset }: { vendor: string; offset: number }) {
  const safeOffset = Number.isFinite(offset) ? Math.max(0, Math.trunc(offset)) : 0;
  const slug = typeof vendor === "string" ? vendor.slice(0, 32) : "";
  return loadRadarPostsPage({ categorySlug: slug, offset: safeOffset, limit: 20 });
}

/** Codex 重置记录「再看 N 条」：同样只返回数据，不跳路由、不回顶部 */
export async function loadMoreCodexResetsAction({ offset, limit = 12 }: { offset: number; limit?: number }) {
  const safeOffset = Number.isFinite(offset) ? Math.max(0, Math.trunc(offset)) : 0;
  const safeLimit = Math.min(60, Math.max(1, Math.trunc(limit) || 12));
  return loadCodexResetsPage({ offset: safeOffset, limit: safeLimit });
}
