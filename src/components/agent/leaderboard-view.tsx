"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Award, Check, Pencil, Trophy, X } from "lucide-react";
import { toast } from "sonner";
import { Segmented } from "./segmented";
import { PANEL } from "./promote-surface";
import { CountUp } from "@/components/site/count-up";
import { updateAgentNicknameAction } from "@/lib/actions/agent";
import { cn } from "@/lib/utils";

export type LeaderRow = {
  affiliateId: number | null;
  code: string;
  name: string;
  revenue: number;
  orders: number;
};

export type LeaderProduct = { id: number; name: string };

const AVATARS = [
  ["#8b5cf6", "#ec4899"],
  ["#06b6d4", "#3b82f6"],
  ["#f59e0b", "#f43f5e"],
  ["#10b981", "#14b8a6"],
  ["#a855f7", "#6366f1"],
  ["#f97316", "#eab308"],
];

function avatarColors(seed: string) {
  let h = 7;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return AVATARS[h % AVATARS.length];
}

function Avatar({ name, seed, size = 36, ring = false }: { name: string; seed: string; size?: number; ring?: boolean }) {
  const [from, to] = avatarColors(seed || name);
  return (
    <span
      style={{ width: size, height: size, backgroundImage: `linear-gradient(135deg, ${from}, ${to})`, fontSize: size * 0.4 }}
      className={cn(
        "grid shrink-0 place-items-center rounded-full font-semibold text-white shadow-[0_6px_16px_-8px_rgba(0,0,0,0.55)]",
        ring && "ring-2 ring-background ring-offset-1 ring-offset-foreground/[0.08]",
      )}
    >
      {(name || "A").slice(0, 1).toUpperCase()}
    </span>
  );
}

/** 金额 / 单数滚动数字：切换筛选时从 0 重新滚动到新值 */
function LeaderValue({ row, metric, delay = 0, className }: { row: LeaderRow; metric: "revenue" | "orders"; delay?: number; className?: string }) {
  if (metric === "orders") {
    return (
      <span className={className}>
        <CountUp value={row.orders} duration={700} delay={delay} /> 单
      </span>
    );
  }
  return (
    <span className={className}>
      ¥<CountUp value={row.revenue / 100} decimals={2} duration={820} delay={delay} />
    </span>
  );
}

const PERIODS = [
  { value: 1, label: "今日" },
  { value: 7, label: "本周" },
  { value: 30, label: "本月" },
  { value: 0, label: "全部" },
] as const;

/** 排行榜昵称：支持在当前卡片内直接改名 */
function OwnCard({
  own,
  ownIndex,
  agentId,
  agentName,
  productName,
  metric,
}: {
  own: LeaderRow | null;
  ownIndex: number;
  agentId: number;
  agentName: string;
  productName: string;
  metric: "revenue" | "orders";
}) {
  const router = useRouter();
  const [name, setName] = useState(agentName);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(agentName);
  const [pending, startTransition] = useTransition();

  function startEdit() {
    setDraft(name);
    setEditing(true);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const next = draft.trim().slice(0, 60);
    if (!next) {
      toast.error("昵称不能为空");
      return;
    }
    if (next === name) {
      setEditing(false);
      return;
    }
    startTransition(async () => {
      const res = await updateAgentNicknameAction(next);
      if (res.ok) {
        setName(res.nickname);
        setEditing(false);
        toast.success("昵称已更新");
        router.refresh();
      } else {
        toast.error(res.error);
      }
    });
  }

  return (
    <section className={cn(PANEL, "p-4 sm:p-5")}>
      <div className="flex items-center gap-3">
        <Avatar name={name} seed={`${agentId}-${own?.code ?? name}`} size={40} />
        <div className="min-w-0 flex-1">
          {editing ? (
            <form onSubmit={submit} className="flex items-center gap-1.5">
              <input
                autoFocus
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setEditing(false);
                }}
                maxLength={60}
                placeholder="输入新昵称"
                aria-label="排行榜昵称"
                className="h-8 min-w-0 flex-1 rounded-lg border border-brand/35 bg-background px-2.5 text-[12px] text-foreground outline-none ring-2 ring-brand/10 placeholder:text-muted-foreground/60"
              />
              <button
                type="submit"
                disabled={pending}
                aria-label="保存昵称"
                className="grid size-8 shrink-0 place-items-center rounded-lg bg-foreground text-background transition hover:opacity-90 disabled:opacity-50"
              >
                <Check className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                aria-label="取消修改"
                className="grid size-8 shrink-0 place-items-center rounded-lg border border-foreground/[0.08] text-muted-foreground transition hover:text-foreground"
              >
                <X className="size-3.5" />
              </button>
            </form>
          ) : (
            <>
              <div className="flex items-center gap-2 text-[13px] font-medium">
                <span className="truncate">{name}</span>
                <span className="shrink-0 rounded-full bg-brand/12 px-1.5 py-0.5 text-[10px] font-medium text-brand">你</span>
              </div>
              <div className="mt-0.5 truncate text-[11px] text-muted-foreground">
                {own ? `${productName} · 客户推广订单 · ${own.orders} 单` : "暂未上榜，客户通过你的链接成交后就会出现在这里。"}
              </div>
            </>
          )}
        </div>
        <div className="shrink-0 text-right">
          {own ? (
            <>
              <div className="font-mono text-[15px] font-semibold">
                <LeaderValue row={own} metric={metric} />
              </div>
              <div className="mt-0.5 inline-flex items-center gap-1 text-[10px] text-muted-foreground">
                <Award className="size-3 text-brand" /> 第 {ownIndex + 1} 名
              </div>
            </>
          ) : (
            <span className="inline-flex items-center rounded-full border border-foreground/[0.08] px-2.5 py-1 text-[11px] text-muted-foreground">未上榜</span>
          )}
          {!editing && (
            <div className="mt-1 flex justify-end">
              <button type="button" onClick={startEdit} className="inline-flex items-center gap-1 text-[10px] text-muted-foreground transition hover:text-brand">
                <Pencil className="size-2.5" /> 改名字
              </button>
            </div>
          )}
        </div>
      </div>
      {editing && <p className="mt-2 text-[10px] text-muted-foreground">昵称会同步显示在排行榜和你的店铺里。</p>}
    </section>
  );
}

export function LeaderboardView({
  products,
  rows,
  agentId,
  agentName,
  productId,
  metric,
  days,
}: {
  products: LeaderProduct[];
  rows: LeaderRow[];
  agentId: number;
  agentName: string;
  productId: number;
  metric: "revenue" | "orders";
  days: 0 | 1 | 7 | 30;
}) {
  const underlineId = useId();
  const top3 = rows.slice(0, 3);
  const rest = rows.slice(3);
  const ownIndex = rows.findIndex((r) => r.affiliateId === agentId);
  const own = ownIndex >= 0 ? rows[ownIndex] : null;
  const productName = products.find((p) => p.id === productId)?.name ?? "全部商品";
  const filterKey = `${productId}-${metric}-${days}`;

  const href = (patch: Record<string, string | number>) => {
    const params = new URLSearchParams({ metric, days: String(days) });
    if (productId > 0) params.set("product", String(productId));
    for (const [k, v] of Object.entries(patch)) params.set(k, String(v));
    return `/promote/leaderboard?${params.toString()}`;
  };

  const tabs = [{ id: 0, name: "全部商品" }, ...products.map((p) => ({ id: p.id, name: p.name }))];

  return (
    <div className="space-y-4">
      {/* 顶部筛选：商品页签 + 指标 / 周期分段 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="thin-scroll flex min-w-0 items-center gap-4 overflow-x-auto border-b border-transparent">
          {tabs.map((tab) => {
            const active = tab.id === productId;
            return (
              <Link
                key={tab.id}
                href={href({ product: tab.id })}
                scroll={false}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative shrink-0 pb-2 pt-1 text-[13px] transition-colors duration-200",
                  active ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {tab.name}
                {active && (
                  <motion.span
                    layoutId={underlineId}
                    className="absolute inset-x-0 -bottom-px h-[2px] rounded-full bg-foreground"
                    transition={{ type: "spring", stiffness: 460, damping: 38 }}
                  />
                )}
              </Link>
            );
          })}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Segmented
            size="sm"
            options={[
              { label: "销售额", href: href({ metric: "revenue" }), active: metric === "revenue" },
              { label: "单数", href: href({ metric: "orders" }), active: metric === "orders" },
            ]}
          />
          <Segmented
            size="sm"
            options={PERIODS.map((p) => ({ label: p.label, href: href({ days: p.value }), active: days === p.value }))}
          />
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={filterKey}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-4"
        >
          {rows.length === 0 ? (
            <section className={cn(PANEL, "flex flex-col items-center px-6 py-16 text-center")}>
              <span className="grid size-12 place-items-center rounded-2xl bg-foreground/[0.05]">
                <Trophy className="size-5 text-muted-foreground" />
              </span>
              <p className="mt-3 text-sm font-medium">这个商品还没有推广成交</p>
              <p className="mt-1 max-w-xs text-[12px] leading-relaxed text-muted-foreground">把专属链接或海报分享出去，第一笔客户订单就会出现在榜单里。</p>
              <Link href="/promote#promo-code" className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-full bg-foreground px-4 text-xs font-medium text-background transition hover:opacity-90">
                去拿推广链接 <ArrowUpRight className="size-3.5" />
              </Link>
            </section>
          ) : (
            <>
              {/* 前三名领奖台 */}
              <section className="relative overflow-hidden rounded-[24px] border border-foreground/[0.06] bg-gradient-to-b from-foreground/[0.025] via-transparent to-transparent px-3 pb-0 pt-7 sm:px-6 sm:pt-9">
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-[radial-gradient(ellipse_46%_100%_at_50%_100%,color-mix(in_oklch,var(--brand)_16%,transparent),transparent_72%)]" />
                <div className="relative flex items-end justify-center gap-2 sm:gap-5">
                  {[1, 0, 2].map((slot, col) => {
                    const row = top3[slot];
                    if (!row) return <div key={`empty-${slot}`} className="w-[74px] sm:w-28" />;
                    const first = slot === 0;
                    const me = row.affiliateId === agentId;
                    const pillarHeight = first ? "h-[128px] sm:h-[158px]" : slot === 1 ? "h-[92px] sm:h-[114px]" : "h-[70px] sm:h-[88px]";
                    const pillarWidth = first ? "w-[104px] sm:w-[132px]" : "w-[86px] sm:w-[108px]";
                    return (
                      <div key={row.affiliateId} className="lb-rise flex min-w-0 flex-col items-center" style={{ animationDelay: `${col * 70}ms` }}>
                        <div className="text-center">
                          <LeaderValue
                            row={row}
                            metric={metric}
                            delay={180 + col * 90}
                            className={cn("font-mono font-semibold tracking-tight", first ? "text-[16px] sm:text-[19px]" : "text-[13px] sm:text-[15px]")}
                          />
                          <div className="mt-1 max-w-[104px] truncate text-[11px] text-muted-foreground sm:max-w-[140px] sm:text-[12px]">
                            {row.name}
                            {me && <span className="ml-1 text-[10px] font-medium text-brand">你</span>}
                          </div>
                        </div>
                        <div className="mt-2.5">
                          <Avatar name={row.name} seed={`${row.affiliateId}-${row.code}`} size={first ? 54 : 42} ring={first} />
                        </div>
                        <div className={cn("mt-3 flex items-end justify-center", pillarHeight)}>
                          <div
                            className={cn(
                              "lb-pillar relative flex h-full flex-col items-center justify-start rounded-t-[16px] border border-b-0 border-foreground/[0.1] bg-gradient-to-b from-brand/[0.22] via-foreground/[0.06] to-foreground/[0.02] pt-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_-12px_30px_-24px_color-mix(in_oklch,var(--brand)_60%,transparent)] dark:border-white/[0.1] dark:from-white/[0.14] dark:via-white/[0.06] dark:to-white/[0.02] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]",
                              pillarWidth,
                            )}
                            style={{ animationDelay: `${180 + col * 90}ms` }}
                          >
                            <span className={cn("font-mono font-semibold leading-none text-foreground/[0.2] dark:text-white/[0.2]", first ? "text-[46px] sm:text-[56px]" : "text-[34px] sm:text-[42px]")}>{slot + 1}</span>
                            <span className="absolute inset-x-4 top-1.5 h-px bg-gradient-to-r from-transparent via-foreground/20 to-transparent dark:via-white/20" />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* 我的位置（可直接改名字） */}
              <OwnCard own={own} ownIndex={ownIndex} agentId={agentId} agentName={agentName} productName={productName} metric={metric} />

              {/* 第四名起 */}
              <section className={cn(PANEL, "overflow-hidden")}>
                <div className="flex items-center justify-between border-b border-foreground/[0.06] px-4 py-3 sm:px-5">
                  <span className="text-[12px] font-medium text-muted-foreground">第四名起</span>
                  <span className="font-mono text-[10px] text-muted-foreground/80">{rows.length} 位代理上榜</span>
                </div>
                {rest.length === 0 ? (
                  <div className="px-5 py-8 text-center text-[12px] text-muted-foreground">目前只有前 3 名有成交，继续加油。</div>
                ) : (
                  <div className="divide-y divide-foreground/[0.05]">
                    {rest.map((row, i) => {
                      const me = row.affiliateId === agentId;
                      return (
                        <div
                          key={row.affiliateId}
                          className={cn("promo-row flex items-center gap-3 px-4 py-3 sm:px-5", me && "bg-brand/[0.04]")}
                          style={{ "--i": Math.min(i, 14) } as React.CSSProperties}
                        >
                          <span className="w-6 shrink-0 font-mono text-[12px] text-muted-foreground">{i + 4}</span>
                          <Avatar name={row.name} seed={`${row.affiliateId}-${row.code}`} size={32} />
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-[12px] font-medium">
                              {row.name}
                              {me && <span className="ml-1 text-[10px] font-medium text-brand">你</span>}
                            </div>
                            <div className="mt-0.5 text-[10px] text-muted-foreground">{productName} · {row.orders} 单</div>
                          </div>
                          <LeaderValue row={row} metric={metric} delay={200 + i * 40} className="shrink-0 font-mono text-[12px] font-semibold" />
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
