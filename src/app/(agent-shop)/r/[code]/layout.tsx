import type { Metadata } from "next";
import { SiteBackground } from "@/components/site/site-background";
import { SiteFooter } from "@/components/site/site-footer";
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

export default async function AgentShopLayout({
  children,
  modal,
  params,
}: {
  children: React.ReactNode;
  modal: React.ReactNode;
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
  // 代理自选的店铺主题；没选则完全走平台默认样式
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
      />
      <main className="flex-1">{children}</main>
      <SiteFooter siteName={site.name} logoUrl={site.logoUrl} className="mt-4 sm:mt-5" />
      <AgentTracker code={code} />
      {modal}
    </ShopThemeScope>
  );
}
