import Link from "next/link";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/admin/radar", label: "动态" },
  { href: "/admin/radar/codex", label: "重置记录" },
  { href: "/admin/radar/taxonomy", label: "分类与账号" },
] as const;

/** 雷达后台的三个子页面切换 */
export function RadarAdminNav({ active }: { active: "posts" | "codex" | "taxonomy" }) {
  const activeHref = active === "posts" ? "/admin/radar" : active === "codex" ? "/admin/radar/codex" : "/admin/radar/taxonomy";
  return (
    <div className="inline-flex items-center gap-1 rounded-full border border-foreground/[0.07] bg-foreground/[0.03] p-1">
      {TABS.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          className={cn(
            "rounded-full px-3 py-1.5 text-[12px] transition",
            tab.href === activeHref
              ? "bg-background font-medium text-foreground shadow-[0_1px_2px_rgba(20,10,50,0.08)]"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {tab.label}
        </Link>
      ))}
    </div>
  );
}
