import Link from "next/link";
import QRCode from "qrcode";
import { ArrowRight, ArrowUpRight, BadgePercent, Check, ChevronDown, CircleUserRound, Link2, UserCheck, UserX, Wallet } from "lucide-react";
import { AgentPromoCard } from "@/components/agent/promo-card";
import { PromoEffectPanel } from "@/components/agent/promo-effect-panel";
import { PANEL } from "@/components/agent/promote-surface";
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

  const stats = [
    { label: "今日佣金", value: money(summary.today.amount), hint: `${summary.today.orders} 笔成交` },
    { label: "昨日佣金", value: money(summary.yesterday.amount), hint: "已结算金额" },
    { label: "本月佣金", value: money(summary.month.amount), hint: `${summary.month.n} 笔返佣` },
    { label: "可结算佣金", value: money(balance.availableCents), hint: `${balance.settledCount} 笔可提现` },
    { label: "绑定客户", value: String(summary.customers), hint: "永久首绑" },
  ];

  return (
    <div className="scroll-smooth space-y-4">
      <h1 className="sr-only">推广概览</h1>

      {hasCommission ? (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-emerald-500/20 bg-emerald-500/[0.05] px-5 py-3.5">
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
        <section className={cn(PANEL, "p-5 sm:p-6")}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold">开张三步</h2>
              <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">做完这三步，客户就能找到你、用你的价下单。拿到第一笔佣金后这张卡会自己收起来。</p>
            </div>
            <span className="rounded-full border border-foreground/[0.07] bg-foreground/[0.03] px-2.5 py-1 font-mono text-[11px] text-muted-foreground">已完成 {stepsDone}/3</span>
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
                  step.done
                    ? "border-emerald-500/20 bg-emerald-500/[0.045]"
                    : "border-foreground/[0.08] bg-foreground/[0.02] hover:border-brand/30 hover:bg-foreground/[0.035]",
                )}
              >
                <div className="flex items-center justify-between">
                  <span
                    aria-label={step.done ? "已完成" : `第 ${i + 1} 步`}
                    className={cn(
                      "grid size-6 place-items-center rounded-full font-mono text-[11px]",
                      step.done ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" : "bg-foreground/[0.06] text-muted-foreground",
                    )}
                  >
                    {step.done ? <Check className="size-3.5" strokeWidth={3} /> : `0${i + 1}`}
                  </span>
                  <step.icon className={cn("size-4 transition", step.done ? "text-emerald-600/70 dark:text-emerald-400/70" : "text-muted-foreground/50 group-hover:text-brand")} />
                </div>
                <div className={cn("mt-3 text-[13px] font-medium", step.done && "text-muted-foreground line-through decoration-emerald-500/50 decoration-1")}>
                  {step.title}
                </div>
                <div className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{step.desc}</div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 待打款 + 佣金速览 */}
      <section className={cn(PANEL, "p-5 sm:p-6")}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="text-[12px] text-muted-foreground">待打款</div>
            <div className="mt-2 font-mono text-[34px] font-semibold leading-none tracking-tight sm:text-[40px]">{money(balance.availableCents)}</div>
            <p className="mt-2.5 text-[12px] text-muted-foreground">满 {money(settings.minWithdrawCents)} 可申请提现，人工支付宝转账。</p>
          </div>
          {canWithdraw ? (
            <Link
              href="/promote/withdrawals"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-foreground px-4 text-[12px] font-medium text-background transition hover:opacity-90"
            >
              申请提现 <ArrowUpRight className="size-3.5" />
            </Link>
          ) : (
            <span className="inline-flex h-9 items-center rounded-full border border-foreground/[0.08] bg-foreground/[0.03] px-4 text-[12px] text-muted-foreground">暂不可申请</span>
          )}
        </div>
        <p className="mt-3 text-[11px] text-muted-foreground">{withdrawReason || "提交后金额会锁定，处理完成后才能再次申请。"}</p>

        <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-5 border-t border-foreground/[0.06] pt-5 sm:grid-cols-5 sm:divide-x sm:divide-foreground/[0.06]">
          {stats.map((stat, i) => (
            <div key={stat.label} className={cn(i > 0 && "sm:pl-4", i === stats.length - 1 && "col-span-2 sm:col-span-1")}>
              <div className="text-[11px] text-muted-foreground">{stat.label}</div>
              <div className="mt-1 font-mono text-[17px] font-semibold tracking-tight">{stat.value}</div>
              <div className="mt-0.5 text-[10px] text-muted-foreground">{stat.hint}</div>
            </div>
          ))}
        </div>
      </section>

      {/* 推广规则（可折叠，展开后两列图标说明） */}
      <section className={cn(PANEL, "p-5 sm:p-6")}>
        <details className="group" open>
          <summary className="flex cursor-pointer list-none items-center gap-2 text-[13px] font-medium">
            <ChevronDown className="size-4 shrink-0 text-muted-foreground transition duration-200 group-open:rotate-0 -rotate-90" />
            推广规则：每单拿利润的 {settings.commissionRate}%
          </summary>
          <div className="mt-4 grid gap-x-8 gap-y-5 border-t border-foreground/[0.06] pt-4 sm:grid-cols-2">
            {[
              {
                icon: BadgePercent,
                title: `每单拿利润的 ${settings.commissionRate}%`,
                desc: "订单完成后，你拿这单利润（客户实付 − 商品成本）作为佣金，马上就能结算、申请提现。",
              },
              {
                icon: Link2,
                title: "老客户带码回购也算你的",
                desc: "客户第一次用你的推广码下单并完成开通后，永久绑定给你；以后回购仍算你的，不会改绑。",
              },
              {
                icon: UserCheck,
                title: "先绑定的推广者优先",
                desc: "同一个开通账号只绑定第一位推广者，先绑定优先，后续不会再改绑。",
              },
              {
                icon: UserX,
                title: "自购同样计入佣金",
                desc: "代理通过自己的推广链接自购也按利润计入佣金；订单退款或关闭会撤销未提现佣金。",
              },
            ].map((rule) => (
              <div key={rule.title} className="flex items-start gap-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand/[0.09] text-brand">
                  <rule.icon className="size-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-[13px] font-medium leading-snug">{rule.title}</div>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{rule.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </details>
      </section>

      <div id="promo-code" className="scroll-mt-28 sm:scroll-mt-32">
        <AgentPromoCard code={agent.code} link={link} qrDataUrl={qrDataUrl} commissionRate={settings.commissionRate} brandName={site.name} brandSlogan={site.slogan} logoUrl={site.logoUrl} />
      </div>

      <PromoEffectPanel effects={effectsByDays} channels={channelsByDays} initialDays={days} />
    </div>
  );
}
