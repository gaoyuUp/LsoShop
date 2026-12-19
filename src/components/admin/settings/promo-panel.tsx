import { Share2 } from "lucide-react";
import { SubmitButton } from "@/components/admin/submit-button";
import { savePromoSettingsAction } from "@/lib/actions/settings";

export function PromoPanel({ settings }: { settings: Record<string, string> }) {
  const promoMin = (Number(settings.promo_min_withdraw_cents ?? "5000") || 5000) / 100;
  const promoRate = Number(settings.promo_commission_rate ?? "100") || 100;
  const promoTtl = Number(settings.promo_invite_ttl_days ?? "30") || 30;
  const promoMaxCodes = Number(settings.promo_max_price_codes ?? "10") || 10;

  return (
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <section className="rounded-2xl border border-foreground/[0.07] bg-background/70 p-4 backdrop-blur sm:p-5">
        <div className="flex items-start gap-3">
          <span className="grid size-8 place-items-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
            <Share2 className="size-4" />
          </span>
          <div>
            <h3 className="text-sm font-semibold">代理推广设置</h3>
            <p className="mt-0.5 text-[13px] text-muted-foreground">最低提现、佣金比例和邀请码有效期；保存后立即生效。</p>
          </div>
        </div>

        <form action={savePromoSettingsAction} className="mt-4 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-[12px] font-medium text-muted-foreground">最低提现（元）</span>
              <input
                name="promoMinWithdraw"
                type="number"
                min="0"
                step="0.01"
                defaultValue={promoMin.toFixed(2)}
                className="h-9 w-full rounded-lg border border-foreground/10 bg-background px-3 font-mono text-xs outline-none transition focus:border-transparent focus:ring-[1.5px] focus:ring-brand"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[12px] font-medium text-muted-foreground">佣金比例（%）</span>
              <input
                name="promoCommissionRate"
                type="number"
                min="0"
                max="100"
                step="1"
                defaultValue={promoRate}
                className="h-9 w-full rounded-lg border border-foreground/10 bg-background px-3 font-mono text-xs outline-none transition focus:border-transparent focus:ring-[1.5px] focus:ring-brand"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[12px] font-medium text-muted-foreground">邀请码有效期（天）</span>
              <input
                name="promoInviteTtlDays"
                type="number"
                min="1"
                max="365"
                step="1"
                defaultValue={promoTtl}
                className="h-9 w-full rounded-lg border border-foreground/10 bg-background px-3 font-mono text-xs outline-none transition focus:border-transparent focus:ring-[1.5px] focus:ring-brand"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[12px] font-medium text-muted-foreground">每位代理价位码上限</span>
              <input
                name="promoMaxPriceCodes"
                type="number"
                min="1"
                max="50"
                step="1"
                defaultValue={promoMaxCodes}
                className="h-9 w-full rounded-lg border border-foreground/10 bg-background px-3 font-mono text-xs outline-none transition focus:border-transparent focus:ring-[1.5px] focus:ring-brand"
              />
            </label>
          </div>
          <p className="rounded-lg bg-foreground/[0.03] px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
            当前规则：每单利润按 {promoRate}% 返佣；客户首绑永久；代理自购同样按利润计入佣金；一期仅人民币。
          </p>
          <div className="flex justify-end">
            <SubmitButton pendingText="保存中…">保存推广设置</SubmitButton>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-foreground/[0.07] bg-background/70 p-4 text-[12px] leading-relaxed text-muted-foreground backdrop-blur">
        <h3 className="text-sm font-semibold text-foreground">规则说明</h3>
        <ul className="mt-2.5 space-y-1.5">
          <li>· 佣金按「客户实付 − 拿货价（代理成本价）」乘以比例计算，比例为 100% 时等于全额利润</li>
          <li>· 客户首次绑定代理后永久归属该代理，后续订单持续计入</li>
          <li>· 订单关闭或退款时，未提现的佣金会自动撤销</li>
          <li>· 提现需人工审核，审核通过后在「提现管理」标记已打款</li>
        </ul>
      </section>
    </div>
  );
}
