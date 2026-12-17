import "server-only";
import { getAgentPricingContext } from "@/lib/agent-context";
import { getAgentShop } from "@/lib/affiliate";
import { getProductBySlug } from "@/lib/catalog";

/**
 * 商品详情数据加载（主站 / 代理店铺），直接页面与拦截弹层共用，避免两处取数逻辑分叉。
 * 取不到商品或代理无效时返回 null，由调用方 notFound()。
 */
export async function loadMainProductDetail(slug: string) {
  const ctx = await getAgentPricingContext();
  const isAgent = Boolean(ctx.affiliateId);
  // 主站：访客看主站价（划线原价口径）；登录代理看后台设定的售价（划线主站价）并带「代理价」标签，
  // 不套用代理自己设定的客户价（那只在 /r/:code 店铺链接里展示）
  const product = await getProductBySlug(slug, undefined, isAgent);
  if (!product) return null;
  return {
    product,
    priceBadge: isAgent ? "代理价" : undefined,
    hideCoupon: isAgent,
  };
}

export async function loadAgentProductDetail(code: string, slug: string, priceCode = "") {
  const shop = await getAgentShop(code, priceCode || undefined);
  if ("invalid" in shop) return null;
  const product = await getProductBySlug(slug, {
    affiliateId: shop.affiliate.id,
    priceCodeId: shop.priceCode?.id ?? null,
  });
  if (!product) return null;
  return {
    product,
    homeHref: `/r/${shop.entryCode}`,
    // 店铺链接无论谁打开都展示「专属优惠价」
    priceBadge: "专属优惠价",
    couponCode: shop.priceCode?.code ?? shop.affiliate.code,
    couponLabel: shop.priceCode?.name ? `价位码 · ${shop.priceCode.name}` : "代理专属价",
    orderRef: shop.entryCode,
  };
}
