"use client";
import { useEffect } from "react";
import { CircleAlert, CircleCheck, TriangleAlert } from "lucide-react";
import type { Flash } from "@/lib/flash-shared";
import { FLASH_COOKIE } from "@/lib/flash-shared";
import { cn } from "@/lib/utils";

const STYLES = {
  ok: {
    icon: CircleCheck,
    className: "border-emerald-500/20 bg-emerald-500/[0.07] text-emerald-600 dark:text-emerald-400",
  },
  warn: {
    icon: TriangleAlert,
    className: "border-amber-500/20 bg-amber-500/[0.07] text-amber-600 dark:text-amber-400",
  },
  error: {
    icon: CircleAlert,
    className: "border-rose-500/20 bg-rose-500/[0.07] text-rose-600 dark:text-rose-400",
  },
} as const;

/**
 * 渲染一次性提示，并在挂载后清掉 cookie。
 * 提示内容来自 Server Action 写入的 flash cookie，不再经过 URL。
 */
export function FlashBanner({ flash, className }: { flash: Flash | null; className?: string }) {
  useEffect(() => {
    if (!flash) return;
    document.cookie = `${FLASH_COOKIE}=; path=/; max-age=0`;
  }, [flash]);

  if (!flash) return null;
  const style = STYLES[flash.tone];
  const Icon = style.icon;

  return (
    <div className={cn("flex items-start gap-2 rounded-xl border px-4 py-3 text-xs leading-relaxed", style.className, className)}>
      <Icon className="mt-px size-3.5 shrink-0" />
      <span className="min-w-0 break-words">{flash.text}</span>
    </div>
  );
}
