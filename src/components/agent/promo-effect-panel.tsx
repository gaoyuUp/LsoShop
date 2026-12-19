"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { BarChart3 } from "lucide-react";
import { CountUp } from "@/components/site/count-up";
import { PromoEffectChart, type EffectPoint } from "./promo-effect-chart";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

const CHANNEL_COLORS = {
  visitors: "#7c5cff",
  opens: "#2bb8a3",
  orders: "#f2a93b",
  paid: "#f25c9d",
  orderAmount: "#60a5fa",
  revenue: "#34d399",
};

/** 分码表格里的迷你条形：与每日明细同款（零值显示灰色占位条） */
function MiniBar({ value, max, color, className }: { value: number; max: number; color: string; className?: string }) {
  return (
    <span className={cn("h-1 min-w-0 overflow-hidden rounded-full bg-black/[0.05] dark:bg-white/[0.07]", className)}>
      {value > 0 ? (
        <span className="block h-full rounded-full transition-[width] duration-500" style={{ width: `${Math.max(4, (value / max) * 100)}%`, background: color }} />
      ) : (
        <span className="block h-full w-full rounded-full bg-black/[0.13] dark:bg-white/[0.16]" />
      )}
    </span>
  );
}

export type ChannelRow = {
  key: string;
  label: string;
  code: string;
  visitors: number;
  opens: number;
  orders: number;
  paid: number;
  orderAmount: number;
  revenue: number;
};

const RANGES = [
  { days: 1, label: "今天" },
  { days: 7, label: "7 天" },
  { days: 30, label: "30 天" },
  { days: 90, label: "90 天" },
] as const;

const COLUMNS = [
  {
    key: "visitors" as const,
    label: "访客",
    note: "去重访客",
    color: "#7c5cff",
  },
  {
    key: "opens" as const,
    label: "链接打开",
    note: "推广链接访问",
    color: "#2bb8a3",
  },
  {
    key: "orders" as const,
    label: "下单",
    note: "推广归因订单",
    color: "#f2a93b",
  },
  {
    key: "paid" as const,
    label: "付款",
    note: "已付款 / 已交付",
    color: "#f25c9d",
  },
];

/**
 * 推广效果面板：周期切换完全在客户端完成，
 * 只替换地址栏的 ?days=，不重新请求、不跳锚点、不回到页面顶部。
 */
export function PromoEffectPanel({ effects, channels, initialDays }: { effects: Record<string, EffectPoint[]>; channels: Record<string, ChannelRow[]>; initialDays: number }) {
  const [days, setDays] = useState(initialDays);
  // 数据稀疏时默认只看有数据的天，避免一进页面就是一片 0
  const [onlyActive, setOnlyActive] = useState(() => {
    const initial = effects[String(initialDays)] ?? [];
    const active = initial.filter((row) => row.visitors + row.opens + row.orders + row.paid > 0).length;
    return active > 0 && active * 2 < initial.length;
  });
  const [thumb, setThumb] = useState<{ left: number; width: number } | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const rows = effects[String(days)] ?? [];
  const channelRows = channels[String(days)] ?? [];

  useEffect(() => {
    const index = RANGES.findIndex((range) => range.days === days);
    const el = tabRefs.current[index];
    if (!el) return;
    const measure = () => setThumb({ left: el.offsetLeft, width: el.offsetWidth });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [days]);

  function change(next: number) {
    if (next === days) return;
    setDays(next);
    // replaceState 不触发路由导航，也不会像 #effect 锚点那样把页面滚走
    const url = new URL(window.location.href);
    url.searchParams.set("days", String(next));
    window.history.replaceState(null, "", `${url.pathname}?${url.searchParams.toString()}`);
  }

  const totals = rows.reduce(
    (acc, row) => ({
      visitors: acc.visitors + row.visitors,
      opens: acc.opens + row.opens,
      orders: acc.orders + row.orders,
      paid: acc.paid + row.paid,
    }),
    { visitors: 0, opens: 0, orders: 0, paid: 0 },
  );
  const conversion = totals.visitors > 0 ? (totals.paid / totals.visitors) * 100 : 0;

  const metrics = [
    {
      label: "访客",
      value: totals.visitors,
      note: "去重访客",
      decimals: 0,
      suffix: "",
    },
    {
      label: "链接打开",
      value: totals.opens,
      note: "推广链接访问",
      decimals: 0,
      suffix: "",
    },
    {
      label: "下单",
      value: totals.orders,
      note: "推广归因订单",
      decimals: 0,
      suffix: "",
    },
    {
      label: "付款",
      value: totals.paid,
      note: "已付款 / 已交付",
      decimals: 0,
      suffix: "",
    },
    {
      label: "付款转化率",
      value: conversion,
      note: "付款 / 访客",
      decimals: 1,
      suffix: "%",
    },
  ];

  // 表格里的微型条形以当前周期单格最大值为基准
  const cellMax = Math.max(1, ...rows.flatMap((row) => [row.visitors, row.opens, row.orders, row.paid]));
  const isEmptyRow = (row: EffectPoint) => row.visitors + row.opens + row.orders + row.paid === 0;
  const activeCount = rows.filter((row) => !isEmptyRow(row)).length;
  const tableRows = (onlyActive ? rows.filter((row) => !isEmptyRow(row)) : rows).slice().reverse();
  const channelMax = {
    visitors: Math.max(1, ...channelRows.map((c) => c.visitors)),
    opens: Math.max(1, ...channelRows.map((c) => c.opens)),
    orders: Math.max(1, ...channelRows.map((c) => c.orders)),
    paid: Math.max(1, ...channelRows.map((c) => c.paid)),
    orderAmount: Math.max(1, ...channelRows.map((c) => c.orderAmount)),
    revenue: Math.max(1, ...channelRows.map((c) => c.revenue)),
  };

  return (
    <section id="effect" className="scroll-mt-28 rounded-[24px] border border-black/[0.06] bg-white p-5 dark:border-white/[0.08] dark:bg-white/[0.04] sm:scroll-mt-32 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">推广效果</h2>
          <p className="mt-1 text-[12px] text-muted-foreground">访客、链接打开、下单和付款来自同一套归因数据。</p>
        </div>

        <div className="relative flex gap-1 rounded-full bg-black/[0.04] p-1 dark:bg-white/[0.06]">
          {thumb && (
            <span
              aria-hidden
              style={{
                transform: `translateX(${thumb.left}px)`,
                width: thumb.width,
              }}
              className="pointer-events-none absolute left-0 top-1 h-[calc(100%-0.5rem)] rounded-full bg-white shadow-sm transition-[transform,width] duration-300 ease-[cubic-bezier(.22,.61,.36,1)] dark:bg-white/[0.12]"
            />
          )}
          {RANGES.map((range, index) => (
            <button
              key={range.days}
              type="button"
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              onClick={() => change(range.days)}
              aria-pressed={days === range.days}
              className={cn(
                "relative z-[1] rounded-full px-3 py-1.5 text-[11px] transition-colors duration-200",
                days === range.days ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {range.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 lg:grid-cols-5">
        {metrics.map((metric, index) => (
          <div
            key={metric.label}
            className={cn(
              "rounded-xl border border-black/[0.05] bg-black/[0.018] px-3.5 py-3 transition-colors hover:border-black/[0.1] dark:border-white/[0.06] dark:bg-white/[0.02] dark:hover:border-white/[0.12]",
              index === metrics.length - 1 && "col-span-2 lg:col-span-1",
            )}
          >
            <div className="text-[11px] text-muted-foreground">{metric.label}</div>
            <div className="mt-1 font-mono text-xl font-semibold tabular-nums">
              {metric.suffix === "%" && totals.visitors === 0 ? (
                "—"
              ) : (
                <>
                  <CountUp key={`${days}-${metric.label}`} value={metric.value} decimals={metric.decimals} />
                  {metric.suffix}
                </>
              )}
            </div>
            <div className="mt-0.5 text-[10px] text-muted-foreground">{metric.note}</div>
          </div>
        ))}
      </div>

      {days === 1 ? (
        <div className="relative mt-5 flex flex-col items-center justify-center overflow-hidden rounded-2xl border border-brand/15 bg-gradient-to-br from-brand/[0.07] via-white/40 to-brand-2/[0.06] px-5 py-10 text-center dark:from-brand/[0.1] dark:via-white/[0.02] dark:to-brand-2/[0.07]">
          <span className="absolute -right-8 -top-10 size-28 rounded-full bg-brand/[0.08] blur-2xl" />
          <span className="absolute -bottom-12 -left-8 size-28 rounded-full bg-brand-2/[0.08] blur-2xl" />
          <span className="grid size-12 place-items-center rounded-2xl bg-white text-brand shadow-sm dark:bg-white/[0.08]">
            <BarChart3 className="size-5" />
          </span>
          <span className="mt-3 rounded-full border border-brand/15 bg-white/70 px-2.5 py-0.5 text-[9px] font-medium text-brand dark:bg-white/[0.06]">今日实时快照</span>
          <p className="mt-2 text-[13px] font-medium">今天只看当日汇总</p>
          <p className="mt-1 max-w-sm text-[11px] leading-relaxed text-muted-foreground">切换到 7 天、30 天或 90 天，查看四项指标趋势图和每日明细。</p>
          <div className="mt-4 flex gap-1.5">
            {[7, 30, 90].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => change(d)}
                className="rounded-full border border-black/[0.08] bg-white px-3 py-1.5 text-[11px] text-muted-foreground transition hover:border-brand/30 hover:text-brand dark:border-white/[0.1] dark:bg-white/[0.04]"
              >
                {d} 天
              </button>
            ))}
          </div>
        </div>
      ) : (
        <PromoEffectChart key={days} effect={rows} />
      )}

      {/* 每日明细 */}
      {days > 1 && (
        <div className="mt-5 overflow-hidden rounded-xl border border-black/[0.05] dark:border-white/[0.06]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/[0.04] px-3 py-2 dark:border-white/[0.05]">
            <div className="flex items-baseline gap-2">
              <span className="text-[11px] font-medium text-muted-foreground">每日明细</span>
              <span className="font-mono text-[9px] text-muted-foreground/70">
                {activeCount}/{rows.length} 天有数据
              </span>
            </div>
            <div className="flex items-center gap-1 rounded-full bg-black/[0.04] p-0.5 dark:bg-white/[0.06]">
              {[
                { value: false, label: "全部" },
                { value: true, label: "有数据" },
              ].map((option) => (
                <button
                  key={option.label}
                  type="button"
                  onClick={() => setOnlyActive(option.value)}
                  aria-pressed={onlyActive === option.value}
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[9px] transition-colors",
                    onlyActive === option.value ? "bg-white font-medium text-foreground shadow-sm dark:bg-white/[0.14]" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
          <div className="relative">
            <div className="max-h-64 overflow-auto">
              <table className="w-full text-left text-[11px] sm:min-w-[460px]">
                <thead className="sticky top-0 z-[1] bg-[#faf9fc]/95 text-muted-foreground backdrop-blur dark:bg-[#15131b]/95">
                  <tr>
                    <th className="px-3 py-2 font-medium">日期</th>
                    {COLUMNS.map((column) => (
                      <th key={column.key} className="px-3 py-2 font-medium">
                        {column.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {tableRows.map((row, index) => {
                    const empty = isEmptyRow(row);
                    return (
                      <tr
                        key={`${days}-${onlyActive}-${row.day}`}
                        className={cn(
                          "promo-row border-t border-black/[0.04] transition-colors hover:bg-black/[0.025] dark:border-white/[0.05] dark:hover:bg-white/[0.035]",
                          empty && "text-muted-foreground/55",
                        )}
                        style={{ "--i": Math.min(index, 14) } as CSSProperties}
                      >
                        <td className={cn("px-2 py-2 font-mono sm:px-3", !empty && "text-muted-foreground")}>{row.day.slice(5)}</td>
                        {COLUMNS.map((column) => (
                          <td key={column.key} className="px-2 py-2 sm:px-3">
                            <div className="flex items-center gap-2">
                              <span className="w-5 shrink-0 font-mono tabular-nums">{row[column.key]}</span>
                              <span className="hidden h-1 w-full max-w-[72px] overflow-hidden rounded-full bg-black/[0.05] dark:bg-white/[0.07] sm:block">
                                <span
                                  className={cn(
                                    "block h-full rounded-full transition-[width] duration-500",
                                    // 没有数据的格子也保留一条灰条，整列看起来才连贯
                                    row[column.key] === 0 && "bg-black/[0.13] dark:bg-white/[0.16]",
                                  )}
                                  style={row[column.key] > 0 ? { width: `${Math.max(4, (row[column.key] / cellMax) * 100)}%`, background: column.color } : { width: "100%" }}
                                />
                              </span>
                            </div>
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                  {tableRows.length === 0 && (
                    <tr>
                      <td colSpan={COLUMNS.length + 1} className="px-3 py-8 text-center text-[11px] text-muted-foreground">
                        这个周期还没有数据
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            {/* 底部渐隐，提示还能往下滚，避免最后一行被切一半看着别扭 */}
            <span className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-white to-transparent dark:from-[#15131b]" />
          </div>
        </div>
      )}

      {/* 渠道 / 价位码分码 */}
      <div className="mt-4 overflow-hidden rounded-xl border border-black/[0.05] dark:border-white/[0.06]">
        <div className="flex items-center justify-between border-b border-black/[0.04] px-3 py-2 dark:border-white/[0.05]">
          <div className="text-[11px] font-medium text-muted-foreground">渠道 / 价位码分码</div>
          <span className="text-[9px] text-muted-foreground">代理本人访问不计入</span>
        </div>
        <div className="hidden grid-cols-[1.45fr_1fr_1fr_1.15fr_1.35fr_1.35fr] gap-x-3 border-b border-black/[0.04] bg-black/[0.012] px-3 py-1.5 text-[9px] text-muted-foreground dark:border-white/[0.05] dark:bg-white/[0.02] sm:grid">
          <span>渠道 / 价位码</span>
          <span className="text-left">访客</span>
          <span className="text-left">打开</span>
          <span className="text-left">订单 / 有效</span>
          <span className="text-left">下单金额</span>
          <span className="text-left">有效成交额</span>
        </div>
        {channelRows.map((channel, index) => (
          <div
            key={`${days}-${channel.key}`}
            className="promo-row grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 border-b border-black/[0.04] px-3 py-2.5 transition-colors last:border-0 hover:bg-black/[0.025] dark:border-white/[0.05] dark:hover:bg-white/[0.035] sm:grid-cols-[1.45fr_1fr_1fr_1.15fr_1.35fr_1.35fr] sm:items-center"
            style={{ "--i": Math.min(index, 14) } as CSSProperties}
          >
            <div className="min-w-0">
              <div className="truncate text-[11px] font-medium">{channel.label}</div>
              <div className="mt-0.5 font-mono text-[9px] text-muted-foreground">{channel.code || "—"}</div>
            </div>
            <div className="flex items-center gap-2 font-mono text-[10px] tabular-nums text-muted-foreground sm:contents">
              <span className="inline-flex items-center gap-1.5 sm:flex sm:w-full sm:gap-2">
                <span className="font-sans sm:hidden">访客</span>
                <span className="shrink-0 sm:w-8 sm:text-left">{channel.visitors}</span>
                <MiniBar value={channel.visitors} max={channelMax.visitors} color={CHANNEL_COLORS.visitors} className="hidden flex-1 sm:block" />
              </span>
              <span className="inline-flex items-center gap-1.5 sm:flex sm:w-full sm:gap-2">
                <span className="font-sans sm:hidden">打开</span>
                <span className="shrink-0 sm:w-8 sm:text-left">{channel.opens}</span>
                <MiniBar value={channel.opens} max={channelMax.opens} color={CHANNEL_COLORS.opens} className="hidden flex-1 sm:block" />
              </span>
              <span className="inline-flex items-center gap-1.5 sm:flex sm:w-full sm:gap-2">
                <span className="font-sans sm:hidden">订单 / 有效</span>
                <span className="shrink-0 sm:w-12 sm:text-left">
                  {channel.orders} / {channel.paid}
                </span>
                {/* 两个数字各对应一条：上条 = 订单（橙），下条 = 有效（粉） */}
                <span className="hidden w-full flex-col justify-center gap-[3px] sm:flex">
                  <MiniBar value={channel.orders} max={channelMax.orders} color={CHANNEL_COLORS.orders} className="w-full" />
                  <MiniBar value={channel.paid} max={channelMax.paid} color={CHANNEL_COLORS.paid} className="w-full" />
                </span>
              </span>
            </div>
            <div className="col-span-2 flex items-center justify-between gap-2 font-mono text-[10px] text-muted-foreground tabular-nums sm:col-span-1 sm:text-[11px]">
              <span className="font-sans sm:hidden">下单金额</span>
              <span className="shrink-0 sm:w-14 sm:text-left">¥{formatPrice(channel.orderAmount)}</span>
              <MiniBar value={channel.orderAmount} max={channelMax.orderAmount} color={CHANNEL_COLORS.orderAmount} className="hidden flex-1 sm:block" />
            </div>
            <div className="col-span-2 flex items-center justify-between gap-2 font-mono text-[10px] text-muted-foreground tabular-nums sm:col-span-1 sm:text-[11px]">
              <span className="font-sans sm:hidden">有效成交额</span>
              <span className="shrink-0 sm:w-14 sm:text-left">¥{formatPrice(channel.revenue)}</span>
              <MiniBar value={channel.revenue} max={channelMax.revenue} color={CHANNEL_COLORS.revenue} className="hidden flex-1 sm:block" />
            </div>
          </div>
        ))}
        <div className="border-t border-black/[0.04] px-3 py-2 text-[10px] leading-relaxed text-muted-foreground dark:border-white/[0.05]">
          <p>
            {channelRows.every((c) => c.opens === 0 && c.orders === 0)
              ? "当前周期还没有外部访客或推广订单；把主链接或价位码链接分享出去后，这里会按链接归因。"
              : "数据按当前周期统计，价位码订单以客户下单时的价位码快照归因。"}
          </p>
          <p className="mt-1">下单金额含待支付 / 关闭 / 退款；有效成交额仅含已付款 / 已交付；自购订单不计入；与订单模块对比请选择相同周期。</p>
        </div>
      </div>
    </section>
  );
}
