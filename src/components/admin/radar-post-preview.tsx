"use client";

import Image from "next/image";
import { ArrowUpRight, Eye, Star } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { POST_CATEGORY_LABEL, type RadarPostView } from "@/lib/radar-shared";

/** 后台列表行的 publishedAt 是 Date，前台视图是 ISO 字符串，这里都收 */
type PreviewPost = Pick<
  RadarPostView,
  "id" | "title" | "lead" | "body" | "originalText" | "postCategory" | "tags" | "media" | "originalUrl" | "featured" | "authorName" | "authorHandle" | "categoryName" | "categoryColor"
> & { publishedAt: Date | string };
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

/** 动态详情弹窗：只读预览，不跳页、不改数据 */
export function RadarPostPreview({ post }: { post: PreviewPost }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          title="查看详情"
          className="inline-flex h-7 items-center gap-1 rounded-lg px-2 text-[11px] text-muted-foreground transition hover:bg-foreground/[0.06] hover:text-foreground"
        >
          <Eye className="size-3" />
          详情
        </button>
      </DialogTrigger>

      <DialogContent className="max-w-2xl gap-0 overflow-hidden p-0 sm:max-w-2xl" aria-describedby={undefined}>
        <div className="flex max-h-[82vh] flex-col">
          <header className="shrink-0 border-b border-foreground/[0.07] px-5 py-3.5 pr-12">
            <DialogTitle className="text-[15px] font-semibold leading-snug">
              {post.featured && (
                <span className="mr-1.5 inline-flex translate-y-[-1px] items-center gap-0.5 rounded-full bg-amber-500/10 px-1.5 py-0.5 align-middle text-[10px] font-normal text-amber-600 dark:text-amber-400">
                  <Star className="size-2.5" />
                  精选
                </span>
              )}
              {post.title}
            </DialogTitle>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted-foreground">
              <span className="text-foreground/80">{post.authorName}</span>
              <span className="font-mono text-[10px]">@{post.authorHandle}</span>
              <span className="text-muted-foreground/40">·</span>
              <span className="rounded-full px-1.5 py-0.5 text-[10px]" style={{ color: post.categoryColor, backgroundColor: `color-mix(in oklch, ${post.categoryColor} 12%, transparent)` }}>
                {post.categoryName}
              </span>
              <span className="text-[10px]">{POST_CATEGORY_LABEL[post.postCategory] ?? post.postCategory}</span>
              <span className="text-muted-foreground/40">·</span>
              <span className="font-mono text-[10px] tabular-nums">{formatDateTime(post.publishedAt)}</span>
            </div>
          </header>

          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-4">
            {post.lead && <p className="text-[12px] leading-relaxed text-muted-foreground">{post.lead}</p>}
            <div className="whitespace-pre-wrap text-[12.5px] leading-relaxed">{post.body || "—"}</div>

            {post.media.length > 0 && (
              <div className={cn("grid gap-1.5 pt-1", post.media.length === 1 ? "max-w-sm" : post.media.length <= 2 ? "max-w-lg grid-cols-2" : "grid-cols-2 sm:grid-cols-3")}>
                {post.media.map((item) => (
                  <a key={item.url} href={item.url} target="_blank" rel="noreferrer noopener" className="overflow-hidden rounded-lg border border-foreground/[0.08] transition hover:opacity-90">
                    <Image src={item.url} alt="" width={item.width || 480} height={item.height || 320} className="h-28 w-full object-cover" sizes="320px" />
                  </a>
                ))}
              </div>
            )}

            {post.tags.length > 0 && (
              <div className="flex flex-wrap gap-1 pt-0.5">
                {post.tags.map((tag) => (
                  <span key={tag} className="rounded-full bg-foreground/[0.05] px-1.5 py-0.5 text-[10px] text-muted-foreground">
                    #{tag}
                  </span>
                ))}
              </div>
            )}

            {post.originalText && post.originalText.trim() !== post.body.trim() && (
              <details className="rounded-lg border border-foreground/[0.07] px-3 py-2">
                <summary className="cursor-pointer text-[11px] text-muted-foreground">查看原文</summary>
                <div className="mt-2 whitespace-pre-wrap text-[12px] leading-relaxed text-muted-foreground">{post.originalText}</div>
              </details>
            )}
          </div>

          <footer className="flex shrink-0 items-center justify-between gap-2 border-t border-foreground/[0.07] px-5 py-2.5">
            <span className="font-mono text-[10px] text-muted-foreground/60">#{post.id}</span>
            {post.originalUrl ? (
              <a
                href={post.originalUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1 rounded-lg border border-foreground/10 px-2 py-1 text-[11px] text-muted-foreground transition hover:border-foreground/25 hover:text-foreground"
              >
                查看原帖
                <ArrowUpRight className="size-3" />
              </a>
            ) : (
              <span className="text-[11px] text-muted-foreground/40">无原帖链接</span>
            )}
          </footer>
        </div>
      </DialogContent>
    </Dialog>
  );
}
