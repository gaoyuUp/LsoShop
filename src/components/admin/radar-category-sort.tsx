"use client";

import { Reorder } from "motion/react";
import { Check, Loader2 } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { VendorLogo, VENDOR_LOGO_SLUGS } from "@/components/site/radar/vendor-logos";
import { reorderRadarCategoriesAction } from "@/lib/actions/radar";
import { cn } from "@/lib/utils";

export type SortableCategory = {
  id: number;
  slug: string;
  name: string;
  color: string;
  enabled: boolean;
};

/** 分类拖拽排序：一行胶囊，横向拖动，松手自动写库 */
export function RadarCategorySort({ categories }: { categories: SortableCategory[] }) {
  const [items, setItems] = useState(categories);
  const [pending, startTransition] = useTransition();
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(false), 1600);
    return () => clearTimeout(timer);
  }, [saved]);

  function reorder(next: SortableCategory[]) {
    setItems(next);
    startTransition(async () => {
      const res = await reorderRadarCategoriesAction(next.map((item) => item.id));
      if (!res.ok) {
        toast.error(res.error ?? "排序保存失败");
        return;
      }
      setSaved(true);
    });
  }

  return (
    <div className="mt-3">
      <div className="relative">
        <Reorder.Group axis="x" values={items} onReorder={reorder} layoutScroll className="thin-scroll flex flex-nowrap items-center gap-1.5 overflow-x-auto overflow-y-hidden px-0.5 pb-1 pt-0.5">
          {items.map((item) => {
            const hasLogo = VENDOR_LOGO_SLUGS.includes(item.slug as (typeof VENDOR_LOGO_SLUGS)[number]);
            return (
              <Reorder.Item
                key={item.id}
                value={item}
                title="按住拖动调整顺序"
                whileDrag={{ scale: 1.04, zIndex: 20, boxShadow: "0 12px 26px -12px rgba(20,10,50,0.45)" }}
                className={cn(
                  "flex shrink-0 cursor-grab select-none items-center gap-1.5 rounded-full border border-foreground/[0.08] bg-foreground/[0.02] py-1 pl-1.5 pr-2.5 transition-colors hover:border-foreground/20 hover:bg-foreground/[0.04] active:cursor-grabbing",
                  !item.enabled && "opacity-55",
                )}
              >
                <span className="grid size-5 shrink-0 place-items-center rounded-full border border-foreground/[0.08] bg-background">
                  {hasLogo ? <VendorLogo slug={item.slug} className="size-3" /> : <span className="size-2 rounded-full" style={{ backgroundColor: item.color }} />}
                </span>
                <span className="whitespace-nowrap text-[12px] font-medium leading-none">{item.name}</span>
                <span className="whitespace-nowrap font-mono text-[10px] leading-none text-muted-foreground">{item.slug}</span>
                {!item.enabled && <span className="whitespace-nowrap text-[10px] leading-none text-muted-foreground/70">停用</span>}
              </Reorder.Item>
            );
          })}
        </Reorder.Group>
        {/* 右缘渐隐，提示这一行可以横向滑动 */}
        <span className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-background to-transparent" />
      </div>

      <div className="mt-1.5 flex items-center gap-1.5 text-[10px] text-muted-foreground/70">
        {pending ? (
          <>
            <Loader2 className="size-3 animate-spin" />
            保存排序中…
          </>
        ) : saved ? (
          <>
            <Check className="size-3 text-emerald-500" />
            顺序已保存
          </>
        ) : (
          <>拖动胶囊调整顺序，松手自动保存；顺序决定前台筛选栏的排列</>
        )}
      </div>
    </div>
  );
}
