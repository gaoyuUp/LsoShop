import type { Metadata } from "next";
import { PromotionNav } from "@/components/agent/promotion-nav";
import { PromotionSidebar } from "@/components/agent/promotion-sidebar";
import { PromoteStorePill } from "@/components/agent/promote-store-pill";
import { PromotePageTransition } from "@/components/agent/promote-page-transition";
import { PromoteBackground } from "@/components/agent/promote-background";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { agentCommissionSummary } from "@/lib/affiliate";
import { requireAffiliate } from "@/lib/auth/affiliate-server";
import { resolveAgentSupport } from "@/lib/agent-context";
import { getSiteConfig } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "推广中心",
  robots: { index: false, follow: false, nocache: true },
};

export default async function PromoteLayout({ children }: LayoutProps<"/promote">) {
  const agent = await requireAffiliate();
  const [support, site, summary] = await Promise.all([resolveAgentSupport(), getSiteConfig(), agentCommissionSummary(agent.id)]);
  const headerAgent = { code: agent.code, email: agent.email, nickname: agent.nickname };
  const navTop = agent.promoteNav === "top";

  return (
    <>
      <PromoteBackground />
      <SiteHeader support={support} agent={headerAgent} siteName={site.name} logoUrl={site.logoUrl} radarEnabled={site.radarEnabled} />
      {/* 至少撑满一屏：内容不足一屏时页脚仍贴在页面底部，不会被顶到中间 */}
      <div className="flex min-h-[calc(100dvh-4.25rem)] flex-col">
        {navTop ? (
          /* 顶部导航：菜单横向置顶，内容居中 */
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-4 pt-6 sm:px-6">
            <div className="lg:hidden">
              <PromotionNav />
            </div>
            <div className="hidden lg:block">
              <div className="flex flex-wrap items-center gap-3">
                <PromoteStorePill code={agent.code} className="shrink-0" />
                <div className="min-w-0 flex-1">
                  <PromotionNav />
                </div>
              </div>
            </div>
            <div className="mt-4 lg:mt-6">
              <PromotePageTransition>{children}</PromotePageTransition>
            </div>
          </main>
        ) : (
          /* 左侧导航：菜单固定在左侧列，菜单下方展示今日 / 本月佣金（概览页不展示） */
          <>
            <main className="mx-auto w-full max-w-[1344px] flex-1 px-4 pb-4 pt-6 sm:px-6">
              <div className="lg:grid lg:grid-cols-[140px_minmax(0,1fr)] lg:gap-6">
                <div className="lg:hidden">
                  <PromotionNav />
                </div>
                {/* 占位列：侧栏 fixed 固定，内容列仍按原宽度排布 */}
                <div className="hidden lg:block" aria-hidden />
                <div className="mt-6 min-w-0 lg:mt-0">
                  <PromotePageTransition>{children}</PromotePageTransition>
                </div>
              </div>
            </main>
            <PromotionSidebar code={agent.code} todayCents={summary.today.amount} monthCents={summary.month.amount} />
          </>
        )}
        <div className={navTop ? undefined : "lg:pl-[164px]"}>
          {/* 推广中心收紧页脚上下间距：内容刚好一屏时页脚不必下拉就能看到，底部也不留大片空白 */}
          <SiteFooter siteName={site.name} logoUrl={site.logoUrl} className="mt-5 pb-24 sm:mt-5 md:pb-6" />
        </div>
      </div>
    </>
  );
}
