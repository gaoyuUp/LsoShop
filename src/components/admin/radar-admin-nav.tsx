"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/admin/radar", label: "动态" },
  { href: "/admin/radar/codex", label: "重置记录" },
  { href: "/admin/radar/taxonomy", label: "分类与账号" },
] as const;

/** 雷达后台的三个子页面切换：滑块跟随，放在 layout 里常驻，切换时不重排 */
export function RadarAdminNav() {
  const pathname = usePathname();
  const activeIndex = TABS.findIndex((tab) => (tab.href === "/admin/radar" ? pathname === "/admin/radar" : pathname.startsWith(tab.href)));
  const navRef = useRef<HTMLElement | null>(null);
  const tabRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  const [thumb, setThumb] = useState<{ left: number; width: number } | null>(null);

  useEffect(() => {
    const el = tabRefs.current[activeIndex];
    if (!el) return;
    setThumb({ left: el.offsetLeft, width: el.offsetWidth });
    const nav = navRef.current;
    if (nav && nav.scrollWidth > nav.clientWidth) el.scrollIntoView({ inline: "center", block: "nearest" });
  }, [activeIndex]);

  return (
    <nav ref={navRef} className="thin-scroll relative flex w-fit max-w-full gap-1 overflow-x-auto rounded-full border border-foreground/[0.07] bg-foreground/[0.03] p-1">
      {thumb && (
        <span
          aria-hidden
          className="pointer-events-none absolute top-1 bottom-1 rounded-full bg-background shadow-[0_1px_2px_rgba(20,10,50,0.1)] transition-[left,width] duration-300 ease-out motion-reduce:transition-none"
          style={{ left: thumb.left, width: thumb.width }}
        />
      )}
      {TABS.map((tab, i) => (
        <Link
          key={tab.href}
          href={tab.href}
          ref={(el) => {
            tabRefs.current[i] = el;
          }}
          aria-current={i === activeIndex ? "page" : undefined}
          className={cn(
            "relative z-[1] shrink-0 rounded-full px-3.5 py-1.5 text-[12px] transition-colors",
            i === activeIndex ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
