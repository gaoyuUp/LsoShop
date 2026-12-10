import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowUpRight, DownloadCloud, Eye, EyeOff, Pencil, Plus, Radar, Star, Trash2 } from "lucide-react";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { FilterForm } from "@/components/admin/filter-form";
import { SubmitButton } from "@/components/admin/submit-button";
import { RadarAdminNav } from "@/components/admin/radar-admin-nav";
import { Pagination } from "@/components/admin/pagination";
import {
  deleteRadarPostAction,
  syncRadarAction,
  toggleRadarPostFeaturedAction,
  toggleRadarPostStatusAction,
} from "@/lib/actions/radar";
import { getRadarTaxonomy, listAdminRadarPosts, POST_CATEGORY_LABEL } from "@/lib/radar";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "AI 雷达" };

const STATUS_OPTIONS = [
  { value: "all", label: "全部状态" },
  { value: "published", label: "已发布" },
  { value: "hidden", label: "已隐藏" },
];

export default async function AdminRadarPage({ searchParams }: PageProps<"/admin/radar">) {
  await connection();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q : "";
  const cat = Number(typeof sp.cat === "string" ? sp.cat : 0) || 0;
  const status = typeof sp.status === "string" ? sp.status : "all";
  const page = Math.max(1, Number(typeof sp.page === "string" ? sp.page : 1) || 1);

  const [{ categories }, list] = await Promise.all([
    getRadarTaxonomy(),
    listAdminRadarPosts({ q, categoryId: cat, status, page }),
  ]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <Radar className="size-5 text-brand" />
            AI 雷达
          </h1>
          <p className="mt-1 text-[13px] text-muted-foreground">维护前台 /radar 的动态内容，支持按厂商、状态筛选与精选置顶。</p>
        </div>
        <div className="flex items-center gap-2">
          <form action={syncRadarAction}>
            <SubmitButton variant="outline" pendingText="正在拉取…" className="gap-1.5">
              <DownloadCloud className="size-3.5" />
              获取最新数据
            </SubmitButton>
          </form>
          <Link
            href="/admin/radar/new"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-foreground px-3.5 text-xs font-medium text-background"
          >
            <Plus className="size-3.5" />
            新增动态
          </Link>
        </div>
      </div>

      <RadarAdminNav active="posts" />

      {sp.synced === "1" && (
        <p className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.07] px-3.5 py-2.5 text-[12px] text-emerald-600 dark:text-emerald-400">
          同步完成：新增 {sp.added ?? 0} 条动态、{sp.resets ?? 0} 条重置记录，更新 {sp.updated ?? 0} 条。
        </p>
      )}
      {(sp.deleted === "1" || sp.saved === "1" || sp.created === "1") && (
        <p className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.07] px-3.5 py-2.5 text-[12px] text-emerald-600 dark:text-emerald-400">
          {sp.deleted === "1" ? "动态已删除" : sp.created === "1" ? "动态已创建" : "已保存"}
        </p>
      )}
      {typeof sp.error === "string" && (
        <p className="rounded-xl border border-rose-500/20 bg-rose-500/[0.07] px-3.5 py-2.5 text-[12px] text-rose-600 dark:text-rose-400">
          {sp.error}
        </p>
      )}

      <section className="overflow-hidden rounded-2xl border border-foreground/[0.07] bg-background/70 backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-foreground/[0.06] px-4 py-3 sm:px-5">
          <div className="text-[12px] text-muted-foreground">
            共 <span className="font-mono text-foreground">{list.total}</span> 条
          </div>
          <FilterForm className="flex flex-wrap items-center gap-1.5">
            <input
              name="q"
              defaultValue={q}
              placeholder="标题 / 账号"
              className="h-8 w-40 rounded-lg border border-foreground/10 bg-background px-2.5 text-[12px] outline-none transition focus:border-transparent focus:ring-[1.5px] focus:ring-brand sm:w-52"
            />
            <select
              name="cat"
              defaultValue={String(cat)}
              className="h-8 rounded-lg border border-foreground/10 bg-background px-2 text-[12px] outline-none focus:ring-[1.5px] focus:ring-brand"
            >
              <option value="0">全部分类</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              name="status"
              defaultValue={status}
              className="h-8 rounded-lg border border-foreground/10 bg-background px-2 text-[12px] outline-none focus:ring-[1.5px] focus:ring-brand"
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
            {(q || cat || status !== "all") && (
              <Link href="/admin/radar" className="px-1.5 text-[12px] text-muted-foreground hover:text-foreground">
                清除
              </Link>
            )}
          </FilterForm>
        </div>

        {list.rows.length === 0 ? (
          <div className="px-5 py-16 text-center text-[12px] text-muted-foreground">没有匹配的动态</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-xs">
              <thead>
                <tr className="text-[11px] uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-2.5 font-medium sm:px-5">标题</th>
                  <th className="px-3 py-2.5 font-medium">账号</th>
                  <th className="px-3 py-2.5 font-medium">分类</th>
                  <th className="px-3 py-2.5 font-medium">状态</th>
                  <th className="px-3 py-2.5 font-medium">发布时间</th>
                  <th className="px-3 py-2.5 text-right font-medium">操作</th>
                </tr>
              </thead>
              <tbody>
                {list.rows.map((post) => (
                  <tr key={post.id} className="border-t border-foreground/[0.04] align-top transition hover:bg-foreground/[0.015]">
                    <td className="max-w-[360px] px-4 py-3 sm:px-5">
                      <Link href={`/admin/radar/${post.id}`} className="line-clamp-1 text-[13px] font-medium hover:underline">
                        {post.title}
                      </Link>
                      <div className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">{post.lead || post.body.slice(0, 60)}</div>
                      {post.featured && (
                        <span className="mt-1 inline-flex items-center gap-0.5 rounded-full bg-amber-500/10 px-1.5 py-0.5 text-[10px] text-amber-600 dark:text-amber-400">
                          <Star className="size-2.5" /> 精选
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <div className="text-[12px]">{post.authorName}</div>
                      <div className="text-[11px] text-muted-foreground">@{post.authorHandle}</div>
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                        style={{ color: post.categoryColor, backgroundColor: `color-mix(in oklch, ${post.categoryColor} 12%, transparent)` }}
                      >
                        {post.categoryName}
                      </span>
                      <div className="mt-1 text-[10px] text-muted-foreground">{POST_CATEGORY_LABEL[post.postCategory] ?? post.postCategory}</div>
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10px]",
                          post.status === "published"
                            ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                            : "bg-foreground/[0.06] text-muted-foreground",
                        )}
                      >
                        {post.status === "published" ? "已发布" : post.status === "hidden" ? "已隐藏" : "草稿"}
                      </span>
                    </td>
                    <td className="px-3 py-3 font-mono text-[11px] text-muted-foreground">{formatDateTime(post.publishedAt)}</td>
                    <td className="px-3 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <form action={toggleRadarPostFeaturedAction}>
                          <input type="hidden" name="id" value={post.id} />
                          <button
                            type="submit"
                            title={post.featured ? "取消精选" : "设为精选"}
                            className={cn(
                              "grid size-6 place-items-center rounded-md transition hover:bg-foreground/[0.06]",
                              post.featured ? "text-amber-500" : "text-muted-foreground hover:text-foreground",
                            )}
                          >
                            <Star className="size-3" />
                          </button>
                        </form>
                        <form action={toggleRadarPostStatusAction}>
                          <input type="hidden" name="id" value={post.id} />
                          <button
                            type="submit"
                            title={post.status === "published" ? "隐藏" : "发布"}
                            className="grid size-6 place-items-center rounded-md text-muted-foreground transition hover:bg-foreground/[0.06] hover:text-foreground"
                          >
                            {post.status === "published" ? <EyeOff className="size-3" /> : <Eye className="size-3" />}
                          </button>
                        </form>
                        <Link
                          href={`/admin/radar/${post.id}`}
                          title="编辑"
                          className="grid size-6 place-items-center rounded-md text-muted-foreground transition hover:bg-foreground/[0.06] hover:text-foreground"
                        >
                          <Pencil className="size-3" />
                        </Link>
                        {post.originalUrl && (
                          <a
                            href={post.originalUrl}
                            target="_blank"
                            rel="noreferrer noopener"
                            title="查看原帖"
                            className="grid size-6 place-items-center rounded-md text-muted-foreground transition hover:bg-foreground/[0.06] hover:text-foreground"
                          >
                            <ArrowUpRight className="size-3" />
                          </a>
                        )}
                        <form action={deleteRadarPostAction}>
                          <input type="hidden" name="id" value={post.id} />
                          <ConfirmSubmit
                            message={`确定删除「${post.title}」吗？删除后不可恢复。`}
                            dialogTitle="删除动态？"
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
          <Pagination
            basePath="/admin/radar"
            page={page}
            total={list.total}
            pageSize={20}
            query={{ q, cat: cat ? String(cat) : "", status: status !== "all" ? status : "" }}
            className="mt-0 border-t-0"
          />
        </div>
      </section>
    </div>
  );
}
