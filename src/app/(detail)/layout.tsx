import { SiteBackground } from "@/components/site/site-background";
import { SiteHeader } from "@/components/site/site-header";
import { getCurrentAffiliate } from "@/lib/auth/affiliate-server";
import { resolveAgentSupport } from "@/lib/agent-context";
import { getSiteConfig } from "@/lib/site-config";

/** 商品详情独立布局：保留顶部导航，不套页脚，整页是一张居中的「弹窗卡片」 */
export default async function ProductDetailLayout({ children }: { children: React.ReactNode }) {
  const [support, affiliate, site] = await Promise.all([resolveAgentSupport(), getCurrentAffiliate(), getSiteConfig()]);

  return (
    <>
      <SiteBackground />
      <SiteHeader
        support={support}
        agent={affiliate ? { code: affiliate.code, email: affiliate.email, nickname: affiliate.nickname } : null}
        siteName={site.name}
        logoUrl={site.logoUrl}
        radarEnabled={site.radarEnabled}
        hideMobileNav
      />
      <main className="flex flex-1 flex-col lg:h-[calc(100dvh-64px)] lg:overflow-hidden">{children}</main>
    </>
  );
}
