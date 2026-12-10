"use server";

import { revalidatePath } from "next/cache";
import { loadCodexResetsPage, loadRadarPostsPage } from "@/lib/radar";
import { getLastSyncAt, syncRadar } from "@/lib/radar-sync";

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

const COOLDOWN_MS = 60_000;

export type RefreshResult = { ok: boolean; message: string; skipped?: boolean; added?: number };

/**
 * 前台刷新按钮：拉一次上游最新数据。
 * 加了 60 秒冷却，避免被连续点击把上游打爆。
 */
export async function refreshRadarAction(): Promise<RefreshResult> {
  const last = await getLastSyncAt();
  if (last && Date.now() - last.getTime() < COOLDOWN_MS) {
    const wait = Math.ceil((COOLDOWN_MS - (Date.now() - last.getTime())) / 1000);
    return { ok: true, skipped: true, message: `刚更新过，${wait} 秒后可再试` };
  }

  const result = await syncRadar();
  if (result.ok) {
    revalidatePath("/radar");
    revalidatePath("/radar/codex");
    return {
      ok: true,
      message: result.message,
      added: result.postsAdded + result.resetsAdded,
    };
  }
  return { ok: false, message: result.message };
}
