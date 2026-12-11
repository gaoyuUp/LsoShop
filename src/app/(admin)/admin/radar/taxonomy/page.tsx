import type { Metadata } from "next";
import Image from "next/image";
import { connection } from "next/server";
import { Tags, UsersRound } from "lucide-react";
import { getRadarTaxonomy } from "@/lib/radar";
import { RadarCategorySort } from "@/components/admin/radar-category-sort";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "雷达分类与账号" };

export default async function RadarTaxonomyPage() {
  await connection();
  const { categories, authors } = await getRadarTaxonomy();
  const categoryName = new Map(categories.map((c) => [c.id, c.name]));

  return (
    <div className="space-y-3">
      {/* 分类 */}
      <section className="rounded-2xl border border-foreground/[0.07] bg-background/70 p-4 backdrop-blur sm:p-5">
        <div className="flex items-center gap-2">
          <Tags className="size-4 text-brand" />
          <h2 className="text-sm font-semibold">厂商分类</h2>
          <span className="rounded-full bg-foreground/[0.05] px-2 py-0.5 font-mono text-[10px] tabular-nums text-muted-foreground">{categories.length}</span>
        </div>
        <p className="mt-1 text-[11px] text-muted-foreground">决定前台筛选栏的分组与配色。</p>

        <RadarCategorySort categories={categories.map((c) => ({ id: c.id, slug: c.slug, name: c.name, color: c.color, enabled: c.enabled }))} />
      </section>

      {/* 账号 */}
      <section className="rounded-2xl border border-foreground/[0.07] bg-background/70 p-4 backdrop-blur sm:p-5">
        <div className="flex items-center gap-2">
          <UsersRound className="size-4 text-brand" />
          <h2 className="text-sm font-semibold">追踪账号</h2>
          <span className="rounded-full bg-foreground/[0.05] px-2 py-0.5 font-mono text-[10px] tabular-nums text-muted-foreground">{authors.length}</span>
        </div>
        <p className="mt-1 text-[11px] text-muted-foreground">动态的署名与头像来源。</p>

        <div className="mt-3 grid gap-1.5 sm:grid-cols-2 xl:grid-cols-3">
          {authors.map((a) => (
            <div
              key={a.id}
              className={cn(
                "flex min-w-0 items-center gap-2.5 rounded-xl border border-foreground/[0.06] px-2.5 py-2 transition-colors hover:border-foreground/[0.14] hover:bg-foreground/[0.015]",
                !a.enabled && "opacity-45",
              )}
            >
              {a.avatar ? (
                <Image src={a.avatar} alt={a.name} width={32} height={32} className="size-8 shrink-0 rounded-full object-cover ring-1 ring-foreground/10" />
              ) : (
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-foreground/[0.06] text-[11px] text-muted-foreground">{a.name.slice(0, 1)}</span>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-[12px] font-medium">{a.name}</span>
                  <span className="shrink-0 font-mono text-[10px] text-muted-foreground">@{a.handle}</span>
                </div>
                <div className="mt-0.5 flex items-center gap-1.5 text-[10px] text-muted-foreground">
                  <span className="truncate">{a.roleZh || a.roleEn || "—"}</span>
                  {categoryName.get(a.categoryId) && (
                    <>
                      <span className="text-muted-foreground/40">·</span>
                      <span className="shrink-0">{categoryName.get(a.categoryId)}</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
