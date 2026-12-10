"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Radar, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { withAgentRef } from "@/lib/agent-ref";

const TABS = [
  { key: "news", href: "/radar", label: "AI 动态", Icon: Radar },
  { key: "codex", href: "/radar/codex", label: "Codex 重置", Icon: RotateCcw },
] as const;

/**
 * 「AI 动态 / Codex 重置」切换：滑块会跟着动，
 * 点下去先让滑块滑过去，再跳路由，避免切换时像两块静态文字。
 */
export function RadarTabs({ active, refCode = "" }: { active: "news" | "codex"; refCode?: string }) {
  const router = useRouter();
  // 页面切换后会整页重挂载，selected 直接用当前 active 初始化即可
  const [selected, setSelected] = useState<string>(active);
  const [thumb, setThumb] = useState<{ left: number; width: number } | null>(null);
  const refs = useRef<Array<HTMLAnchorElement | null>>([]);

  useEffect(() => {
    const index = TABS.findIndex((tab) => tab.key === selected);
    const el = refs.current[index];
    if (!el) return;
    const measure = () => setThumb({ left: el.offsetLeft, width: el.offsetWidth });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, [selected]);

  return (
    <nav
      aria-label="AI 雷达板块"
      className="relative inline-flex items-center gap-1 rounded-full border border-foreground/[0.08] bg-foreground/[0.03] p-1"
    >
      {thumb && (
        <span
          aria-hidden
          style={{ transform: `translateX(${thumb.left}px)`, width: thumb.width }}
          className="pointer-events-none absolute left-0 top-1 h-[calc(100%-0.5rem)] rounded-full border border-foreground/[0.08] bg-background shadow-[0_1px_2px_rgba(20,10,50,0.10),inset_0_1px_0_rgba(255,255,255,0.06)] transition-[transform,width] duration-300 ease-[cubic-bezier(.22,.61,.36,1)]"
        />
      )}
      {TABS.map((tab, index) => {
        const isActive = selected === tab.key;
        const href = withAgentRef(tab.href, refCode);
        return (
          <Link
            key={tab.key}
            href={href}
            ref={(el) => {
              refs.current[index] = el;
            }}
            aria-current={active === tab.key ? "page" : undefined}
            onClick={(event) => {
              if (tab.key === active) return;
              event.preventDefault();
              setSelected(tab.key);
              // 让滑块先动起来，再切页面
              window.setTimeout(() => router.push(href), 160);
            }}
            className={cn(
              "relative z-[1] inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] transition-colors duration-200",
              isActive ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <tab.Icon className="size-3.5 shrink-0" />
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
