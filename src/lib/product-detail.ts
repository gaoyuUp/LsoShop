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
  const agent = ctx.affiliateId ? { affiliateId: ctx.affiliateId, priceCodeId: null } : undefined;
  const product = await getProductBySlug(slug, agent);
  if (!product) return null;
  return {
    product,
    priceBadge: ctx.affiliateId ? "专属价" : undefined,
    hideCoupon: Boolean(ctx.affiliateId),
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
    priceBadge: shop.priceCode?.name ? `价位码 · ${shop.priceCode.name}` : "专属价",
    couponCode: shop.priceCode?.code ?? shop.affiliate.code,
    couponLabel: shop.priceCode?.name ? `价位码 · ${shop.priceCode.name}` : "代理专属价",
    orderRef: shop.entryCode,
  };
}
