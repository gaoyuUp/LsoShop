import type { ReactNode } from "react";
import { shopThemeVars, type ShopTheme } from "@/lib/shop-themes";

/**
 * 给一段页面套上代理自选的店铺主题。
 * theme 为空时不输出任何主题变量，平台默认样式（含日夜切换）原样生效。
 * 日夜切换由 html.dark 驱动：白天走浅色变体，黑夜走 DARK HORIZON 原配色。
 */
export function ShopThemeScope({ theme, children }: { theme: ShopTheme | null; children: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col" data-shop-theme={theme?.id} style={shopThemeVars(theme)}>
      {children}
    </div>
  );
}
