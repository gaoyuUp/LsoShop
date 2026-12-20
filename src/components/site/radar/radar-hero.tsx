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
