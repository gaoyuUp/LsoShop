/**
 * 服务端启动钩子：注册 AI 雷达的定时同步。
 * 每 10 分钟检查一次，只有距上次同步超过间隔才真正请求上游。
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  const g = globalThis as typeof globalThis & { __radarAutoSyncTimer?: NodeJS.Timeout };
  if (g.__radarAutoSyncTimer) return;

  try {
    const { autoSyncIfStale } = await import("./lib/radar-auto-sync");
    const { SYNC_COOLDOWN_MS } = await import("./lib/radar-sync");

    // 启动 20 秒后先补一次（避开冷启动编译高峰），之后每 10 分钟一次。
    // 间隔比冷却多留 30 秒，否则定时器正好落在 600s 边界上会被判成"还没到时间"而跳过，
    // 实际就变成 20 分钟才同步一次。
    setTimeout(() => void autoSyncIfStale(), 20_000);
    g.__radarAutoSyncTimer = setInterval(() => void autoSyncIfStale(), SYNC_COOLDOWN_MS + 30_000);
    // 不要因为这个定时器拖住进程退出
    g.__radarAutoSyncTimer.unref?.();
  } catch (error) {
    console.error("[radar] 自动同步启动失败：", error);
  }
}
