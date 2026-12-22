"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BarChart3, CircleUserRound, LayoutDashboard, Package, Palette, PanelLeft, Sparkles, Tags, Users, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/promote", label: "概览", Icon: LayoutDashboard },
  { href: "/promote/orders", label: "订单", Icon: Package },
  { href: "/promote/leaderboard", label: "排行榜", Icon: BarChart3 },
  { href: "/promote/pricing", label: "客户价", Icon: Tags },
  { href: "/promote/customers", label: "客户", Icon: Users },
  { href: "/promote/featured", label: "旗舰精品", Icon: Sparkles },
  { href: "/promote/theme", label: "店铺风格", Icon: Palette },
  { href: "/promote/withdrawals", label: "提现", Icon: Wallet },
  { href: "/promote/contact", label: "联系方式", Icon: CircleUserRound },
  { href: "/promote/layout", label: "导航设置", Icon: PanelLeft },
];

/**
 * 推广中心导航：与 AI 雷达「AI 动态 / Codex 重置」同款滑块切换，
 * 选中项下面那块白色胶囊会平滑滑过去，而不是硬切高亮。
 */
export function PromotionNav() {
  const pathname = usePathname();
  const [thumb, setThumb] = useState<{ left: number; width: number } | null>(null);
  const refs = useRef<Array<HTMLAnchorElement | null>>([]);

  const activeIndex = NAV.findIndex((item) =>
    item.href === "/promote" ? pathname === "/promote" : pathname.startsWith(item.href),
  );

  useEffect(() => {
    const el = refs.current[activeIndex];
    if (!el) return;
    const measure = () => setThumb({ left: el.offsetLeft, width: el.offsetWidth });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    // 窄屏横向滚动时，把当前项滚到可视区中间
    el.scrollIntoView({ inline: "center", block: "nearest" });
    return () => observer.disconnect();
  }, [activeIndex]);

  return (
    <nav
      aria-label="推广中心导航"
      className="thin-scroll relative flex w-fit max-w-full gap-1 overflow-x-auto rounded-full border border-foreground/[0.08] bg-foreground/[0.03] p-1"
    >
      {thumb && (
        <span
          aria-hidden
          style={{ transform: `translateX(${thumb.left}px)`, width: thumb.width }}
          className="pointer-events-none absolute left-0 top-1 h-[calc(100%-0.5rem)] rounded-full border border-foreground/[0.08] bg-background shadow-[0_1px_2px_rgba(20,10,50,0.10),inset_0_1px_0_rgba(255,255,255,0.06)] transition-[transform,width] duration-300 ease-[cubic-bezier(.22,.61,.36,1)]"
        />
      )}
      {NAV.map((item, index) => {
        const active = index === activeIndex;
        return (
          <Link
            key={item.href}
            href={item.href}
            ref={(el) => {
              refs.current[index] = el;
            }}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative z-[1] inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] transition-colors duration-200",
              active ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <item.Icon className="size-3.5 shrink-0" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
