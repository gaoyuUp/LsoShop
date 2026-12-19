"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { cn } from "@/lib/utils";

export type ProductTab = {
  key: string;
  label: string;
  badge?: string;
  content: React.ReactNode;
};

/**
 * 商品编辑页选项卡：商品信息 / 规格与价格 / 复制与删除。
 * 各面板始终挂载、用 hidden 切换，避免切换时丢失未保存的表单输入。
 */
export function ProductTabs({ tabs, initialKey }: { tabs: ProductTab[]; initialKey?: string }) {
  const [active, setActive] = useState(() => (initialKey && tabs.some((t) => t.key === initialKey) ? initialKey : tabs[0].key));

  function select(key: string) {
    setActive(key);
    const url = new URL(window.location.href);
    if (key === tabs[0].key) url.searchParams.delete("tab");
    else url.searchParams.set("tab", key);
    url.hash = "";
    window.history.replaceState(null, "", `${url.pathname}${url.search}`);
  }

  return (
    <div className="space-y-4">
      <div role="tablist" aria-label="商品编辑分区" className="flex items-center gap-6 border-b border-foreground/[0.08]">
        {tabs.map((tab) => {
          const on = tab.key === active;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => select(tab.key)}
              className={cn(
                "relative -mb-px flex items-center gap-1.5 pb-2.5 pt-1 text-sm transition-colors duration-200",
                on ? "font-semibold text-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
              {tab.badge !== undefined && (
                <span className="rounded-full bg-foreground/[0.06] px-1.5 py-0.5 font-mono text-[11px] font-normal text-muted-foreground">{tab.badge}</span>
              )}
              {on && (
                <motion.span
                  layoutId="admin-product-tab-active"
                  className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-brand"
                  transition={{ type: "spring", stiffness: 460, damping: 38 }}
                />
              )}
            </button>
          );
        })}
      </div>
      {tabs.map((tab) => (
        <div key={tab.key} role="tabpanel" hidden={tab.key !== active} className={tab.key === active ? "block" : "hidden"}>
          {tab.content}
        </div>
      ))}
    </div>
  );
}
