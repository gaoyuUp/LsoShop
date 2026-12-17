"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, Palette } from "lucide-react";
import { saveAgentThemeAction } from "@/lib/actions/agent";
import { shopThemeVars, type ShopTheme } from "@/lib/shop-themes";
import { cn } from "@/lib/utils";

/** 色板缩略图：固定展示 DARK HORIZON 原图配色（不管当前是白天还是黑夜） */
function ThemeSwatch({ theme, className }: { theme: ShopTheme; className?: string }) {
  return (
    <div
      className={cn("dark shop-theme-bg relative overflow-hidden rounded-xl ring-1 ring-inset ring-white/[0.06]", className)}
      data-shop-theme={theme.id}
      style={shopThemeVars(theme)}
    >
      <div className="absolute inset-x-0 bottom-0 flex items-center gap-1 p-1.5">
        {[theme.colors.light, theme.colors.mid, theme.colors.deep].map((color) => (
          <span key={color} className="size-2 rounded-full ring-1 ring-white/25" style={{ background: color }} />
        ))}
      </div>
    </div>
  );
}

/** 买家视角的迷你店铺预览：复用真实设计令牌，选什么就是什么 */
function StorefrontPreview({ theme, storeName }: { theme: ShopTheme | null; storeName: string }) {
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

        <div className="mt-3 grid grid-cols-2 gap-2">
          {[0, 1].map((i) => (
            <div key={i} className="glass rounded-2xl p-2">
              <div className="h-14 rounded-xl bg-foreground/[0.06]" />
              <div className="mt-2 h-1.5 w-3/4 rounded-full bg-foreground/25" />
              <div className="mt-1 h-1.5 w-1/2 rounded-full bg-foreground/10" />
              <div className="mt-2 flex items-center justify-between">
                <span className="text-[11px] font-semibold text-brand">¥{i === 0 ? "16.50" : "2.00"}</span>
                <span className="rounded-full bg-brand/15 px-1.5 py-0.5 text-[8px] text-brand">专属优惠价</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const CARD =
  "group relative block cursor-pointer rounded-2xl border p-1.5 transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring/60";
const CARD_ON = "border-foreground/30 bg-foreground/[0.03]";
const CARD_OFF = "border-black/[0.06] hover:border-foreground/20 dark:border-white/[0.08]";

export function ThemePicker({
  themes,
  current,
  code,
  storeName,
}: {
  themes: readonly ShopTheme[];
  current: string;
  code: string;
  storeName: string;
}) {
  const [selected, setSelected] = useState(current);
  const active = themes.find((t) => t.id === selected) ?? null;

  return (
    <form action={saveAgentThemeAction} className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
      <section className="rounded-[26px] border border-black/[0.06] bg-white p-4 shadow-[0_18px_50px_-40px_rgba(0,0,0,0.4)] dark:border-white/[0.08] dark:bg-white/[0.04] sm:p-5">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Palette className="size-4 text-brand" /> 背景色调
        </div>
        <p className="mt-1 text-[11px] text-muted-foreground">挑一套最接近你店铺气质的色调，右侧可以实时预览。</p>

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
              <input
                type="radio"
                name="theme"
                value={theme.id}
                checked={selected === theme.id}
                onChange={() => setSelected(theme.id)}
                className="sr-only"
              />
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
      </section>

      <aside className="space-y-3 lg:sticky lg:top-24">
        <div className="flex items-center justify-between px-1">
          <span className="text-[11px] text-muted-foreground">买家打开链接看到的样子</span>
          <Link
            href={`/r/${code}`}
            target="_blank"
            className="inline-flex items-center gap-1 text-[10px] text-muted-foreground transition hover:text-foreground"
          >
            打开店铺 <ArrowUpRight className="size-3" />
          </Link>
        </div>

        <StorefrontPreview theme={active} storeName={storeName} />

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
          className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-foreground px-6 text-[12px] font-medium text-background transition hover:opacity-90 active:scale-[0.99]"
        >
          保存店铺风格
        </button>
        <p className="px-1 text-[10px] leading-relaxed text-muted-foreground">
          保存后立即生效，无需重启。只影响 /r/{code} 下的店铺页面，平台主站不受影响。
        </p>
      </aside>
    </form>
  );
}
