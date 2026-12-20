"use client";

import { useState } from "react";
import Link from "next/link";
import { Radar } from "lucide-react";
import type { RadarAuthorMini } from "@/lib/radar-shared";
import { withAgentRef } from "@/lib/agent-ref";
import { cn } from "@/lib/utils";
import { VENDOR_LOGO_SLUGS, VendorLogo } from "./vendor-logos";

export type OrbitItem = {
  slug: string;
  name: string;
  color: string;
  count: number;
  /** 该产品线最多 3 位不同作者（服务端已去重） */
  authors: RadarAuthorMini[];
};

/**
 * 雷达图：模型 logo 绕中心排一圈，每个节点带条数，点击跳到对应分类。
 * 默认中心是雷达图标；悬停/选中某个分类后，中心换成该分类最多 3 位不同作者的头像 + 分类名。
 */
export function VendorOrbit({ items, selectedSlug = "", refCode = "" }: { items: OrbitItem[]; selectedSlug?: string; refCode?: string }) {
  const [hoverSlug, setHoverSlug] = useState("");
  // 只取有官方 logo 的模型，保证图上六个都是真 logo
  const nodes = items.filter((item) => (VENDOR_LOGO_SLUGS as readonly string[]).includes(item.slug)).slice(0, 6);
  const step = nodes.length > 0 ? 360 / nodes.length : 360;

  const activeSlug = hoverSlug || selectedSlug;
  const active = nodes.find((n) => n.slug === activeSlug) ?? null;
  const authors = active?.authors.slice(0, 3) ?? [];
  const showAuthors = authors.length > 0;

  return (
    <div className="relative aspect-square w-[156px] shrink-0 select-none" role="navigation" aria-label="产品线雷达图">
      {/* 同心圆 + 刻度 */}
      <div className="absolute inset-[6%] rounded-full border border-dashed border-foreground/[0.10]" />
      <div className="absolute inset-[22%] rounded-full border border-foreground/[0.08]" />
      <div className="absolute inset-[40%] rounded-full border border-foreground/[0.06]" />

      {/* 扫光 */}
      <div
        className="absolute inset-0 rounded-full opacity-[0.16] transition-opacity duration-500 group-hover/hero:opacity-[0.26] motion-safe:animate-[spin_12s_linear_infinite]"
        style={{
          background: "conic-gradient(from 0deg, transparent 0deg, transparent 300deg, var(--brand) 360deg)",
          maskImage: "radial-gradient(circle, #000 60%, transparent 72%)",
          WebkitMaskImage: "radial-gradient(circle, #000 60%, transparent 72%)",
        }}
      />

      {/* 中心：默认雷达图标；选中/悬停分类时展示最多 3 位不同作者头像 + 分类名 */}
      {active && showAuthors ? (
        <div className="pointer-events-none absolute left-1/2 top-1/2 z-[2] flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1.5">
          <div className="flex items-center -space-x-2" title={authors.map((a) => a.name).join(" / ")}>
            {authors.map((a, i) => (
              <span
                key={a.id}
                className={cn(
                  "relative grid size-7 place-items-center overflow-hidden rounded-full border-2 border-background bg-foreground/[0.08] text-[10px] font-semibold text-foreground/75 shadow-sm",
                  i === 0 && "z-[3]",
                  i === 1 && "z-[2]",
                  i === 2 && "z-[1]",
                )}
              >
                {a.avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={a.avatar} alt={a.name} loading="lazy" className="size-full object-cover" />
                ) : (
                  <span>{a.name.slice(0, 1).toUpperCase()}</span>
                )}
              </span>
            ))}
          </div>
          <span className="whitespace-nowrap rounded-full border border-foreground/10 bg-background/95 px-2 py-0.5 text-[9px] font-medium leading-none text-foreground/85 shadow-sm backdrop-blur">
            {active.name}
          </span>
        </div>
      ) : (
        <div className="absolute left-1/2 top-1/2 grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-foreground/10 bg-background/85 shadow-[0_6px_18px_-10px_rgba(0,0,0,0.5)] backdrop-blur">
          <Radar className="size-4 text-brand" />
        </div>
      )}

      {/* 节点：点击跳到对应产品线分类 */}
      {nodes.map((item, index) => {
        const angle = (index * step - 90) * (Math.PI / 180);
        const left = 50 + Math.cos(angle) * 41;
        const top = 50 + Math.sin(angle) * 41;
        const selected = item.slug === selectedSlug;
        return (
          <Link
            key={item.slug}
            href={withAgentRef(`/radar?v=${item.slug}`, refCode)}
            onMouseEnter={() => setHoverSlug(item.slug)}
            onMouseLeave={() => setHoverSlug("")}
            onFocus={() => setHoverSlug(item.slug)}
            onBlur={() => setHoverSlug("")}
            aria-label={`${item.name} · ${item.count} 条动态`}
            aria-current={selected ? "page" : undefined}
            title={`${item.name} · ${item.count}`}
            style={{ left: `${left}%`, top: `${top}%` }}
            className={cn(
              "group/node absolute grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full",
              "border border-foreground/[0.12] bg-background/90 shadow-[0_4px_14px_-8px_rgba(0,0,0,0.5)]",
              "transition-[transform,border-color,box-shadow] duration-300",
              "hover:z-10 hover:scale-110 hover:border-brand/55 hover:shadow-[0_0_0_4px_color-mix(in_oklab,var(--brand)_16%,transparent),0_8px_20px_-10px_rgba(0,0,0,0.6)]",
              "focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/60",
              selected && "z-10 scale-105 border-brand/70 shadow-[0_0_0_4px_color-mix(in_oklab,var(--brand)_20%,transparent),0_8px_20px_-10px_rgba(0,0,0,0.6)]",
            )}
          >
            <VendorLogo slug={item.slug} className="size-4 shrink-0 text-foreground/90" />
            {item.count > 0 && (
              <span className="absolute -right-1 -top-1 grid min-w-3.5 place-items-center rounded-full bg-foreground px-0.5 font-mono text-[9px] font-semibold leading-3.5 tabular-nums text-background ring-2 ring-background">
                {item.count}
              </span>
            )}
            <span className="pointer-events-none absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md border border-foreground/10 bg-background/95 px-1.5 py-0.5 text-[9px] font-medium text-foreground/85 opacity-0 shadow-sm backdrop-blur transition-opacity duration-200 group-hover/node:opacity-100">
              {item.name}
            </span>
          </Link>
        );
      })}
    </div>
  );
}
