import "server-only";
import { getCodexSyncAt, getLastSyncAt, syncCodexResets, syncRadarPosts, SYNC_COOLDOWN_MS } from "./radar-sync";

/** 同步失败后的重试间隔：上游故障时不要每次访问都卡住 */
const RETRY_AFTER_FAIL_MS = 5 * 60_000;

let running = false;
let retryAt = 0;

function isStale(last: Date | null) {
  return !last || Date.now() - last.getTime() >= SYNC_COOLDOWN_MS;
}

/**
 * 动态和 Codex 各自判断新鲜度，只拉过期的那一块。
 *
 * 关键点：Codex 只有一次 GET，动态要翻十几页 + 下图片。以前两者共用一个时间戳，
 * 动态跑到一半失败 / 超时，Codex 那边的新重置也跟着进不来。现在互不牵连。
 */
export async function autoSyncIfStale(): Promise<void> {
  if (running || Date.now() < retryAt) return;
  running = true;
  try {
    const [lastPosts, lastCodex] = await Promise.all([getLastSyncAt(), getCodexSyncAt()]);
    const postsStale = isStale(lastPosts);
    const codexStale = isStale(lastCodex);
    if (!postsStale && !codexStale) return;

    // Codex 先跑：快、独立，先落库先安心
    let failed = false;
    if (codexStale) {
      const codex = await syncCodexResets();
      if (!codex.ok) failed = true;
    }
    if (postsStale) {
      const posts = await syncRadarPosts();
      if (!posts.ok) failed = true;
    }
    if (failed) retryAt = Date.now() + RETRY_AFTER_FAIL_MS;
  } catch {
    retryAt = Date.now() + RETRY_AFTER_FAIL_MS;
  } finally {
    running = false;
  }
}

/**
 * 页面渲染前确保数据新鲜：过期就先同步，最多等 timeoutMs。
 * 超时则先渲染已有数据，同步在后台继续跑，下次访问即为最新。
 */
export async function ensureFreshRadar(timeoutMs = 8_000): Promise<void> {
  const [lastPosts, lastCodex] = await Promise.all([getLastSyncAt(), getCodexSyncAt()]);
  if (!isStale(lastPosts) && !isStale(lastCodex)) return;
  await Promise.race([autoSyncIfStale(), new Promise<void>((resolve) => setTimeout(resolve, timeoutMs))]);
}
