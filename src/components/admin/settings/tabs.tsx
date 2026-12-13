"use client";
import { useState } from "react";
import { CreditCard, Mail, ServerCog, Share2, Store } from "lucide-react";
import { SETTINGS_TABS, type SettingsTabId } from "@/lib/settings-tabs";
import { cn } from "@/lib/utils";

const ICONS: Record<SettingsTabId, typeof Store> = {
  site: Store,
  pay: CreditCard,
  mail: Mail,
  promo: Share2,
  system: ServerCog,
};

/**
 * 设置页的分区切换。
 * 所有面板一次性渲染，靠 hidden 切换：切 tab 不重新请求，表单里已填的内容也不会丢。
 * 当前 tab 同步到 URL（?tab=），刷新 / 保存后回跳都能落回原分区。
 */
export function SettingsTabs({
  initial,
  alerts,
  panels,
}: {
  initial: SettingsTabId;
  /** 需要提醒的分区（比如支付配置不完整、邮件未启用），显示一个琥珀色小圆点 */
  alerts?: Partial<Record<SettingsTabId, boolean>>;
  panels: Record<SettingsTabId, React.ReactNode>;
}) {
  const [active, setActive] = useState<SettingsTabId>(initial);

  function select(id: SettingsTabId) {
    setActive(id);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", id);
    // 只改地址栏，不触发导航：切换是纯前端行为，无需服务端重新渲染
    window.history.replaceState(null, "", url);
  }

  return (
    <div className="space-y-4">
      <div role="tablist" aria-label="设置分区" className="grid grid-cols-5 gap-1 rounded-2xl border border-foreground/[0.07] bg-background/70 p-1 backdrop-blur">
        {SETTINGS_TABS.map((tab) => {
          const selected = active === tab.id;
          const Icon = ICONS[tab.id];
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`settings-tab-${tab.id}`}
              aria-selected={selected}
              aria-controls={`settings-panel-${tab.id}`}
              onClick={() => select(tab.id)}
              className={cn(
                "relative flex flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-xs font-medium transition sm:flex-row sm:gap-1.5 sm:px-3",
                selected ? "bg-foreground text-background shadow-sm" : "text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground",
              )}
            >
              <Icon className="size-3.5 shrink-0" />
              <span className="truncate">{tab.label}</span>
              {alerts?.[tab.id] && !selected && <span aria-hidden className="absolute right-2 top-2 size-1.5 rounded-full bg-amber-500 sm:right-2.5 sm:top-2.5" />}
            </button>
          );
        })}
      </div>

      <p className="px-1 text-[12px] text-muted-foreground">{SETTINGS_TABS.find((t) => t.id === active)?.caption}</p>

      {SETTINGS_TABS.map((tab) => (
        <div key={tab.id} role="tabpanel" id={`settings-panel-${tab.id}`} aria-labelledby={`settings-tab-${tab.id}`} hidden={active !== tab.id}>
          {panels[tab.id]}
        </div>
      ))}
    </div>
  );
}
