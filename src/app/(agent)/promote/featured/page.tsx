import { FlashBanner } from "@/components/flash-banner";
import { FeaturedPicker } from "@/components/agent/featured-picker";
import { readFlash } from "@/lib/flash";
import { requireAffiliate } from "@/lib/auth/affiliate-server";
import { getAgentShop, parseFeaturedProductIds } from "@/lib/affiliate";

export default async function AgentFeaturedPage() {
  const [flash, agent] = await Promise.all([readFlash(), requireAffiliate()]);
  const shop = await getAgentShop(agent.code);
  if ("invalid" in shop) throw new Error("代理店铺状态异常");

  const products = shop.products.map((p) => ({
    id: p.id,
    name: p.name,
    subtitle: p.subtitle,
    image: p.image,
    badge: p.badge,
    categoryName: p.categoryName,
    minPriceCents: p.minPriceCents,
    variantCount: p.variants.length,
  }));

  return (
    <div className="space-y-4">
      <FlashBanner flash={flash} />
      <h1 className="sr-only">旗舰精品</h1>
      <FeaturedPicker
        products={products}
        initialSelected={parseFeaturedProductIds(agent.featuredProducts)}
        initialEnabled={agent.featuredEnabled}
        code={agent.code}
      />
    </div>
  );
}
