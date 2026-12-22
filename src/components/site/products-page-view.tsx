import type { PublicProduct } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import type { ShopLayoutId } from "@/lib/shop-themes";
import { getDictionary } from "@/i18n";
import { FeaturedShowcase } from "./featured-showcase";
import { ProductGrid } from "./product-grid";

/**
 * 「全部商品」页主体：/products（公开）与 /r/:code（代理店铺）共用。
 * 只有价格口径、商品详情链接和顶部提示不同，布局完全一致。
 */
export function ProductsPageView({
  products,
  featured = [],
  entryCode,
  priceNote,
  priceCodeName,
  priceBadge,
  layout = "horizontal",
}: {
  products: PublicProduct[];
  /** 代理店铺「旗舰精品」：只有代理店铺会传，主站不传则不渲染该区域 */
  featured?: PublicProduct[];
  /** 代理入口码：有值时商品详情走 /r/:code/products/:slug，保持专属价 */
  entryCode?: string;
  /** 代理价提示文案（公开页不传） */
  priceNote?: string;
  /** 当前价位码名称（可选） */
  priceCodeName?: string;
  /** 商品卡价格标签：代理登录「代理价」、分享链接「专属优惠价」、主站访客不传 */
  priceBadge?: string;
  /** 代理店铺商品排列方式（主站不传，固定竖排） */
  layout?: ShopLayoutId;
}) {
  const t = getDictionary();
  const inStock = products.length > 0;

  return (
    <div className={cn("mx-auto max-w-6xl px-4 pt-5 sm:px-6 sm:pt-8", entryCode ? "pb-5 sm:pb-6" : "pb-12 sm:pb-16")}>
      {entryCode && featured.length > 0 && <FeaturedShowcase products={featured} entryCode={entryCode} priceBadge={priceBadge} />}

      <div className="mb-5 flex flex-wrap items-end justify-between gap-3 px-2 sm:mb-6">
        <div className="min-w-0">
          <div className="text-[10px] uppercase tracking-[0.22em] text-muted-foreground/70">catalog</div>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight sm:text-3xl">{t.catalog.title}</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">{t.catalog.desc}</p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-2 rounded-full border border-foreground/[0.08] bg-background/50 px-3 py-1.5 text-xs text-muted-foreground backdrop-blur">
          <span className="relative flex size-1.5">
            {inStock && <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500 opacity-60" />}
            <span className={inStock ? "relative inline-flex size-1.5 rounded-full bg-emerald-500" : "relative inline-flex size-1.5 rounded-full bg-foreground/25"} />
          </span>
          {inStock ? `${products.length} 件在售` : "暂无在售"}
        </span>
      </div>

      {priceNote && (
        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-brand/15 bg-brand/[0.05] px-4 py-2.5 text-xs text-brand">
          <span className="size-1.5 shrink-0 rounded-full bg-brand" />
          <span className="min-w-0">{priceNote}</span>
          {priceCodeName && <span className="rounded-full bg-brand/10 px-2 py-0.5 font-mono text-[11px]">价位码 {priceCodeName}</span>}
        </div>
      )}

      {inStock ? <ProductGrid products={products} entryCode={entryCode} priceBadge={priceBadge} layout={layout} /> : <div className="glass rounded-3xl py-20 text-center text-sm text-muted-foreground">暂无在售商品</div>}
    </div>
  );
}
