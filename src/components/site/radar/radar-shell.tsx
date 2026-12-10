import { HeroGlow } from "./hero-glow";
import { RadarTabs } from "./radar-tabs";

/**
 * AI 雷达的页面骨架：顶部「AI 动态 / Codex 重置」滑块切换 + 右侧操作，
 * 下面是每个页面自己的信息卡（带鼠标跟随高光）与内容。
 */
export function RadarShell({
  active,
  hero,
  actions,
  refCode = "",
  children,
}: {
  active: "news" | "codex";
  hero: React.ReactNode;
  actions?: React.ReactNode;
  /** 代理店铺入口码，带在页签切换上，切来切去不丢 */
  refCode?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-6xl px-4 pb-24 pt-6 sm:px-6 sm:pt-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <RadarTabs active={active} refCode={refCode} />
        {actions}
      </div>

      <div className="radar-stagger mt-4 space-y-4">
        <HeroGlow>{hero}</HeroGlow>
        {children}
      </div>
    </div>
  );
}
