import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { RadarShell } from "@/components/site/radar/radar-shell";
import { RadarHero } from "@/components/site/radar/radar-hero";
import { VendorOrbit } from "@/components/site/radar/vendor-orbit";
import { RadarFeed } from "@/components/site/radar/radar-feed";
import { RadarSyncStatus } from "@/components/site/radar/sync-status";
import { VendorLogo, VENDOR_LOGO_SLUGS } from "@/components/site/radar/vendor-logos";
import { CountUp } from "@/components/site/count-up";
import { getRadarCategories, getRadarCategoryAuthors, listRadarPosts } from "@/lib/radar";
import { getLastSyncAt } from "@/lib/radar-sync";
import { ensureFreshRadar } from "@/lib/radar-auto-sync";
import { cn } from "@/lib/utils";
import { normalizeAgentRef, withAgentRef } from "@/lib/agent-ref";
import { getSiteConfig } from "@/lib/site-config";

const PAGE_SIZE = 20;

export const metadata: Metadata = {
  title: "AI 雷达 · 一线模型与产品动态",
  description: "追踪 OpenAI、Anthropic、Google、Grok、Qwen 等一线官方账号与工程师的最新动态，中文整理，实时更新。",
  alternates: { canonical: "/radar" },
};

export default async function RadarNewsPage({ searchParams }: PageProps<"/radar">) {
  await connection();
  // 后台「站点设置」关闭 AI 雷达后，直接访问也返回 404
  if (!(await getSiteConfig()).radarEnabled) notFound();
  const sp = await searchParams;
  const vendor = typeof sp.v === "string" ? sp.v : "";
  const refCode = normalizeAgentRef(typeof sp.ref === "string" ? sp.ref : "");

  // 数据过期（超过 10 分钟）就先同步再渲染，保证打开页面看到的是最新内容
  await ensureFreshRadar();

  const [categories, list, lastSyncAt, categoryAuthors] = await Promise.all([
    getRadarCategories(),
    listRadarPosts({ categorySlug: vendor, page: 1, pageSize: PAGE_SIZE }),
    getLastSyncAt(),
    getRadarCategoryAuthors(),
  ]);
  const totalAll = categories.reduce((sum, c) => sum + c.count, 0);

  return (
    <RadarShell
      active="news"
      refCode={refCode}
      actions={<RadarSyncStatus lastSyncAt={lastSyncAt ? lastSyncAt.toISOString() : null} />}
      hero={
        <RadarHero
          eyebrow={
            <>
              <span className="text-foreground/85">X 核心一线账号 · 实时追踪</span>
              <span aria-hidden className="text-foreground/15">
                /
              </span>
              <span className="font-mono uppercase">每 10 分钟同步</span>
            </>
          }
          accent="AI"
          title="雷达"
          stats={
            <>
              <span>
                共 <CountUp value={totalAll} className="text-brand" /> 条动态
              </span>
              <span aria-hidden className="text-foreground/15">
                ·
              </span>
              <span>
                <CountUp value={categories.length} duration={700} /> 条产品线
              </span>
            </>
          }
          desc="聚焦 OpenAI、Anthropic、Google、DeepSeek、Qwen 等核心官号与一线工程师动态，按产品线归类，中文整理呈现原帖内容。"
          right={
            <div className="hidden sm:block">
              <VendorOrbit
                selectedSlug={vendor}
                refCode={refCode}
                items={categories.map((c) => ({ slug: c.slug, name: c.name, color: c.color, count: c.count, authors: categoryAuthors[c.slug] ?? [] }))}
              />
            </div>
          }
        />
      }
    >
      {/* 产品线筛选 */}
      <div className="thin-scroll -mx-1 flex items-center gap-1 overflow-x-auto rounded-2xl border border-foreground/[0.07] bg-background/60 px-1.5 py-1.5 backdrop-blur">
        <Link
          href={withAgentRef("/radar", refCode)}
          className={cn(
            "inline-flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[12px] font-medium transition-colors",
            !vendor ? "bg-brand/15 text-brand" : "text-muted-foreground hover:text-foreground",
          )}
        >
          <span className="size-1.5 rounded-full bg-brand" />
          全部
          <span className="font-mono text-[10px] tabular-nums opacity-75">{totalAll}</span>
        </Link>
        {categories.map((c) => {
          const active = vendor === c.slug;
          return (
            <Link
              key={c.slug}
              href={withAgentRef(`/radar?v=${c.slug}`, refCode)}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[12px] font-medium transition-colors",
                active ? "bg-brand/15 text-brand" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {VENDOR_LOGO_SLUGS.includes(c.slug as (typeof VENDOR_LOGO_SLUGS)[number]) ? (
                <VendorLogo slug={c.slug} className="size-3.5 shrink-0 text-foreground/85" />
              ) : (
                <span className="size-1.5 rounded-full" style={{ backgroundColor: c.color }} />
              )}
              {c.name}
              {c.count > 0 && <span className="font-mono text-[10px] tabular-nums opacity-75">{c.count}</span>}
            </Link>
          );
        })}
      </div>

      <RadarFeed key={`${vendor}-${list.total}`} initialPosts={list.rows} initialTotal={list.total} vendor={vendor} />
    </RadarShell>
  );
}
