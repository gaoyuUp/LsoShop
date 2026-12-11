"use client";

import { useEffect, useState } from "react";
import { formatRelativeTime } from "@/lib/format";

/**
 * 数据新鲜度提示：只展示上次同步时间，不提供手动刷新入口。
 * 同步由服务端定时器每 10 分钟自动执行，页面过期时也会在渲染前补一次。
 */
export function RadarSyncStatus({ lastSyncAt }: { lastSyncAt: string | null }) {
  // 让「x 分钟前」随时间自己走，不用刷新页面
  const [, tick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 30_000);
    return () => clearInterval(id);
  }, []);

  if (!lastSyncAt) return null;

  return (
    <span
      title="每 10 分钟自动同步一次"
      className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground"
      suppressHydrationWarning
    >
      <span aria-hidden className="size-1.5 rounded-full bg-emerald-500/80" />
      {formatRelativeTime(lastSyncAt)}更新
    </span>
  );
}
