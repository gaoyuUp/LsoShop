"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { cn } from "@/lib/utils";

/** 生成带省略号的页码序列，如 1 … 4 5 6 … 20 */
function pageItems(current: number, pages: number): Array<number | "gap"> {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const nums = new Set<number>([1, pages]);
  for (let p = current - 1; p <= current + 1; p++) if (p > 1 && p < pages) nums.add(p);
  if (current <= 3) [2, 3, 4].forEach((p) => nums.add(p));
  if (current >= pages - 2) [pages - 3, pages - 2, pages - 1].forEach((p) => nums.add(p));
  const sorted = [...nums].filter((p) => p >= 1 && p <= pages).sort((a, b) => a - b);
  const out: Array<number | "gap"> = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push("gap");
    out.push(p);
  });
  return out;
}

const navBtn =
  "inline-flex h-7 items-center gap-0.5 rounded-lg border border-foreground/10 px-2 transition hover:border-foreground/25 hover:text-foreground disabled:pointer-events-none disabled:opacity-35";

export function Pagination({
  basePath,
  page,
  total,
  pageSize,
  param = "page",
  query = {},
  className,
}: {
  basePath: string;
  page: number;
  total: number;
  pageSize: number;
  param?: string;
  query?: Record<string, string | undefined>;
  className?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [jump, setJump] = useState("");
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  const current = Math.max(1, Math.min(pages, page));

  const href = (p: number) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) if (value) params.set(key, value);
    if (p > 1) params.set(param, String(p));
    const qs = params.toString();
    return `${basePath}${qs ? `?${qs}` : ""}`;
  };

  // 翻页保持当前滚动位置，不跳回页面顶部
  const go = (p: number) => {
    const next = Math.max(1, Math.min(pages, p));
    if (next === current) return;
    startTransition(() => router.push(href(next), { scroll: false }));
  };

  return (
    <div
      className={cn(
        "flex flex-col gap-2 border-t border-foreground/[0.06] px-1 pt-3 text-[11px] text-muted-foreground sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-x-3",
        className,
      )}
    >
      <span className="tabular-nums">
        共 {total} 条 · 第 {current} / {pages} 页
      </span>

      <div className={cn("flex items-center gap-1.5 transition-opacity", pending && "opacity-50")}>
        <button type="button" onClick={() => go(current - 1)} disabled={current <= 1} className={navBtn} aria-label="上一页">
          <ChevronLeft className="size-3" />
          <span className="hidden sm:inline">上一页</span>
        </button>

        <div className="flex items-center gap-0.5">
          {pageItems(current, pages).map((item, i) =>
            item === "gap" ? (
              <span key={`gap-${i}`} className="px-1 text-muted-foreground/60">
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                onClick={() => go(item)}
                aria-current={item === current ? "page" : undefined}
                className={cn(
                  "grid h-7 min-w-7 place-items-center rounded-lg px-1.5 font-mono text-[11px] tabular-nums transition",
                  item === current ? "bg-foreground text-background" : "text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground",
                )}
              >
                {item}
              </button>
            ),
          )}
        </div>

        <button type="button" onClick={() => go(current + 1)} disabled={current >= pages} className={navBtn} aria-label="下一页">
          <span className="hidden sm:inline">下一页</span>
          <ChevronRight className="size-3" />
        </button>

        {pages > 5 && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const p = Number(jump);
              if (Number.isFinite(p) && p >= 1) go(Math.floor(p));
              setJump("");
            }}
            className="ml-0.5 hidden items-center gap-1 md:flex"
          >
            <span className="text-[10px]">跳至</span>
            <input
              value={jump}
              onChange={(e) => setJump(e.target.value.replace(/\D/g, ""))}
              inputMode="numeric"
              aria-label="跳转到页码"
              className="h-7 w-10 rounded-lg border border-foreground/10 bg-background px-1.5 text-center font-mono text-[11px] tabular-nums outline-none transition placeholder:font-sans placeholder:text-[10px] focus:border-transparent focus:ring-[1.5px] focus:ring-brand"
            />
            <span className="text-[10px]">页</span>
          </form>
        )}
      </div>
    </div>
  );
}
