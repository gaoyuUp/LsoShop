"use client";
import { Check, Loader2, Minus, Plus, Ticket, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import type { PublicProduct } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";
import { saveLocalOrder } from "@/lib/local-orders";
import { useT } from "@/i18n/provider";
import { applyCouponAction } from "@/lib/actions/coupons";
import { agentRefQuery } from "@/lib/agent-ref";
import { cn } from "@/lib/utils";
import { AnimatedPrice } from "./animated-number";
import { AlipayIcon } from "./alipay-icon";
import { SegmentedCodeInput } from "./segmented-code-input";

const EMAIL_DOMAINS = ["qq.com", "163.com", "gmail.com", "outlook.com", "icloud.com", "126.com"];
const BRAND_GRADIENT = "linear-gradient(135deg, var(--brand), var(--brand-2))";

/**
 * 商品详情右侧下单面板：单价 + 规格 / 数量 / 邮箱等表单（桌面内部滚动）+ 底部合计与支付按钮。
 */
export function CheckoutPanel({
  product,
  priceBadge,
  initialCouponCode,
  initialCouponLabel,
  orderRef,
  hideCoupon = false,
}: {
  product: PublicProduct;
  priceBadge?: string;
  initialCouponCode?: string;
  initialCouponLabel?: string;
  orderRef?: string;
  hideCoupon?: boolean;
}) {
  const t = useT();
  const router = useRouter();
  const firstAvailable = product.variants.find((v) => v.stock === null || v.stock > 0) ?? product.variants[0];
  const [variantId, setVariantId] = useState(firstAvailable?.id);
  const variant = product.variants.find((v) => v.id === variantId) ?? firstAvailable;
  const [qty, setQty] = useState(variant?.minQuantity ?? 1);
  const [qtyDraft, setQtyDraft] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [buyerInput, setBuyerInput] = useState("");
  const [agree, setAgree] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [shakeAgree, setShakeAgree] = useState(0);
  const [couponInput, setCouponInput] = useState(initialCouponCode ?? "");
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; label: string } | null>(
    initialCouponCode ? { code: initialCouponCode, label: initialCouponLabel || "优惠码" } : null,
  );
  const [priceOverrides, setPriceOverrides] = useState<Record<number, number> | null>(
    initialCouponCode ? Object.fromEntries(product.variants.map((v) => [v.id, v.priceCents])) : null,
  );
  const [couponError, setCouponError] = useState("");
  const [couponPending, startCouponTransition] = useTransition();

  const priceFor = (v: PublicProduct["variants"][number] | undefined) =>
    v ? (priceOverrides?.[v.id] ?? v.priceCents) : 0;
  const maxQty = variant ? Math.min(variant.maxQuantity, variant.stock ?? variant.maxQuantity) : 1;
  const minQty = variant?.minQuantity ?? 1;
  const soldOut = !variant || variant.stock === 0;
  const selectedPrice = priceFor(variant);
  const total = selectedPrice * qty;
  const couponSavings = variant && appliedCoupon ? Math.max(0, variant.listPriceCents - selectedPrice) * qty : 0;

  const clampQty = (n: number) => Math.min(Math.max(n, minQty), Math.max(minQty, maxQty));

  function changeQty(next: number) {
    setQtyDraft(null);
    setQty(clampQty(next));
  }

  // 手动输入数量：只保留数字；在范围内实时生效，失焦/回车时收敛到 [min, max]
  function onQtyInput(raw: string) {
    const digits = raw.replace(/\D/g, "").slice(0, 5);
    setQtyDraft(digits);
    if (digits !== "") {
      const n = Number(digits);
      if (n >= minQty && n <= maxQty) setQty(n);
    }
  }

  function commitQty() {
    if (qtyDraft === null) return;
    const n = Number(qtyDraft);
    if (qtyDraft !== "" && !Number.isNaN(n)) setQty(clampQty(n));
    setQtyDraft(null);
  }

  const suggestions = useMemo(() => {
    const at = email.indexOf("@");
    if (at < 1) return [];
    const domain = email.slice(at + 1).toLowerCase();
    return EMAIL_DOMAINS.filter((d) => d.startsWith(domain) && d !== domain).slice(0, 4);
  }, [email]);

  function pickVariant(id: number) {
    const v = product.variants.find((x) => x.id === id);
    if (!v) return;
    setVariantId(id);
    setQtyDraft(null);
    setQty((q) => Math.min(Math.max(q, v.minQuantity), Math.max(v.minQuantity, Math.min(v.maxQuantity, v.stock ?? v.maxQuantity))));
  }

  function applyCoupon() {
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      clearCoupon();
      return;
    }
    startCouponTransition(async () => {
      setCouponError("");
      const result = await applyCouponAction({ code, slug: product.slug });
      if ("error" in result) {
        setCouponError(result.error);
        return;
      }
      setCouponInput(result.code);
      setAppliedCoupon({ code: result.code, label: result.label });
      setPriceOverrides(Object.fromEntries(result.variants.map((v) => [v.id, v.priceCents])));
    });
  }

  function clearCoupon() {
    setCouponInput("");
    setCouponError("");
    setAppliedCoupon(null);
    setPriceOverrides(Object.fromEntries(product.variants.map((v) => [v.id, v.listPriceCents])));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!variant || soldOut) return;
    if (product.buyerInputLabel) {
      const value = buyerInput.trim();
      if (!value) {
        toast.warning(
          product.buyerInputLength > 0
            ? `请填写 ${product.buyerInputLength} 位${product.buyerInputLabel}`
            : `请填写${product.buyerInputLabel}`,
        );
        return;
      }
      if (product.buyerInputLength > 0 && value.length !== product.buyerInputLength) {
        toast.warning(`请填写完整的 ${product.buyerInputLength} 位${product.buyerInputLabel}`);
        return;
      }
    }
    if (!agree) {
      setShakeAgree((n) => n + 1);
      toast.warning(t.product.needAgree);
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          variantId: variant.id,
          quantity: qty,
          email,
          buyerInput: buyerInput.trim(),
          couponCode: appliedCoupon?.code ?? "",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t.common.networkError);
      if (data.agentLoggedIn) {
        sessionStorage.setItem(`lso:cred:${data.orderNo}`, data.token);
      } else {
        saveLocalOrder({
          orderNo: data.orderNo,
          token: data.token,
          productName: product.name,
          variantName: variant.name,
          totalCents: total,
          createdAt: new Date().toISOString(),
          orderType: data.orderType,
        });
      }
      router.push(`/order/${data.orderNo}${agentRefQuery(orderRef ?? "")}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t.common.networkError);
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} className="contents lg:flex lg:min-h-0 lg:flex-1 lg:flex-col">
      {/* 单价：仅桌面右栏展示；移动端底部支付条已有合计价，不重复 */}
      <div className="shrink-0 border-t border-foreground/[0.07] px-5 pb-4 pt-5 max-lg:hidden lg:border-t-0">
        <div className="flex items-center justify-between gap-2 lg:pr-11">
          <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">单价</span>
          {priceBadge && (
            <span className="rounded-full bg-emerald-500/12 px-2 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">{priceBadge}</span>
          )}
        </div>
        <div className="mt-1.5 flex items-baseline gap-0.5">
          <span className="text-lg font-medium">¥</span>
          <AnimatedPrice cents={selectedPrice} className="font-mono text-[34px] font-semibold leading-none tracking-tight tabular-nums" />
          <span className="ml-1 text-[11px] text-muted-foreground">/ 份</span>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
          {variant && variant.listPriceCents > selectedPrice && <span className="line-through">原价 ¥{formatPrice(variant.listPriceCents)}</span>}
          {couponSavings > 0 && <span className="font-medium text-emerald-600 dark:text-emerald-400">已省 ¥{formatPrice(couponSavings)}</span>}
          {variant && (
            <span className="inline-flex items-center gap-1.5">
              <span className={cn("size-1.5 rounded-full", soldOut ? "bg-rose-500" : "bg-emerald-500")} />
              {soldOut ? t.product.soldOut : variant.stock === null ? t.product.manual : t.product.stock(variant.stock)}
            </span>
          )}
        </div>
      </div>

      <div className="mx-5 h-px shrink-0 bg-foreground/[0.06]" />

      {/* 表单区：桌面端在右栏内部滚动 */}
      <div className="thin-scroll min-h-0 flex-1 space-y-4 px-5 py-4 max-lg:flex-none lg:overflow-y-auto">
        {/* 规格 */}
        <section>
          <Label>{t.product.chooseVariant}</Label>
          {product.variants.length > 1 ? (
            <div className="mt-2 grid gap-1.5">
              {product.variants.map((v) => {
                const active = v.id === variant?.id;
                const out = v.stock === 0;
                const price = priceFor(v);
                return (
                  <button
                    key={v.id}
                    type="button"
                    disabled={out}
                    onClick={() => pickVariant(v.id)}
                    className={cn(
                      "flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-all duration-200",
                      active
                        ? "border-transparent bg-background shadow-[0_0_0_1.5px_var(--brand),0_8px_22px_-14px_var(--brand)] dark:bg-foreground/[0.06]"
                        : "border-foreground/[0.08] bg-foreground/[0.015] hover:border-foreground/20",
                      out && "cursor-not-allowed opacity-45",
                    )}
                  >
                    <span
                      className={cn(
                        "grid size-4 shrink-0 place-items-center rounded-full border transition-all",
                        active ? "border-transparent text-white" : "border-foreground/20",
                      )}
                      style={active ? { background: BRAND_GRADIENT } : undefined}
                    >
                      {active && <Check className="size-2.5" strokeWidth={3} />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium">{v.name}</span>
                      <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                        {v.description}
                        {v.description && " · "}
                        {out ? t.product.soldOut : v.stock === null ? t.product.manual : t.product.stock(v.stock)}
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="font-mono text-[14px] font-semibold">¥{formatPrice(price)}</span>
                      {v.listPriceCents > price && (
                        <span className="block font-mono text-[10px] text-muted-foreground line-through">¥{formatPrice(v.listPriceCents)}</span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            variant && (
              <div className="mt-2 flex items-center gap-2 rounded-xl border border-foreground/[0.08] bg-background/50 px-3 py-2 dark:bg-foreground/[0.03]">
                <span className="grid size-4 shrink-0 place-items-center rounded-full text-white" style={{ background: BRAND_GRADIENT }}>
                  <Check className="size-2.5" strokeWidth={3} />
                </span>
                <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{variant.name}</span>
                {variant.description && <span className="max-w-[45%] truncate text-[11px] text-muted-foreground">{variant.description}</span>}
              </div>
            )
          )}
        </section>

        {/* 数量 */}
        <section className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <Label>{t.product.quantity}</Label>
            {variant && <p className="mt-0.5 text-[11px] text-muted-foreground">{t.product.limit(variant.minQuantity, variant.maxQuantity)}</p>}
          </div>
          <div className="flex shrink-0 items-center rounded-full border border-foreground/10 bg-foreground/[0.02] p-0.5">
            <StepButton disabled={!variant || soldOut || qty <= minQty} onClick={() => changeQty(qty - 1)} label="减少">
              <Minus className="size-3.5" />
            </StepButton>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="off"
              aria-label={t.product.quantity}
              disabled={soldOut}
              value={qtyDraft ?? String(qty)}
              onChange={(e) => onQtyInput(e.target.value)}
              onFocus={(e) => e.currentTarget.select()}
              onMouseUp={(e) => e.preventDefault()}
              onBlur={commitQty}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  e.currentTarget.blur();
                }
              }}
              className="h-8 w-10 rounded-full bg-transparent text-center font-mono text-[15px] font-semibold tabular-nums outline-none transition focus:bg-foreground/[0.06] disabled:opacity-50"
            />
            <StepButton disabled={!variant || soldOut || qty >= maxQty} onClick={() => changeQty(qty + 1)} label="增加">
              <Plus className="size-3.5" />
            </StepButton>
          </div>
        </section>

        {/* 附加信息 */}
        {product.buyerInputLabel && (
          <section>
            <Label htmlFor={product.buyerInputLength > 0 ? undefined : "buyer-input"}>{product.buyerInputLabel}</Label>
            <div className="mt-2">
              {product.buyerInputLength > 0 ? (
                <SegmentedCodeInput
                  value={buyerInput}
                  onChange={setBuyerInput}
                  length={product.buyerInputLength}
                  ariaLabel={product.buyerInputLabel}
                />
              ) : (
                <input
                  id="buyer-input"
                  type="text"
                  required
                  autoComplete="off"
                  value={buyerInput}
                  onChange={(e) => setBuyerInput(e.target.value)}
                  placeholder={product.buyerInputPlaceholder || `请输入${product.buyerInputLabel}`}
                  className="h-10 w-full rounded-xl border border-foreground/10 bg-background/60 px-3.5 text-[14px] outline-none transition placeholder:text-muted-foreground/70 focus:border-transparent focus:shadow-[0_0_0_1.5px_var(--brand),0_0_0_5px_color-mix(in_oklch,var(--brand)_15%,transparent)] dark:bg-foreground/[0.03]"
                />
              )}
            </div>
            {product.buyerInputHint && <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">{product.buyerInputHint}</p>}
          </section>
        )}

        {/* 邮箱 */}
        <section>
          <div className="flex items-center justify-between">
            <Label htmlFor="email">{t.product.email}</Label>
            {!product.requireEmail && <span className="text-[11px] text-muted-foreground">{t.product.emailOptional}</span>}
          </div>
          <div className="relative mt-2">
            <input
              id="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              required={product.requireEmail}
              value={email}
              onChange={(e) => setEmail(e.target.value.trim())}
              placeholder={t.product.emailPlaceholder}
              className="h-10 w-full rounded-xl border border-foreground/10 bg-background/60 px-3.5 text-[14px] outline-none transition placeholder:text-muted-foreground/70 focus:border-transparent focus:shadow-[0_0_0_1.5px_var(--brand),0_0_0_5px_color-mix(in_oklch,var(--brand)_15%,transparent)] dark:bg-foreground/[0.03]"
            />
          </div>
          <AnimatePresence>
            {suggestions.length > 0 && (
              <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} className="mt-1.5 flex flex-wrap gap-1.5">
                {suggestions.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setEmail(email.slice(0, email.indexOf("@") + 1) + d)}
                    className="rounded-full border border-foreground/10 px-2.5 py-0.5 font-mono text-[11px] text-muted-foreground transition hover:border-foreground/25 hover:text-foreground"
                  >
                    @{d}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
          <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">{t.product.emailHint}</p>
        </section>

        {/* 优惠码 */}
        {!hideCoupon && (
          <section>
            <div className="flex items-center justify-between">
              <Label htmlFor="coupon-code">优惠码</Label>
              <span className="text-[11px] text-muted-foreground">{appliedCoupon ? "已应用" : "选填"}</span>
            </div>
            <div
              className={cn(
                "mt-2 flex h-10 items-center gap-2 rounded-xl border px-3 transition",
                appliedCoupon
                  ? "border-emerald-500/25 bg-emerald-500/[0.04]"
                  : "border-foreground/10 bg-background/60 focus-within:border-transparent focus-within:shadow-[0_0_0_1.5px_var(--brand),0_0_0_5px_color-mix(in_oklch,var(--brand)_15%,transparent)] dark:bg-foreground/[0.03]",
              )}
            >
              <Ticket className={cn("size-3.5 shrink-0", appliedCoupon ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground/60")} />
              <input
                id="coupon-code"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase().replace(/\s+/g, "").slice(0, 16))}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    applyCoupon();
                  }
                }}
                placeholder="输入代理码 / 价位码"
                autoComplete="off"
                className="min-w-0 flex-1 bg-transparent font-mono text-[14px] uppercase tracking-wide outline-none placeholder:font-sans placeholder:normal-case placeholder:tracking-normal placeholder:text-muted-foreground/60"
              />
              {appliedCoupon ? (
                <div className="flex shrink-0 items-center gap-1.5">
                  <span className="whitespace-nowrap text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                    {couponSavings > 0 ? `已省 ¥${formatPrice(couponSavings)}` : "已应用"}
                  </span>
                  <button
                    type="button"
                    onClick={clearCoupon}
                    className="grid size-5 place-items-center rounded-full text-muted-foreground transition hover:bg-foreground/[0.06] hover:text-foreground"
                    aria-label="取消优惠码"
                  >
                    <X className="size-3" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={applyCoupon}
                  disabled={couponPending || !couponInput.trim()}
                  className="inline-flex h-7 shrink-0 items-center rounded-lg bg-foreground px-2.5 text-[11px] font-medium text-background transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {couponPending ? <Loader2 className="size-3 animate-spin" /> : "使用"}
                </button>
              )}
            </div>
            {appliedCoupon && <p className="mt-1.5 text-[11px] text-muted-foreground">{appliedCoupon.label}</p>}
            {couponError && <p className="mt-1.5 text-[11px] text-rose-500">{couponError}</p>}
          </section>
        )}
      </div>

      {/* 底部：同意 + 合计 + 支付（移动端贴屏幕底部，滚到页尾停在原位） */}
      <div className="sticky bottom-0 z-50 shrink-0 space-y-2.5 border-t border-foreground/[0.07] bg-background/90 px-5 pb-[max(16px,env(safe-area-inset-bottom))] pt-3 backdrop-blur-xl lg:static lg:z-auto lg:bg-background/55 lg:pb-4">
        <motion.label
          key={shakeAgree}
          animate={shakeAgree ? { x: [0, -8, 8, -5, 5, 0] } : undefined}
          transition={{ duration: 0.45 }}
          className="flex cursor-pointer select-none items-center gap-2 text-[12px]"
        >
          <span
            className={cn("grid size-[17px] place-items-center rounded-md border transition-all", agree ? "border-transparent text-white" : "border-foreground/25")}
            style={agree ? { background: BRAND_GRADIENT } : undefined}
          >
            {agree && <Check className="size-3" strokeWidth={3} />}
          </span>
          <input type="checkbox" className="sr-only" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
          <span className="text-muted-foreground">{t.product.agree}</span>
        </motion.label>

        <div className="flex items-center gap-3">
          <div className="shrink-0">
            <div className="text-[10px] leading-none text-muted-foreground">{t.product.total}</div>
            <div className="mt-2 flex items-baseline gap-0.5">
              <span className="text-xs">¥</span>
              <AnimatedPrice cents={total} className="font-mono text-[22px] font-semibold leading-tight tabular-nums" />
            </div>
          </div>
          <button
            type="submit"
            disabled={soldOut || submitting}
            className="group relative flex h-11 flex-1 items-center justify-center gap-2 overflow-hidden rounded-xl text-[14px] font-medium text-white shadow-[0_14px_30px_-14px_var(--brand)] transition hover:brightness-110 active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-50"
            style={{ background: BRAND_GRADIENT }}
          >
            <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-1000 group-hover:translate-x-full" />
            {submitting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                {t.product.creating}
              </>
            ) : soldOut ? (
              t.product.soldOut
            ) : (
              <>
                <AlipayIcon className="size-4" />
                {t.product.pay}
              </>
            )}
          </button>
        </div>
        {couponSavings > 0 && (
          <div className="text-right text-[11px] font-medium text-emerald-600 dark:text-emerald-400">比原价省 ¥{formatPrice(couponSavings)}</div>
        )}
      </div>
    </form>
  );
}

function Label(props: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label {...props} className="text-[13px] font-semibold tracking-tight" />;
}

function StepButton({ children, label, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      className="grid size-8 place-items-center rounded-full transition hover:bg-foreground/[0.07] active:scale-90 disabled:pointer-events-none disabled:opacity-30"
      {...rest}
    >
      {children}
    </button>
  );
}
