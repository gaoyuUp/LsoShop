"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, CircleUserRound, LayoutDashboard, Package, Palette, PanelLeft, Sparkles, Tags, Users, Wallet } from "lucide-react";
import { motion } from "motion/react";
import { PromoteStorePill } from "./promote-store-pill";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

const GROUPS: Array<{ label?: string; items: Array<{ href: string; label: string; Icon: typeof LayoutDashboard }> }> = [
  {
    items: [
      { href: "/promote", label: "概览", Icon: LayoutDashboard },
      { href: "/promote/orders", label: "订单", Icon: Package },
      { href: "/promote/leaderboard", label: "排行榜", Icon: BarChart3 },
    ],
  },
  {
    label: "运营",
    items: [
      { href: "/promote/pricing", label: "客户价", Icon: Tags },
      { href: "/promote/customers", label: "客户", Icon: Users },
      { href: "/promote/featured", label: "旗舰精品", Icon: Sparkles },
      { href: "/promote/theme", label: "店铺风格", Icon: Palette },
    ],
  },
  {
    label: "账务与工具",
    items: [
      { href: "/promote/withdrawals", label: "提现", Icon: Wallet },
      { href: "/promote/contact", label: "联系方式", Icon: CircleUserRound },
      { href: "/promote/layout", label: "导航设置", Icon: PanelLeft },
    ],
  },
];

const isActive = (pathname: string, href: string) => (href === "/promote" ? pathname === "/promote" : pathname.startsWith(href));

/**
 * 推广中心左侧导航（桌面端，导航位置设为「左侧」时显示）：
 * 整列 fixed 固定在视口左侧，滚动到底部也不会被顶走；
 * 上下分别贴合内容起始位与页脚上方（bottom-[5.6rem] 对应页脚高度 + 间距），
 * 菜单多时在列内滚动；除概览页外，今日 / 本月佣金固定在页脚上方。
 */
export function PromotionSidebar({ code, todayCents, monthCents }: { code: string; todayCents: number; monthCents: number }) {
  const pathname = usePathname();
  const showCommission = pathname !== "/promote";

  return (
    <aside
      aria-label="推广中心侧栏"
      style={{ left: "max(1.5rem, calc(50% - 648px))" }}
      className="fixed bottom-[5.6rem] top-[6.25rem] z-30 hidden w-[140px] flex-col lg:flex"
    >
      {/* 店铺码胶囊 */}
      <PromoteStorePill code={code} />

      {/* 分组导航（内容少时自然撑开，不出现滚动条） */}
      <nav aria-label="推广中心导航" className="thin-scroll mt-3 min-h-0 flex-1 overflow-y-auto">
        {GROUPS.map((group, gi) => (
          <div key={group.label ?? `g-${gi}`}>
            {group.label && <div className="px-2.5 pb-1 pt-3.5 text-[10px] text-muted-foreground/60">{group.label}</div>}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active = isActive(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative flex h-8 items-center gap-2 rounded-xl px-2.5 text-[13px] transition-colors duration-200",
                      active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="promote-nav-active"
                        className="absolute inset-0 -z-10 rounded-xl bg-foreground/[0.06] dark:bg-white/[0.07]"
                        transition={{ type: "spring", stiffness: 420, damping: 36 }}
                      />
                    )}
                    <item.Icon className={cn("size-[15px] shrink-0 transition-colors", active ? "text-brand" : "text-muted-foreground/70")} />
                    <span className={cn(active && "font-medium")}>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* 佣金速览：固定在页脚上方，极简两行无边框，概览页不展示 */}
      {showCommission && (
        <div className="mt-3 shrink-0 space-y-1.5 px-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] text-muted-foreground">今日佣金</span>
            <span className="font-mono text-[11px] font-semibold tracking-tight">¥{formatPrice(todayCents)}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] text-muted-foreground">本月佣金</span>
            <span className="font-mono text-[11px] font-semibold tracking-tight">¥{formatPrice(monthCents)}</span>
          </div>
        </div>
      )}
    </aside>
  );
}
