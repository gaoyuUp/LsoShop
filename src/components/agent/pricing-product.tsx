"use client";
import { motion } from "motion/react";
import { ChevronDown, Sparkles } from "lucide-react";
import { saveAgentPricingAction } from "@/lib/actions/agent";
import { useState, type CSSProperties } from "react";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

export type PricingVariantView = {
  id: number;
  name: string;
  originalPriceCents: number;
  /** 拿货价（代理成本价），也是代理可设最低价 */
  costCents: number;
  priceCents: number;
  minCents: number;
  maxCents: number;
  isDefault: boolean;
};

export type PricingProductView = {
  id: number;
  name: string;
  categoryName: string;
  image: string;
  variants: PricingVariantView[];
};

function PriceRow({
  variant,
  commissionRate,
  accent,
  batch,
  onPriceChange,
}: {
  variant: PricingVariantView;
  commissionRate: number;
  accent: string;
  batch?: { pct: number; nonce: number } | null;
  onPriceChange?: (variantId: number, cents: number) => void;
}) {
  const [raw, setRaw] = useState((variant.priceCents / 100).toFixed(2));
  const [sliderValue, setSliderValue] = useState(variant.priceCents);

  // 一键设价：batch 变化时按区间比例同步到该规格（渲染期同步，不额外跑 effect）
  const [prevBatch, setPrevBatch] = useState(batch);
  if (batch !== prevBatch) {
    setPrevBatch(batch);
    if (batch && variant.maxCents > variant.minCents) {
      const cents = Math.round(variant.minCents + ((variant.maxCents - variant.minCents) * batch.pct) / 100);
      setSliderValue(cents);
      setRaw((cents / 100).toFixed(2));
    }
  }

  const parsed = Math.round(Number(raw) * 100);
  const current = Number.isFinite(parsed) ? Math.max(variant.minCents, Math.min(variant.maxCents, parsed)) : variant.priceCents;
  const commission = Math.max(0, Math.round(((current - variant.costCents) * commissionRate) / 100));
  const hasRange = variant.maxCents > variant.minCents;
  const pct = hasRange ? Math.max(0, Math.min(100, ((sliderValue - variant.minCents) / (variant.maxCents - variant.minCents)) * 100)) : 100;
  const discount = variant.originalPriceCents > current ? Math.round(((variant.originalPriceCents - current) / variant.originalPriceCents) * 100) : 0;
  const softAccent = `color-mix(in srgb, ${accent} 52%, transparent)`;
  const sliderStyle = {
    accentColor: accent,
    background: `linear-gradient(to right, ${softAccent} 0%, ${softAccent} ${pct}%, rgba(120,120,135,0.16) ${pct}%, rgba(120,120,135,0.16) 100%)`,
    "--slider-accent": accent,
  } as CSSProperties;

  function onNumber(value: string) {
    setRaw(value);
    const cents = Math.round(Number(value) * 100);
    if (Number.isFinite(cents)) {
      const next = Math.max(variant.minCents, Math.min(variant.maxCents, cents));
      setSliderValue(next);
      onPriceChange?.(variant.id, next);
    }
  }
  function onRange(value: number) {
    setSliderValue(value);
    setRaw((value / 100).toFixed(2));
    onPriceChange?.(variant.id, value);
  }
  function normalize() {
    setRaw((current / 100).toFixed(2));
    setSliderValue(current);
  }

  return (
    <div className="rounded-xl border border-black/[0.05] px-3 py-3 dark:border-white/[0.06]">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5 text-[12px] font-medium">
            {variant.name}
            {variant.isDefault && <span className="rounded-full bg-black/[0.05] px-1.5 py-0.5 text-[9px] font-normal text-muted-foreground dark:bg-white/[0.08]">默认价</span>}
          </div>
          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[10px] text-muted-foreground">
            <span>拿货价 ¥{formatPrice(variant.costCents)}</span>
            <span>划线原价 {variant.originalPriceCents > 0 ? `¥${formatPrice(variant.originalPriceCents)}` : "未设置"}</span>
          </div>
        </div>
        <div className="rounded-lg bg-emerald-500/[0.055] px-2.5 py-1 text-right">
          <div className="text-[9px] text-muted-foreground">预计佣金</div>
          <div className="font-mono text-[12px] font-semibold text-emerald-700/80 dark:text-emerald-300/80">+¥{formatPrice(commission)}</div>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-end justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <span className="text-[10px] text-muted-foreground">客户支付</span>
          <span className="font-mono text-xl font-semibold tracking-tight text-foreground">¥{formatPrice(current)}</span>
          {discount > 0 && <span className="rounded-full bg-emerald-500/[0.08] px-1.5 py-0.5 text-[9px] font-medium text-emerald-600/80 dark:text-emerald-400/80">省 {discount}%</span>}
        </div>
        <span className="font-mono text-[9px] text-muted-foreground">{hasRange ? `区间 ${Math.round(pct)}%` : "固定价"}</span>
      </div>

      <div className="mt-2 grid items-center gap-3 sm:grid-cols-[1fr_130px]">
        <div>
          <input
            type="range"
            min={variant.minCents}
            max={variant.maxCents}
            step={1}
            value={sliderValue}
            onChange={(e) => onRange(Number(e.target.value))}
            disabled={!hasRange}
            aria-label={`${variant.name} 客户价`}
            style={sliderStyle}
            className="pricing-range h-2 w-full cursor-pointer appearance-none rounded-full disabled:cursor-not-allowed disabled:opacity-40"
          />
          <div className="mt-1.5 flex justify-between font-mono text-[9px] text-muted-foreground">
            <span>拿货价 ¥{formatPrice(variant.minCents)}</span>
            <span>{hasRange ? `最高 ¥${formatPrice(variant.maxCents)}` : "未设置划线原价，固定价"}</span>
          </div>
        </div>
        <div className="relative">
          <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] text-muted-foreground">¥</span>
          <input
            name={`price_${variant.id}`}
            type="number"
            min={(variant.minCents / 100).toFixed(2)}
            max={(variant.maxCents / 100).toFixed(2)}
            step="0.01"
            value={raw}
            onChange={(e) => onNumber(e.target.value)}
            onBlur={normalize}
            required
            className="h-9 w-full rounded-lg border border-black/[0.08] bg-background pl-6 pr-2 font-mono text-[12px] outline-none focus:ring-[1.5px] focus:ring-brand dark:border-white/[0.1]"
          />
        </div>
      </div>
    </div>
  );
}

function PricingProductCard({
  product,
  defaultOpen,
  open: openProp,
  onOpenChange,
  commissionRate,
  accent = "var(--brand)",
  batch,
  onPriceChange,
}: {
  product: PricingProductView;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  commissionRate: number;
  accent?: string;
  batch?: { pct: number; nonce: number } | null;
  onPriceChange?: (variantId: number, cents: number) => void;
}) {
  const [openState, setOpenState] = useState(Boolean(defaultOpen));
  const open = openProp ?? openState;
  const setOpen = (value: boolean) => {
    setOpenState(value);
    onOpenChange?.(value);
  };
  return (
    <div className={cn("relative overflow-hidden rounded-[22px] border bg-white transition-colors dark:bg-white/[0.04]", open ? "border-black/[0.09] dark:border-white/[0.11]" : "border-black/[0.06] dark:border-white/[0.08]")}>
      <span aria-hidden className="absolute inset-y-0 left-0 w-1" style={{ background: accent }} />
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex w-full items-center gap-3 px-4 py-3.5 text-left sm:px-5"
      >
        <span className="relative size-10 shrink-0 overflow-hidden rounded-xl border border-black/[0.06] bg-black/[0.03] dark:border-white/[0.08] dark:bg-white/[0.05]">
          {product.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={product.image} alt={product.name} className="size-full object-cover" />
          ) : (
            <span className="grid size-full place-items-center text-xs font-semibold text-white" style={{ background: accent }}>{product.name.slice(0, 1)}</span>
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] font-semibold">{product.name}</span>
          <span className="mt-0.5 block text-[11px] text-muted-foreground">{product.categoryName} · {product.variants.length} 个可设置规格</span>
        </span>
        <span className="hidden items-center gap-1 text-[10px] text-muted-foreground sm:flex"><Sparkles className="size-3" /> {open ? "收起" : "展开设置"}</span>
        <ChevronDown className={cn("size-4 text-muted-foreground transition-transform duration-300", open && "rotate-180")} />
      </button>
      <motion.div
        initial={false}
        animate={{ height: open ? "auto" : 0, opacity: open ? 1 : 0 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        className="overflow-hidden"
        aria-hidden={!open}
        inert={!open}
      >
        <div className="space-y-2 border-t border-black/[0.05] px-3 pb-3 pt-3 dark:border-white/[0.06] sm:px-4">
          {product.variants.map((v) => <PriceRow key={`${v.id}-${v.priceCents}-${v.minCents}-${v.maxCents}`} variant={v} commissionRate={commissionRate} accent={accent} batch={batch} onPriceChange={onPriceChange} />)}
        </div>
      </motion.div>
    </div>
  );
}

export function PricingProductList({
  products,
  priceCodeId,
  commissionRate,
  accent,
  onPriceChange,
}: {
  products: PricingProductView[];
  priceCodeId: number;
  commissionRate: number;
  accent: string;
  onPriceChange?: (variantId: number, cents: number) => void;
}) {
  // 默认全部商品展开，方便直接调价
  const [openMap, setOpenMap] = useState<Record<number, boolean>>(() => Object.fromEntries(products.map((product) => [product.id, true])));
  const allOpen = products.length > 0 && products.every((product) => openMap[product.id]);

  const [batchPct, setBatchPct] = useState(0);
  const [batch, setBatch] = useState<{ pct: number; nonce: number } | null>(null);

  function toggleAll() {
    const next = !allOpen;
    setOpenMap(Object.fromEntries(products.map((product) => [product.id, next])));
  }

  function onBatchChange(pct: number) {
    setBatchPct(pct);
    setBatch((prev) => ({ pct, nonce: (prev?.nonce ?? 0) + 1 }));
    for (const product of products) {
      for (const v of product.variants) {
        if (v.maxCents <= v.minCents) continue;
        onPriceChange?.(v.id, Math.round(v.minCents + ((v.maxCents - v.minCents) * pct) / 100));
      }
    }
  }

  const softAccent = `color-mix(in srgb, ${accent} 52%, transparent)`;
  const batchSliderStyle = {
    accentColor: accent,
    background: `linear-gradient(to right, ${softAccent} 0%, ${softAccent} ${batchPct}%, rgba(120,120,135,0.16) ${batchPct}%, rgba(120,120,135,0.16) 100%)`,
    "--slider-accent": accent,
  } as CSSProperties;

  return (
    <div className="space-y-3">
      {/* 一键设价 */}
      <div className="rounded-2xl border border-foreground/[0.07] bg-white/80 p-3.5 dark:bg-white/[0.035]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[12px] font-medium">
            <Sparkles className="size-3.5 text-brand" /> 一键设价
            <span className="text-[11px] font-normal text-muted-foreground">拖动按区间比例统一调整下面所有规格</span>
          </div>
          <span className="font-mono text-[11px] text-muted-foreground">{batch ? `${batchPct}%` : "未调整"}</span>
        </div>
        <div className="mt-2.5 flex items-center gap-3">
          <span className="shrink-0 font-mono text-[10px] text-muted-foreground">拿货价</span>
          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={batchPct}
            onChange={(e) => onBatchChange(Number(e.target.value))}
            aria-label="一键设置全部商品客户价"
            style={batchSliderStyle}
            className="pricing-range h-2 w-full cursor-pointer appearance-none rounded-full"
          />
          <span className="shrink-0 font-mono text-[10px] text-muted-foreground">划线原价</span>
        </div>
        <p className="mt-1.5 text-[10px] text-muted-foreground">拖动后所有规格按各自区间（拿货价 ~ 划线原价）同步调整，之后仍可单独微调任意规格。</p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-[12px] font-medium text-muted-foreground">
          商品客户价 <span className="text-muted-foreground/70">· 共 {products.length} 个商品</span>
        </div>
        <button
          type="button"
          onClick={toggleAll}
          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-foreground/[0.08] bg-white px-3 text-[11px] text-muted-foreground transition hover:border-foreground/20 hover:text-foreground dark:bg-white/[0.04]"
        >
          <ChevronDown className={cn("size-3.5 transition-transform", allOpen && "rotate-180")} />
          {allOpen ? "全部收起" : "全部展开"}
        </button>
      </div>
      {products.map((product) => (
        <PricingProductCard
          key={`${priceCodeId}-${product.id}`}
          product={product}
          open={openMap[product.id] ?? true}
          onOpenChange={(value) => setOpenMap((prev) => ({ ...prev, [product.id]: value }))}
          commissionRate={commissionRate}
          accent={accent}
          batch={batch}
          onPriceChange={onPriceChange}
        />
      ))}
    </div>
  );
}


/** 客户价编辑表单：没有任何改动时「保存客户价」置灰不可点 */
export function PricingEditor({
  products,
  priceCodeId,
  commissionRate,
  accent,
}: {
  products: PricingProductView[];
  priceCodeId: number;
  commissionRate: number;
  accent: string;
}) {
  const initial = Object.fromEntries(products.flatMap((p) => p.variants.map((v) => [v.id, v.priceCents]))) as Record<number, number>;
  const [prices, setPrices] = useState<Record<number, number>>(initial);
  // 撤销改价：重置全部规格（含一键设价滑杆）回已保存的价格
  const [resetNonce, setResetNonce] = useState(0);
  const dirty = Object.keys(prices).some((id) => prices[Number(id)] !== initial[Number(id)]);

  function handlePriceChange(variantId: number, cents: number) {
    setPrices((prev) => (prev[variantId] === cents ? prev : { ...prev, [variantId]: cents }));
  }

  function undoChanges() {
    setPrices(initial);
    setResetNonce((n) => n + 1);
  }

  return (
    <form action={saveAgentPricingAction} className="space-y-3">
      <input type="hidden" name="priceCodeId" value={priceCodeId} />
      {products.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-black/10 py-12 text-center text-[12px] text-muted-foreground dark:border-white/10">该分类暂无参与代理销售的商品</div>
      ) : (
        <>
          <PricingProductList
            key={resetNonce}
            products={products}
            priceCodeId={priceCodeId}
            commissionRate={commissionRate}
            accent={accent}
            onPriceChange={handlePriceChange}
          />
          <div className="sticky bottom-3 z-10 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-foreground/[0.08] bg-background/90 p-3 shadow-[0_18px_50px_-30px_rgba(0,0,0,0.35)] backdrop-blur-xl">
            <p className="text-[11px] text-muted-foreground">
              {dirty ? "价格区间：拿货价 ～ 划线原价；保存后立即应用于客户价和下单。" : "调整上面的滑杆或输入框后，保存按钮才会启用。"}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={undoChanges}
                disabled={!dirty}
                className="inline-flex h-10 items-center rounded-full border border-foreground/[0.12] bg-background px-4 text-xs text-foreground/80 transition hover:border-foreground/25 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40"
              >
                撤销改价
              </button>
              <button
                type="submit"
                disabled={!dirty}
                className="inline-flex h-10 items-center rounded-full bg-foreground px-5 text-xs font-medium text-background transition hover:opacity-90 disabled:cursor-not-allowed disabled:bg-foreground/[0.08] disabled:text-muted-foreground"
              >
                保存客户价
              </button>
            </div>
          </div>
        </>
      )}
    </form>
  );
}
