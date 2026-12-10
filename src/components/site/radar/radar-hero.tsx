import { Radar } from "lucide-react";
import { VENDOR_LOGO_SLUGS, VendorLogo } from "./vendor-logos";
import { cn } from "@/lib/utils";

/**
 * 雷达图：六个模型 logo 绕中心排一圈，每个节点带条数。
 * 纯 CSS/SVG，不引图表库；悬停会放大、亮边框并浮出「名称 · 条数」。
 */
export function VendorOrbit({ items }: { items: { slug: string; name: string; color: string; count: number }[] }) {
  // 只取有官方 logo 的模型，保证图上六个都是真 logo
  const nodes = items.filter((item) => (VENDOR_LOGO_SLUGS as readonly string[]).includes(item.slug)).slice(0, 6);
  const step = nodes.length > 0 ? 360 / nodes.length : 360;

  return (
    <div className="relative aspect-square w-[132px] shrink-0 select-none sm:w-[144px]" aria-hidden>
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

      {/* 中心 */}
      <div className="absolute left-1/2 top-1/2 grid size-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-foreground/10 bg-background/85 shadow-[0_6px_18px_-10px_rgba(0,0,0,0.5)] backdrop-blur">
        <Radar className="size-4 text-brand" />
      </div>

      {/* 节点 */}
      {nodes.map((item, index) => {
        const angle = (index * step - 90) * (Math.PI / 180);
        const left = 50 + Math.cos(angle) * 41;
        const top = 50 + Math.sin(angle) * 41;
        return (
          <span
            key={item.slug}
            title={`${item.name} · ${item.count}`}
            style={{ left: `${left}%`, top: `${top}%` }}
            className={cn(
              "group/node absolute grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full",
              "border border-foreground/[0.12] bg-background/90 shadow-[0_4px_14px_-8px_rgba(0,0,0,0.5)]",
              "transition-[transform,border-color,box-shadow] duration-300",
              "hover:z-10 hover:scale-110 hover:border-brand/55 hover:shadow-[0_0_0_4px_color-mix(in_oklab,var(--brand)_16%,transparent),0_8px_20px_-10px_rgba(0,0,0,0.6)]",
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
          </span>
        );
      })}
    </div>
  );
}

/**
 * 雷达页顶部的信息卡：小标题 + 大标题（前半段渐变高亮）+ 行内统计 + 描述 + 右侧插画/计时。
 * 背景是细网格 + 两团光晕（会跟着鼠标走），和参考站的观感一致但用我们自己的品牌色。
 */
export function RadarHero({
  eyebrow,
  accent,
  title,
  stats,
  desc,
  footer,
  right,
  className,
}: {
  eyebrow: React.ReactNode;
  accent?: string;
  title: string;
  stats?: React.ReactNode;
  desc: string;
  /** 卡片左栏底部的附加内容（如最新一次公告） */
  footer?: React.ReactNode;
  right?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      {/* 网格与光晕由外层 HeroGlow 提供 */}
      <div className="pointer-events-none absolute inset-0 -z-10 opacity-[0.5]">
        <div
          className="size-full"
          style={{
            backgroundImage:
              "linear-gradient(color-mix(in oklab, var(--foreground) 5%, transparent) 1px, transparent 1px), linear-gradient(90deg, color-mix(in oklab, var(--foreground) 5%, transparent) 1px, transparent 1px)",
            backgroundSize: "28px 28px",
            maskImage: "radial-gradient(74% 95% at 78% 45%, #000 0%, transparent 78%)",
            WebkitMaskImage: "radial-gradient(74% 95% at 78% 45%, #000 0%, transparent 78%)",
          }}
        />
      </div>
      <div aria-hidden className="pointer-events-none absolute -right-20 -top-24 -z-10 size-[380px] rounded-full bg-brand/[0.14] blur-[80px]" />
      <div aria-hidden className="pointer-events-none absolute -bottom-28 left-1/4 -z-10 size-[320px] rounded-full bg-brand-2/[0.10] blur-[80px]" />

      <div className="relative flex flex-col gap-5 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:px-7">
        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-muted-foreground">{eyebrow}</div>
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
            <h1 className="text-[clamp(1.75rem,1.45rem+1.1vw,2.25rem)] font-semibold leading-[1.08] tracking-[-0.04em]">
              {accent && (
                <span className="bg-gradient-to-br from-brand to-brand/65 bg-clip-text text-transparent">{accent}</span>
              )}
              {accent ? " " : ""}
              {title}
            </h1>
            {stats && (
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px] tabular-nums text-muted-foreground">
                {stats}
              </div>
            )}
          </div>
          <p className="max-w-xl text-[12.5px] leading-relaxed text-muted-foreground">{desc}</p>
          {footer && <div className="max-w-xl pt-1">{footer}</div>}
        </div>
        {right && <div className="shrink-0 sm:border-l sm:border-foreground/[0.07] sm:pl-6">{right}</div>}
      </div>
    </div>
  );
}
