"use client";

import { CheckCircle2, Clock3, Link2, PackageCheck, ReceiptText, ShieldCheck, Truck, Wallet, XCircle } from "lucide-react";
import { toast } from "sonner";
import { CopyButton } from "@/components/agent/copy-button";
import { SharedOrderBankCard } from "./shared-order-bank-card";
import { formatDateTimeMinute } from "@/lib/format";
import type { SharedOrderData } from "@/lib/orders";
import { cn } from "@/lib/utils";

const STATUS: Record<
  string,
  {
    label: string;
    badge: string;
    cardTone: string;
    icon: typeof CheckCircle2;
    hintTitle: string;
    hint: string;
  }
> = {
  pending: {
    label: "待支付",
    badge: "border-amber-500/25 bg-amber-500/10 text-amber-600 dark:text-amber-400",
    cardTone: "border-amber-300/30 bg-amber-400/15 text-amber-50",
    icon: Clock3,
    hintTitle: "订单待支付",
    hint: "这笔订单还没有完成支付，支付完成后交付内容会显示在这里。",
  },
  paid: {
    label: "待交付",
    badge: "border-sky-500/25 bg-sky-500/10 text-sky-600 dark:text-sky-400",
    cardTone: "border-sky-300/30 bg-sky-400/15 text-sky-50",
    icon: Truck,
    hintTitle: "已付款，等待交付",
    hint: "交付内容处理完成后会显示在这里，稍后刷新本页即可查看最新状态。",
  },
  delivered: {
    label: "已交付",
    badge: "border-emerald-500/25 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    cardTone: "border-emerald-300/35 bg-emerald-400/20 text-emerald-50",
    icon: CheckCircle2,
    hintTitle: "订单已完成",
    hint: "交付内容会显示在本页面，刷新后即可看到最新状态。",
  },
  closed: {
    label: "已关闭",
    badge: "border-foreground/10 bg-foreground/[0.05] text-muted-foreground",
    cardTone: "border-white/15 bg-white/10 text-white/75",
    icon: XCircle,
    hintTitle: "订单已关闭",
    hint: "这笔订单已超时关闭，如有疑问请联系为你下单的代理。",
  },
  refunded: {
    label: "已退款",
    badge: "border-rose-500/25 bg-rose-500/10 text-rose-600 dark:text-rose-400",
    cardTone: "border-rose-300/30 bg-rose-400/15 text-rose-50",
    icon: XCircle,
    hintTitle: "订单已退款",
    hint: "这笔订单已退款，如有疑问请联系为你下单的代理。",
  },
};

/** 步骤时间：MM/DD HH:mm:ss（北京时间） */
const fmtStep = (iso: string) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(d);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("month")}/${get("day")} ${get("hour")}:${get("minute")}:${get("second")}`;
};

export function SharedOrderView({ order, brandName, logoUrl }: { order: SharedOrderData; brandName: string; logoUrl?: string }) {
  const status = STATUS[order.status] ?? STATUS.closed;
  const StatusIcon = status.icon;
  const allContent = order.deliveryItems.join("\n\n---\n\n");
  const delivered = order.status === "delivered";

  const steps = [
    { label: "下单", icon: ReceiptText, at: order.createdAt },
    { label: "付款", icon: Wallet, at: order.paidAt },
    { label: "交付", icon: PackageCheck, at: order.deliveredAt },
  ];

  const metaRows: Array<[string, string]> = [
    ["订单编号", order.orderNo],
    ["下单时间", formatDateTimeMinute(order.createdAt)],
    ["付款时间", order.paidAt ? formatDateTimeMinute(order.paidAt) : "—"],
    ["交付时间", order.deliveredAt ? formatDateTimeMinute(order.deliveredAt) : "—"],
  ];

  async function copyShareLink() {
    await navigator.clipboard.writeText(window.location.href);
    toast.success("订单链接已复制");
  }

  return (
    <div className="mx-auto max-w-5xl px-4 pb-14 pt-6 sm:px-6 sm:pt-10">
      {/* 顶部提示 */}
      <p className="text-[11px] leading-relaxed text-muted-foreground">订单链接拿到的人都能查看这张订单和交付内容，请不要转发给他人。</p>

      {/* 三步进度：下单 → 付款 → 交付 */}
      <div className="mt-4 grid grid-cols-3 gap-3 sm:gap-6">
        {steps.map((step) => {
          const done = Boolean(step.at);
          const StepIcon = step.icon;
          return (
            <div key={step.label} className="min-w-0">
              <div className="h-[3px] overflow-hidden rounded-full bg-foreground/[0.07]">
                <span className={cn("block h-full rounded-full bg-gradient-to-r from-brand to-brand-2 transition-[width] duration-700 ease-out", done ? "w-full" : "w-0")} />
              </div>
              <div className="mt-2.5 flex items-center gap-1.5">
                <StepIcon className={cn("size-3.5 shrink-0", done ? "text-brand" : "text-muted-foreground/50")} />
                <span className={cn("truncate text-[12px] font-medium", done ? "text-foreground" : "text-muted-foreground/70")}>{step.label}</span>
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-muted-foreground">{step.at ? fmtStep(step.at) : "待完成"}</div>
            </div>
          );
        })}
      </div>

      {/* 主卡片：左凭证卡，右订单信息 */}
      <section className="mt-5 overflow-hidden rounded-[28px] border border-foreground/[0.07] bg-white/85 shadow-[0_30px_80px_-60px_rgba(50,30,120,0.45)] backdrop-blur-xl dark:bg-white/[0.035]">
        <div className="grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
          {/* 左侧：凭证卡 + 操作 */}
          <div className="flex flex-col items-center justify-center gap-5 px-5 py-7 sm:px-8 sm:py-9">
            <SharedOrderBankCard order={order} brandName={brandName} logoUrl={logoUrl} statusLabel={status.label} statusTone={status.cardTone} delivered={delivered} />
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {order.deliveryItems.length > 0 && (
                <CopyButton
                  value={allContent}
                  label="复制交付内容"
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-gradient-to-r from-brand to-brand-2 px-5 text-[12px] font-medium text-white shadow-[0_12px_28px_-14px_var(--brand)] transition hover:opacity-95 active:scale-[0.98]"
                />
              )}
              <button
                type="button"
                onClick={copyShareLink}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-foreground/[0.1] bg-background/60 px-5 text-[12px] text-foreground/80 backdrop-blur transition hover:border-foreground/25 hover:text-foreground"
              >
                <Link2 className="size-3.5" /> 复制订单链接
              </button>
            </div>
            <p className="px-2 text-center text-[10px] leading-relaxed text-muted-foreground">
              {delivered ? "如果交付内容没有立即生效，请稍后刷新本页或联系为你下单的代理。" : status.hint}
            </p>
          </div>

          {/* 右侧：订单信息 */}
          <div className="border-t border-foreground/[0.06] px-5 py-6 sm:px-7 lg:border-l lg:border-t-0">
            <div className="flex items-center gap-3">
              <span className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-2xl border border-foreground/[0.07] bg-foreground/[0.03] p-1.5">
                {order.productImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={order.productImage} alt={order.productName} className="size-full object-contain" />
                ) : (
                  <span className="text-base font-semibold">{order.productName.slice(0, 1)}</span>
                )}
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-semibold tracking-tight">{order.productName}</div>
                <div className="mt-0.5 truncate text-[11px] text-muted-foreground">
                  {order.variantName} · {order.quantity} 份
                </div>
              </div>
              <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-medium", status.badge)}>
                <StatusIcon className="size-3" /> {status.label}
              </span>
            </div>

            <div className="mt-5 border-t border-foreground/[0.06]">
              {metaRows.map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-4 border-b border-foreground/[0.05] py-2.5 text-[12px]">
                  <span className="shrink-0 text-muted-foreground">{label}</span>
                  <span className="truncate text-right text-foreground/90">{value}</span>
                </div>
              ))}
              {order.buyerInput && (
                <div className="flex items-center justify-between gap-4 border-b border-foreground/[0.05] py-2.5 text-[12px]">
                  <span className="shrink-0 text-muted-foreground">{order.buyerInputLabel || "下单信息"}</span>
                  <span className="truncate text-right font-mono text-foreground/90">{order.buyerInput}</span>
                </div>
              )}
            </div>

            <div className="mt-4 flex items-end justify-between gap-3">
              <div>
                <div className="text-[11px] text-muted-foreground">交付内容</div>
                <div className="mt-0.5 text-[10px] text-muted-foreground/80">{delivered ? "请及时保存，避免链接或信息泄露" : status.hint}</div>
              </div>
              <div className="shrink-0 font-mono text-[26px] font-semibold leading-none tracking-tight">
                {delivered ? `${order.deliveryItems.length} 份` : "—"}
              </div>
            </div>

            <div className="mt-5 rounded-2xl border border-foreground/[0.06] bg-foreground/[0.02] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[12px] font-medium">
                  <ShieldCheck className="size-3.5 text-brand" /> 售后保障
                </span>
                <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">本单可查</span>
              </div>
              <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                订单链接长期有效，交付内容会显示在本页面，刷新即可查看最新状态。如遇问题请联系为你下单的代理或平台客服。
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 交付内容 */}
      {delivered && order.deliveryItems.length > 0 ? (
        <section className="mt-4 overflow-hidden rounded-[24px] border border-foreground/[0.07] bg-white/85 backdrop-blur-xl dark:bg-white/[0.035]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-foreground/[0.06] px-4 py-3.5 sm:px-5">
            <div className="flex items-center gap-2 text-[13px] font-semibold">
              <PackageCheck className="size-4 text-brand" /> 交付内容
              <span className="rounded-full bg-foreground/[0.05] px-1.5 py-0.5 font-mono text-[10px] font-normal text-muted-foreground">{order.deliveryItems.length}</span>
            </div>
            <CopyButton
              value={allContent}
              label="复制全部"
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-foreground px-3.5 text-[11px] font-medium text-background transition hover:opacity-90"
            />
          </div>
          <div className="space-y-2.5 p-4 sm:p-5">
            {order.deliveryItems.map((item, index) => (
              <article key={index} className="overflow-hidden rounded-2xl border border-foreground/[0.07] bg-background/50">
                <div className="flex items-center justify-between border-b border-foreground/[0.05] px-3.5 py-2.5">
                  <span className="inline-flex items-center gap-2 text-[11px] font-medium">
                    <span className="grid size-5 place-items-center rounded-md bg-foreground font-mono text-[10px] text-background">{index + 1}</span>
                    第 {index + 1} 份
                  </span>
                  <CopyButton
                    value={item}
                    label="复制"
                    className="inline-flex h-7 items-center gap-1 rounded-lg px-2 text-[11px] text-muted-foreground transition hover:bg-foreground/[0.06] hover:text-foreground"
                  />
                </div>
                <pre className="whitespace-pre-wrap break-all px-3.5 py-3 font-mono text-[12px] leading-relaxed text-foreground/85">{item}</pre>
              </article>
            ))}
          </div>
        </section>
      ) : (
        <section className="mt-4 flex items-start gap-3 rounded-[24px] border border-foreground/[0.07] bg-white/85 p-5 backdrop-blur-xl dark:bg-white/[0.035]">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-foreground/[0.05]">
            <StatusIcon className="size-4 text-muted-foreground" />
          </span>
          <div>
            <div className="text-[13px] font-medium">{status.hintTitle}</div>
            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{status.hint}</p>
          </div>
        </section>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 px-1 text-[10px] text-muted-foreground">
        <span>下单时间：{formatDateTimeMinute(order.createdAt)}</span>
        {order.deliveredAt && <span>完成时间：{formatDateTimeMinute(order.deliveredAt)}</span>}
      </div>
    </div>
  );
}
