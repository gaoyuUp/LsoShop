"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { refreshRadarAction } from "@/lib/actions/radar-public";
import { formatRelativeTime } from "@/lib/format";
import { cn } from "@/lib/utils";

/** 前台刷新：拉一次上游最新数据，然后刷新页面 */
export function RadarRefreshButton({ lastSyncAt }: { lastSyncAt: string | null }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [tip, setTip] = useState<{ text: string; tone: "ok" | "warn" } | null>(null);

  useEffect(() => {
    if (!tip) return;
    const id = setTimeout(() => setTip(null), 4000);
    return () => clearTimeout(id);
  }, [tip]);

  const onClick = () => {
    startTransition(async () => {
      const result = await refreshRadarAction();
      if (!result.ok) {
        setTip({ text: result.message, tone: "warn" });
        return;
      }
      setTip({ text: result.message, tone: result.skipped ? "warn" : "ok" });
      if (!result.skipped) router.refresh();
    });
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {tip && (
        <span
          className={cn(
            "rounded-full px-2.5 py-1 text-[11px]",
            tip.tone === "ok"
              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
              : "bg-amber-500/10 text-amber-600 dark:text-amber-400",
          )}
        >
          {tip.text}
        </span>
      )}
      {lastSyncAt && !tip && (
        <span className="text-[11px] text-muted-foreground" suppressHydrationWarning>
          {formatRelativeTime(lastSyncAt)}更新
        </span>
      )}
      <button
        type="button"
        onClick={onClick}
        disabled={pending}
        className="inline-flex h-8 items-center gap-1.5 rounded-full border border-foreground/10 bg-background/60 px-3 text-[12px] text-muted-foreground backdrop-blur transition hover:border-foreground/25 hover:text-foreground disabled:opacity-60"
      >
        {pending ? <Loader2 className="size-3 animate-spin" /> : <RefreshCw className="size-3" />}
        {pending ? "更新中…" : "刷新数据"}
      </button>
    </div>
  );
}
