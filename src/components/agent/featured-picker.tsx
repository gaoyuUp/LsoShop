"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, GripVertical, Sparkles, X } from "lucide-react";
import { saveAgentFeaturedAction } from "@/lib/actions/agent";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

export type FeaturedPickerProduct = {
  id: number;
  name: string;
  subtitle: string;
  image: string;
  badge: string;
  categoryName: string;
  minPriceCents: number;
  variantCount: number;
};

const MAX_FEATURED = 2;

/**
 * 推广中心「旗舰精品」设置：从店铺商品里挑最多 2 款，按点击顺序展示在店铺顶部。
 * 右侧实时预览买家视角，开关控制是否在店铺展示（关闭不清空已选商品）。
 */
export function FeaturedPicker({
  products,
  initialSelected,
  initialEnabled,
  code,
}: {
  products: FeaturedPickerProduct[];
  initialSelected: number[];
  initialEnabled: boolean;
  code: string;
}) {
  const initialIds = initialSelected.filter((id) => products.some((p) => p.id === id)).slice(0, MAX_FEATURED);
  const [selected, setSelected] = useState<number[]>(initialIds);
  const [enabled, setEnabled] = useState(initialEnabled);
  const [notice, setNotice] = useState("");
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const dirty = enabled !== initialEnabled || selected.length !== initialIds.length || selected.some((id, i) => id !== initialIds[i]);

  const selectedProducts = selected
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is FeaturedPickerProduct => Boolean(p));

  function toggle(id: number) {
    if (selected.includes(id)) {
      setSelected(selected.filter((x) => x !== id));
      setNotice("");
      return;
    }
    if (selected.length >= MAX_FEATURED) {
      setNotice(`最多选择 ${MAX_FEATURED} 款旗舰精品，先取消一款再选新的`);
      return;
    }
    setSelected([...selected, id]);
    setNotice("");
  }

  function clearAll() {
    setSelected([]);
    setNotice("");
  }

  function remove(id: number) {
    setSelected((prev) => prev.filter((x) => x !== id));
    setNotice("");
  }

  function moveItem(from: number, to: number) {
    if (from === to) return;
    setSelected((prev) => {
      if (from < 0 || to < 0 || from >= prev.length || to >= prev.length) return prev;
      const next = [...prev];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  }

  return (
    <form action={saveAgentFeaturedAction} className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
      {selected.map((id) => (
        <input key={id} type="hidden" name="product" value={id} />
      ))}
      <input type="hidden" name="enabled" value={enabled ? "1" : "0"} />

      <div className="space-y-4">
        {/* 说明 + 展示开关 */}
        <section className="rounded-[26px] border border-black/[0.06] bg-white p-4 shadow-[0_18px_50px_-40px_rgba(0,0,0,0.4)] dark:border-white/[0.08] dark:bg-white/[0.04] sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Sparkles className="size-4 text-brand" /> 旗舰精品
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                选 2 款最想主推的商品，展示在店铺「全部商品」上方，买家打开链接第一眼就能看到。
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={enabled}
              aria-label="在店铺展示旗舰精品"
              onClick={() => setEnabled((v) => !v)}
              className={cn(
                "relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors",
                enabled ? "border-transparent bg-foreground" : "border-foreground/15 bg-foreground/[0.06]",
              )}
            >
              <span
                className={cn(
                  "absolute size-[18px] rounded-full bg-background shadow-sm transition-transform duration-200",
                  enabled ? "translate-x-[22px]" : "translate-x-[2px]",
                )}
              />
            </button>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-foreground/[0.03] px-3 py-2.5 text-[11px]">
            <span className="min-w-0 text-muted-foreground">
              {enabled ? "店铺顶部会展示旗舰精品区域" : "已关闭：买家看不到旗舰精品区域，已选商品会保留"}
            </span>
            <span className={cn("shrink-0 font-medium", enabled ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground")}>
              {enabled ? "展示中" : "已关闭"}
            </span>
          </div>
        </section>

        {/* 商品选择 */}
        <section className="rounded-[26px] border border-black/[0.06] bg-white p-4 shadow-[0_18px_50px_-40px_rgba(0,0,0,0.4)] dark:border-white/[0.08] dark:bg-white/[0.04] sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="text-sm font-semibold">
              选择商品
              <span className="ml-2 text-[11px] font-normal text-muted-foreground">
                已选 {selectedProducts.length}/{MAX_FEATURED}
              </span>
            </div>
            {selectedProducts.length > 0 && (
              <button type="button" onClick={clearAll} className="text-[11px] text-muted-foreground transition hover:text-foreground">
                清空已选
              </button>
            )}
          </div>
          <p className="mt-1 text-[11px] text-muted-foreground">按点击顺序排列，第 1 款展示在左侧主位。</p>
          {notice && (
            <p role="status" className="mt-2 rounded-xl bg-amber-500/10 px-3 py-2 text-[11px] text-amber-700 dark:text-amber-300">
              {notice}
            </p>
          )}

          {products.length === 0 ? (
            <div className="mt-4 rounded-2xl border border-dashed border-foreground/15 py-12 text-center text-[12px] text-muted-foreground">
              当前店铺没有在售商品，暂时无法设置旗舰精品。
            </div>
          ) : (
            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {products.map((p) => {
                const order = selected.indexOf(p.id);
                const active = order >= 0;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggle(p.id)}
                    className={cn(
                      "group relative flex items-center gap-3 rounded-2xl border p-2.5 text-left transition-all duration-200",
                      active
                        ? "border-transparent bg-background shadow-[0_0_0_1.5px_var(--brand),0_10px_26px_-18px_var(--brand)] dark:bg-foreground/[0.06]"
                        : "border-black/[0.06] hover:border-foreground/20 dark:border-white/[0.08]",
                    )}
                  >
                    <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl bg-gradient-to-br from-foreground/[0.04] to-brand/[0.08] ring-1 ring-inset ring-black/[0.04] dark:ring-white/[0.06]">
                      {p.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.image} alt="" draggable={false} className="size-9 object-contain transition duration-300 group-hover:scale-110" />
                      ) : (
                        <span className="text-lg font-semibold text-foreground/30">{p.name.slice(0, 1)}</span>
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <span className="truncate text-[13px] font-medium">{p.name}</span>
                        {p.badge && (
                          <span className="shrink-0 rounded-full bg-foreground/[0.06] px-1.5 py-0.5 text-[9px] text-muted-foreground">{p.badge}</span>
                        )}
                      </span>
                      <span className="mt-0.5 block truncate text-[11px] text-muted-foreground">
                        {p.categoryName}
                        {p.subtitle ? ` · ${p.subtitle}` : ""}
                      </span>
                      <span className="mt-1 flex items-baseline gap-0.5 font-mono text-[13px] font-semibold text-brand">
                        <span className="text-[10px]">¥</span>
                        {formatPrice(p.minPriceCents)}
                        {p.variantCount > 1 && <span className="ml-0.5 font-sans text-[10px] font-normal text-muted-foreground">起</span>}
                      </span>
                    </span>
                    <span
                      className={cn(
                        "absolute right-2.5 top-2.5 grid size-5 place-items-center rounded-full border text-[10px] font-semibold transition",
                        active
                          ? "border-transparent bg-foreground text-background"
                          : "border-foreground/15 text-transparent group-hover:border-foreground/30",
                      )}
                    >
                      {active ? order + 1 : <Check className="size-3 opacity-0" />}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* 买家视角预览 */}
      <aside className="space-y-3 lg:sticky lg:top-24">
        <div className="flex items-center justify-between px-1">
          <span className="text-[11px] text-muted-foreground">买家打开店铺看到的样子</span>
          <Link
            href={`/r/${code}`}
            target="_blank"
            className="inline-flex items-center gap-1 text-[10px] text-muted-foreground transition hover:text-foreground"
          >
            打开店铺 <ArrowUpRight className="size-3" />
          </Link>
        </div>

        <div className="overflow-hidden rounded-[24px] border border-black/[0.06] bg-secondary/60 p-4 shadow-[0_24px_60px_-40px_rgba(0,0,0,0.55)] dark:border-white/[0.08] dark:bg-white/[0.03]">
          {selectedProducts.length > 0 ? (
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Sparkles className="size-3 text-brand" />
                  <span className="text-[12px] font-semibold">旗舰精品</span>
                  <span className="text-[9px] text-muted-foreground">主推精选</span>
                </div>
                <span className="shrink-0 text-[9px] text-muted-foreground">拖动排序 · 点 × 移除</span>
              </div>
              {!enabled && (
                <div className="mt-2 rounded-xl bg-amber-500/10 px-2.5 py-1.5 text-[10px] text-amber-700 dark:text-amber-300">
                  已关闭展示：买家看不到这个区域，已选商品仍会保留
                </div>
              )}
              <div className="mt-2 grid gap-2">
                {selectedProducts.map((p, i) => (
                  <div
                    key={p.id}
                    draggable
                    onDragStart={(e) => {
                      setDragIndex(i);
                      e.dataTransfer.effectAllowed = "move";
                      e.dataTransfer.setData("text/plain", String(p.id));
                    }}
                    onDragEnter={(e) => {
                      e.preventDefault();
                      if (dragIndex !== null && dragIndex !== i) {
                        moveItem(dragIndex, i);
                        setDragIndex(i);
                      }
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = "move";
                    }}
                    onDrop={(e) => e.preventDefault()}
                    onDragEnd={() => setDragIndex(null)}
                    className={cn(
                      "glass relative flex cursor-grab items-center gap-2 rounded-2xl p-2 transition-[opacity,transform] active:cursor-grabbing",
                      dragIndex === i && "scale-[0.98] opacity-45",
                    )}
                  >
                    <span className="grid size-3.5 shrink-0 place-items-center text-muted-foreground/50">
                      <GripVertical className="size-3.5" />
                    </span>
                    <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-gradient-to-br from-foreground/[0.04] to-brand/[0.1]">
                      {p.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.image} alt="" draggable={false} className="size-7 object-contain" />
                      ) : (
                        <span className="text-sm font-semibold text-foreground/30">{p.name.slice(0, 1)}</span>
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[11px] font-medium">{p.name}</span>
                      <span className="mt-0.5 flex items-baseline gap-0.5 font-mono text-[11px] font-semibold text-brand">
                        <span className="text-[9px]">¥</span>
                        {formatPrice(p.minPriceCents)}
                      </span>
                    </span>
                    <span className="shrink-0 rounded-full bg-brand px-1.5 py-0.5 text-[9px] font-semibold text-white">第 {i + 1}</span>
                    <button
                      type="button"
                      aria-label={`移除${p.name}`}
                      onClick={() => remove(p.id)}
                      className="grid size-5 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-foreground/[0.08] hover:text-foreground"
                    >
                      <X className="size-3" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="mt-3 grid grid-cols-2 gap-1.5 opacity-60">
                {[0, 1].map((i) => (
                  <div key={i} className="glass rounded-xl p-1.5">
                    <div className="h-9 rounded-lg bg-foreground/[0.06]" />
                    <div className="mt-1.5 h-1.5 w-3/4 rounded-full bg-foreground/20" />
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-foreground/15 px-3 py-6 text-center">
              <div className="text-[11px] font-medium">还没有选择旗舰精品</div>
              <div className="mt-1 text-[10px] leading-relaxed text-muted-foreground">在左侧选择商品并开启展示后，买家打开店铺会在顶部看到</div>
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={!dirty}
          className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-foreground px-6 text-[12px] font-medium text-background transition hover:opacity-90 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:opacity-35 disabled:active:scale-100"
        >
          {dirty ? "保存旗舰精品设置" : "暂无改动"}
        </button>
        <p className="px-1 text-[10px] leading-relaxed text-muted-foreground">
          保存后立即生效。只影响 /r/{code} 代理店铺，平台主站与商品列表不变。
        </p>
      </aside>
    </form>
  );
}
