"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { useId } from "react";
import { cn } from "@/lib/utils";

/** 主选项卡：下划线页签（与下面的胶囊筛选区分开） */
export function UnderlineTabs({
  options,
  className,
}: {
  options: { label: string; href: string; active: boolean }[];
  className?: string;
}) {
  const id = useId();
  return (
    <div className={cn("flex items-center gap-5 border-b border-foreground/[0.08]", className)}>
      {options.map((option) => (
        <Link
          key={option.label}
          href={option.href}
          scroll={false}
          aria-current={option.active ? "page" : undefined}
          className={cn(
            "relative -mb-px pb-2.5 pt-1 text-[14px] transition-colors duration-200",
            option.active ? "font-semibold text-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {option.label}
          {option.active && (
            <motion.span
              layoutId={id}
              className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-brand"
              transition={{ type: "spring", stiffness: 460, damping: 38 }}
            />
          )}
        </Link>
      ))}
    </div>
  );
}
