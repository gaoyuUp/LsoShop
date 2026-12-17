"use client";
import { useMotionValueEvent, useScroll } from "motion/react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { agentOrdersHref, agentProductsHref, normalizeAgentRef, withAgentRef } from "@/lib/agent-ref";
import { useState } from "react";
import { Radar, Sparkles } from "lucide-react";
import { AgentAccountMenu } from "./agent-account-menu";
import { MobileBottomNav } from "./mobile-bottom-nav";
import type { SupportContacts } from "@/lib/support";
import { useT } from "@/i18n/provider";
import { cn } from "@/lib/utils";
import { Wordmark } from "./logo";
import { PixelThemeToggle } from "./pixel-theme-toggle";
import { SupportMenu } from "./support-menu";

export function SiteHeader({
  support,
  agent,
  siteName,
  logoUrl,
  homeHref = "/",
  radarEnabled = true,
  hideMobileNav = false,
}: {
  support: SupportContacts;
  agent?: { code: string; email: string; nickname: string } | null;
  siteName: string;
  logoUrl?: string;
  /** 代理店铺内保持当前入口码，切换导航不丢优惠 */
  homeHref?: string;
  /** 后台「站点设置」里的 AI 雷达开关；关闭后隐藏所有雷达入口 */
  radarEnabled?: boolean;
  /** 商品详情等「弹窗卡片」页：移动端底部导航让位给贴底支付条 */
  hideMobileNav?: boolean;
}) {
  const t = useT();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  // compact：离开首屏后把导航栏收回常规宽度，形成"展开 → 收拢"的缩放感
  const [compact, setCompact] = useState(false);
  useMotionValueEvent(scrollY, "change", (v) => {
    setScrolled(v > 12);
    setCompact(v > 48);
  });

  // 代理码：URL 上的 ?ref= 优先，其次从代理店铺的 homeHref（/r/CODE）里取
  const entryCode = homeHref.startsWith("/r/") ? homeHref.slice(3) : "";
  const refCode = normalizeAgentRef(searchParams.get("ref")) || normalizeAgentRef(entryCode);
  const effectiveHomeHref = refCode ? `/r/${refCode}` : homeHref;
  const ordersHref = agentOrdersHref(refCode);
  const productsHref = agentProductsHref(refCode);
  const radarHref = withAgentRef("/radar", refCode);

  const links = [
    {
      href: productsHref,
      label: t.nav.products,
      active: pathname === "/products" || pathname.startsWith("/products/") || pathname.startsWith("/r/"),
    },
    { href: ordersHref, label: t.nav.orders, active: pathname.startsWith("/orders") || pathname.startsWith("/order/") },
  ];

  return (
    <>
      <header className="sticky top-0 z-50 px-3 pt-3 sm:px-6">
        <div
          className={cn(
            "mx-auto flex h-14 items-center justify-between gap-2 rounded-2xl px-2.5 transition-all duration-500 ease-out sm:px-4 motion-reduce:transition-none",
            scrolled ? "glass-strong" : "border border-transparent",
            compact ? "max-w-6xl" : "max-w-[1120px]",
          )}
        >
          <div className="flex min-w-0 items-center gap-1 sm:gap-1.5">
            <Link href={effectiveHomeHref} className="min-w-0 rounded-xl outline-offset-4">
              <Wordmark name={siteName} logoUrl={logoUrl} />
            </Link>
            {radarEnabled && (
              <Link
                href={radarHref}
                className={cn(
                  "ml-2 hidden shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[13px] transition-colors sm:ml-3 md:inline-flex",
                  pathname.startsWith("/radar") ? "border-brand/25 bg-brand/[0.09] font-medium text-brand" : "border-foreground/[0.08] text-muted-foreground hover:border-brand/25 hover:text-brand",
                )}
              >
                <Radar className="size-3.5" />
                AI雷达
              </Link>
            )}
          </div>

          <nav className="flex min-w-0 items-center gap-0.5 sm:gap-1">
            <div className="hidden items-center gap-0.5 md:flex md:gap-1">
              {links.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className={cn(
                    "relative whitespace-nowrap rounded-full px-2 py-1.5 text-sm transition-colors sm:px-3.5",
                    l.active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {l.active && <span aria-hidden className="absolute inset-0 -z-10 rounded-full bg-foreground/[0.07]" />}
                  {l.label}
                </Link>
              ))}
              {agent && (
                <Link
                  href="/promote"
                  title="进入推广中心"
                  className="ml-1 hidden h-8 items-center gap-1 rounded-full border border-brand/20 bg-brand/[0.06] px-2.5 text-[12px] font-medium text-brand transition hover:bg-brand/10 md:inline-flex"
                >
                  <Sparkles className="size-3.5" />
                  推广
                </Link>
              )}
            </div>
            <SupportMenu support={support} />
            <span className="mx-1 h-5 w-px bg-border" />
            <PixelThemeToggle />
            {agent && <AgentAccountMenu agent={agent} className="ml-1 hidden md:inline-flex" />}
            {agent && <AgentAccountMenu agent={agent} iconOnly className="ml-0.5 md:hidden" />}
          </nav>
        </div>
      </header>
      {!hideMobileNav && (
        <MobileBottomNav showPromote={Boolean(agent)} showRadar={radarEnabled} productsHref={productsHref} ordersHref={ordersHref} radarHref={radarHref} />
      )}
    </>
  );
}
