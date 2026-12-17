import type { Metadata } from "next";
import { connection } from "next/server";
import { ProductsPageView } from "@/components/site/products-page-view";
import { getDictionary } from "@/i18n";
import { normalizeAgentRef } from "@/lib/agent-ref";
import { getAgentPricingContext } from "@/lib/agent-context";
import { getAgentShop } from "@/lib/affiliate";
import { getListedProducts } from "@/lib/catalog";
import { absoluteUrl, serializeJsonLd } from "@/lib/seo";
import { getSiteConfig } from "@/lib/site-config";

const t = getDictionary();

export async function generateMetadata({ searchParams }: PageProps<"/products">): Promise<Metadata> {
  const sp = await searchParams;
  const site = await getSiteConfig();
  // 根布局的 title 模板会自动拼上站名，这里只给页面名
  const title = t.catalog.title;
  const description = site.customDescription || `${site.slogan}。${t.catalog.desc}`;
  const ogImage = { url: site.ogImageUrl, width: 1200, height: 630, alt: site.ogImageAlt };
  // 社交卡片不走 title 模板，这里自己带上站名
  const socialTitle = `${title} · ${site.name}`;
  // 带推广码的同一份内容不重复收录，只把干净地址作为规范页
  const hasRef = Boolean(normalizeAgentRef(typeof sp.ref === "string" ? sp.ref : ""));

  return {
    title,
    description,
    alternates: { canonical: "/products" },
    robots: hasRef ? { index: false, follow: true } : undefined,
    openGraph: {
      type: "website",
      locale: "zh_CN",
      url: "/products",
      siteName: site.name,
      title: socialTitle,
      description,
      images: [ogImage],
    },
    twitter: { card: "summary_large_image", title: socialTitle, description, images: [ogImage.url] },
  };
}

/**
 * 全部商品页。
 * 带 ?ref=CODE 时按该推广码（或价位码）展示专属价，商品详情也走 /r/:code 保持价格；
 * 不带时：已登录代理看自己的客户价，普通访客看平台公开价。
 */
export default async function ProductsPage({ searchParams }: PageProps<"/products">) {
  await connection();
  const sp = await searchParams;
  const refCode = normalizeAgentRef(typeof sp.ref === "string" ? sp.ref : "");
  const priceCodeValue = typeof sp.pc === "string" ? sp.pc : "";
  const ctx = await getAgentPricingContext();

  if (refCode) {
    const shop = await getAgentShop(refCode, priceCodeValue || undefined);
    if (!("invalid" in shop)) {
      // 店铺主人自己打开分享链接 = 代理价；其他人打开 = 专属优惠价
      const isOwner = ctx.affiliateId === shop.affiliate.id;
      return (
        <ProductsPageView
          products={shop.products}
          entryCode={shop.entryCode}
          priceNote={t.agent.priceNote}
          priceCodeName={shop.priceCode ? shop.priceCode.name || shop.priceCode.code : ""}
          priceBadge={isOwner ? "代理价" : "专属优惠价"}
        />
      );
    }
    // 码无效不报错：退回平台价，避免分享出去的旧链接变成死链
  }

  const agent = ctx.affiliateId ? { affiliateId: ctx.affiliateId, priceCodeId: null } : undefined;
  const products = await getListedProducts(agent);
  // 登录代理展示「代理价」标签；未登录访客只展示主站价，无标签
  const priceBadge = ctx.affiliateId ? "代理价" : undefined;

  // 干净地址才输出商品清单结构化数据；带推广码的页面不参与收录
  const itemListJsonLd =
    products.length > 0 && !refCode
      ? serializeJsonLd({
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: t.catalog.title,
          itemListElement: products.map((product, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: product.name,
            url: absoluteUrl(`/products/${product.slug}`),
          })),
        })
      : null;

  return (
    <>
      {itemListJsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: itemListJsonLd }} />}
      <ProductsPageView products={products} priceBadge={priceBadge} />
    </>
  );
}
