"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, Sparkles } from "lucide-react";
import type { PublicProduct } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { CountUp } from "./count-up";

/**
 * 代理店铺顶部「旗舰精品」展示区：由代理在推广中心挑选最多 2 款主推商品。
 * 只在 /r/:code 代理店铺传入 featured 时渲染，主站不传即不显示。
 * 入场动画与价格滚动和「全部商品」玻璃卡保持一致。
 */
export function FeaturedShowcase({ products, entryCode, priceBadge }: { products: PublicProduct[]; entryCode?: string; priceBadge?: string }) {
  if (products.length === 0) return null;

  return (
    <section aria-label="旗舰精品" className="mb-6 sm:mb-8">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-40px" }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="mb-3 flex flex-wrap items-end justify-between gap-3 px-2 sm:mb-4"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.22em] text-muted-foreground/70">
            <Sparkles className="size-3 text-brand" />
            featured
          </div>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
            <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">旗舰精品</h2>
            <p className="text-[11px] text-muted-foreground sm:text-xs">主推精选 · 本店力荐</p>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-foreground/[0.08] bg-background/50 px-2.5 py-1 text-[10px] text-muted-foreground backdrop-blur">
          <span className="size-1.5 rounded-full bg-brand" />
          主推 {products.length} 款
        </span>
      </motion.div>

      <div className={cn("grid gap-3 sm:gap-4", products.length > 1 && "lg:grid-cols-[1.5fr_1fr]")}>
        {products.map((product, index) =>
          index === 0 ? (
            <FeaturedHeroCard key={product.id} product={product} href={`/r/${entryCode}/products/${product.slug}`} priceBadge={priceBadge} />
          ) : (
            <FeaturedCard key={product.id} product={product} index={index} href={`/r/${entryCode}/products/${product.slug}`} priceBadge={priceBadge} />
          ),
        )}
      </div>
    </section>
  );
}

/** 库存状态胶囊：与「全部商品」卡片库存样式保持一致（缺货灰、紧张琥珀、充足绿色） */
function StockPill({ product }: { product: PublicProduct }) {
  const soldOut = product.totalStock !== null && product.totalStock <= 0;
  const label = soldOut ? "暂时缺货" : product.totalStock === null ? "现货可拍" : `仅剩 ${product.totalStock} 份`;
  const tone = soldOut ? "bg-foreground/30" : product.totalStock !== null && product.totalStock <= 5 ? "bg-amber-500" : "bg-emerald-500";
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-foreground/[0.06] bg-foreground/[0.035] px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
      <span className={cn("size-1.5 rounded-full", tone)} />
      {label}
    </span>
  );
}

/**
 * 第一位旗舰精品（主推大位）：无框大图 + 柔光舞台的横版主视觉。
 * 商品图不套方框，直接悬浮在品牌柔光上；多规格只在左栏展示前 2 条并提示剩余数量，不会把布局撑乱。
 */
function FeaturedHeroCard({ product, href, priceBadge }: { product: PublicProduct; href: string; priceBadge?: string }) {
  const shownVariants = product.variants.slice(0, 2);
  const restVariants = product.variants.length - shownVariants.length;

  return (
    <motion.div
      className="flex"
      initial={{ opacity: 0, y: 22, filter: "blur(6px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
    >
      <Link
        href={href}
        aria-label={`查看${product.name}详情`}
        className="glass group relative flex w-full flex-col overflow-hidden rounded-[26px] p-4 transition duration-300 hover:-translate-y-1 hover:shadow-[0_34px_80px_-40px_var(--brand)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 sm:p-6"
      >
        {/* 无框舞台的柔光：品牌色光斑从商品图后方晕开 */}
        <span
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-20 size-[300px] rounded-full bg-brand/[0.16] blur-3xl transition-colors duration-500 group-hover:bg-brand/[0.22] dark:bg-brand/[0.2] dark:group-hover:bg-brand/[0.26]"
        />
        <span aria-hidden className="pointer-events-none absolute -bottom-24 right-8 size-[220px] rounded-full bg-brand-2/[0.14] blur-3xl dark:bg-brand-2/[0.16]" />

        <div className="relative">
          {/* 顶部：主推标签 + 状态 */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-brand to-brand-2 px-2.5 py-1 text-[10px] font-medium text-white shadow-[0_8px_18px_-12px_var(--brand)]">
                <Sparkles className="size-3" />
                旗舰精品 01
              </span>
              {product.badge && <span className="rounded-full border border-foreground/[0.08] bg-foreground/[0.03] px-2 py-0.5 text-[10px] text-muted-foreground">{product.badge}</span>}
              <span className="rounded-full border border-foreground/[0.08] bg-foreground/[0.03] px-2 py-0.5 text-[10px] text-muted-foreground">{product.categoryName}</span>
            </div>
            <StockPill product={product} />
          </div>

          {/* 主体：左文案与规格 / 右无框大图（移动端大图在上） */}
          <div className="mt-3 flex flex-col-reverse gap-3 sm:mt-4 sm:flex-row sm:items-center sm:gap-6">
            <div className="flex min-w-0 flex-1 flex-col">
              <h3 className="text-[22px] font-semibold leading-tight tracking-tight sm:text-[27px]">{product.name}</h3>
              {product.subtitle && <p className="mt-1.5 line-clamp-2 text-[12px] leading-relaxed text-muted-foreground sm:text-[13px]">{product.subtitle}</p>}
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {product.deliveryHint && <span className="rounded-lg border border-foreground/[0.07] bg-foreground/[0.02] px-2 py-1 text-[10px] text-muted-foreground">{product.deliveryHint}</span>}
                <span className="rounded-lg border border-foreground/[0.07] bg-foreground/[0.02] px-2 py-1 text-[10px] text-muted-foreground">{product.variants.length} 种规格</span>
                {product.validityDays > 0 && (
                  <span className="rounded-lg border border-foreground/[0.07] bg-foreground/[0.02] px-2 py-1 text-[10px] text-muted-foreground">质保 {product.validityDays} 天</span>
                )}
              </div>

              {/* 规格速览：最多 2 条，其余只提示数量，保证卡片高度可控 */}
              {shownVariants.length > 0 && (
                <div className="mt-3.5 space-y-1.5">
                  {shownVariants.map((v) => (
                    <div key={v.id} className="flex items-center justify-between gap-3 rounded-xl border border-foreground/[0.06] bg-foreground/[0.02] px-3 py-1.5">
                      <span className="min-w-0 truncate text-[12px] font-medium">{v.name}</span>
                      <span className="shrink-0 font-mono text-[12px] font-semibold tabular-nums">¥{formatPrice(v.priceCents)}</span>
                    </div>
                  ))}
                  {restVariants > 0 && <div className="px-1 text-[10px] text-muted-foreground">另有 {restVariants} 种规格，进详情查看</div>}
                </div>
              )}
            </div>

            {/* 右栏（移动端在上）：无框商品图，直接浮在柔光上 */}
            <div className="relative flex min-h-[150px] shrink-0 items-center justify-center sm:min-h-[190px] sm:w-[42%] sm:max-w-[280px]">
              <span aria-hidden className="pointer-events-none absolute bottom-[12%] left-1/2 h-4 w-[54%] -translate-x-1/2 rounded-[100%] bg-foreground/[0.12] blur-xl dark:bg-black/55" />
              {product.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={product.image}
                  alt=""
                  draggable={false}
                  className="relative max-h-[136px] w-auto max-w-[80%] -rotate-3 object-contain drop-shadow-[0_20px_28px_rgba(0,0,0,0.16)] transition duration-500 ease-out group-hover:rotate-0 group-hover:scale-105 sm:max-h-[200px] sm:max-w-full"
                />
              ) : (
                <span className="relative text-5xl font-semibold text-foreground/20">{product.name.slice(0, 1)}</span>
              )}
            </div>
          </div>

          {/* 底部：分隔线 + 全宽价格与查看详情 */}
          <div className="mt-4 border-t border-foreground/[0.07] pt-4 dark:border-white/[0.08] sm:mt-5">
            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-baseline gap-0.5 text-brand">
                  <span className="text-[14px] font-medium">¥</span>
                  <CountUp value={product.minPriceCents / 100} decimals={2} duration={1100} className="font-mono text-[30px] font-bold leading-none tracking-tight tabular-nums sm:text-[36px]" />
                  {product.variants.length > 1 && <span className="ml-1 text-[10px] text-muted-foreground">起 / 份</span>}
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[10px] text-muted-foreground">
                  {product.compareAtPriceCents > product.minPriceCents && <span className="line-through">原价 ¥{formatPrice(product.compareAtPriceCents)}</span>}
                  {priceBadge && <span className="rounded-full bg-brand/10 px-1.5 py-0.5 font-medium text-brand">{priceBadge}</span>}
                </div>
              </div>
              <span className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-foreground px-5 text-[12px] font-medium text-background transition-all duration-300 group-hover:gap-2.5 group-hover:opacity-90">
                查看详情
                <ArrowRight className="size-3.5" />
              </span>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

function FeaturedCard({ product, index, href, priceBadge }: { product: PublicProduct; index: number; href: string; priceBadge?: string }) {
  const shownVariants = product.variants.slice(0, 2);
  const restVariants = product.variants.length - shownVariants.length;

  return (
    <motion.div
      className="flex"
      initial={{ opacity: 0, y: 22, filter: "blur(6px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.6, delay: index * 0.08, ease: [0.22, 1, 0.36, 1] }}
    >
      <Link
        href={href}
        aria-label={`查看${product.name}详情`}
        className="glass group relative flex w-full flex-col overflow-hidden rounded-[24px] p-4 transition duration-300 hover:-translate-y-1 hover:shadow-[0_30px_70px_-38px_var(--brand)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 sm:p-5"
      >
        {/* 顶部：主推标签 + 状态 */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-brand to-brand-2 px-2.5 py-1 text-[10px] font-medium text-white shadow-[0_8px_18px_-12px_var(--brand)]">
              <Sparkles className="size-3" />
              旗舰精品 {String(index + 1).padStart(2, "0")}
            </span>
            {product.badge && <span className="rounded-full border border-foreground/[0.08] bg-foreground/[0.03] px-2 py-0.5 text-[10px] text-muted-foreground">{product.badge}</span>}
            <span className="rounded-full border border-foreground/[0.08] bg-foreground/[0.03] px-2 py-0.5 text-[10px] text-muted-foreground">{product.categoryName}</span>
          </div>
          <StockPill product={product} />
        </div>

        {/* 主体：名称/卖点 + 商品图 */}
        <div className="mt-4 flex items-start gap-3 sm:gap-4">
          <div className="min-w-0 flex-1">
            <h3 className="text-[19px] font-semibold leading-tight tracking-tight sm:text-[23px]">{product.name}</h3>
            {product.subtitle && <p className="mt-1.5 line-clamp-2 text-[12px] leading-relaxed text-muted-foreground sm:text-[13px]">{product.subtitle}</p>}
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {product.deliveryHint && <span className="rounded-lg border border-foreground/[0.07] bg-foreground/[0.02] px-2 py-1 text-[10px] text-muted-foreground">{product.deliveryHint}</span>}
              <span className="rounded-lg border border-foreground/[0.07] bg-foreground/[0.02] px-2 py-1 text-[10px] text-muted-foreground">{product.variants.length} 种规格</span>
              {product.validityDays > 0 && (
                <span className="rounded-lg border border-foreground/[0.07] bg-foreground/[0.02] px-2 py-1 text-[10px] text-muted-foreground">质保 {product.validityDays} 天</span>
              )}
            </div>
          </div>
          <div className="relative grid size-[88px] shrink-0 place-items-center overflow-hidden rounded-2xl bg-gradient-to-br from-brand/[0.12] via-background/60 to-brand-2/[0.14] ring-1 ring-inset ring-black/[0.04] dark:ring-white/[0.06] sm:size-[120px]">
            <span className="pointer-events-none absolute -right-5 -top-5 size-20 rounded-full bg-brand/25 blur-2xl" />
            <span className="pointer-events-none absolute -bottom-6 -left-4 size-16 rounded-full bg-brand-2/20 blur-2xl" />
            {product.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={product.image}
                alt=""
                draggable={false}
                className="relative size-14 object-contain drop-shadow-[0_10px_18px_rgba(0,0,0,0.18)] transition duration-500 ease-out group-hover:scale-110 sm:size-20"
              />
            ) : (
              <span className="relative text-3xl font-semibold text-foreground/25">{product.name.slice(0, 1)}</span>
            )}
          </div>
        </div>

        {/* 规格与价格速览 */}
        {shownVariants.length > 0 && (
          <div className="mt-4 space-y-1.5">
            {shownVariants.map((v) => (
              <div key={v.id} className="flex items-center justify-between gap-3 rounded-xl border border-foreground/[0.06] bg-foreground/[0.02] px-3 py-2">
                <span className="min-w-0 truncate text-[12px] font-medium">{v.name}</span>
                <span className="shrink-0 font-mono text-[12px] font-semibold tabular-nums">¥{formatPrice(v.priceCents)}</span>
              </div>
            ))}
            {restVariants > 0 && <div className="px-1 text-[10px] text-muted-foreground">另有 {restVariants} 种规格，进详情查看</div>}
          </div>
        )}

        {/* 底部：价格 + 查看详情 */}
        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <div className="min-w-0">
            <div className="flex items-baseline gap-0.5 text-brand">
              <span className="text-[13px] font-medium">¥</span>
              <CountUp
                value={product.minPriceCents / 100}
                decimals={2}
                duration={1100}
                delay={index * 110}
                className="font-mono text-[26px] font-bold leading-none tracking-tight tabular-nums sm:text-[30px]"
              />
              {product.variants.length > 1 && <span className="ml-1 text-[10px] text-muted-foreground">起 / 份</span>}
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[10px] text-muted-foreground">
              {product.compareAtPriceCents > product.minPriceCents && <span className="line-through">原价 ¥{formatPrice(product.compareAtPriceCents)}</span>}
              {priceBadge && <span className="rounded-full bg-brand/10 px-1.5 py-0.5 font-medium text-brand">{priceBadge}</span>}
            </div>
          </div>
          <span className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-foreground px-4 text-[12px] font-medium text-background transition-all duration-300 group-hover:gap-2.5 group-hover:opacity-90">
            查看详情
            <ArrowRight className="size-3.5" />
          </span>
        </div>
      </Link>
    </motion.div>
  );
}
