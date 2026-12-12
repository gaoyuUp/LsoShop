import type { Metadata } from "next";
import { connection } from "next/server";
import { ArrowUpRight } from "lucide-react";
import { Pagination } from "@/components/admin/pagination";
import { getCodexOverview, getCodexScheduled, listCodexResets } from "@/lib/radar";
import { formatDateTime, formatDateTimeMinute, remainingLabel } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Codex 重置记录" };

export default async function AdminCodexPage({ searchParams }: PageProps<"/admin/radar/codex">) {
  await connection();
  const sp = await searchParams;
  const page = Math.max(1, Number(typeof sp.page === "string" ? sp.page : 1) || 1);
  const [overview, list, scheduled] = await Promise.all([getCodexOverview(), listCodexResets({ page, pageSize: 30 }), getCodexScheduled()]);

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {[
          { label: "累计重置", value: overview.total, hint: `全员 ${overview.regularCount} · 重置卡 ${overview.bankedCount}` },
          { label: "平均间隔", value: `${overview.avgIntervalDays || "—"} 天`, hint: "近一年全员重置" },
          { label: "近 30 天", value: `${overview.last30Days} 次`, hint: `再往前 30 天 ${overview.prev30Days} 次` },
          { label: "上次重置", value: overview.lastResetAt ? formatDateTime(overview.lastResetAt).slice(5, 16) : "—", hint: "北京时间" },
        ].map((c) => (
          <div key={c.label} className="rounded-xl border border-foreground/[0.07] bg-background/70 px-3.5 py-3 backdrop-blur">
            <div className="text-[11px] text-muted-foreground">{c.label}</div>
            <div className="mt-0.5 font-mono text-lg font-semibold leading-tight tabular-nums">{c.value}</div>
            <div className="mt-0.5 text-[10px] text-muted-foreground/80">{c.hint}</div>
          </div>
        ))}
      </div>

      {typeof sp.error === "string" && <p className="rounded-xl border border-rose-500/20 bg-rose-500/[0.07] px-3.5 py-2.5 text-[12px] text-rose-600 dark:text-rose-400">{sp.error}</p>}

      {scheduled && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/20 bg-amber-500/[0.07] px-3.5 py-2.5 text-[12px] text-amber-700 dark:text-amber-400">
          <span>
            上游预告：<span className="font-mono tabular-nums">{formatDateTimeMinute(scheduled.scheduledFor)}</span> 重置（{remainingLabel(scheduled.scheduledFor)}）
            {scheduled.text && <span className="ml-1.5 text-amber-700/70 dark:text-amber-400/70">· {scheduled.text.slice(0, 40)}…</span>}
          </span>
          {scheduled.url && (
            <a href={scheduled.url} target="_blank" rel="noreferrer noopener" className="underline underline-offset-2 hover:no-underline">
              查看公告
            </a>
          )}
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-foreground/[0.07] bg-background/70 backdrop-blur">
        <div className="flex items-center justify-between border-b border-foreground/[0.06] px-4 py-2.5 sm:px-5">
          <div className="text-[12px] text-muted-foreground">
            共 <span className="font-mono tabular-nums text-foreground">{list.total}</span> 条，按时间倒序
          </div>
          <span className="hidden text-[11px] text-muted-foreground/70 sm:inline">前台日历与倒计时由此实时计算</span>
        </div>

        {list.rows.length === 0 ? (
          <div className="px-5 py-14 text-center text-[12px] text-muted-foreground">还没有记录</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead>
                <tr className="border-b border-foreground/[0.05] text-[11px] text-muted-foreground">
                  <th className="px-4 py-2 font-medium sm:px-5">类型</th>
                  <th className="px-3 py-2 font-medium">公告时间</th>
                  <th className="px-3 py-2 font-medium">内容</th>
                  <th className="px-3 py-2 text-right font-medium sm:pr-5">原帖</th>
                </tr>
              </thead>
              <tbody>
                {list.rows.map((row) => (
                  <tr key={row.id} className="border-b border-foreground/[0.04] transition-colors last:border-0 hover:bg-foreground/[0.018]">
                    <td className="whitespace-nowrap px-4 py-2.5 sm:px-5">
                      <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", row.type === "banked" ? "bg-amber-500/10 text-amber-600 dark:text-amber-400" : "bg-brand/10 text-brand")}>
                        {row.type === "banked" ? "重置卡" : "全员重置"}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono text-[11px] tabular-nums text-muted-foreground">{formatDateTime(row.announcedAt)}</td>
                    <td className="max-w-[520px] px-3 py-2.5">
                      <div className="line-clamp-2 text-[12px] leading-relaxed">{row.text || "—"}</div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-right sm:pr-5">
                      {row.url ? (
                        <a href={row.url} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-0.5 text-[11px] text-muted-foreground transition hover:text-foreground">
                          查看
                          <ArrowUpRight className="size-3" />
                        </a>
                      ) : (
                        <span className="text-[11px] text-muted-foreground/40">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="px-4 pb-3 sm:px-5">
          <Pagination basePath="/admin/radar/codex" page={page} total={list.total} pageSize={30} className="mt-0 border-t-0" />
        </div>
      </section>
    </div>
  );
}
