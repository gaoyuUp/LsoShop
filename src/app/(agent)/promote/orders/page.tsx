import Link from "next/link";
import { ArrowUpRight, Download, Package, ReceiptText } from "lucide-react";
import { Segmented } from "@/components/agent/segmented";
import { PANEL } from "@/components/agent/promote-surface";
import { agentCommissionSummary, agentOrderStats, agentOrders } from "@/lib/affiliate";
import { requireAffiliate } from "@/lib/auth/affiliate-server";
import { startOfShanghaiDay } from "@/lib/admin-data";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

const PERIODS = [
  { value: 0, label: "全部" },
  { value: 7, label: "近 7 天" },
  { value: 30, label: "近 30 天" },
  { value: 90, label: "近 90 天" },
] as const;
const STATUS: Record<string, { label: string; tone: string }> = {
  pending: { label: "待支付", tone: "bg-amber-500/10 text-amber-600 dark:text-amber-400" },
  paid: { label: "待发货", tone: "bg-sky-500/10 text-sky-600 dark:text-sky-400" },
  delivered: { label: "已交付", tone: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" },
  closed: { label: "已关闭", tone: "bg-black/[0.05] text-muted-foreground dark:bg-white/[0.07]" },
  refunded: { label: "已退款", tone: "bg-rose-500/10 text-rose-600 dark:text-rose-400" },
};

function maskEmail(email: string) {
  const [name, domain] = email.split("@");
  return domain ? `${name.slice(0, 2)}***@${domain}` : email || "—";
}
const day = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Shanghai" }).format(d);
const clock = (d: Date) => new Intl.DateTimeFormat("zh-CN", { timeZone: "Asia/Shanghai", hour: "2-digit", minute: "2-digit", hour12: false }).format(d);

export default async function AgentOrdersPage({ searchParams }: PageProps<"/promote/orders">) {
  const agent = await requireAffiliate();
  const sp = await searchParams;
  const scope = sp.scope === "self" ? "self" : "customers";
  const period = PERIODS.some((p) => p.value === Number(sp.period)) ? (Number(sp.period) as 0 | 7 | 30 | 90) : 0;
  const from = period > 0 ? startOfShanghaiDay(-(period - 1)) : undefined;
  const [orders, stats, summary] = await Promise.all([
    agentOrders(agent.id, scope, from),
    agentOrderStats(agent.id, scope, from),
    agentCommissionSummary(agent.id),
  ]);
  const groups = new Map<string, typeof orders>();
  for (const order of orders) {
    const list = groups.get(day(order.createdAt)) ?? [];
    list.push(order);
    groups.set(day(order.createdAt), list);
  }

  return (
    <div className="space-y-4">
      <h1 className="sr-only">推广订单</h1>

      <section className={cn(PANEL, "p-5 sm:p-6")}>
        <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-4 sm:divide-x sm:divide-foreground/[0.06]">
          {[
            { label: "总订单", value: String(stats.total), note: scope === "self" ? "我的订单" : "客户推广订单" },
            { label: "有效订单数", value: String(stats.validOrders), note: "已付款 / 已交付" },
            { label: "销售额", value: `¥${formatPrice(stats.revenue)}`, note: "已付款 / 已交付" },
            { label: "累计佣金", value: `¥${formatPrice(summary.balance.totalCents)}`, note: `本月 ¥${formatPrice(summary.month.amount)}` },
          ].map((c, i) => (
            <div key={c.label} className={cn(i > 0 && "sm:pl-4")}>
              <div className="text-[11px] text-muted-foreground">{c.label}</div>
              <div className="mt-1 font-mono text-[22px] font-semibold tracking-tight">{c.value}</div>
              <div className="mt-0.5 text-[10px] text-muted-foreground">{c.note}</div>
            </div>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Segmented
          options={[
            { label: "客户的单", href: `/promote/orders?scope=customers&period=${period}`, active: scope === "customers" },
            { label: "我下的单", href: `/promote/orders?scope=self&period=${period}`, active: scope === "self" },
          ]}
        />
        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            size="sm"
            options={PERIODS.map((p) => ({ label: p.label, href: `/promote/orders?scope=${scope}&period=${p.value}`, active: period === p.value }))}
          />
          <Link
            href={`/api/agent/orders/export?scope=${scope}&period=${period}`}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-foreground/[0.08] px-3 text-[11px] text-muted-foreground transition hover:border-foreground/20 hover:text-foreground"
          >
            <Download className="size-3.5" /> 导出
          </Link>
        </div>
      </div>

      <section className={cn(PANEL, "overflow-hidden")}>
        {orders.length === 0 ? (
          <div className="flex flex-col items-center px-5 py-16 text-center">
            <span className="grid size-12 place-items-center rounded-2xl bg-black/[0.04] dark:bg-white/[0.06]"><Package className="size-5 text-muted-foreground" /></span>
            <p className="mt-3 text-sm font-medium">{scope === "customers" ? "还没有客户推广订单" : "还没有你自己的订单"}</p>
            <p className="mt-1 max-w-sm text-[12px] leading-relaxed text-muted-foreground">{scope === "customers" ? "客户使用你的推广链接下单并完成付款后，订单会出现在这里。" : "你通过自己的推广链接购买时，会记为自购订单，同样按利润计入佣金。"}</p>
            <Link href={`/r/${agent.code}`} target="_blank" className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-xl bg-foreground px-4 text-xs font-medium text-background">去我的店铺 <ArrowUpRight className="size-3.5" /></Link>
          </div>
        ) : (
          <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
            {[...groups.entries()].map(([date, list]) => (
              <div key={date}>
                <div className="flex items-center gap-2 bg-black/[0.018] px-4 py-2 text-[11px] text-muted-foreground dark:bg-white/[0.02] sm:px-5"><ReceiptText className="size-3.5" /> {date}<span className="ml-auto font-mono">{list.length} 单</span></div>
                {list.map((order) => {
                  const s = STATUS[order.status] ?? STATUS.closed;
                  return (
                    <Link key={order.id} href={`/promote/orders/${order.orderNo}`} className="flex flex-wrap items-center gap-x-4 gap-y-1.5 px-4 py-3.5 transition hover:bg-black/[0.02] dark:hover:bg-white/[0.025] sm:px-5">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[13px] font-medium">{order.productName}</span>
                          <span className="text-[11px] text-muted-foreground">{order.variantName}</span>
                          {order.orderType === "self" && <span className="rounded-full bg-black/[0.05] px-1.5 py-0.5 text-[10px] text-muted-foreground dark:bg-white/[0.08]">自购</span>}
                        </div>
                        <div className="mt-1 flex flex-wrap gap-x-2 gap-y-1 text-[11px] text-muted-foreground">
                          <span>{maskEmail(order.email)}</span><span>·</span><span>{order.quantity} 份</span><span>·</span><span>{clock(order.createdAt)}</span>
                          {order.src && <><span>·</span><span>src: {order.src}</span></>}
                          {order.priceCodeValue && <><span>·</span><span>价位码 {order.priceCodeValue}</span></>}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-mono text-[13px] font-semibold">¥{formatPrice(order.totalCents)}</div>
                        <div className="mt-1 flex items-center justify-end gap-1.5"><span className={cn("rounded-full px-1.5 py-0.5 text-[10px]", s.tone)}>{s.label}</span>{(order.status === "paid" || order.status === "delivered") && order.commissionCents > 0 && <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400">+¥{formatPrice(order.commissionCents)}</span>}</div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </section>

      {stats.products.length > 0 && (
        <section className={cn(PANEL, "p-5 sm:p-6")}>
          <h2 className="text-sm font-semibold">商品成交分布</h2>
          <div className="mt-3 space-y-2">
            {stats.products.map((p) => {
              const max = Math.max(...stats.products.map((x) => x.n), 1);
              return <div key={p.name} className="flex items-center gap-3 text-[11px]"><span className="w-28 truncate text-muted-foreground">{p.name}</span><div className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/[0.05] dark:bg-white/[0.07]"><div className="h-full rounded-full bg-gradient-to-r from-brand/55 to-brand-2/40" style={{ width: `${(p.n / max) * 100}%` }} /></div><span className="w-10 text-right font-mono">{p.n} 单</span></div>;
            })}
          </div>
        </section>
      )}
    </div>
  );
}
