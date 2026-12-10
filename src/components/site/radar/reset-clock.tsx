"use client";

import { useEffect, useState } from "react";
import { RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { CountUp } from "@/components/site/count-up";

function splitDuration(ms: number) {
  const totalMinutes = Math.max(0, Math.floor(ms / 60_000));
  return {
    days: Math.floor(totalMinutes / 1440),
    hours: Math.floor((totalMinutes % 1440) / 60),
  };
}

/**
 * 信息卡右侧：距上次重置的实时计时 + 进度环。
 * 初始值由服务端算好传入，避免水合时数字不一致。
 */
export function CodexCountdown({
  lastResetAt,
  lastResetLabel,
  avgIntervalDays,
  initialElapsedMs,
}: {
  lastResetAt: string | null;
  lastResetLabel: string;
  avgIntervalDays: number;
  initialElapsedMs: number;
}) {
  const [elapsed, setElapsed] = useState(initialElapsedMs);

  useEffect(() => {
    if (!lastResetAt) return;
    const target = new Date(lastResetAt).getTime();
    const tick = () => setElapsed(Date.now() - target);
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [lastResetAt]);

  const { days, hours } = splitDuration(elapsed);
  const avgMs = avgIntervalDays * 86_400_000;
  const rawPercent = avgMs > 0 ? (elapsed / avgMs) * 100 : 0;
  const percent = Math.min(100, Math.round(rawPercent));
  const overdue = avgMs > 0 && elapsed > avgMs;
  const remainingDays = Math.max(0, avgIntervalDays - elapsed / 86_400_000);

  // 环：周长 2πr，r=42（viewBox 100）
  const radius = 42;
  const circumference = 2 * Math.PI * radius;

  return (
    <div className="flex items-center gap-5 sm:gap-7">
      <div className="min-w-0">
        <div className="text-[11px] text-muted-foreground">距上次重置已过</div>
        <div className="mt-1.5 flex items-end gap-2.5">
          <span className="flex items-baseline gap-1">
            <CountUp
              value={days}
              className="font-mono text-[34px] font-semibold leading-none tabular-nums sm:text-[38px]"
            />
            <span className="text-[11px] text-muted-foreground">天</span>
          </span>
          <span className="flex items-baseline gap-1">
            <CountUp
              value={hours}
              className="font-mono text-[34px] font-semibold leading-none tabular-nums sm:text-[38px]"
            />
            <span className="text-[11px] text-muted-foreground">时</span>
          </span>
        </div>
        <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <RotateCcw className="size-3" />
          <span>上次重置</span>
          <span className="font-mono tabular-nums text-foreground/80">{lastResetLabel}</span>
        </div>
      </div>

      <div className="flex shrink-0 flex-col items-center gap-2">
        <div className="relative size-[86px] sm:size-[92px]">
          <svg viewBox="0 0 100 100" className="size-full -rotate-90">
            <circle cx="50" cy="50" r={radius} fill="none" stroke="currentColor" strokeWidth="3.5" className="text-foreground/[0.09]" />
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - Math.min(1, rawPercent / 100))}
              className={cn("transition-[stroke-dashoffset] duration-700 ease-out", overdue ? "text-brand" : "text-brand/80")}
            />
          </svg>
          <span className="absolute inset-0 grid place-items-center font-mono text-[13px] font-semibold tabular-nums">
            <span className="inline-flex items-baseline">
              <CountUp value={percent} duration={1100} />%
            </span>
          </span>
        </div>
        <span className="whitespace-nowrap text-[10px] text-muted-foreground">
          {overdue
            ? `已超平均间隔（${avgIntervalDays}天）`
            : remainingDays < 0.2
              ? "已接近平均间隔"
              : `距平均间隔还有 ${remainingDays.toFixed(1)} 天`}
        </span>
      </div>
    </div>
  );
}
