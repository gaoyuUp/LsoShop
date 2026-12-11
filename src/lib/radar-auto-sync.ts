import "server-only";
import { getLastSyncAt, syncRadar, SYNC_COOLDOWN_MS } from "./radar-sync";

/** 同步失败后的重试间隔：上游故障时不要每次访问都卡住 */
const RETRY_AFTER_FAIL_MS = 5 * 60_000;

let running = false;
let retryAt = 0;

/**
 * 距上次同步超过 SYNC_COOLDOWN_MS 才真正请求上游。
 * 并发调用（定时器 + 页面访问）共用同一次执行，不会重复打上游。
 */
export async function autoSyncIfStale(): Promise<void> {
  if (running || Date.now() < retryAt) return;
  running = true;
  try {
    const last = await getLastSyncAt();
    if (last && Date.now() - last.getTime() < SYNC_COOLDOWN_MS) return;
    const result = await syncRadar();
    if (!result.ok) retryAt = Date.now() + RETRY_AFTER_FAIL_MS;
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
  const last = await getLastSyncAt();
  if (last && Date.now() - last.getTime() < SYNC_COOLDOWN_MS) return;
  await Promise.race([
    autoSyncIfStale(),
    new Promise<void>((resolve) => setTimeout(resolve, timeoutMs)),
  ]);
}
