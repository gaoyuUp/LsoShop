"use client";

import { useState } from "react";
import { Layers, Pencil, Sparkles } from "lucide-react";
import { SubmitButton } from "@/components/admin/submit-button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { updateVariantAction } from "@/lib/actions/variants";
import type { AdminVariant } from "@/lib/admin-data";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

const input =
  "h-9 w-full rounded-lg border border-foreground/10 bg-background px-3 text-xs outline-none transition placeholder:text-muted-foreground/50 focus:border-transparent focus:ring-[1.5px] focus:ring-brand";
const select =
  "h-9 w-full appearance-none rounded-lg border border-foreground/10 bg-background px-3 text-xs outline-none transition focus:border-transparent focus:ring-[1.5px] focus:ring-brand";

/**
 * 商品列表里的规格胶囊：点击弹出规格编辑框，不用进入商品编辑页。
 */
export function VariantQuickEdit({ variant, productName }: { variant: AdminVariant; productName: string }) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          title="点击编辑该规格"
          className="group/chip inline-flex items-center gap-1.5 rounded-full border border-foreground/[0.07] bg-foreground/[0.02] px-2 py-1 text-[12px] transition hover:border-brand/40 hover:bg-brand/[0.05]"
        >
          <span className={cn("size-1.5 rounded-full", variant.listed ? "bg-emerald-500" : "bg-foreground/25")} />
          <span className="max-w-[140px] truncate">{variant.name}</span>
          <span className="font-mono text-muted-foreground">¥{formatPrice(variant.priceCents)}</span>
          <span className="font-mono text-muted-foreground">· {variant.deliveryMode === "auto" ? `${variant.stock}份` : "人工"}</span>
          <Pencil className="size-2.5 text-muted-foreground/50 opacity-0 transition group-hover/chip:opacity-100" />
        </button>
      </DialogTrigger>
      <DialogContent className="max-h-[88vh] gap-4 overflow-y-auto rounded-[24px] p-5 sm:max-w-[600px]">
        <div className="pr-8">
          <DialogTitle className="flex items-center gap-2 text-[15px] font-semibold">
            <Layers className="size-4 text-brand" />
            编辑规格
          </DialogTitle>
          <DialogDescription className="mt-1 text-[12px]">
            {productName} · 保存后立即同步到前台与代理价格
          </DialogDescription>
        </div>

        <form
          action={updateVariantAction}
          onSubmit={(e) => {
            const inputEl = e.currentTarget.elements.namedItem("returnTo");
            if (inputEl instanceof HTMLInputElement) {
              inputEl.value = `${window.location.pathname}${window.location.search}`;
            }
          }}
          className="space-y-3.5"
        >
          <input type="hidden" name="id" value={variant.id} />
          <input type="hidden" name="returnTo" value="" />

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="mb-1 block text-[12px] font-medium text-muted-foreground">规格名称</span>
              <input name="name" defaultValue={variant.name} required maxLength={120} className={input} placeholder="例如：精品 10 亿账号" />
            </label>
            <label className="block sm:col-span-2">
              <span className="mb-1 block text-[12px] font-medium text-muted-foreground">规格说明</span>
              <input name="description" defaultValue={variant.description} maxLength={255} className={input} placeholder="1 个账号 · 10 亿额度" />
            </label>

            <label className="block">
              <span className="mb-1 block text-[12px] font-medium text-muted-foreground">售价 / 系统价（元）</span>
              <div className="relative">
                <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[12px] text-muted-foreground">¥</span>
                <input name="price" type="number" step="0.01" min="0" required defaultValue={(variant.priceCents / 100).toFixed(2)} className={cn(input, "pl-6 font-mono")} />
              </div>
              <span className="mt-1 block text-[11px] leading-snug text-muted-foreground">代理未单独设价时的默认客户价，也是拿货价默认值。</span>
            </label>
            <label className="block">
              <span className="mb-1 block text-[12px] font-medium text-muted-foreground">划线原价 / 主站价（元）</span>
              <div className="relative">
                <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[12px] text-muted-foreground">¥</span>
                <input name="originalPrice" type="number" step="0.01" min="0" defaultValue={variant.originalPriceCents ? (variant.originalPriceCents / 100).toFixed(2) : ""} placeholder="选填" className={cn(input, "pl-6 font-mono")} />
              </div>
              <span className="mt-1 block text-[11px] leading-snug text-muted-foreground">主站展示价格，也是代理可设定的最高价。</span>
            </label>

            <label className="block">
              <span className="mb-1 block text-[12px] font-medium text-muted-foreground">代理成本价 / 拿货价（元）</span>
              <input name="affiliateCost" type="number" step="0.01" min="0" defaultValue={variant.affiliateCostCents ? (variant.affiliateCostCents / 100).toFixed(2) : ""} placeholder="不填 = 系统价" className={cn(input, "font-mono")} />
              <span className="mt-1 block text-[11px] leading-snug text-muted-foreground">代理拿货价，也是代理可设定的最低价。</span>
            </label>
            <label className="block">
              <span className="mb-1 block text-[12px] font-medium text-muted-foreground">交付方式</span>
              <select name="deliveryMode" defaultValue={variant.deliveryMode} className={select}>
                <option value="auto">自动发货（库存）</option>
                <option value="manual">人工发货</option>
              </select>
            </label>

            <label className="block">
              <span className="mb-1 block text-[12px] font-medium text-muted-foreground">每单最少</span>
              <input name="minQuantity" type="number" min="1" max="999" defaultValue={variant.minQuantity} className={cn(input, "font-mono")} />
            </label>
            <label className="block">
              <span className="mb-1 block text-[12px] font-medium text-muted-foreground">每单最多</span>
              <input name="maxQuantity" type="number" min="1" max="999" defaultValue={variant.maxQuantity} className={cn(input, "font-mono")} />
            </label>
            <label className="block">
              <span className="mb-1 block text-[12px] font-medium text-muted-foreground">排序</span>
              <input name="sort" type="number" defaultValue={variant.sort} className={cn(input, "font-mono")} />
            </label>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 self-end pb-1.5 text-[12px] text-muted-foreground sm:col-span-2">
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input type="checkbox" name="listed" value="1" defaultChecked={variant.listed} className="size-3.5 accent-emerald-500" />
                前台可购买
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input type="checkbox" name="affiliateEnabled" value="1" defaultChecked={variant.affiliateEnabled} className="size-3.5 accent-brand" />
                参与代理销售
              </label>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-foreground/[0.06] pt-3.5">
            <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
              <Sparkles className="size-3 text-brand" />
              库存 {variant.deliveryMode === "auto" ? variant.stock : "不限"} · 已售 {variant.sold}
            </span>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="inline-flex h-9 items-center rounded-lg border border-foreground/10 px-3 text-xs text-muted-foreground transition hover:text-foreground"
              >
                取消
              </button>
              <SubmitButton pendingText="保存中…">保存规格</SubmitButton>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
