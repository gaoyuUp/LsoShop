"use client";

import { useState } from "react";
import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

export type EffectPoint = {
  day: string;
  visitors: number;
  opens: number;
  orders: number;
  paid: number;
};

const SERIES = [
  { key: "visitors" as const, label: "访客", color: "#7c5cff" },
  { key: "opens" as const, label: "链接打开", color: "#2bb8a3" },
  { key: "orders" as const, label: "下单", color: "#f2a93b" },
  { key: "paid" as const, label: "付款", color: "#f25c9d" },
];

type SeriesKey = (typeof SERIES)[number]["key"];

const W = 760;
const H = 236;
const PAD = { left: 36, right: 14, top: 16, bottom: 30 };
const INNER_W = W - PAD.left - PAD.right;
const INNER_H = H - PAD.top - PAD.bottom;
const TICKS = 4;
// 扫入遮罩的滑块比画布宽 1.5 倍，保证动画结束时柔边已经完全滑出右侧，右端不会残留半透明
const REVEAL_W = W * 1.5;

/** 把峰值向上取整到「好看」的刻度步长，避免出现 31/23/16/8 这种刻度 */
function niceStep(raw: number) {
  if (raw <= 1) return 1;
  const exp = 10 ** Math.floor(Math.log10(raw));
  const n = raw / exp;
  const mult = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return Math.max(1, mult * exp);
}

/**
 * 平滑曲线路径（单调三次 Hermite → 三次贝塞尔，Fritsch-Carlson）：
 * 曲线经过每个数据点，但不会在峰谷处过冲（不会画到 0 以下或高于峰值）。
 */
function smoothPath(points: { x: number; y: number }[]) {
  const n = points.length;
  if (n === 0) return "";
  if (n === 1) return `M${points[0].x.toFixed(2)},${points[0].y.toFixed(2)}`;
  if (n === 2) {
    return `M${points[0].x.toFixed(2)},${points[0].y.toFixed(2)} L${points[1].x.toFixed(2)},${points[1].y.toFixed(2)}`;
  }
  const dx: number[] = [];
  const slope: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx[i] = points[i + 1].x - points[i].x;
    slope[i] = dx[i] === 0 ? 0 : (points[i + 1].y - points[i].y) / dx[i];
  }
  const m: number[] = new Array(n);
  m[0] = slope[0];
  m[n - 1] = slope[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (slope[i - 1] * slope[i] <= 0) {
      m[i] = 0;
    } else {
      const w1 = 2 * dx[i] + dx[i - 1];
      const w2 = dx[i] + 2 * dx[i - 1];
      m[i] = (w1 + w2) / (w1 / slope[i - 1] + w2 / slope[i]);
    }
  }
  let d = `M${points[0].x.toFixed(2)},${points[0].y.toFixed(2)}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    const c1x = points[i].x + h;
    const c1y = points[i].y + m[i] * h;
    const c2x = points[i + 1].x - h;
    const c2y = points[i + 1].y - m[i + 1] * h;
    d += ` C${c1x.toFixed(2)},${c1y.toFixed(2)} ${c2x.toFixed(2)},${c2y.toFixed(2)} ${points[i + 1].x.toFixed(2)},${points[i + 1].y.toFixed(2)}`;
  }
  return d;
}

export function PromoEffectChart({ effect }: { effect: EffectPoint[] }) {
  const [active, setActive] = useState<number | null>(null);
  const [focus, setFocus] = useState<string | null>(null);

  const peak = Math.max(0, ...effect.flatMap((row) => [row.visitors, row.opens, row.orders, row.paid]));
  const allZero = peak === 0;
  const step = allZero ? 1 : niceStep(peak / TICKS);
  const top = allZero ? 1 : step * TICKS;

  const pointX = (i: number) => PAD.left + (effect.length <= 1 ? INNER_W / 2 : (i / (effect.length - 1)) * INNER_W);
  const pointY = (value: number) => PAD.top + INNER_H - (value / top) * INNER_H;

  const labelStep = effect.length <= 7 ? 1 : Math.ceil(effect.length / 6);
  const labelIndexes = new Set<number>();
  for (let i = 0; i < effect.length; i += labelStep) labelIndexes.add(i);
  if (effect.length > 0) labelIndexes.add(effect.length - 1);

  const linePath = (key: SeriesKey) =>
    smoothPath(effect.map((row, i) => ({ x: pointX(i), y: pointY(row[key]) })));

  const activeRow = active === null || allZero ? null : effect[active];
  const activeX = active === null ? 0 : pointX(active);
  const tooltipAlign = active === null || effect.length === 1 ? "translateX(-50%)" : active <= 1 ? "translateX(0)" : active >= effect.length - 2 ? "translateX(-100%)" : "translateX(-50%)";

  return (
    <div className="mt-5">
      <div className="relative">
        <div className="overflow-x-auto pb-1">
          <div className="relative min-w-[480px] sm:min-w-[620px]">
            <svg
              viewBox={`0 0 ${W} ${H}`}
              className="w-full"
              role="img"
              aria-label="推广效果趋势图"
              onPointerLeave={(event) => {
                if (event.pointerType === "mouse") {
                  setActive(null);
                  setFocus(null);
                }
              }}
            >
              <defs>
                {/* 左→右渐变扫入：遮罩里一块带柔边的白块从左侧滑进来，切换周期会重新播放 */}
                <linearGradient id="promo-reveal-grad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stopColor="#fff" stopOpacity="1" />
                  <stop offset="0.75" stopColor="#fff" stopOpacity="1" />
                  <stop offset="1" stopColor="#fff" stopOpacity="0" />
                </linearGradient>
                <mask id="promo-reveal" maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
                  <rect className="chart-reveal" style={{ "--reveal-from": `${-REVEAL_W}px` } as CSSProperties} x="0" y="0" width={REVEAL_W} height={H} fill="url(#promo-reveal-grad)" />
                </mask>
              </defs>

              {/* 网格 */}
              {Array.from({ length: TICKS + 1 }, (_, i) => {
                const value = top - step * i;
                const y = PAD.top + (INNER_H * i) / TICKS;
                return (
                  <g key={i}>
                    <line
                      x1={PAD.left}
                      x2={W - PAD.right}
                      y1={y}
                      y2={y}
                      stroke="currentColor"
                      strokeOpacity={i === TICKS ? 0.14 : 0.07}
                      strokeWidth="1"
                      strokeDasharray={i === TICKS ? undefined : "2 4"}
                    />
                    <text x={PAD.left - 8} y={y + 3} textAnchor="end" fontSize="9" fill="currentColor" opacity="0.4">
                      {allZero ? (i === TICKS ? "0" : "") : Math.round(value)}
                    </text>
                  </g>
                );
              })}

              {/* 横轴日期 */}
              {effect.map((row, i) =>
                labelIndexes.has(i) ? (
                  <text key={`label-${row.day}`} x={pointX(i)} y={H - 8} textAnchor={i === 0 ? "start" : i === effect.length - 1 ? "end" : "middle"} fontSize="9" fill="currentColor" opacity="0.45">
                    {row.day.slice(5)}
                  </text>
                ) : null,
              )}

              {/* 曲线：整组套一层扫入遮罩，从左到右渐显 */}
              {!allZero && (
                <g mask="url(#promo-reveal)">
                  {SERIES.map((series) => (
                    <g key={series.key} style={{ opacity: focus && focus !== series.key ? 0.16 : 1 }} className="transition-opacity duration-200">
                      <path d={linePath(series.key)} fill="none" stroke={series.color} strokeWidth={focus === series.key ? 2.6 : 2} strokeLinejoin="round" strokeLinecap="round" />
                      {effect.map((row, i) => (
                        <circle key={`${series.key}-${row.day}`} cx={pointX(i)} cy={pointY(row[series.key])} r={effect.length <= 7 ? 2.6 : 1.4} fill={series.color} />
                      ))}
                    </g>
                  ))}
                </g>
              )}

              {/* 全零周期的空状态 */}
              {allZero && (
                <g className="chart-dot">
                  <text x={PAD.left + INNER_W / 2} y={PAD.top + INNER_H / 2 - 4} textAnchor="middle" fontSize="12" fill="currentColor" opacity="0.55">
                    这个周期还没有推广数据
                  </text>
                  <text x={PAD.left + INNER_W / 2} y={PAD.top + INNER_H / 2 + 13} textAnchor="middle" fontSize="9.5" fill="currentColor" opacity="0.35">
                    把链接或海报分享出去，数据会逐日累积
                  </text>
                </g>
              )}

              {/* 悬停参考线与焦点 */}
              {activeRow && (
                <>
                  <line x1={activeX} x2={activeX} y1={PAD.top} y2={PAD.top + INNER_H} stroke="currentColor" strokeOpacity="0.22" strokeDasharray="3 3" />
                  {SERIES.map((series) => (
                    <circle key={series.key} cx={activeX} cy={pointY(activeRow[series.key])} r="3.6" fill={series.color} stroke="var(--background)" strokeWidth="1.6" className="chart-dot" />
                  ))}
                </>
              )}

              {/* 命中区 */}
              {!allZero &&
                effect.map((row, i) => {
                  const bandWidth = INNER_W / effect.length;
                  return (
                    <rect
                      key={row.day}
                      x={PAD.left + i * bandWidth}
                      y={PAD.top}
                      width={bandWidth}
                      height={INNER_H}
                      fill="transparent"
                      pointerEvents="all"
                      onPointerEnter={(event) => {
                        if (event.pointerType === "mouse") setActive(i);
                      }}
                      onPointerDown={() => setActive(i)}
                      onClick={() => setActive(i)}
                    />
                  );
                })}
            </svg>
            {activeRow && (
              <div
                className="pointer-events-none absolute top-1 z-10 w-44 rounded-xl border border-foreground/10 bg-popover/95 p-2.5 shadow-xl backdrop-blur"
                style={{
                  left: `${(activeX / W) * 100}%`,
                  transform: tooltipAlign,
                }}
              >
                <div className="text-[10px] font-medium text-muted-foreground">{activeRow.day}</div>
                <div className="mt-1.5 space-y-1">
                  {SERIES.map((series) => (
                    <div key={series.key} className="flex items-center justify-between gap-3 text-[11px]">
                      <span className="flex items-center gap-1.5 text-muted-foreground">
                        <span className="size-2 rounded-full" style={{ background: series.color }} />
                        {series.label}
                      </span>
                      <span className="font-mono font-semibold tabular-nums">{activeRow[series.key]}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
        {/* 移动端右缘渐隐，提示图表可横向滑动 */}
        <span className="pointer-events-none absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-white to-transparent dark:from-[#15131b] sm:hidden" />
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <div className={cn("flex flex-wrap gap-1", allZero && "pointer-events-none opacity-45")}>
          {SERIES.map((series) => (
            <button
              key={series.key}
              type="button"
              onPointerEnter={() => setFocus(series.key)}
              onPointerLeave={() => setFocus(null)}
              onClick={() => setFocus((prev) => (prev === series.key ? null : series.key))}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[11px] transition-colors",
                focus === series.key ? "bg-foreground/[0.06] text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <span
                className="size-2 rounded-full transition-transform duration-200"
                style={{
                  background: series.color,
                  transform: focus === series.key ? "scale(1.35)" : "scale(1)",
                }}
              />
              {series.label}
            </button>
          ))}
        </div>
        <span className="text-[10px] text-muted-foreground/70">{allZero ? "当前周期还没有推广数据" : "悬停查看当日数据 · 点图例可单独看某条线"}</span>
      </div>
    </div>
  );
}
