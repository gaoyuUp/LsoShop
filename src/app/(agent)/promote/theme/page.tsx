import { FlashBanner } from "@/components/flash-banner";
import { ThemePicker } from "@/components/agent/theme-picker";
import { readFlash } from "@/lib/flash";
import { requireAffiliate } from "@/lib/auth/affiliate-server";
import { SHOP_THEMES, getShopTheme } from "@/lib/shop-themes";

export default async function AgentThemePage() {
  const [flash, agent] = await Promise.all([readFlash(), requireAffiliate()]);
  const current = getShopTheme(agent.shopTheme);
  const storeName = agent.nickname || agent.email.split("@")[0];

  return (
    <div className="space-y-5">
      <FlashBanner flash={flash} />

      <div>
        <div className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground">Storefront</div>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">店铺风格</h1>
        <p className="mt-1 text-[13px] text-muted-foreground">
          给代理链接挑一套背景色调，买家通过 /r/{agent.code} 进入时看到的就是你选的风格。平台主站保持不变。
        </p>
      </div>

      <ThemePicker themes={SHOP_THEMES} current={current?.id ?? ""} code={agent.code} storeName={storeName} />
    </div>
  );
}
