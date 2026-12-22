"use client";
import { useRef } from "react";
import { motion } from "motion/react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { PublicProduct } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { useT } from "@/i18n/provider";
import { cn } from "@/lib/utils";
import { CountUp } from "./count-up";
import "./glass-product-card.css";

/**
 * 代理店铺商品卡：3D 玻璃形态（仅 /r/:code 店铺使用，主站仍用 FolderProductCard）。
 * - 悬浮：指针跟随倾斜 + 玻璃高光，图区/文案/标签分层浮起
 * - 刷新：价格从 0 滚动到实际值，卡片错峰淡入
 * - layout：vertical = 上图下文（默认，竖排卡片）；horizontal = 图左文右（横排卡片）
 * 颜色全部走店铺主题令牌（--glass / --brand / --shadow-card），白天黑夜自动切换。
 */
export function GlassProductCard({
  product,
  href,
  index = 0,
  badge = "专属优惠价",
  layout = "vertical",
}: {
  product: PublicProduct;
  href: string;
  index?: number;
  badge?: string;
  layout?: "vertical" | "horizontal";
}) {
  const t = useT();
  const cardRef = useRef<HTMLAnchorElement>(null);
  const stock = product.totalStock;
  const soldOut = stock !== null && stock <= 0;
  const horizontal = layout === "horizontal";

  function handleMove(event: React.PointerEvent<HTMLAnchorElement>) {
    if (event.pointerType === "touch") return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    el.style.setProperty("--px", (px * 2 - 1).toFixed(3));
    el.style.setProperty("--py", (py * 2 - 1).toFixed(3));
    el.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
  }

  function handleLeave() {
    const el = cardRef.current;
    if (!el) return;
    el.style.setProperty("--px", "0");
    el.style.setProperty("--py", "0");
  }

  return (
    <motion.div
      className="[perspective:1100px]"
      initial={{ opacity: 0, y: 22, filter: "blur(6px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.6, delay: index * 0.08, ease: [0.22, 1, 0.36, 1] }}
    >
      <Link
        ref={cardRef}
        href={href}
        aria-label={`查看${product.name}详情`}
        onPointerMove={handleMove}
        onPointerLeave={handleLeave}
        className={cn("gpc-card group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60", horizontal && "gpc-card--row")}
      >
        <span className="gpc-bg" aria-hidden />
        <span className="gpc-glare" aria-hidden />

        {/* 商品图区 */}
        <div className={cn("gpc-media relative overflow-hidden", horizontal && "gpc-media--row")}>
          <div className={cn("relative z-10 grid place-items-center", horizontal ? "size-full p-1.5" : "aspect-[16/10]")}>
            {product.image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={product.image}
                alt=""
                draggable={false}
                className={cn(
                  "object-contain opacity-95 transition duration-500 ease-out group-hover:scale-110",
                  horizontal ? "size-11 sm:size-12" : "size-14 sm:size-16 lg:size-[72px]",
                )}
              />
            ) : (
              <span className={cn("font-semibold text-foreground/25", horizontal ? "text-lg" : "text-2xl")}>{product.name.slice(0, 1)}</span>
            )}
          </div>
          {product.badge && (
            <span className="gpc-chip absolute left-2 top-2 rounded-full bg-background/70 px-2 py-0.5 text-[10px] font-medium text-foreground/80 backdrop-blur">
              {product.badge}
            </span>
          )}
          {soldOut && (
            <span className="gpc-chip absolute right-2 top-2 rounded-full bg-background/75 px-2 py-0.5 text-[10px] font-medium text-muted-foreground backdrop-blur">
              {t.product.soldOut}
            </span>
          )}
          {!horizontal && (
            <span className="pointer-events-none absolute bottom-2 right-2 grid size-7 translate-y-1 place-items-center rounded-full bg-background/70 text-foreground opacity-0 shadow-sm backdrop-blur transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
              <ArrowUpRight className="size-3.5" />
            </span>
          )}
        </div>

        {/* 文案区：横排卡片整体字号比竖排略大一点，信息更清楚 */}
        <div className={cn("gpc-body flex flex-1 flex-col", horizontal ? "min-w-0 px-3 py-2.5" : "px-3.5 pb-3 pt-3")}>
          <div
            className={cn(
              "flex items-center justify-between gap-2 uppercase tracking-[0.18em] text-muted-foreground/75",
              horizontal ? "text-[11px]" : "text-[10px]",
            )}
          >
            <span className="truncate">{product.categoryName}</span>
            {stock !== null && !soldOut && (
              <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-foreground/[0.06] bg-foreground/[0.035] px-1.5 py-0.5 text-[10px] font-medium normal-case tracking-normal text-muted-foreground">
                <span className={cn("size-1.5 rounded-full", stock <= 5 ? "bg-amber-500" : "bg-emerald-500")} />
                {t.product.stock(stock)}
              </span>
            )}
          </div>
          <div className={cn("truncate font-semibold tracking-tight", horizontal ? "mt-0.5 text-[15px]" : "mt-1 text-[14px]")}>{product.name}</div>
          <div className={cn("line-clamp-1 text-muted-foreground", horizontal ? "mt-0.5 text-[12px]" : "mt-0.5 text-[11px]")}>
            {product.subtitle || product.deliveryHint}
          </div>

          <div className={cn("mt-auto flex items-end justify-between gap-2", horizontal ? "pt-2" : "pt-4")}>
            <div className="min-w-0">
              <div className="flex items-baseline gap-0.5 text-brand">
                <span className={cn("font-medium", horizontal ? "text-[12px]" : "text-[11px]")}>¥</span>
                <CountUp
                  value={product.minPriceCents / 100}
                  decimals={2}
                  duration={1100}
                  delay={index * 110}
                  className={cn("font-mono font-semibold tracking-tight tabular-nums", horizontal ? "text-[18px]" : "text-[17px]")}
                />
                {product.variants.length > 1 && (
                  <span className={cn("ml-0.5 font-normal text-muted-foreground", horizontal ? "text-[11px]" : "text-[10px]")}>{t.product.from}</span>
                )}
              </div>
              {product.compareAtPriceCents > product.minPriceCents && (
                <div className={cn("font-medium text-muted-foreground/85 line-through", horizontal ? "text-[12px]" : "text-[11px]")}>
                  ¥{formatPrice(product.compareAtPriceCents)}
                </div>
              )}
            </div>
            <span className={cn("gpc-chip gpc-tag shrink-0 rounded-full font-medium", horizontal ? "px-2 py-1 text-[11px]" : "px-2.5 py-1 text-[10px]")}>{badge}</span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
