"use client";

import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { CountUp } from "@/components/site/count-up";

function splitDuration(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}

const pad = (n: number) => String(n).padStart(2, "0");

/** 上游已预告、尚未确认生效的重置 */
export type ScheduledResetInfo = {
  /** 预告时间（ISO） */
  scheduledFor: string;
  /** 公告时间（ISO） */
  announcedAt: string;
  /** 展示用的预计时间文案 */
  label: string;
};

/**
 * 信息卡右侧：距离重置的实时计时 + 进度环。
 * 有「预告重置」时优先显示预告倒计时，到点后转为等待确认。
 * 初始时间由服务端传入，避免水合时数字不一致。
 */
export function CodexCountdown({
  lastResetAt,
  lastResetLabel,
  avgIntervalDays,
  initialNowMs,
  scheduled,
}: {
  lastResetAt: string | null;
  lastResetLabel: string;
  avgIntervalDays: number;
  initialNowMs: number;
  scheduled?: ScheduledResetInfo | null;
}) {
  const [now, setNow] = useState(initialNowMs);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const elapsed = lastResetAt ? Math.max(0, now - new Date(lastResetAt).getTime()) : 0;
  const avgMs = avgIntervalDays * 86_400_000;

  // 预告模式
  const scheduledForMs = scheduled ? new Date(scheduled.scheduledFor).getTime() : 0;
  const announcedMs = scheduled ? new Date(scheduled.announcedAt).getTime() : 0;
  const remainingMs = scheduled ? scheduledForMs - now : 0;
  const arrived = Boolean(scheduled) && remainingMs <= 0;
  const spanMs = scheduled ? Math.max(1, scheduledForMs - announcedMs) : 1;
  const scheduledProgress = scheduled ? Math.min(100, Math.max(0, ((now - announcedMs) / spanMs) * 100)) : 0;

  // 普通模式（按平均间隔推算）
  const rawPercent = avgMs > 0 ? (elapsed / avgMs) * 100 : 0;
  const overdue = !scheduled && avgMs > 0 && elapsed > avgMs;
  const overdueDays = Math.max(0, elapsed / 86_400_000 - avgIntervalDays);
  const remainingDays = Math.max(0, avgIntervalDays - elapsed / 86_400_000);

  // 「距上次重置已过」按跨度换单位：刚重置看分秒，过 1 小时看时分，过 1 天才看天时。
  // 固定显示「0 天 0 时」在刚重置时等于没信息量。
  const elapsedPairs = (() => {
    const { days, hours, minutes, seconds } = splitDuration(elapsed);
    if (days > 0)
      return [
        { v: days, u: "天" },
        { v: pad(hours), u: "时" },
      ];
    if (hours > 0)
      return [
        { v: hours, u: "时" },
        { v: pad(minutes), u: "分" },
      ];
    return [
      { v: minutes, u: "分" },
      { v: pad(seconds), u: "秒" },
    ];
  })();

  // 兜底：任何一路算出 NaN 都退化成 0，否则 strokeDashoffset 会被 React 判为非法属性
  const ringPercent = (scheduled ? scheduledProgress : Math.min(100, Math.round(rawPercent))) || 0;
  const amber = arrived || overdue;

  // 环：周长 2πr，r=42（viewBox 100）
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - ringPercent / 100);

  const left = scheduled
    ? arrived
      ? (() => {
          const { hours, minutes } = splitDuration(now - scheduledForMs);
          return { title: "预告时间已过", a: { v: hours, u: "时" }, b: { v: pad(minutes), u: "分" }, note: "等待官方确认" };
        })()
      : (() => {
          const { days, hours, minutes, seconds } = splitDuration(remainingMs);
          const pairs =
            days > 0
              ? [
                  { v: days, u: "天" },
                  { v: pad(hours), u: "时" },
                ]
              : hours > 0
                ? [
                    { v: hours, u: "时" },
                    { v: pad(minutes), u: "分" },
                  ]
                : [
                    { v: minutes, u: "分" },
                    { v: pad(seconds), u: "秒" },
                  ];
          return { title: "距离预告的重置还有", a: pairs[0], b: pairs[1], note: "预计" };
        })()
    : null;

  return (
    <div className="flex items-center gap-5 sm:gap-7">
      <div className="min-w-0">
        {left ? (
          <>
            <div className="text-[11px] text-muted-foreground">{left.title}</div>
            <div className="mt-1.5 flex items-end gap-2.5">
              {[left.a, left.b].map((item, i) => (
                <span key={i} className="flex items-baseline gap-1">
                  <span className={cn("font-mono text-[34px] font-semibold leading-none tabular-nums sm:text-[38px]", amber && "text-amber-400")}>{item.v}</span>
                  <span className="text-[11px] text-muted-foreground">{item.u}</span>
                </span>
              ))}
            </div>
            <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <RotateCcw className="size-3" />
              <span>{left.note}</span>
              <span className="font-mono tabular-nums text-foreground/80">{scheduled!.label}</span>
            </div>
          </>
        ) : (
          <>
            <div className="text-[11px] text-muted-foreground">距上次重置已过</div>
            <div className="mt-1.5 flex items-end gap-2.5">
              {elapsedPairs.map((item, i) => (
                <span key={i} className="flex items-baseline gap-1">
                  <span className="font-mono text-[34px] font-semibold leading-none tabular-nums sm:text-[38px]">{item.v}</span>
                  <span className="text-[11px] text-muted-foreground">{item.u}</span>
                </span>
              ))}
            </div>
            <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <RotateCcw className="size-3" />
              <span>上次重置</span>
              <span className="font-mono tabular-nums text-foreground/80">{lastResetLabel}</span>
            </div>
          </>
        )}
      </div>

      <div className="flex shrink-0 flex-col items-center gap-2">
        <div className="relative size-[86px] sm:size-[94px]">
          {/* 超期 / 到点后的呼吸光晕 */}
          {amber && <span aria-hidden className="codex-ring-halo absolute inset-3 rounded-full bg-amber-400/10 blur-sm" />}

          <svg viewBox="0 0 100 100" className="relative size-full -rotate-90">
            <defs>
              {/* 同色系渐变：琥珀或品牌紫到粉，避免跨色相插值发灰 */}
              <linearGradient id="codex-ring-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={amber ? "oklch(0.88 0.12 88)" : "var(--brand)"} />
                <stop offset="100%" stopColor={amber ? "oklch(0.72 0.17 52)" : "var(--brand-2)"} />
              </linearGradient>
            </defs>

            <circle cx="50" cy="50" r={radius} fill="none" stroke="currentColor" strokeWidth="3.5" className="text-foreground/[0.09]" />

            {/* 超期 / 到点：外圈虚线缓慢旋转 */}
            {amber && (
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
            {scheduled ? (
              <>
                <span className={cn("text-[9px] leading-none transition-colors duration-500", amber ? "text-amber-500/70" : "text-muted-foreground/70")}>进度</span>
                <span className={cn("font-mono text-[15px] font-semibold leading-none tabular-nums transition-colors duration-500", amber ? "text-amber-400" : "text-foreground")}>
                  {Math.round(scheduledProgress)}%
                </span>
              </>
            ) : (
              <>
                <span className={cn("text-[9px] leading-none transition-colors duration-500", overdue ? "text-amber-500/70" : "text-muted-foreground/70")}>{overdue ? "已超" : "还有"}</span>
                <span
                  className={cn(
                    "inline-flex items-baseline gap-0.5 font-mono text-[15px] font-semibold leading-none tracking-tight tabular-nums transition-colors duration-500",
                    overdue ? "text-amber-400" : "text-foreground",
                  )}
                >
                  <CountUp value={overdue ? overdueDays : remainingDays} decimals={1} duration={1100} />
                  <span className="text-[9px] font-normal text-muted-foreground">天</span>
                </span>
              </>
            )}
          </span>
        </div>

        <span className="whitespace-nowrap text-[10px] text-muted-foreground">{scheduled ? (arrived ? "等待官方确认" : "预告重置") : `平均 ${avgIntervalDays} 天一次`}</span>
      </div>
    </div>
  );
}
