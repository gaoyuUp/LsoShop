"use client";

import { useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * 长条信息卡的鼠标跟随光效：
 * 指针移动时把位置写进 --mx / --my，卡片上的高光跟着走；
 * 移开后回到默认位置，不至于像块死板的色块。
 */
export function HeroGlow({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLElement>(null);
  const frame = useRef(0);

  const onMove = (event: React.MouseEvent<HTMLElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      el.style.setProperty("--mx", `${x}%`);
      el.style.setProperty("--my", `${y}%`);
    });
  };

  const onLeave = () => {
    const el = ref.current;
    if (!el) return;
    cancelAnimationFrame(frame.current);
    el.style.setProperty("--mx", "78%");
    el.style.setProperty("--my", "35%");
  };

  return (
    <section
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      className={cn(
        "group/hero relative isolate overflow-hidden rounded-[26px] border border-foreground/[0.08] bg-card",
        "transition-[border-color,box-shadow] duration-300 hover:border-brand/25",
        "shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_26px_52px_-34px_color-mix(in_oklab,var(--brand)_30%,transparent)]",
        "hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.07),0_30px_60px_-32px_color-mix(in_oklab,var(--brand)_45%,transparent)]",
        className,
      )}
    >
      {/* 跟随鼠标的高光 */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 opacity-80 transition-opacity duration-300 group-hover/hero:opacity-100"
        style={{
          background:
            "radial-gradient(480px circle at var(--mx, 78%) var(--my, 35%), color-mix(in oklab, var(--brand) 17%, transparent), transparent 72%)",
        }}
      />
      {children}
    </section>
  );
}
