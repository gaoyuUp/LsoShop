import { AlertTriangle, PackageCheck, ScrollText, ShieldCheck, Truck, WalletCards } from "lucide-react";
import type { PublicProduct } from "@/lib/catalog";
import { getDictionary } from "@/i18n";
import { cn } from "@/lib/utils";
import { CheckoutPanel } from "./checkout-panel";
import { CollapseSection } from "./collapse-section";
import { DetailFrame } from "./detail-frame";
import { ProductArt } from "./product-art";
import { RichText } from "./rich-text";

/**
 * 商品详情主体（主站 / 代理店铺共用）：居中卡片 + 左侧说明、右侧下单。
 * - overlay=true 时由拦截路由渲染在列表之上（弹窗感），返回走 history.back() 不刷新列表
 * - overlay=false 时是直接访问的完整页面，同一套视觉
 * 桌面端卡片固定在一屏内，说明区 / 下单区各自内部滚动，页面本身不滚。
 */
export function ProductDetailView({
  product,
  homeHref = "/products",
  priceBadge,
  couponCode,
  couponLabel,
  orderRef,
  hideCoupon = false,
  overlay = false,
}: {
  product: PublicProduct;
  homeHref?: string;
  priceBadge?: string;
  couponCode?: string;
  couponLabel?: string;
  orderRef?: string;
  hideCoupon?: boolean;
  overlay?: boolean;
}) {
  const t = getDictionary();
  const stock = product.totalStock;
  const soldOut = stock !== null && stock <= 0;
  const autoDelivery = product.variants.some((v) => v.deliveryMode === "auto");

  return (
    <DetailFrame overlay={overlay} homeHref={homeHref} backLabel={t.nav.products}>
      <div className="flex min-h-0 flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_352px] lg:grid-rows-[minmax(0,1fr)]">
        {/* 左栏：商品信息 + 购买前注意 + 购买须知 */}
        <div className="flex min-h-0 min-w-0 flex-col">
          <div className="flex items-start justify-between gap-5 pb-3.5 pl-5 pr-14 pt-4 sm:px-7 sm:pb-4 sm:pt-5">
            <div className="min-w-0 flex-1">
              <h1 className="text-[26px] font-semibold leading-tight tracking-tight sm:text-3xl lg:text-[34px]">{product.name}</h1>
              <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12px] text-muted-foreground">
                <span className="rounded-full border border-brand/15 bg-brand/[0.07] px-2.5 py-1 text-[11px] font-medium text-brand">{product.categoryName}</span>
                {product.subtitle && <span className="min-w-0 truncate">{product.subtitle}</span>}
                <span className="inline-flex items-center gap-1.5">
                  <span className={cn("size-1.5 rounded-full", soldOut ? "bg-rose-500" : "bg-emerald-500")} />
                  {soldOut ? t.product.soldOut : stock === null ? t.product.manual : t.product.stock(stock)}
                </span>
              </div>
            </div>
            <div className="hidden shrink-0 sm:block">
              <div className="relative h-[118px] w-[196px] overflow-hidden rounded-2xl border border-foreground/[0.07] bg-foreground/[0.02]">
                <ProductArt image={product.image} name={product.name} size="lg" className="h-full w-full" />
                {product.badge && (
                  <span className="absolute left-2.5 top-2.5 rounded-full border border-foreground/[0.06] bg-background/70 px-2 py-0.5 text-[10px] font-medium backdrop-blur-md">
                    {product.badge}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="mx-5 h-px shrink-0 bg-gradient-to-r from-foreground/10 via-foreground/[0.06] to-transparent sm:mx-7" />

          <div className="thin-scroll min-h-0 flex-1 px-5 py-3.5 sm:px-7 lg:overflow-y-auto">
            {product.description && <RichText text={product.description} className="text-[13px] leading-relaxed text-muted-foreground" />}

            {product.warnings.length > 0 && (
              <CollapseSection
                className={cn(product.description && "mt-4")}
                header={
                  <>
                    <span className="grid size-5 place-items-center rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-400">
                      <AlertTriangle className="size-3" />
                    </span>
                    <span className="text-[12px] font-semibold text-amber-700 dark:text-amber-300">{t.product.warningsTitle}</span>
                    <span className="rounded-full bg-amber-500/12 px-1.5 py-0.5 font-mono text-[10px] font-medium text-amber-700/80 dark:text-amber-300/80">
                      {product.warnings.length}
                    </span>
                  </>
                }
              >
                <ul className="mt-2 space-y-1.5">
                  {product.warnings.map((warning, index) => (
                    <li key={index} className="flex gap-2.5 text-[12.5px] leading-snug text-foreground/85">
                      <span className="mt-[0.32em] grid size-[17px] shrink-0 place-items-center rounded-full bg-amber-500/12 text-amber-600 dark:text-amber-400">
                        <AlertTriangle className="size-2.5" />
                      </span>
                      <RichText text={warning} className="min-w-0 flex-1 space-y-1" />
                    </li>
                  ))}
                </ul>
              </CollapseSection>
            )}

            {product.notes.length > 0 && (
              <CollapseSection
                className={cn((product.description || product.warnings.length > 0) && "mt-4")}
                header={
                  <>
                    <span className="grid size-5 place-items-center rounded-md bg-foreground/[0.06] text-muted-foreground">
                      <ScrollText className="size-3" />
                    </span>
                    <span className="text-[12px] font-semibold">{t.product.notesTitle}</span>
                    <span className="rounded-full bg-foreground/[0.05] px-1.5 py-0.5 font-mono text-[10px] font-medium text-muted-foreground">
                      {product.notes.length}
                    </span>
                  </>
                }
              >
                <ol className="mt-2 space-y-1.5 xl:grid xl:grid-cols-2 xl:gap-2 xl:space-y-0">
                  {product.notes.map((note, index) => (
                    <li key={index} className="flex gap-2.5 rounded-xl border border-foreground/[0.06] bg-foreground/[0.02] px-3 py-1.5">
                      <span
                        className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full font-mono text-[10px] font-semibold text-white shadow-sm"
                        style={{ background: "linear-gradient(135deg, var(--brand), var(--brand-2))" }}
                      >
                        {index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-[13px] font-medium leading-snug">{note.title}</div>
                        <RichText text={note.body} className="mt-0.5 space-y-0.5 text-[12px] leading-snug text-muted-foreground" />
                      </div>
                    </li>
                  ))}
                </ol>
              </CollapseSection>
            )}

            {product.deliveryHint && (
              <div className="mt-3.5 flex items-start gap-2.5 rounded-xl border border-foreground/[0.06] bg-foreground/[0.02] px-3.5 py-2.5">
                <Truck className="mt-0.5 size-3.5 shrink-0 text-brand" />
                <div className="min-w-0">
                  <div className="text-[12px] font-medium">{t.product.delivery}</div>
                  <p className="mt-0.5 text-[12px] leading-relaxed text-muted-foreground">{product.deliveryHint}</p>
                </div>
              </div>
            )}
          </div>

          {/* 底部流程条（桌面） */}
          <div className="hidden shrink-0 items-center gap-3 border-t border-foreground/[0.06] px-7 py-2.5 text-[12px] text-muted-foreground sm:flex">
            <FlowStep icon={<WalletCards className="size-3.5" />} label="支付宝付款" />
            <FlowLine />
            <FlowStep icon={<PackageCheck className="size-3.5" />} label={autoDelivery ? "自动发货" : "人工发货"} />
            <FlowLine />
            <FlowStep icon={<ShieldCheck className="size-3.5" />} label="随时查单 · 邮件留底" />
          </div>
        </div>

        {/* 右栏：价格 + 下单（移动端拆平：价格区/表单/底部支付条 依次排入整张卡片，支付条贴底） */}
        <div className="contents lg:flex lg:min-h-0 lg:flex-col lg:border-l lg:border-foreground/[0.07] lg:bg-foreground/[0.018]">
          {product.variants.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-muted-foreground max-lg:border-t max-lg:border-foreground/[0.07]">{t.product.soldOut}</p>
          ) : (
            <CheckoutPanel
              product={product}
              priceBadge={priceBadge}
              initialCouponCode={couponCode}
              initialCouponLabel={couponLabel}
              orderRef={orderRef}
              hideCoupon={hideCoupon}
            />
          )}
        </div>
      </div>
    </DetailFrame>
  );
}

function FlowStep({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5">
      <span className="grid size-6 place-items-center rounded-lg bg-foreground/[0.05] text-foreground/70">{icon}</span>
      {label}
    </span>
  );
}

function FlowLine() {
  return <span className="h-px min-w-4 flex-1 bg-gradient-to-r from-foreground/15 via-foreground/10 to-foreground/15" />;
}
