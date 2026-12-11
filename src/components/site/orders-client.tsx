"use client";
/* eslint-disable react-hooks/set-state-in-effect -- 挂载后读取本机订单属于外部状态同步 */
import { motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Clock3,
  KeyRound,
  Loader2,
  PackageSearch,
  ReceiptText,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { ORDER_STATUS } from "@/lib/format";
import { formatPrice } from "@/lib/format";
import { clearLocalOrders, findLocalToken, getLocalOrders, removeLocalOrder, saveLocalOrder, type LocalOrder } from "@/lib/local-orders";
import { useT } from "@/i18n/provider";
import { useAgentOrderRef } from "./use-agent-order-ref";
import { ConfirmDialog } from "./confirm-dialog";
import { cn } from "@/lib/utils";

type LiveOrder = {
  orderNo: string;
  status: string;
  deliveredAt: string | null;
  orderType?: "normal" | "self" | "affiliate";
  agentScope?: "normal" | "self" | "affiliate" | null;
};
type AgentInfo = { nickname: string; code: string };

const dateFmt = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const STATUS_STYLE: Record<string, string> = {
  pending: "bg-amber-500/12 text-amber-600 dark:text-amber-400",
  paid: "bg-sky-500/12 text-sky-600 dark:text-sky-400",
  delivered: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
  closed: "bg-foreground/8 text-muted-foreground",
  refunded: "bg-rose-500/12 text-rose-600 dark:text-rose-400",
};

const SOURCE_META: Record<"self" | "affiliate", { label: string; className: string }> = {
  self: { label: "代理自购", className: "bg-brand/10 text-brand" },
  affiliate: { label: "客户订单", className: "bg-sky-500/10 text-sky-600 dark:text-sky-400" },
};

export function OrdersClient({ title, desc, agent }: { title: string; desc: string; agent: AgentInfo | null }) {
  const t = useT();
  const router = useRouter();
  const { refQuery, productsHref } = useAgentOrderRef();
  const orderHref = (orderNo: string) => `/order/${orderNo}${refQuery}`;
  const [local, setLocal] = useState<LocalOrder[]>([]);
  const [live, setLive] = useState<Record<string, LiveOrder>>({});
  const [mounted, setMounted] = useState(false);
  const [orderNo, setOrderNo] = useState("");
  const [credential, setCredential] = useState("");
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setMounted(true);
    const list = getLocalOrders();
    setLocal(list);
    if (list.length === 0) return;
    fetch("/api/orders/batch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: list.map((o) => ({ orderNo: o.orderNo, token: o.token })) }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { orders?: LiveOrder[] } | null) => {
        if (!data?.orders) return;
        setLive(Object.fromEntries(data.orders.map((o) => [o.orderNo, o])));
      })
      .catch(() => {});
  }, []);

  const sorted = useMemo(
    () => [...local].sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1)),
    [local],
  );

  function remove(no: string) {
    removeLocalOrder(no);
    setLocal(getLocalOrders());
    toast.success(t.orders.remove + " ✓");
  }

  function clearAll() {
    clearLocalOrders();
    setLocal([]);
    toast.success("已清空本机订单");
  }

  async function lookup(e: React.FormEvent) {
    e.preventDefault();
    const no = orderNo.trim().toUpperCase();
    const cred = credential.trim();
    if (!no || !cred) return;
    setSearching(true);
    setError("");
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(no)}/lookup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential: cred }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || t.order.notFound);
      if (agent) {
        sessionStorage.setItem(`lso:cred:${no}`, cred);
      } else if (!cred.includes("@")) {
        // 口令查询：顺手把订单保存到本机
        if (findLocalToken(no) === null) {
          saveLocalOrder({
            orderNo: no,
            token: cred.toUpperCase(),
            productName: data.productName,
            variantName: data.variantName,
            totalCents: data.totalCents,
            createdAt: data.createdAt,
            orderType: data.orderType,
          });
        }
        localStorage.setItem(`lso:cred:${no}`, cred.toUpperCase());
      } else {
        sessionStorage.setItem(`lso:cred:${no}`, cred);
      }
      router.push(orderHref(no));
    } catch (err) {
      setError(err instanceof Error ? err.message : t.order.notFound);
      setSearching(false);
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-6 sm:px-6 sm:pt-8">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
      >
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-foreground/10 bg-foreground/[0.03] px-3 py-1 text-xs text-muted-foreground">
            <ReceiptText className="size-3.5" />
            ORDERS
          </div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">{desc}</p>
        </div>
        <Link
          href={productsHref}
          className="inline-flex h-10 w-fit items-center gap-2 rounded-full border border-foreground/10 px-4 text-sm text-muted-foreground transition hover:border-foreground/25 hover:text-foreground"
        >
          <Sparkles className="size-4" />
          {t.orders.emptyAction}
        </Link>
      </motion.div>

      {agent && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
          className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand/20 bg-brand/[0.045] px-4 py-3"
        >
          <div className="flex min-w-0 flex-1 items-start gap-2.5">
            {/* -mt-3px：让 24px 图标块的视觉中心落在 18px 行高的首行中线上，单行时齐平、多行时贴首行 */}
            <span className="-mt-[3px] grid size-6 shrink-0 place-items-center rounded-lg bg-brand/10 text-brand">
              <Sparkles className="size-3.5" />
            </span>
            <p className="text-xs leading-relaxed text-muted-foreground">
              已登录代理账号{agent.nickname ? `（${agent.nickname}）` : ""}。代理登录状态下，新订单不会记录到本机；这里仅显示登录前保存在本机的订单。自购和客户订单请在推广中心查看。
            </p>
          </div>
          <Link
            href="/promote/orders"
            className="inline-flex h-8 w-full shrink-0 items-center justify-center gap-1.5 rounded-full bg-foreground px-3.5 text-[11px] font-medium text-background transition hover:opacity-90 active:scale-[0.98] sm:w-auto"
          >
            去推广中心
            <ArrowRight className="size-3" />
          </Link>
        </motion.div>
      )}

      <div className="mt-9 grid gap-5 lg:grid-cols-[1.45fr_1fr]">
        {/* 本机订单 */}
        <motion.section
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
          className="glass overflow-hidden rounded-[28px]"
        >
          <div className="flex items-center justify-between border-b border-foreground/[0.07] px-5 py-4">
            <div className="flex items-center gap-2 text-sm font-medium">
              <Clock3 className="size-4 text-brand" />
              {t.orders.local}
            </div>
            <div className="flex items-center gap-3">
              {sorted.length > 0 && (
                <ConfirmDialog
                  trigger={
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] text-muted-foreground transition hover:bg-rose-500/10 hover:text-rose-500"
                    >
                      <Trash2 className="size-3" />
                      清空
                    </button>
                  }
                  title="清空本机订单？"
                  description="只会清除这台设备上保存的订单记录，不影响订单本身。共享设备上请谨慎操作，清除后需要订单号 + 查询口令才能重新查单。"
                  confirmText="确认清空"
                  onConfirm={clearAll}
                />
              )}
              <span className="font-mono text-xs text-muted-foreground">
                {String(sorted.length).padStart(2, "0")}
              </span>
            </div>
          </div>

          {!mounted ? (
            <div className="space-y-3 p-5">
              {[0, 1].map((i) => (
                <div key={i} className="h-24 animate-pulse rounded-2xl bg-foreground/[0.04]" />
              ))}
            </div>
          ) : sorted.length === 0 ? (
            <div className="flex flex-col items-center px-6 py-16 text-center">
              <div className="grid size-14 place-items-center rounded-2xl bg-foreground/[0.04]">
                <PackageSearch className="size-6 text-muted-foreground" />
              </div>
              <p className="mt-4 text-sm font-medium">{t.orders.empty}</p>
              <Link
                href={productsHref}
                className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-full bg-foreground px-4 text-xs font-medium text-background transition hover:scale-[1.03]"
              >
                {t.orders.emptyAction}
                <ArrowRight className="size-3.5" />
              </Link>
            </div>
          ) : (
            <>
              <ul className="thin-scroll divide-y divide-foreground/[0.06] overscroll-contain lg:max-h-[min(408px,calc(100vh-24rem))] lg:overflow-y-auto">
              {sorted.map((o) => {
                const liveOrder = live[o.orderNo];
                const status = liveOrder?.status ?? "pending";
                const meta = ORDER_STATUS[status] ?? { label: status, tone: "zinc" as const };
                const scope = agent ? liveOrder?.agentScope ?? null : null;
                const source = scope === "self" || scope === "affiliate" ? SOURCE_META[scope] : null;
                return (
                  <li key={o.orderNo} className="group relative p-4 transition-colors hover:bg-foreground/[0.025] sm:p-5">
                    <Link href={orderHref(o.orderNo)} className="block">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate text-[15px] font-medium">{o.productName}</span>
                            <span
                              className={cn(
                                "rounded-full px-2 py-0.5 text-[11px] font-medium",
                                STATUS_STYLE[status] ?? STATUS_STYLE.closed,
                              )}
                            >
                              {meta.label}
                            </span>
                            {source && (
                              <span
                                className={cn(
                                  "rounded-full px-2 py-0.5 text-[10px] font-medium",
                                  source.className,
                                )}
                              >
                                {source.label}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 truncate text-xs text-muted-foreground">
                            {o.variantName} · {o.orderNo}
                          </p>
                        </div>
                        <div className="shrink-0 text-right">
                          <div className="font-mono text-lg font-semibold leading-none">¥{formatPrice(o.totalCents)}</div>
                          <div className="mt-1 text-[11px] text-muted-foreground">
                            {dateFmt.format(new Date(o.createdAt))}
                          </div>
                        </div>
                      </div>
                    </Link>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                        {status === "delivered" ? (
                          <>
                            <KeyRound className="size-3.5 text-emerald-500" />
                            {t.order.deliveredDesc}
                          </>
                        ) : (
                          <>
                            <Clock3 className="size-3.5" />
                            {status === "pending" ? t.order.waitingPay : meta.label}
                          </>
                        )}
                      </span>
                      <div className="flex items-center gap-1">
                        {source && agent && (
                          <Link
                            href={`/promote/orders/${o.orderNo}`}
                            className="inline-flex h-8 items-center rounded-full px-2.5 text-[11px] text-muted-foreground transition hover:bg-foreground/[0.06] hover:text-foreground"
                          >
                            推广中心
                          </Link>
                        )}
                        <ConfirmDialog
                          trigger={
                            <button
                              type="button"
                              title={t.orders.remove}
                              className="grid size-8 place-items-center rounded-full text-muted-foreground opacity-60 transition hover:bg-rose-500/10 hover:text-rose-500 group-hover:opacity-100"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          }
                          title="移除本机订单？"
                          description="只会从这台设备的「我的订单」中移除，不会影响订单本身和已交付内容。你仍可以用订单号 + 查询口令，或订单号 + 下单邮箱重新查询。"
                          confirmText="确认移除"
                          onConfirm={() => remove(o.orderNo)}
                        />
                        <Link
                          href={orderHref(o.orderNo)}
                          className="inline-flex h-8 items-center gap-1 rounded-full bg-foreground/[0.06] px-3 text-xs font-medium transition hover:bg-foreground/[0.1]"
                        >
                          {status === "pending" ? t.order.waitingPay : "查看"}
                          <ArrowRight className="size-3" />
                        </Link>
                      </div>
                    </div>
                  </li>
                );
              })}
              </ul>
              {sorted.length > 3 && (
                <div className="hidden items-center justify-between border-t border-foreground/[0.07] px-5 py-2.5 text-[11px] text-muted-foreground lg:flex">
                  <span>共 {sorted.length} 单</span>
                  <span>滚动查看全部</span>
                </div>
              )}
            </>
          )}
        </motion.section>

        {/* 查询与账号 */}
        <div className="space-y-5">
          <motion.section
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="glass rounded-[28px] p-5 sm:p-6"
          >
            <div className="flex items-center gap-2 text-sm font-medium">
              <Search className="size-4 text-brand" />
              {t.orders.lookup}
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              付款完成后订单页会显示 12 位查询口令；换设备可用「订单号 + 口令」或「订单号 + 下单邮箱」查询。
            </p>
            <form onSubmit={lookup} className="mt-5 space-y-3">
              <label className="block">
                <span className="mb-1.5 block text-xs text-muted-foreground">{t.orders.orderNo}</span>
                <input
                  value={orderNo}
                  onChange={(e) => setOrderNo(e.target.value.toUpperCase())}
                  placeholder={t.orders.orderNoPlaceholder}
                  autoComplete="off"
                  spellCheck={false}
                  className="h-11 w-full rounded-xl border border-foreground/10 bg-background/50 px-3.5 font-mono text-sm uppercase outline-none transition placeholder:font-sans placeholder:normal-case placeholder:text-muted-foreground/60 focus:border-transparent focus:ring-[1.5px] focus:ring-brand dark:bg-foreground/[0.03]"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs text-muted-foreground">{t.orders.credential}</span>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground/60" />
                  <input
                    value={credential}
                    onChange={(e) => setCredential(e.target.value)}
                    placeholder={t.orders.credentialPlaceholder}
                    autoComplete="off"
                    spellCheck={false}
                    className="h-11 w-full rounded-xl border border-foreground/10 bg-background/50 pl-10 pr-3.5 text-sm outline-none transition placeholder:text-muted-foreground/60 focus:border-transparent focus:ring-[1.5px] focus:ring-brand dark:bg-foreground/[0.03]"
                  />
                </div>
              </label>
              {error && <p className="rounded-lg bg-rose-500/10 px-3 py-2 text-xs text-rose-600 dark:text-rose-400">{error}</p>}
              <button
                type="submit"
                disabled={searching || !orderNo.trim() || !credential.trim()}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-foreground text-sm font-medium text-background transition hover:opacity-90 active:scale-[0.99] disabled:opacity-40"
              >
                {searching ? <Loader2 className="size-4 animate-spin" /> : <Search className="size-4" />}
                {searching ? t.common.loading : t.orders.submit}
              </button>
            </form>
          </motion.section>
        </div>
      </div>
    </div>
  );
}
