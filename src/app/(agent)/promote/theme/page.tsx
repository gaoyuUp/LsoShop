import { FlashBanner } from "@/components/flash-banner";
import { ThemePicker } from "@/components/agent/theme-picker";
import { readFlash } from "@/lib/flash";
import { requireAffiliate } from "@/lib/auth/affiliate-server";
import { SHOP_THEMES, getShopLayout, getShopTheme } from "@/lib/shop-themes";

export default async function AgentThemePage() {
  const [flash, agent] = await Promise.all([readFlash(), requireAffiliate()]);
  const current = getShopTheme(agent.shopTheme);
  const layout = getShopLayout(agent.shopLayout);
  const storeName = agent.nickname || agent.email.split("@")[0];

  return (
    <div className="space-y-4">
      <FlashBanner flash={flash} />
      <h1 className="sr-only">店铺风格</h1>
      <ThemePicker themes={SHOP_THEMES} current={current?.id ?? ""} layout={layout} code={agent.code} storeName={storeName} />
    </div>
  );
}
