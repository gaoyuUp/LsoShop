import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, Trash2 } from "lucide-react";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { RadarAdminNav } from "@/components/admin/radar-admin-nav";
import { deleteCodexResetAction, updateCodexResetAction } from "@/lib/actions/radar";
import { db, schema } from "@/db";
import { eq } from "drizzle-orm";
import { formatDateTimeInput } from "@/lib/format";

export const metadata: Metadata = { title: "编辑重置记录" };

const fieldClass =
  "w-full rounded-lg border border-foreground/10 bg-background px-2.5 py-2 text-[13px] outline-none transition focus:border-transparent focus:ring-[1.5px] focus:ring-brand";

export default async function EditCodexResetPage({ params, searchParams }: PageProps<"/admin/radar/codex/[id]">) {
  await connection();
  const { id } = await params;
  const sp = await searchParams;
  const resetId = Number(id);
  if (!Number.isFinite(resetId)) notFound();

  const [row] = await db.select().from(schema.codexResets).where(eq(schema.codexResets.id, resetId)).limit(1);
  if (!row) notFound();

  return (
    <div className="max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/admin/radar/codex" className="inline-flex items-center gap-1 text-[12px] text-muted-foreground transition hover:text-foreground">
            <ArrowLeft className="size-3" />
            返回重置记录
          </Link>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight">编辑重置记录</h1>
        </div>
        <div className="flex items-center gap-2">
          <form action={deleteCodexResetAction}>
            <input type="hidden" name="id" value={row.id} />
            <ConfirmSubmit
              message="确定删除这条重置记录吗？前台的日历与平均间隔会同步变化。"
              dialogTitle="删除记录？"
              confirmText="删除"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-500/20 px-2.5 text-[12px] text-rose-600 transition hover:bg-rose-500/[0.06] dark:text-rose-400"
            >
              <Trash2 className="size-3" />
              删除
            </ConfirmSubmit>
          </form>
          <RadarAdminNav active="codex" />
        </div>
      </div>

      {sp.saved === "1" && (
        <p className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.07] px-3.5 py-2.5 text-[12px] text-emerald-600 dark:text-emerald-400">已保存</p>
      )}
      {typeof sp.error === "string" && (
        <p className="rounded-xl border border-rose-500/20 bg-rose-500/[0.07] px-3.5 py-2.5 text-[12px] text-rose-600 dark:text-rose-400">{sp.error}</p>
      )}

      <form action={updateCodexResetAction} className="space-y-3 rounded-2xl border border-foreground/[0.07] bg-background/70 p-4 backdrop-blur sm:p-5">
        <input type="hidden" name="id" value={row.id} />
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <div className="mb-1.5 text-[12px] font-medium">类型</div>
            <select name="type" defaultValue={row.type} className={fieldClass}>
              <option value="regular">全员重置</option>
              <option value="banked">重置卡</option>
            </select>
          </div>
          <div>
            <div className="mb-1.5 text-[12px] font-medium">公告时间（北京时间）</div>
            <input name="announcedAt" type="datetime-local" defaultValue={formatDateTimeInput(row.announcedAt)} required className={fieldClass} />
          </div>
        </div>
        <div>
          <div className="mb-1.5 text-[12px] font-medium">公告原文</div>
          <textarea name="text" defaultValue={row.text ?? ""} rows={4} className={fieldClass} />
        </div>
        <div>
          <div className="mb-1.5 text-[12px] font-medium">原帖链接</div>
          <input name="url" defaultValue={row.url} className={fieldClass} placeholder="https://x.com/..." />
        </div>
        <label className="flex items-center gap-2 text-[12px]">
          <input type="checkbox" name="observed" value="1" defaultChecked={row.observed} className="size-3.5 accent-[var(--brand)]" />
          已确认生效
        </label>
        <button type="submit" className="inline-flex h-10 w-full items-center justify-center rounded-xl bg-foreground text-[13px] font-medium text-background transition hover:opacity-90">
          保存修改
        </button>
      </form>
    </div>
  );
}
