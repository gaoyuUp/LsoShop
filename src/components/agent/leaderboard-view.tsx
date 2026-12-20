"use client";

import Link from "next/link";
import { useId, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Award, Check, ChevronDown, Crown, Pencil, Trophy } from "lucide-react";
import { Segmented } from "./segmented";
import { PANEL } from "./promote-surface";
import { AgentAvatar } from "./agent-avatar";
import { LeaderboardIdentityDialog } from "./leaderboard-identity-dialog";
import {
  LEADERBOARD_THEMES,
  LeaderboardScene,
  getLeaderboardTheme,
  isLeaderboardThemeId,
  type LeaderboardThemeId,
} from "./leaderboard-themes";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CountUp } from "@/components/site/count-up";
import { anonymousAlias } from "@/lib/agent-avatars";
import { cn } from "@/lib/utils";

export type LeaderRow = {
  affiliateId: number | null;
  code: string;
  name: string;
  avatar: string;
  revenue: number;
  orders: number;
};

export type LeaderProduct = { id: number; name: string };

const THEME_STORAGE_KEY = "promote:leaderboard-theme";
const THEME_EVENT = "promote:leaderboard-theme-change";

function subscribeTheme(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(THEME_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(THEME_EVENT, onChange);
  };
}

function readStoredTheme(): LeaderboardThemeId {
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY) ?? "";
    return isLeaderboardThemeId(raw) ? raw : "porcelain";
  } catch {
    return "porcelain";
  }
}

function useLeaderboardTheme() {
  const id = useSyncExternalStore<LeaderboardThemeId>(subscribeTheme, readStoredTheme, () => "porcelain");
  const setTheme = (next: LeaderboardThemeId) => {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // 隐私模式下写入失败就只切当前会话
    }
    window.dispatchEvent(new Event(THEME_EVENT));
  };
  return [getLeaderboardTheme(id), setTheme] as const;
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

/** 领奖台背景主题选择器（本地保存，切换即时生效） */
function ThemeSwitcher({ theme, onSelect }: { theme: ReturnType<typeof getLeaderboardTheme>; onSelect: (id: LeaderboardThemeId) => void }) {
  const [open, setOpen] = useState(false);
  const ThemeIcon = theme.Icon;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="切换领奖台背景"
          className="inline-flex h-7 items-center gap-1.5 rounded-full border border-foreground/[0.08] bg-white/70 px-2.5 text-[11px] font-medium text-foreground/80 backdrop-blur transition hover:border-foreground/20 hover:text-foreground dark:bg-white/[0.05]"
        >
          <span className="size-3.5 shrink-0 rounded-full ring-1 ring-black/10" style={{ backgroundImage: theme.swatch }} />
          <span className="hidden sm:inline">{theme.name}</span>
          <ThemeIcon className="size-3 sm:hidden" />
          <ChevronDown className={cn("size-3 text-muted-foreground transition-transform", open && "rotate-180")} />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} className="w-[268px] gap-1 rounded-2xl border border-foreground/10 bg-background p-2 shadow-xl">
        <div className="px-2 pb-1 pt-1 text-[11px] font-medium text-muted-foreground">领奖台背景</div>
        {LEADERBOARD_THEMES.map((item) => {
          const active = item.id === theme.id;
          const Icon = item.Icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelect(item.id);
                setOpen(false);
              }}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left transition",
                active ? "bg-foreground/[0.06]" : "hover:bg-foreground/[0.04]",
              )}
            >
              <span
                className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-[10px] ring-1 ring-black/10"
                style={{ backgroundImage: item.swatch }}
              >
                <Icon className="size-4 text-black/55" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5 text-[12px] font-medium">
                  {item.name}
                  {active && <Check className="size-3 text-brand" />}
                </span>
                <span className="mt-0.5 block truncate text-[10px] text-muted-foreground">{item.tagline}</span>
              </span>
            </button>
          );
        })}
        <div className="mt-1 border-t border-foreground/[0.06] px-2 pb-1 pt-2 text-[10px] leading-relaxed text-muted-foreground">领奖台会自动跟随站点白天 / 黑夜切换</div>
      </PopoverContent>
    </Popover>
  );
}

/** 我的位置：默认匿名，可打开弹窗改名字和选默认头像 */
function OwnCard({
  own,
  ownIndex,
  agentCode,
  agentName,
  agentAvatar,
  productName,
  metric,
}: {
  own: LeaderRow | null;
  ownIndex: number;
  agentCode: string;
  agentName: string;
  agentAvatar: string;
  productName: string;
  metric: "revenue" | "orders";
}) {
  const [open, setOpen] = useState(false);
  const alias = anonymousAlias(agentCode);
  const displayName = agentName.trim() || alias;

  return (
    <section className={cn(PANEL, "p-4 sm:p-5")}>
      <div className="flex items-center gap-3">
        <AgentAvatar avatarId={agentAvatar} name={displayName} seed={agentCode} size={44} className="ring-2 ring-background shadow-[0_8px_18px_-12px_rgba(0,0,0,0.5)]" />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-[13px] font-medium">
            <span className="truncate">{displayName}</span>
            <span className="shrink-0 rounded-full bg-brand/12 px-1.5 py-0.5 text-[10px] font-medium text-brand">你</span>
            {!agentName.trim() && (
              <span className="hidden shrink-0 rounded-full border border-foreground/[0.08] px-1.5 py-0.5 text-[10px] text-muted-foreground sm:inline">匿名中</span>
            )}
          </div>
          <div className="mt-0.5 truncate text-[11px] text-muted-foreground">
            {own ? `${productName} · 客户推广订单 · ${own.orders} 单` : "暂未上榜，客户通过你的链接成交后就会出现在这里。"}
          </div>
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
          <div className="mt-1 flex justify-end">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="inline-flex items-center gap-1 text-[10px] text-muted-foreground transition hover:text-brand"
            >
              <Pencil className="size-2.5" /> 改名字和头像
            </button>
          </div>
        </div>
      </div>
      {open && (
        <LeaderboardIdentityDialog
          agentCode={agentCode}
          alias={alias}
          initialName={agentName}
          initialAvatar={agentAvatar}
          onClose={() => setOpen(false)}
        />
      )}
    </section>
  );
}

export function LeaderboardView({
  products,
  rows,
  agentId,
  agentName,
  agentCode,
  agentAvatar,
  productId,
  metric,
  days,
}: {
  products: LeaderProduct[];
  rows: LeaderRow[];
  agentId: number;
  agentName: string;
  agentCode: string;
  agentAvatar: string;
  productId: number;
  metric: "revenue" | "orders";
  days: 0 | 1 | 7 | 30;
}) {
  const underlineId = useId();
  const [theme, setTheme] = useLeaderboardTheme();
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
      {/* 顶部筛选：商品页签 + 指标 / 周期分段 + 领奖台背景 */}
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
          <ThemeSwitcher theme={theme} onSelect={setTheme} />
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
              <section className={cn("relative overflow-hidden rounded-[26px] border transition-colors duration-300", theme.container)}>
                <LeaderboardScene themeId={theme.id} />
                <div className="relative px-3 pb-0 pt-7 sm:px-6 sm:pt-9">
                  <div className="relative flex items-end justify-center gap-5 sm:gap-10">
                    {[1, 0, 2].map((slot, col) => {
                      const row = top3[slot];
                      if (!row) return <div key={`empty-${slot}`} className="w-[90px] sm:w-[140px]" />;
                      const first = slot === 0;
                      const me = row.affiliateId === agentId;
                      const pillarHeight = first ? "h-[200px] sm:h-[264px]" : slot === 1 ? "h-[150px] sm:h-[200px]" : "h-[116px] sm:h-[156px]";
                      const pillarWidth = first ? "w-[100px] sm:w-[164px]" : "w-[90px] sm:w-[140px]";
                      const avatarSize = first ? 68 : 52;
                      return (
                        <div key={row.affiliateId} className="lb-rise relative flex min-w-0 flex-col items-center" style={{ animationDelay: `${col * 70}ms` }}>
                          {/* 名称在价格上面 */}
                          <div className={cn("max-w-[104px] truncate text-[11px] sm:max-w-[150px] sm:text-[13px]", theme.nameText)}>
                            {row.name}
                            {me && <span className="ml-1 text-[10px] font-medium text-brand">你</span>}
                          </div>
                          <LeaderValue
                            row={row}
                            metric={metric}
                            delay={180 + col * 90}
                            className={cn("mt-0.5 block font-mono font-bold tracking-tight", theme.value, first ? "text-[20px] sm:text-[27px]" : "text-[15px] sm:text-[19px]")}
                          />
                          {/* 头像踩在柱顶的顶面上 */}
                          <div className={cn("relative z-10", first ? "mt-4" : "mt-3")}>
                            {first && (
                              <>
                                <span className="pointer-events-none absolute -inset-3 z-0 rounded-full bg-[#f0cf7a]/45 blur-xl" />
                                <Crown className="absolute -top-3.5 left-1/2 z-10 size-[18px] -translate-x-1/2 -rotate-6 text-[#e3b64f] drop-shadow-[0_3px_5px_rgba(150,105,20,0.4)]" strokeWidth={2.2} />
                              </>
                            )}
                            <span className={cn("relative z-10 block rounded-full bg-gradient-to-b p-[3px] shadow-[0_12px_26px_-14px_rgba(0,0,0,0.55)]", theme.medal[slot])}>
                              <span className="block rounded-full bg-white p-[3px] dark:bg-[#f5f0e4]">
                                <AgentAvatar avatarId={row.avatar} name={row.name} seed={row.code} size={avatarSize} />
                              </span>
                            </span>
                          </div>
                          {/* 3D 领奖柱：正面 + 露出顶面 + 右侧面，柱子贴底，头像压在顶面上 */}
                          <div className={cn("relative z-0 -mt-1 flex items-end justify-center", pillarHeight, pillarWidth)}>
                            <div className="lb-pillar relative h-full w-full" style={{ animationDelay: `${180 + col * 90}ms` }}>
                              {/* 右侧面 */}
                              <span
                                className={cn("absolute left-[calc(100%-3px)] top-0 h-[calc(100%+16px)] w-[16px] rounded-r-[14px]", theme.blockSide)}
                                style={{ transform: "skewY(-45deg)", transformOrigin: "top left" }}
                              />
                              {/* 内芯：填住正面圆角与顶面/侧面之间的缝隙，避免露出深色背景；半径收小一点以盖到右侧面 */}
                              <span className={cn("absolute inset-0 rounded-t-[8px] rounded-b-none", theme.blockCore)} />
                              {/* 顶面：比正面亮一档，露出来让头像有「站在柱子上」的落点 */}
                              <span
                                className={cn("absolute bottom-[calc(100%-3px)] left-0 h-[16px] w-full rounded-[12px]", theme.blockTop)}
                                style={{ transform: "skewX(-45deg)", transformOrigin: "bottom left" }}
                              />
                              {/* 正面 */}
                              <span className={cn("absolute inset-0 flex items-center justify-center overflow-hidden rounded-t-[18px] rounded-b-[6px]", theme.block)}>
                                <span className="lb-block-grain pointer-events-none absolute inset-0 rounded-[inherit]" />
                                <span className={cn("relative font-serif font-light leading-none", theme.blockNumber, first ? "text-[80px] sm:text-[110px]" : "text-[56px] sm:text-[80px]")}>{slot + 1}</span>
                              </span>
                              {/* 头像落在顶面上的接触阴影 */}
                              <span className="pointer-events-none absolute -top-[11px] left-1/2 h-[9px] w-[52%] -translate-x-1/2 rounded-[100%] bg-black/25 blur-[5px] dark:bg-black/40" />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>

              {/* 我的位置（可改名字和头像） */}
              <OwnCard
                own={own}
                ownIndex={ownIndex}
                agentCode={agentCode}
                agentName={agentName}
                agentAvatar={agentAvatar}
                productName={productName}
                metric={metric}
              />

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
                          <AgentAvatar avatarId={row.avatar} name={row.name} seed={row.code} size={34} />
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
