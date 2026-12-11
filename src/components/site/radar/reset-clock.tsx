"use client";

import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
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
  // 环最多画满一圈，超期部分靠外圈虚线和颜色表达
  const ringPercent = Math.min(100, Math.round(rawPercent));
  const overdue = avgMs > 0 && elapsed > avgMs;
  const overdueDays = Math.max(0, elapsed / 86_400_000 - avgIntervalDays);
  const remainingDays = Math.max(0, avgIntervalDays - elapsed / 86_400_000);

  // 环：周长 2πr，r=42（viewBox 100）
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - ringPercent / 100);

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
        <div className="relative size-[86px] sm:size-[94px]">
          {/* 超期时的呼吸光晕，暗示「随时可能重置」 */}
          {overdue && (
            <span aria-hidden className="codex-ring-halo absolute inset-3 rounded-full bg-amber-400/10 blur-sm" />
          )}

          <svg viewBox="0 0 100 100" className="relative size-full -rotate-90">
            <defs>
              {/* 同色系渐变：超期用琥珀，正常用品牌紫到粉，避免跨色相插值发灰 */}
              <linearGradient id="codex-ring-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={overdue ? "oklch(0.88 0.12 88)" : "var(--brand)"} />
                <stop offset="100%" stopColor={overdue ? "oklch(0.72 0.17 52)" : "var(--brand-2)"} />
              </linearGradient>
            </defs>

            {/* 轨道 */}
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth="3.5"
              className="text-foreground/[0.09]"
            />

            {/* 超期：外圈虚线缓慢旋转，表示已越过平均间隔、正在等待下一次重置 */}
            {overdue && (
              <circle
                cx="50"
                cy="50"
                r={radius + 7}
                fill="none"
                stroke="currentColor"
                strokeWidth="0.9"
                strokeDasharray="1.4 5.6"
                strokeLinecap="round"
                className="codex-ring-spin text-amber-400/35"
              />
            )}

            {/* 进度环 */}
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke="url(#codex-ring-gradient)"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{ "--ring-circumference": circumference, "--ring-offset": dashOffset } as CSSProperties}
              className="codex-ring-draw transition-[stroke-dashoffset] duration-700 ease-out"
            />
          </svg>

          <span className="absolute inset-0 flex flex-col items-center justify-center gap-1">
            <span
              className={cn(
                "text-[9px] leading-none transition-colors duration-500",
                overdue ? "text-amber-500/70" : "text-muted-foreground/70",
              )}
            >
              {overdue ? "已超" : "还有"}
            </span>
            <span
              className={cn(
                "inline-flex items-baseline gap-0.5 font-mono text-[15px] font-semibold leading-none tracking-tight tabular-nums transition-colors duration-500",
                overdue ? "text-amber-400" : "text-foreground",
              )}
            >
              <CountUp value={overdue ? overdueDays : remainingDays} decimals={1} duration={1100} />
              <span className="text-[9px] font-normal text-muted-foreground">天</span>
            </span>
          </span>
        </div>

        <span className="whitespace-nowrap text-[10px] text-muted-foreground">平均 {avgIntervalDays} 天一次</span>
      </div>
    </div>
  );
}
