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
    // 主站：登录代理看到的是自己的代理价，访客不显示标签
    priceBadge: ctx.affiliateId ? "代理价" : undefined,
    hideCoupon: Boolean(ctx.affiliateId),
  };
}

export async function loadAgentProductDetail(code: string, slug: string, priceCode = "") {
  const [shop, ctx] = await Promise.all([getAgentShop(code, priceCode || undefined), getAgentPricingContext()]);
  if ("invalid" in shop) return null;
  const product = await getProductBySlug(slug, {
    affiliateId: shop.affiliate.id,
    priceCodeId: shop.priceCode?.id ?? null,
  });
  if (!product) return null;
  // 店铺主人自己登录查看 = 代理价；分享链接被其他人打开 = 专属优惠价
  const isOwner = ctx.affiliateId === shop.affiliate.id;
  return {
    product,
    homeHref: `/r/${shop.entryCode}`,
    priceBadge: isOwner ? "代理价" : "专属优惠价",
    couponCode: shop.priceCode?.code ?? shop.affiliate.code,
    couponLabel: shop.priceCode?.name ? `价位码 · ${shop.priceCode.name}` : "代理专属价",
    orderRef: shop.entryCode,
  };
}
