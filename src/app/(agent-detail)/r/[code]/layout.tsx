import type { Metadata } from "next";
import { SiteBackground } from "@/components/site/site-background";
import { SiteHeader } from "@/components/site/site-header";
import { ShopThemeScope } from "@/components/site/shop-theme-scope";
import { AgentTracker } from "@/components/site/agent-tracker";
import { resolveAgentSupport } from "@/lib/agent-context";
import { resolveAgentEntry } from "@/lib/affiliate";
import { getCurrentAffiliate } from "@/lib/auth/affiliate-server";
import { getSiteConfig } from "@/lib/site-config";
import { getShopTheme } from "@/lib/shop-themes";

export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

/** 代理店铺商品详情独立布局：保留店铺导航与主题，不套页脚 */
export default async function AgentProductDetailLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const [entry, support, affiliate, site] = await Promise.all([
    resolveAgentEntry(code),
    resolveAgentSupport(code),
    getCurrentAffiliate(),
    getSiteConfig(),
  ]);
  const homeHref = entry && !("invalid" in entry) ? `/r/${entry.entryCode}` : `/r/${code}`;
  const theme = entry && !("invalid" in entry) ? getShopTheme(entry.affiliate.shopTheme) : null;

  return (
    <ShopThemeScope theme={theme}>
      <SiteBackground />
      <SiteHeader
        support={support}
        agent={affiliate ? { code: affiliate.code, email: affiliate.email, nickname: affiliate.nickname } : null}
        siteName={site.name}
        logoUrl={site.logoUrl}
        homeHref={homeHref}
        radarEnabled={site.radarEnabled}
        hideMobileNav
      />
      <main className="flex flex-1 flex-col lg:h-[calc(100dvh-64px)] lg:overflow-hidden">{children}</main>
      <AgentTracker code={code} />
    </ShopThemeScope>
  );
}
