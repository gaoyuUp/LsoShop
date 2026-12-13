import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, ArrowUpRight, Trash2 } from "lucide-react";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { readFlash } from "@/lib/flash";
import { FlashBanner } from "@/components/flash-banner";
import { RadarPostForm } from "@/components/admin/radar-post-form";
import { deleteRadarPostAction, updateRadarPostAction } from "@/lib/actions/radar";
import { getRadarPost, getRadarTaxonomy } from "@/lib/radar";
import { formatDateTimeInput } from "@/lib/format";

export const metadata: Metadata = { title: "编辑雷达动态" };

export default async function EditRadarPostPage({ params }: PageProps<"/admin/radar/[id]">) {
  await connection();
  const flash = await readFlash();
  const { id } = await params;
  const postId = Number(id);
  if (!Number.isFinite(postId)) notFound();

  const [post, { categories, authors }] = await Promise.all([getRadarPost(postId), getRadarTaxonomy()]);
  if (!post) notFound();

  return (
    <div className="space-y-4">
      <FlashBanner flash={flash} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/admin/radar" className="inline-flex items-center gap-1 text-[12px] text-muted-foreground transition hover:text-foreground">
            <ArrowLeft className="size-3" />
            返回雷达列表
          </Link>
          <h1 className="mt-1.5 line-clamp-1 text-2xl font-semibold tracking-tight">编辑动态</h1>
        </div>
        <div className="flex items-center gap-2">
          {post.originalUrl && (
            <a
              href={post.originalUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-foreground/10 px-2.5 text-[12px] text-muted-foreground transition hover:border-foreground/25 hover:text-foreground"
            >
              查看原帖
              <ArrowUpRight className="size-3" />
            </a>
          )}
          <form action={deleteRadarPostAction}>
            <input type="hidden" name="id" value={post.id} />
            <ConfirmSubmit
              message={`确定删除「${post.title}」吗？删除后不可恢复。`}
              dialogTitle="删除动态？"
              confirmText="删除"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-500/20 px-2.5 text-[12px] text-rose-600 transition hover:bg-rose-500/[0.06] dark:text-rose-400"
            >
              <Trash2 className="size-3" />
              删除
            </ConfirmSubmit>
          </form>
        </div>
      </div>

      <RadarPostForm
        action={updateRadarPostAction}
        submitText="保存修改"
        categories={categories.map((c) => ({ id: c.id, name: c.name }))}
        authors={authors.map((a) => ({ id: a.id, name: a.name, handle: a.handle }))}
        values={{
          id: post.id,
          title: post.title,
          lead: post.lead,
          body: post.body ?? "",
          originalText: post.originalText ?? "",
          postCategory: post.postCategory,
          tags: Array.isArray(post.tags) ? (post.tags as string[]) : [],
          mediaUrl: post.mediaUrl,
          mediaKind: post.mediaKind,
          mediaWidth: post.mediaWidth,
          mediaHeight: post.mediaHeight,
          originalUrl: post.originalUrl,
          publishedAt: formatDateTimeInput(post.publishedAt),
          status: post.status,
          featured: post.featured,
          sort: post.sort,
          authorId: post.authorId,
          categoryId: post.categoryId,
        }}
      />
    </div>
  );
}
