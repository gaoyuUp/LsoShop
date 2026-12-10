import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import { RadarAdminNav } from "@/components/admin/radar-admin-nav";
import { RadarPostForm } from "@/components/admin/radar-post-form";
import { createRadarPostAction } from "@/lib/actions/radar";
import { getRadarTaxonomy } from "@/lib/radar";
import { formatDateTimeInput } from "@/lib/format";

export const metadata: Metadata = { title: "新增雷达动态" };

export default async function NewRadarPostPage({ searchParams }: PageProps<"/admin/radar/new">) {
  await connection();
  const sp = await searchParams;
  const { categories, authors } = await getRadarTaxonomy();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href="/admin/radar" className="inline-flex items-center gap-1 text-[12px] text-muted-foreground transition hover:text-foreground">
            <ArrowLeft className="size-3" />
            返回雷达列表
          </Link>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight">新增动态</h1>
        </div>
        <RadarAdminNav active="posts" />
      </div>

      {typeof sp.error === "string" && (
        <p className="rounded-xl border border-rose-500/20 bg-rose-500/[0.07] px-3.5 py-2.5 text-[12px] text-rose-600 dark:text-rose-400">{sp.error}</p>
      )}

      <RadarPostForm
        action={createRadarPostAction}
        submitText="创建动态"
        categories={categories.map((c) => ({ id: c.id, name: c.name }))}
        authors={authors.map((a) => ({ id: a.id, name: a.name, handle: a.handle }))}
        values={{
          title: "",
          lead: "",
          body: "",
          originalText: "",
          postCategory: "update",
          tags: [],
          mediaUrl: "",
          mediaKind: "",
          mediaWidth: 0,
          mediaHeight: 0,
          originalUrl: "",
          publishedAt: formatDateTimeInput(new Date()),
          status: "published",
          featured: false,
          sort: 0,
          authorId: authors[0]?.id ?? 0,
          categoryId: categories[0]?.id ?? 0,
        }}
      />
    </div>
  );
}
