import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { ProductsPageView } from "@/components/site/products-page-view";
import { getDictionary } from "@/i18n";
import { getAgentShop } from "@/lib/affiliate";
import { getAgentPricingContext } from "@/lib/agent-context";
import { getSiteConfig } from "@/lib/site-config";

export async function generateMetadata({ params }: PageProps<"/r/[code]">): Promise<Metadata> {
  const { code } = await params;
  const [shop, site] = await Promise.all([getAgentShop(code), getSiteConfig()]);
  if ("invalid" in shop) {
    return { title: "推广链接无效", robots: { index: false, follow: false, nocache: true } };
  }
  return {
    title: "专属价 · 全部商品",
    description: `${site.slogan}，本链接展示推广人专属价格`,
    robots: { index: false, follow: false, nocache: true },
  };
}

/**
 * 代理入口 /r/:code —— 落地即商品页，不经过首页。
 * 导航、商品详情、订单入口都带着这个入口码，切换过程不丢专属价。
 */
export default async function AgentShopPage({ params, searchParams }: PageProps<"/r/[code]">) {
  await connection();
  const { code } = await params;
  const sp = await searchParams;
  const t = getDictionary();

  // 价位码参数；渠道 src 由 layout 的访问埋点读取
  const priceCodeValue = typeof sp.pc === "string" ? sp.pc : "";

  const [shop, ctx] = await Promise.all([getAgentShop(code, priceCodeValue || undefined), getAgentPricingContext()]);
  if ("invalid" in shop) {
    // 无效码不产生归属；getAgentContext / 下单接口都会再次校验，不会算到错误代理
    const reason = shop.reason === "disabled" ? t.agent.disabledCode : t.agent.invalidCode;
    return (
      <div className="mx-auto flex max-w-2xl flex-col items-center px-6 py-24 text-center">
        <div className="glass rounded-[28px] p-8">
          <h1 className="text-2xl font-semibold tracking-tight">推广链接{reason}</h1>
          <p className="mt-2 text-sm text-muted-foreground">该链接不存在或已被停用。下方为平台公开价，购买与订单功能不受影响。</p>
          <Link href="/products" className="mt-6 inline-flex h-11 items-center rounded-full bg-foreground px-5 text-sm font-medium text-background transition hover:opacity-90">
            查看平台价
          </Link>
        </div>
      </div>
    );
  }

  // 店铺主人自己登录打开 = 代理价；分享链接被其他人打开 = 专属优惠价
  const priceBadge = ctx.affiliateId === shop.affiliate.id ? "代理价" : "专属优惠价";
  return (
    <ProductsPageView
      products={shop.products}
      entryCode={shop.entryCode}
      priceNote={t.agent.priceNote}
      priceCodeName={shop.priceCode ? shop.priceCode.name || shop.priceCode.code : ""}
      priceBadge={priceBadge}
    />
  );
}
