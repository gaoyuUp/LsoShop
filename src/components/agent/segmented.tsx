"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { useId } from "react";
import { cn } from "@/lib/utils";

export type SegmentedOption = {
  label: string;
  href: string;
  active: boolean;
};

/** 胶囊分段切换：选中底色用共享 layoutId 平滑滑动，路由切换不硬跳 */
export function Segmented({
  options,
  className,
  size = "md",
}: {
  options: SegmentedOption[];
  className?: string;
  size?: "sm" | "md";
}) {
  const id = useId();
  return (
    <div className={cn("flex shrink-0 items-center gap-0.5 rounded-full border border-foreground/[0.06] bg-foreground/[0.03] p-1", className)}>
      {options.map((option) => (
        <Link
          key={option.href}
          href={option.href}
          scroll={false}
          aria-current={option.active ? "page" : undefined}
          className={cn(
            "relative inline-flex items-center justify-center whitespace-nowrap rounded-full transition-colors duration-200",
            size === "sm" ? "h-6 px-2.5 text-[11px]" : "h-7 px-3 text-[11px]",
            option.active ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {option.active && (
            <motion.span
              layoutId={id}
              className="absolute inset-0 -z-10 rounded-full bg-background shadow-[0_1px_2px_rgba(15,10,40,0.10)] dark:bg-white/[0.1]"
              transition={{ type: "spring", stiffness: 460, damping: 38 }}
            />
          )}
          {option.label}
        </Link>
      ))}
    </div>
  );
}
