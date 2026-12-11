import Link from "next/link";
import QRCode from "qrcode";
import { ArrowRight, Check, BarChart3, ChevronDown, CircleUserRound, Clock3, Crown, Link2, Sparkles, TrendingUp, Users, Wallet } from "lucide-react";
import { AgentPromoCard } from "@/components/agent/promo-card";
import { PromoEffectPanel } from "@/components/agent/promo-effect-panel";
import { agentBalance, agentChannelStats, agentCommissionSummary, agentHasClicks, agentPendingWithdrawal, agentPromoEffect, getPromoSettings } from "@/lib/affiliate";
import { absoluteUrl } from "@/lib/seo";
import { requireAffiliate } from "@/lib/auth/affiliate-server";
import { startOfShanghaiDay } from "@/lib/admin-data";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { getSiteConfig } from "@/lib/site-config";

const DAYS = [1, 7, 30, 90] as const;

function money(cents: number) {
  return `¥${formatPrice(cents)}`;
}

function StatCard({ label, value, hint, icon: Icon }: { label: string; value: string; hint: string; icon: typeof TrendingUp }) {
  return (
    <div className="rounded-2xl border border-black/[0.06] bg-white p-4 dark:border-white/[0.08] dark:bg-white/[0.04]">
      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
        <span>{label}</span>
        <Icon className="size-3.5 text-brand" />
      </div>
      <div className="mt-2 font-mono text-2xl font-semibold tracking-tight">{value}</div>
      <div className="mt-1 text-[11px] text-muted-foreground">{hint}</div>
    </div>
  );
}

export default async function PromoteOverviewPage({ searchParams }: PageProps<"/promote">) {
  const agent = await requireAffiliate();
  const sp = await searchParams;
  const days = (DAYS.includes(Number(sp.days) as (typeof DAYS)[number]) ? Number(sp.days) : 1) as 1 | 7 | 30 | 90;

  const [summary, balance, pending, effectList, channelList, settings, hasVisit, site] = await Promise.all([
    agentCommissionSummary(agent.id),
    agentBalance(agent.id),
    agentPendingWithdrawal(agent.id),
    // 一次把 4 个周期都取回来，前端切周期就是纯本地切换，不重新请求也不跳页
    Promise.all(DAYS.map((d) => agentPromoEffect(agent.id, d))),
    Promise.all(DAYS.map((d) => agentChannelStats(agent.id, startOfShanghaiDay(-(d - 1))))),
    getPromoSettings(),
    agentHasClicks(agent.id),
    getSiteConfig(),
  ]);

  const effectsByDays = Object.fromEntries(DAYS.map((d, i) => [String(d), effectList[i]]));
  const channelsByDays = Object.fromEntries(DAYS.map((d, i) => [String(d), channelList[i]]));

  const link = absoluteUrl(`/r/${agent.code}`);
  const qrDataUrl = await QRCode.toDataURL(link, {
    width: 320,
    margin: 1,
    color: { dark: "#17151f", light: "#ffffff" },
  });
  const hasContact = Boolean(agent.wechat || agent.wechatQr || agent.qq || agent.telegram);
  const hasCommission = balance.totalCents > 0 || balance.pendingCents > 0;
  const stepsDone = Number(hasContact) + Number(hasVisit) + Number(hasCommission);
  const canWithdraw = !pending && balance.availableCents >= settings.minWithdrawCents && agent.status === "active";
  const withdrawReason = pending
    ? "有一笔提现申请正在处理中"
    : balance.availableCents < settings.minWithdrawCents
      ? `可提现金额不足 ${money(settings.minWithdrawCents)}`
      : agent.status !== "active"
        ? "代理账号当前不可提现"
        : "";

  return (
    <div className="scroll-smooth space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground">Overview</div>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">推广概览</h1>
          <p className="mt-1 text-[13px] text-muted-foreground">
            欢迎回来，{agent.nickname || agent.email.split("@")[0]}
            。今天也一起把好价分享出去。
          </p>
        </div>
        <Link
          href={`/r/${agent.code}`}
          target="_blank"
          className="inline-flex h-9 w-fit items-center gap-1.5 rounded-xl border border-black/[0.08] px-3 text-xs transition hover:border-black/20 dark:border-white/[0.1] dark:hover:border-white/25"
        >
          <Link2 className="size-3.5" />
          查看我的店铺
        </Link>
      </div>

      {hasCommission ? (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/15 bg-emerald-500/[0.05] px-4 py-3 dark:border-emerald-500/20 dark:bg-emerald-500/[0.07]">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <Check className="size-4" strokeWidth={3} />
            </span>
            <div className="min-w-0">
              <div className="text-[13px] font-medium">
                开张完成
                <span className="ml-1.5 font-mono text-[11px] font-normal text-muted-foreground">3/3</span>
              </div>
              <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">三步都走完了，接下来把链接和海报多发出去就行。</p>
            </div>
          </div>
          <Link
            href="/promote/withdrawals"
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-emerald-500/25 bg-white px-3 text-[11px] font-medium text-emerald-700 transition hover:border-emerald-500/45 dark:bg-white/[0.06] dark:text-emerald-400"
          >
            查看佣金 <ArrowRight className="size-3" />
          </Link>
        </section>
      ) : (
        <section className="rounded-[24px] border border-brand/15 bg-gradient-to-br from-brand/[0.09] via-white/60 to-brand-2/[0.06] p-5 dark:from-brand/[0.12] dark:via-white/[0.03] dark:to-brand-2/[0.07] sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Sparkles className="size-4 text-brand" />
                开张三步
              </div>
              <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">做完这三步，客户就能找到你、用你的价下单。拿到第一笔佣金后这张卡会自己收起来。</p>
            </div>
            <span className="rounded-full bg-white/70 px-2.5 py-1 font-mono text-[11px] text-muted-foreground dark:bg-white/[0.08]">已完成 {stepsDone}/3</span>
          </div>
          <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
            {[
              {
                title: "设置客服联系方式",
                desc: "填上微信、QQ 或 Telegram，买家能直接找你。",
                done: hasContact,
                href: "/promote/contact",
                icon: CircleUserRound,
              },
              {
                title: "发出推广海报或链接",
                desc: "发到朋友圈、群里或小红书。有人从你的链接进来，这一步就完成了。",
                done: hasVisit,
                href: "#promo-code",
                icon: Link2,
              },
              {
                title: "拿到第一笔佣金",
                desc: "客户下单、开通完成后，佣金马上出现在这里，随时申请提现。",
                done: hasCommission,
                href: "#effect",
                icon: Wallet,
              },
            ].map((step, i) => (
              <Link
                key={step.title}
                href={step.href}
                className={cn(
                  "group rounded-2xl border p-3.5 transition",
                  step.done ? "border-emerald-500/15 bg-emerald-500/[0.045]" : "border-black/[0.06] bg-white/60 hover:border-black/15 dark:border-white/[0.08] dark:bg-white/[0.03]",
                )}
              >
                <div className="flex items-center justify-between">
                  <span
                    aria-label={step.done ? "已完成" : `第 ${i + 1} 步`}
                    className={cn(
                      "grid size-6 place-items-center rounded-md font-mono text-[11px]",
                      step.done ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" : "bg-black/[0.05] text-muted-foreground dark:bg-white/[0.08]",
                    )}
                  >
                    {step.done ? <Check className="size-3.5" strokeWidth={3} /> : `0${i + 1}`}
                  </span>
                  <step.icon className="size-4 text-muted-foreground/60 transition group-hover:text-brand" />
                </div>
                <div className={cn("mt-3 text-[13px] font-medium", step.done && "line-through decoration-emerald-500/60 decoration-1")}>
                  {step.title}
                  <span className={cn("ml-1 text-[11px] font-normal", step.done ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground")}>（{step.done ? "已完成" : "未完成"}）</span>
                </div>
                <div className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{step.desc}</div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-5">
        <StatCard label="今日佣金" value={money(summary.today.amount)} hint={`${summary.today.orders} 笔成交`} icon={TrendingUp} />
        <StatCard label="昨日佣金" value={money(summary.yesterday.amount)} hint="已结算金额" icon={Clock3} />
        <StatCard label="本月佣金" value={money(summary.month.amount)} hint={`${summary.month.n} 笔返佣`} icon={BarChart3} />
        <StatCard label="可结算佣金" value={money(balance.availableCents)} hint={`${balance.settledCount} 笔可提现`} icon={Wallet} />
        <StatCard label="绑定客户" value={String(summary.customers)} hint="永久首绑" icon={Users} />
      </section>

      <section className="grid gap-3 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-[24px] border border-black/[0.06] bg-white p-5 dark:border-white/[0.08] dark:bg-white/[0.04]">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-sm font-semibold">待打款</div>
              <p className="mt-1 text-[12px] text-muted-foreground">满 {money(settings.minWithdrawCents)} 可申请，人工支付宝转账。</p>
            </div>
            <span className="font-mono text-2xl font-semibold">{money(balance.availableCents)}</span>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {canWithdraw ? (
              <Link href="/promote/withdrawals" className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-foreground px-4 text-xs font-medium text-background transition hover:opacity-90">
                申请提现 <ArrowRight className="size-3.5" />
              </Link>
            ) : (
              <span className="inline-flex h-9 items-center rounded-xl border border-black/[0.08] px-4 text-xs text-muted-foreground dark:border-white/[0.1]">暂不可申请</span>
            )}
            <span className="text-[11px] text-muted-foreground">{withdrawReason || "提交后金额会锁定，处理完成后才能再次申请。"}</span>
          </div>
        </div>
        <div className="rounded-[24px] border border-black/[0.06] bg-white p-5 dark:border-white/[0.08] dark:bg-white/[0.04]">
          <div className="flex items-center justify-between">
            <div className="text-sm font-semibold">推广规则</div>
            <ChevronDown className="size-4 text-muted-foreground" />
          </div>
          <details className="group mt-2">
            <summary className="cursor-pointer list-none text-[12px] text-muted-foreground transition hover:text-foreground">展开查看返佣与绑定规则</summary>
            <ul className="mt-3 space-y-2 border-t border-black/[0.05] pt-3 text-[12px] leading-relaxed text-muted-foreground dark:border-white/[0.06]">
              <li>· 利润 100% 返佣，佣金 = 客户实付 − 商品成本。</li>
              <li>· 老客户回购仍归首次绑定代理。</li>
              <li>· 先绑定优先，同一客户不会改绑。</li>
              <li>· 代理自购同样按利润计入佣金；退款 / 关闭会撤销未提现佣金。</li>
            </ul>
          </details>
          <div className="mt-3 flex items-center gap-2 text-[11px] text-muted-foreground">
            <Crown className="size-3.5 text-amber-500" />
            当前佣金比例 {settings.commissionRate}%
          </div>
        </div>
      </section>

      <div id="promo-code" className="scroll-mt-28 sm:scroll-mt-32">
        <AgentPromoCard code={agent.code} link={link} qrDataUrl={qrDataUrl} commissionRate={settings.commissionRate} brandName={site.name} brandSlogan={site.slogan} logoUrl={site.logoUrl} />
      </div>

      <PromoEffectPanel effects={effectsByDays} channels={channelsByDays} initialDays={days} />
    </div>
  );
}
