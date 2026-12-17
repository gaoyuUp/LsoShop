"use client";
import { ChevronDown } from "lucide-react";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * 商品详情里的说明分区（购买前请注意 / 购买须知）。
 * - 移动端默认折叠，点标题展开/收起
 * - 桌面端（lg+）始终展开、标题不可点，保持一屏展示
 */
export function CollapseSection({
  header,
  children,
  defaultOpen = false,
  className,
}: {
  header: ReactNode;
  children: ReactNode;
  defaultOpen?: boolean;
  className?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section className={cn("max-lg:rounded-xl max-lg:border max-lg:border-foreground/[0.06] max-lg:bg-foreground/[0.02] max-lg:px-3 max-lg:py-2.5", className)}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2 text-left lg:pointer-events-none"
      >
        <span className="flex min-w-0 flex-1 items-center gap-2">{header}</span>
        <ChevronDown
          aria-hidden
          className={cn("size-4 shrink-0 text-muted-foreground transition-transform duration-200 lg:hidden", open && "rotate-180")}
        />
      </button>
      <div
        className={cn(
          "grid transition-[grid-template-rows] duration-300 ease-out lg:grid-rows-[1fr]",
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
        )}
      >
        <div
          className={cn(
            "min-h-0 overflow-hidden transition-opacity duration-200 lg:overflow-visible",
            open ? "opacity-100" : "opacity-0 lg:opacity-100",
          )}
        >
          {children}
        </div>
      </div>
    </section>
  );
}
