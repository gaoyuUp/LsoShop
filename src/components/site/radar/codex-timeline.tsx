"use client";

import { useState, useTransition } from "react";
import { ArrowUpRight, Loader2, Plus } from "lucide-react";
import { loadMoreCodexResetsAction } from "@/lib/actions/radar-public";
import type { CodexResetView } from "@/lib/radar-shared";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 12;

function formatTime(iso: string) {
  // 服务端已按北京时间存成 ISO，这里只在客户端做一次展示格式化
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
    .format(new Date(iso))
    .replace(/\//g, "/");
}

/**
 * 重置记录时间线：点「再看 N 条」在当前位置往下追加，
 * 不跳路由、不回到顶部，滚动位置保持不变。
 */
export function CodexTimeline({
  initialRows,
  total,
}: {
  initialRows: CodexResetView[];
  total: number;
}) {
  const [rows, setRows] = useState<CodexResetView[]>(initialRows);
  const [count, setCount] = useState(total);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const remaining = Math.max(0, count - rows.length);

  const loadMore = () => {
    setError("");
    startTransition(async () => {
      try {
        const result = await loadMoreCodexResetsAction({ offset: rows.length, limit: PAGE_SIZE });
        setCount(result.total);
        setRows((prev) => [...prev, ...result.rows]);
      } catch {
        setError("加载失败，请稍后重试");
      }
    });
  };

  return (
    <>
      <ol className="mt-4">
        {rows.map((reset, index) => {
          const isBanked = reset.type === "banked";
          const isLast = index === rows.length - 1;
          return (
            <li key={reset.id} className="relative flex gap-3 pb-5 last:pb-0">
              <div className="flex flex-col items-center">
                <span
                  className={cn(
                    "mt-1 size-2.5 shrink-0 rounded-full ring-4",
                    isBanked ? "bg-amber-400 ring-amber-400/12" : "bg-brand ring-brand/12",
                  )}
                />
                {!isLast && <span className="mt-1 w-px flex-1 bg-foreground/[0.08]" />}
              </div>
              <div className="min-w-0 flex-1 pb-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[10px] font-medium",
                      isBanked ? "bg-amber-400/15 text-amber-500" : "bg-brand/15 text-brand",
                    )}
                  >
                    {isBanked ? "重置卡" : "全员重置"}
                  </span>
                  <span className="text-[11px] text-muted-foreground">{reset.agoLabel}</span>
                  <span aria-hidden className="text-foreground/15">
                    ·
                  </span>
                  <time dateTime={reset.announcedAt} className="font-mono text-[11px] tabular-nums text-muted-foreground">
                    {formatTime(reset.announcedAt)}
                  </time>
                </div>
                {reset.text && (
                  <p className="mt-1.5 whitespace-pre-wrap break-words text-[12px] leading-relaxed text-foreground/80">
                    {reset.text}
                  </p>
                )}
                <div className="mt-1.5 flex flex-wrap items-center gap-3">
                  {reset.url && (
                    <a
                      href={reset.url}
                      target="_blank"
                      rel="noreferrer noopener nofollow"
                      className="inline-flex items-center gap-0.5 text-[11px] text-muted-foreground transition hover:text-brand"
                    >
                      查看原帖
                      <ArrowUpRight className="size-3" />
                    </a>
                  )}
                  {reset.gapLabel && <span className="text-[10px] text-muted-foreground/60">{reset.gapLabel}</span>}
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      {remaining > 0 && (
        <div className="mt-4 flex flex-col items-center gap-2 border-t border-foreground/[0.06] pt-4">
          <button
            type="button"
            onClick={loadMore}
            disabled={pending}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-foreground/10 px-5 text-[12px] transition hover:border-foreground/25 disabled:opacity-60"
          >
            {pending ? <Loader2 className="size-3.5 animate-spin" /> : <Plus className="size-3.5" />}
            {pending ? "加载中…" : `再看 ${Math.min(PAGE_SIZE, remaining)} 条`}
          </button>
          <span className="font-mono text-[10px] tabular-nums text-muted-foreground/70">
            {rows.length} / {count}
          </span>
          {error && <span className="text-[11px] text-rose-500">{error}</span>}
        </div>
      )}
    </>
  );
}
