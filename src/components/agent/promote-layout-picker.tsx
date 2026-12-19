"use client";

import { useState } from "react";
import { Check, PanelLeft, PanelTop } from "lucide-react";
import { savePromoteNavAction } from "@/lib/actions/agent";
import { cn } from "@/lib/utils";

const OPTIONS = [
  {
    value: "left" as const,
    title: "左侧展示",
    desc: "菜单固定在左侧，底部展示今日 / 本月佣金",
    Icon: PanelLeft,
  },
  {
    value: "top" as const,
    title: "顶部展示",
    desc: "菜单移到顶部横向排列，内容区居中",
    Icon: PanelTop,
  },
];

function MiniPreview({ variant }: { variant: "left" | "top" }) {
  if (variant === "left") {
    return (
      <div className="flex h-[108px] gap-2 rounded-xl border border-foreground/[0.06] bg-foreground/[0.02] p-2.5">
        <div className="flex w-[30%] flex-col gap-1.5 rounded-lg border border-foreground/[0.06] bg-background p-2">
          <div className="h-2 w-3/4 rounded-full bg-brand/50" />
          <div className="h-1.5 w-full rounded-full bg-brand/20" />
          <div className="h-1.5 w-5/6 rounded-full bg-foreground/[0.08]" />
          <div className="h-1.5 w-2/3 rounded-full bg-foreground/[0.08]" />
          <div className="mt-auto space-y-1">
            <div className="h-1 w-full rounded-full bg-foreground/[0.1]" />
            <div className="h-1 w-4/5 rounded-full bg-foreground/[0.1]" />
          </div>
        </div>
        <div className="flex flex-1 flex-col gap-2">
          <div className="h-1/2 rounded-lg border border-foreground/[0.06] bg-background" />
          <div className="flex-1 rounded-lg border border-foreground/[0.06] bg-background" />
        </div>
      </div>
    );
  }
  return (
    <div className="flex h-[108px] flex-col gap-2 rounded-xl border border-foreground/[0.06] bg-foreground/[0.02] p-2.5">
      <div className="flex items-center justify-center gap-1.5 rounded-lg border border-foreground/[0.06] bg-background px-2 py-1.5">
        <div className="h-1.5 w-8 rounded-full bg-brand/50" />
        <div className="h-1.5 w-6 rounded-full bg-foreground/[0.08]" />
        <div className="h-1.5 w-6 rounded-full bg-foreground/[0.08]" />
        <div className="h-1.5 w-6 rounded-full bg-foreground/[0.08]" />
      </div>
      <div className="mx-auto flex w-[76%] flex-1 flex-col gap-1.5">
        <div className="flex-1 rounded-lg border border-foreground/[0.06] bg-background" />
        <div className="h-1/2 rounded-lg border border-foreground/[0.06] bg-background" />
      </div>
    </div>
  );
}

export function PromoteLayoutPicker({ current }: { current: "left" | "top" }) {
  const [selected, setSelected] = useState<"left" | "top">(current);

  return (
    <section className="rounded-[20px] border border-foreground/[0.07] bg-white p-5 dark:border-white/[0.07] dark:bg-white/[0.035] sm:p-6">
      <div className="flex items-center gap-2 text-sm font-semibold">
        <PanelLeft className="size-4 text-brand" />
        推广中心导航位置
      </div>
      <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
        选择推广中心菜单展示在左侧还是顶部，保存后立即生效。只影响你的推广中心，不影响店铺和前台页面。
      </p>

      <form action={savePromoteNavAction} className="mt-4 space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          {OPTIONS.map((option) => {
            const active = selected === option.value;
            return (
              <label
                key={option.value}
                className={cn(
                  "relative block cursor-pointer rounded-2xl border p-3.5 transition",
                  active ? "border-brand/40 bg-brand/[0.04] ring-2 ring-brand/10" : "border-foreground/[0.08] hover:border-foreground/20",
                )}
              >
                <input
                  type="radio"
                  name="nav"
                  value={option.value}
                  checked={active}
                  onChange={() => setSelected(option.value)}
                  className="sr-only"
                />
                <MiniPreview variant={option.value} />
                <div className="mt-3 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[13px] font-medium">
                      <option.Icon className={cn("size-3.5", active ? "text-brand" : "text-muted-foreground")} />
                      {option.title}
                    </div>
                    <div className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{option.desc}</div>
                  </div>
                  <span
                    className={cn(
                      "mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border transition",
                      active ? "border-brand bg-brand text-white" : "border-foreground/15 text-transparent",
                    )}
                  >
                    <Check className="size-3" strokeWidth={3} />
                  </span>
                </div>
              </label>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-foreground/[0.06] pt-4">
          <p className="text-[11px] text-muted-foreground">
            {selected === current ? "当前已应用此布局，切换后点击保存。" : "布局已更改，点击保存后立即生效。"}
          </p>
          <button
            type="submit"
            disabled={selected === current}
            className="inline-flex h-10 items-center rounded-full bg-foreground px-5 text-xs font-medium text-background transition hover:opacity-90 disabled:cursor-not-allowed disabled:bg-foreground/[0.08] disabled:text-muted-foreground"
          >
            保存设置
          </button>
        </div>
      </form>
    </section>
  );
}
