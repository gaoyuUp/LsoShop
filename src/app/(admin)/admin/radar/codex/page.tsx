import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowUpRight, Pencil, Plus, RotateCcw, Trash2 } from "lucide-react";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { RadarAdminNav } from "@/components/admin/radar-admin-nav";
import { Pagination } from "@/components/admin/pagination";
import { createCodexResetAction, deleteCodexResetAction } from "@/lib/actions/radar";
import { getCodexOverview, listCodexResets } from "@/lib/radar";
import { formatDateTime, formatDateTimeInput } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Codex 重置记录" };

const fieldClass =
  "w-full rounded-lg border border-foreground/10 bg-background px-2.5 py-2 text-[12px] outline-none transition focus:border-transparent focus:ring-[1.5px] focus:ring-brand";

export default async function AdminCodexPage({ searchParams }: PageProps<"/admin/radar/codex">) {
  await connection();
  const sp = await searchParams;
  const page = Math.max(1, Number(typeof sp.page === "string" ? sp.page : 1) || 1);
  const [overview, list] = await Promise.all([getCodexOverview(), listCodexResets({ page, pageSize: 30 })]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <RotateCcw className="size-5 text-brand" />
            Codex 重置记录
          </h1>
          <p className="mt-1 text-[13px] text-muted-foreground">
            前台 /radar/codex 的倒计时、平均间隔、重置日历都由这里的数据实时计算。
          </p>
        </div>
        <RadarAdminNav active="codex" />
      </div>

      <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {[
          { label: "累计重置", value: overview.total, hint: `全员 ${overview.regularCount} · 重置卡 ${overview.bankedCount}` },
          { label: "平均间隔", value: `${overview.avgIntervalDays || "—"} 天`, hint: "近一年全员重置" },
          { label: "近 30 天", value: `${overview.last30Days} 次`, hint: `再往前 30 天 ${overview.prev30Days} 次` },
          { label: "上次重置", value: overview.lastResetAt ? formatDateTime(overview.lastResetAt).slice(5, 16) : "—", hint: "北京时间" },
        ].map((c) => (
          <div key={c.label} className="rounded-xl border border-foreground/[0.07] bg-background/70 p-3.5 backdrop-blur">
            <div className="text-[12px] text-muted-foreground">{c.label}</div>
            <div className="mt-0.5 font-mono text-lg font-semibold leading-tight">{c.value}</div>
            <div className="mt-0.5 text-[10px] text-muted-foreground/80">{c.hint}</div>
          </div>
        ))}
      </div>

      {(sp.created === "1" || sp.saved === "1" || sp.deleted === "1") && (
        <p className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.07] px-3.5 py-2.5 text-[12px] text-emerald-600 dark:text-emerald-400">
          {sp.deleted === "1" ? "记录已删除" : sp.created === "1" ? "记录已新增" : "已保存"}
        </p>
      )}
      {typeof sp.error === "string" && (
        <p className="rounded-xl border border-rose-500/20 bg-rose-500/[0.07] px-3.5 py-2.5 text-[12px] text-rose-600 dark:text-rose-400">{sp.error}</p>
      )}

      <section className="rounded-2xl border border-foreground/[0.07] bg-background/70 p-4 backdrop-blur sm:p-5">
        <h2 className="flex items-center gap-1.5 text-sm font-semibold">
          <Plus className="size-4" />
          新增记录
        </h2>
        <form action={createCodexResetAction} className="mt-3 grid gap-2 lg:grid-cols-[130px_190px_1fr_1fr_auto]">
          <select name="type" defaultValue="regular" className={fieldClass}>
            <option value="regular">全员重置</option>
            <option value="banked">重置卡</option>
          </select>
          <input
            name="announcedAt"
            type="datetime-local"
            defaultValue={formatDateTimeInput(new Date())}
            required
            className={fieldClass}
          />
          <input name="text" placeholder="公告原文" className={fieldClass} />
          <input name="url" placeholder="原帖链接（选填）" className={fieldClass} />
          <button
            type="submit"
            className="inline-flex h-9 items-center justify-center rounded-lg bg-foreground px-3.5 text-[12px] font-medium text-background"
          >
            添加
          </button>
        </form>
      </section>

      <section className="overflow-hidden rounded-2xl border border-foreground/[0.07] bg-background/70 backdrop-blur">
        <div className="flex items-center justify-between border-b border-foreground/[0.06] px-4 py-3 sm:px-5">
          <div className="text-[12px] text-muted-foreground">
            共 <span className="font-mono text-foreground">{list.total}</span> 条，按时间倒序
          </div>
        </div>

        {list.rows.length === 0 ? (
          <div className="px-5 py-14 text-center text-[12px] text-muted-foreground">还没有记录</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead>
                <tr className="text-[11px] uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-2.5 font-medium sm:px-5">类型</th>
                  <th className="px-3 py-2.5 font-medium">公告时间</th>
                  <th className="px-3 py-2.5 font-medium">内容</th>
                  <th className="px-3 py-2.5 text-right font-medium">操作</th>
                </tr>
              </thead>
              <tbody>
                {list.rows.map((row) => (
                  <tr key={row.id} className="border-t border-foreground/[0.04] align-top transition hover:bg-foreground/[0.015]">
                    <td className="px-4 py-3 sm:px-5">
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10px] font-medium",
                          row.type === "banked" ? "bg-amber-500/10 text-amber-600 dark:text-amber-400" : "bg-brand/10 text-brand",
                        )}
                      >
                        {row.type === "banked" ? "重置卡" : "全员重置"}
                      </span>
                    </td>
                    <td className="px-3 py-3 font-mono text-[11px] text-muted-foreground">{formatDateTime(row.announcedAt)}</td>
                    <td className="max-w-[420px] px-3 py-3">
                      <div className="line-clamp-2 text-[12px]">{row.text || "—"}</div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center justify-end gap-1">
                        {row.url && (
                          <a
                            href={row.url}
                            target="_blank"
                            rel="noreferrer noopener"
                            title="查看原帖"
                            className="grid size-6 place-items-center rounded-md text-muted-foreground transition hover:bg-foreground/[0.06] hover:text-foreground"
                          >
                            <ArrowUpRight className="size-3" />
                          </a>
                        )}
                        <Link
                          href={`/admin/radar/codex/${row.id}`}
                          title="编辑"
                          className="grid size-6 place-items-center rounded-md text-muted-foreground transition hover:bg-foreground/[0.06] hover:text-foreground"
                        >
                          <Pencil className="size-3" />
                        </Link>
                        <form action={deleteCodexResetAction}>
                          <input type="hidden" name="id" value={row.id} />
                          <ConfirmSubmit
                            message="确定删除这条重置记录吗？前台的日历与平均间隔会同步变化。"
                            dialogTitle="删除记录？"
                            confirmText="删除"
                            className="grid size-6 place-items-center rounded-md text-muted-foreground transition hover:bg-rose-500/10 hover:text-rose-500"
                          >
                            <Trash2 className="size-3" />
                          </ConfirmSubmit>
                        </form>
                      </div>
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
