"use client";

import Link from "next/link";
import { ArrowUpRight, Copy } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

/** 推广中心「我的店铺」入口：店铺码胶囊 + 复制链接（左侧栏与顶部导航共用） */
export function PromoteStorePill({ code, className }: { code: string; className?: string }) {
  async function copyLink() {
    await navigator.clipboard.writeText(`${window.location.origin}/r/${code}`);
    toast.success("店铺链接已复制");
  }

  return (
    <div className={cn("flex items-center gap-1.5", className)}>
      <Link
        href={`/r/${code}`}
        target="_blank"
        title="查看我的店铺"
        className="group inline-flex h-8 min-w-0 flex-1 items-center gap-1.5 rounded-full border border-foreground/[0.07] bg-white/60 px-2.5 text-[11px] backdrop-blur transition hover:border-foreground/15 dark:bg-white/[0.04]"
      >
        <span className="size-1.5 shrink-0 rounded-full bg-brand" />
        <span className="truncate font-mono font-semibold tracking-wide">{code}</span>
        <ArrowUpRight className="ml-auto size-2.5 shrink-0 text-muted-foreground/70 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground" />
      </Link>
      <button
        type="button"
        onClick={copyLink}
        title="复制店铺链接"
        aria-label="复制店铺链接"
        className="grid size-8 shrink-0 place-items-center rounded-full border border-foreground/[0.07] bg-white/60 text-muted-foreground backdrop-blur transition hover:border-foreground/15 hover:text-foreground dark:bg-white/[0.04]"
      >
        <Copy className="size-3" />
      </button>
    </div>
  );
}
