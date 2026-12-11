import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowUpRight, DownloadCloud, Star } from "lucide-react";
import { FilterForm } from "@/components/admin/filter-form";
import { SubmitButton } from "@/components/admin/submit-button";
import { Pagination } from "@/components/admin/pagination";
import { RadarPostPreview } from "@/components/admin/radar-post-preview";
import { syncRadarAction } from "@/lib/actions/radar";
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

  const [{ categories }, list] = await Promise.all([getRadarTaxonomy(), listAdminRadarPosts({ q, categoryId: cat, status, page })]);

  return (
    <div className="space-y-3">
      {sp.synced === "1" && (
        <p className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.07] px-3.5 py-2.5 text-[12px] text-emerald-600 dark:text-emerald-400">
          同步完成：新增 {sp.added ?? 0} 条动态、{sp.resets ?? 0} 条重置记录，更新 {sp.updated ?? 0} 条。
        </p>
      )}
      {sp.skipped === "1" && (
        <p className="rounded-xl border border-amber-500/20 bg-amber-500/[0.07] px-3.5 py-2.5 text-[12px] text-amber-600 dark:text-amber-400">
          刚同步过，{sp.wait ?? 10} 分钟后可再试。同步间隔为 10 分钟，避免频繁请求上游。
        </p>
      )}
      {(sp.deleted === "1" || sp.saved === "1" || sp.created === "1") && (
        <p className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.07] px-3.5 py-2.5 text-[12px] text-emerald-600 dark:text-emerald-400">
          {sp.deleted === "1" ? "动态已删除" : sp.created === "1" ? "动态已创建" : "已保存"}
        </p>
      )}
      {typeof sp.error === "string" && <p className="rounded-xl border border-rose-500/20 bg-rose-500/[0.07] px-3.5 py-2.5 text-[12px] text-rose-600 dark:text-rose-400">{sp.error}</p>}

      <section className="overflow-hidden rounded-2xl border border-foreground/[0.07] bg-background/70 backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-foreground/[0.06] px-4 py-2.5 sm:px-5">
          <div className="flex items-center gap-2 text-[12px] text-muted-foreground">
            <span>
              共 <span className="font-mono tabular-nums text-foreground">{list.total}</span> 条
            </span>
            <form action={syncRadarAction}>
              <SubmitButton
                variant="outline"
                pendingText="拉取中…"
                className="h-6 gap-1 rounded-md border-0 bg-transparent px-1.5 text-[11px] font-normal text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground"
              >
                <DownloadCloud className="size-3" />
                同步
              </SubmitButton>
            </form>
          </div>
          <FilterForm className="flex flex-wrap items-center gap-1.5">
            <input
              name="q"
              defaultValue={q}
              placeholder="标题 / 账号"
              className="h-8 w-36 rounded-lg border border-foreground/10 bg-background px-2.5 text-[12px] outline-none transition focus:border-transparent focus:ring-[1.5px] focus:ring-brand sm:w-48"
            />
            <select name="cat" defaultValue={String(cat)} className="h-8 rounded-lg border border-foreground/10 bg-background px-2 text-[12px] outline-none focus:ring-[1.5px] focus:ring-brand">
              <option value="0">全部分类</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select name="status" defaultValue={status} className="h-8 rounded-lg border border-foreground/10 bg-background px-2 text-[12px] outline-none focus:ring-[1.5px] focus:ring-brand">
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
            <table className="w-full min-w-[800px] text-left text-xs">
              <thead>
                <tr className="border-b border-foreground/[0.05] text-[11px] font-medium text-muted-foreground">
                  <th className="px-4 py-2 font-medium sm:px-5">标题</th>
                  <th className="px-3 py-2 font-medium">账号</th>
                  <th className="px-3 py-2 font-medium">分类</th>
                  <th className="px-3 py-2 font-medium">状态</th>
                  <th className="px-3 py-2 text-right font-medium">发布时间</th>
                  <th className="py-2 pl-2 pr-4 text-right font-medium sm:pr-5">操作</th>
                </tr>
              </thead>
              <tbody>
                {list.rows.map((post) => (
                  <tr key={post.id} className="border-b border-foreground/[0.04] transition-colors last:border-0 hover:bg-foreground/[0.018]">
                    <td className="max-w-[420px] px-4 py-2.5 sm:px-5">
                      <div className="flex items-start gap-1.5">
                        <span className="line-clamp-1 text-[13px] font-medium leading-relaxed">{post.title}</span>
                        {post.featured && (
                          <span className="mt-0.5 inline-flex shrink-0 items-center gap-0.5 rounded-full bg-amber-500/10 px-1.5 py-px text-[10px] text-amber-600 dark:text-amber-400">
                            <Star className="size-2.5" />
                            精选
                          </span>
                        )}
                        {post.originalUrl && (
                          <a href={post.originalUrl} target="_blank" rel="noreferrer noopener" title="查看原帖" className="mt-0.5 shrink-0 text-muted-foreground/50 transition hover:text-foreground">
                            <ArrowUpRight className="size-3" />
                          </a>
                        )}
                      </div>
                      <div className="mt-0.5 line-clamp-1 text-[11px] leading-relaxed text-muted-foreground">{post.lead || post.body.slice(0, 70)}</div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <div className="text-[12px]">{post.authorName}</div>
                      <div className="font-mono text-[10px] text-muted-foreground">@{post.authorHandle}</div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-medium"
                        style={{ color: post.categoryColor, backgroundColor: `color-mix(in oklch, ${post.categoryColor} 12%, transparent)` }}
                      >
                        {post.categoryName}
                      </span>
                      <div className="mt-0.5 text-[10px] text-muted-foreground">{POST_CATEGORY_LABEL[post.postCategory] ?? post.postCategory}</div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10px]",
                          post.status === "published" ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" : "bg-foreground/[0.06] text-muted-foreground",
                        )}
                      >
                        {post.status === "published" ? "已发布" : post.status === "hidden" ? "已隐藏" : "草稿"}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-right font-mono text-[11px] tabular-nums text-muted-foreground">{formatDateTime(post.publishedAt)}</td>
                    <td className="whitespace-nowrap py-1.5 pl-2 pr-4 text-right sm:pr-5">
                      <RadarPostPreview post={post} />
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
