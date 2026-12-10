"use client";

import { useState, useTransition } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import type { RadarPostView } from "@/lib/radar-shared";
import { loadMoreRadarPostsAction } from "@/lib/actions/radar-public";
import { RadarPostCard, type LightboxState } from "./post-card";
import { RadarLightbox } from "./lightbox";

/** 动态列表：加载更多在当前位置追加，不跳转、不回顶部 */
export function RadarFeed({
  initialPosts,
  initialTotal,
  vendor,
}: {
  initialPosts: RadarPostView[];
  initialTotal: number;
  vendor: string;
}) {
  const [posts, setPosts] = useState<RadarPostView[]>(initialPosts);
  const [total, setTotal] = useState(initialTotal);
  const [media, setMedia] = useState<LightboxState | null>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const loadMore = () => {
    setError("");
    startTransition(async () => {
      try {
        const result = await loadMoreRadarPostsAction({ vendor, offset: posts.length });
        setTotal(result.total);
        setPosts((prev) => [...prev, ...result.rows]);
      } catch {
        setError("加载失败，请稍后重试");
      }
    });
  };

  if (posts.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-foreground/10 px-6 py-20 text-center">
        <p className="text-sm font-medium">这个产品线还没有动态</p>
        <p className="mt-1 text-[12px] text-muted-foreground">换一个分类看看，或稍后再来。</p>
      </div>
    );
  }

  const remaining = Math.max(0, total - posts.length);

  return (
    <>
      <div className="flex items-center justify-between px-1 text-[11px] text-muted-foreground">
        <span className="font-mono tabular-nums">
          已显示 {posts.length} / {total} 条
        </span>
        <span className="hidden sm:inline">按发布时间排序</span>
      </div>

      <ol className="radar-ledger mt-2.5 divide-y divide-foreground/[0.07] overflow-hidden rounded-3xl border border-foreground/[0.07] bg-background/70 backdrop-blur-xl">
        {posts.map((post, index) => (
          <RadarPostCard key={post.id} post={post} index={index + 1} onOpenMedia={setMedia} />
        ))}
      </ol>

      {remaining > 0 && (
        <div className="mt-5 flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={loadMore}
            disabled={pending}
            className="inline-flex h-10 min-w-[180px] items-center justify-center gap-2 rounded-full border border-foreground/10 bg-background/70 px-6 text-[13px] font-medium backdrop-blur transition hover:border-foreground/25 disabled:opacity-60"
          >
            {pending ? <Loader2 className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />}
            {pending ? "加载中…" : `加载更多（还有 ${remaining} 条）`}
          </button>
          {error && <span className="text-[11px] text-rose-500">{error}</span>}
        </div>
      )}

      <RadarLightbox
        state={media}
        onClose={() => setMedia(null)}
        onNavigate={(index) => setMedia((current) => (current ? { ...current, index } : current))}
      />
    </>
  );
}
