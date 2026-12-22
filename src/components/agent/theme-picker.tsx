"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, LayoutGrid, Palette } from "lucide-react";
import { saveAgentThemeAction } from "@/lib/actions/agent";
import { SHOP_LAYOUTS, shopThemeVars, type ShopLayoutId, type ShopTheme } from "@/lib/shop-themes";
import { cn } from "@/lib/utils";

/** 色板缩略图：固定展示 DARK HORIZON 原图配色（不管当前是白天还是黑夜） */
function ThemeSwatch({ theme, className }: { theme: ShopTheme; className?: string }) {
  return (
    <div className={cn("dark shop-theme-bg relative overflow-hidden rounded-xl ring-1 ring-inset ring-white/[0.06]", className)} data-shop-theme={theme.id} style={shopThemeVars(theme)}>
      <div className="absolute inset-x-0 bottom-0 flex items-center gap-1 p-1.5">
        {[theme.colors.light, theme.colors.mid, theme.colors.deep].map((color) => (
          <span key={color} className="size-2 rounded-full ring-1 ring-white/25" style={{ background: color }} />
        ))}
      </div>
    </div>
  );
}

/** 预览里的一张迷你商品卡：按排列方式切换骨架形态，比例贴近真实店铺卡片 */
function PreviewCard({ layout, index }: { layout: ShopLayoutId; index: number }) {
  const price = ["16.50", "2.00", "71.14"][index % 3];
  if (layout === "horizontal") {
    return (
      <div className="glass flex items-center gap-1.5 rounded-xl p-1.5">
        <div className="size-7 shrink-0 rounded-lg bg-foreground/[0.06]" />
        <div className="min-w-0 flex-1">
          <div className="h-1.5 w-full rounded-full bg-foreground/25" />
          <div className="mt-1 h-1.5 w-2/3 rounded-full bg-foreground/10" />
          <div className="mt-1.5 text-[9px] font-semibold leading-none text-brand">¥{price}</div>
        </div>
      </div>
    );
  }
  return (
    <div className="glass rounded-xl p-1">
      <div className="aspect-[16/10] rounded-lg bg-foreground/[0.06]" />
      <div className="px-0.5 pb-0.5 pt-1.5">
        <div className="h-1.5 w-3/4 rounded-full bg-foreground/25" />
        <div className="mt-1 h-1 w-1/2 rounded-full bg-foreground/10" />
        <div className="mt-1.5 flex items-center justify-between gap-0.5">
          <span className="whitespace-nowrap text-[8px] font-semibold leading-none text-brand">¥{price}</span>
          <span className="whitespace-nowrap rounded-full bg-brand/15 px-1 py-px text-[5px] leading-none text-brand">专属优惠价</span>
        </div>
      </div>
    </div>
  );
}

/** 买家视角的迷你店铺预览：复用真实设计令牌，选什么就是什么 */
function StorefrontPreview({ theme, layout, storeName }: { theme: ShopTheme | null; layout: ShopLayoutId; storeName: string }) {
  return (
    <div
      className="relative overflow-hidden rounded-[24px] border border-black/[0.06] shadow-[0_24px_60px_-40px_rgba(0,0,0,0.55)] dark:border-white/[0.08]"
      data-shop-theme={theme?.id}
      style={shopThemeVars(theme)}
    >
      {theme ? <div className="shop-theme-bg absolute inset-0" /> : <div className="absolute inset-0 bg-secondary" />}
      <div className="relative p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="grid size-5 shrink-0 place-items-center rounded-md bg-foreground text-[9px] font-semibold text-background">店</span>
            <span className="truncate text-[11px] font-medium">{storeName}</span>
          </div>
          <span className="shrink-0 rounded-full bg-foreground/[0.08] px-2 py-0.5 text-[9px]">全部商品</span>
        </div>

        <div className="mt-4">
          <div className="text-[9px] uppercase tracking-[0.22em] text-muted-foreground/70">catalog</div>
          <div className="mt-1 text-[16px] font-semibold tracking-tight">全部商品</div>
        </div>

        <div className={cn("mt-3 grid gap-1.5", layout === "horizontal" ? "grid-cols-3" : "grid-cols-4")}>
          {(layout === "horizontal" ? [0, 1, 2] : [0, 1, 2, 3]).map((i) => (
            <PreviewCard key={i} layout={layout} index={i} />
          ))}
        </div>
      </div>
    </div>
  );
}

const CARD = "group relative block cursor-pointer rounded-2xl border p-1.5 transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring/60";
const CARD_ON = "border-foreground/30 bg-foreground/[0.03]";
const CARD_OFF = "border-black/[0.06] hover:border-foreground/20 dark:border-white/[0.08]";

type TabId = "theme" | "layout";
const TABS: { id: TabId; label: string; Icon: typeof Palette }[] = [
  { id: "theme", label: "背景色调", Icon: Palette },
  { id: "layout", label: "商品排列", Icon: LayoutGrid },
];

export function ThemePicker({ themes, current, layout: initialLayout, code, storeName }: { themes: readonly ShopTheme[]; current: string; layout: ShopLayoutId; code: string; storeName: string }) {
  const [tab, setTab] = useState<TabId>("theme");
  const [selected, setSelected] = useState(current);
  const [layout, setLayout] = useState<ShopLayoutId>(initialLayout);
  const active = themes.find((t) => t.id === selected) ?? null;
  const dirty = selected !== current || layout !== initialLayout;

  return (
    <form action={saveAgentThemeAction} className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
      <section className="rounded-[26px] border border-black/[0.06] bg-white p-4 shadow-[0_18px_50px_-40px_rgba(0,0,0,0.4)] dark:border-white/[0.08] dark:bg-white/[0.04] sm:p-5">
        {/* 顶部选项卡：背景色调 / 商品排列 */}
        <div role="tablist" aria-label="店铺风格设置" className="inline-flex items-center gap-1 rounded-full bg-black/[0.04] p-1 dark:bg-white/[0.06]">
          {TABS.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] transition-colors duration-200",
                tab === id ? "bg-white font-medium text-foreground shadow-sm dark:bg-white/[0.12]" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className={cn("size-3.5", tab === id ? "text-brand" : "opacity-70")} />
              {label}
            </button>
          ))}
        </div>

        {/* 两个面板叠放在同一格里：切换选项卡时容器高度取两者较高者，页面高度不变，右侧预览不会跟着跳动；
            未激活面板用 invisible 保留在 DOM 中，单选值照常提交 */}
        <div className="mt-3 grid">
          <div className={cn("col-start-1 row-start-1", tab === "theme" ? "" : "pointer-events-none invisible")} aria-hidden={tab !== "theme"} inert={tab !== "theme"}>
            <p className="text-[11px] text-muted-foreground">挑一套最接近你店铺气质的色调，右侧可以实时预览。</p>

            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              <label className={cn(CARD, selected === "" ? CARD_ON : CARD_OFF)}>
                <input type="radio" name="theme" value="" checked={selected === ""} onChange={() => setSelected("")} className="sr-only" />
                <div className="relative h-[68px] overflow-hidden rounded-xl bg-gradient-to-br from-background to-secondary ring-1 ring-inset ring-black/[0.06] dark:ring-white/[0.08]">
                  <span className="absolute bottom-2 left-2 flex gap-1">
                    <span className="size-2 rounded-full bg-foreground/70" />
                    <span className="size-2 rounded-full bg-foreground/25" />
                    <span className="size-2 rounded-full bg-foreground/10" />
                  </span>
                </div>
                <div className="mt-1.5 flex items-start justify-between gap-2 px-1 pb-0.5">
                  <div className="min-w-0">
                    <div className="truncate text-[12px] font-medium">平台默认</div>
                    <div className="truncate text-[10px] text-muted-foreground">跟随站点浅色 / 深色</div>
                  </div>
                  {selected === "" && (
                    <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-foreground text-background">
                      <Check className="size-2.5" />
                    </span>
                  )}
                </div>
              </label>

              {themes.map((theme) => (
                <label key={theme.id} className={cn(CARD, selected === theme.id ? CARD_ON : CARD_OFF)}>
                  <input type="radio" name="theme" value={theme.id} checked={selected === theme.id} onChange={() => setSelected(theme.id)} className="sr-only" />
                  <ThemeSwatch theme={theme} className="h-[68px]" />
                  <div className="mt-1.5 flex items-start justify-between gap-2 px-1 pb-0.5">
                    <div className="min-w-0">
                      <div className="truncate text-[12px] font-medium">{theme.name}</div>
                      <div className="truncate text-[10px] text-muted-foreground">{theme.en}</div>
                    </div>
                    {selected === theme.id && (
                      <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-foreground text-background">
                        <Check className="size-2.5" />
                      </span>
                    )}
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* 面板二：商品排列 */}
          <div className={cn("col-start-1 row-start-1", tab === "layout" ? "" : "pointer-events-none invisible")} aria-hidden={tab !== "layout"} inert={tab !== "layout"}>
            <p className="text-[11px] text-muted-foreground">「全部商品」的卡片排法，选完右侧预览会跟着切换。</p>

            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {SHOP_LAYOUTS.map((item) => (
                <label key={item.id} className={cn(CARD, layout === item.id ? CARD_ON : CARD_OFF)}>
                  <input type="radio" name="layout" value={item.id} checked={layout === item.id} onChange={() => setLayout(item.id)} className="sr-only" />
                  <div className="flex h-[62px] items-center gap-1.5 rounded-xl bg-black/[0.025] p-2 ring-1 ring-inset ring-black/[0.05] dark:bg-white/[0.04] dark:ring-white/[0.06]">
                    {item.id === "horizontal"
                      ? [0, 1, 2].map((i) => (
                          <span key={i} className="flex h-10 flex-1 items-center gap-1 rounded-md bg-background/85 p-1 ring-1 ring-inset ring-black/[0.05] dark:bg-white/[0.07] dark:ring-white/[0.07]">
                            <span className="size-4 shrink-0 rounded bg-foreground/15" />
                            <span className="min-w-0 flex-1 space-y-1">
                              <span className="block h-1 w-full rounded-full bg-foreground/30" />
                              <span className="block h-1 w-2/3 rounded-full bg-foreground/15" />
                            </span>
                          </span>
                        ))
                      : [0, 1, 2, 3].map((i) => (
                          <span key={i} className="flex h-10 flex-1 flex-col rounded-md bg-background/85 p-1 ring-1 ring-inset ring-black/[0.05] dark:bg-white/[0.07] dark:ring-white/[0.07]">
                            <span className="block h-3.5 rounded bg-foreground/15" />
                            <span className="mt-1 block h-1 w-full rounded-full bg-foreground/30" />
                            <span className="mt-0.5 block h-1 w-2/3 rounded-full bg-foreground/15" />
                          </span>
                        ))}
                  </div>
                  <div className="mt-1.5 flex items-start justify-between gap-2 px-1 pb-0.5">
                    <div className="min-w-0">
                      <div className="truncate text-[12px] font-medium">{item.name}</div>
                      <div className="truncate text-[10px] text-muted-foreground">{item.caption}</div>
                    </div>
                    {layout === item.id && (
                      <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-foreground text-background">
                        <Check className="size-2.5" />
                      </span>
                    )}
                  </div>
                </label>
              ))}
            </div>
          </div>
        </div>
      </section>

      <aside className="space-y-3 lg:sticky lg:top-24">
        <div className="flex items-center justify-between px-1">
          <span className="text-[11px] text-muted-foreground">买家打开链接看到的样子</span>
          <Link href={`/r/${code}`} target="_blank" className="inline-flex items-center gap-1 text-[10px] text-muted-foreground transition hover:text-foreground">
            打开店铺 <ArrowUpRight className="size-3" />
          </Link>
        </div>

        <StorefrontPreview theme={active} layout={layout} storeName={storeName} />

        <div className="flex items-center justify-between px-1 text-[10px] text-muted-foreground">
          <span>{active ? active.caption : "未选择主题，使用平台默认外观"}</span>
          {active && (
            <span className="flex items-center gap-1">
              {[active.colors.light, active.colors.mid, active.colors.deep].map((color) => (
                <span key={color} className="size-2.5 rounded-full ring-1 ring-black/10 dark:ring-white/20" style={{ background: color }} />
              ))}
            </span>
          )}
        </div>

        <button
          type="submit"
          disabled={!dirty}
          className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-foreground px-6 text-[12px] font-medium text-background transition hover:opacity-90 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:opacity-35 disabled:active:scale-100"
        >
          {dirty ? "保存店铺风格" : "暂无改动"}
        </button>
        <p className="px-1 text-[10px] leading-relaxed text-muted-foreground">保存后立即生效，无需重启。只影响 /r/{code} 下的店铺页面，平台主站不受影响。</p>
      </aside>
    </form>
  );
}
