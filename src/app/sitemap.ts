import type { MetadataRoute } from "next";
import { asc, desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { absoluteUrl } from "@/lib/seo";
import { getSiteConfig } from "@/lib/site-config";

// 商品和库存是动态数据，按请求生成，避免构建时依赖数据库。
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const rows = await db
    .select({
      slug: schema.products.slug,
      image: schema.products.image,
      updatedAt: schema.products.updatedAt,
    })
    .from(schema.products)
    .where(eq(schema.products.listed, true))
    .orderBy(asc(schema.products.sort), asc(schema.products.id));

  const latestUpdate = rows.reduce((latest, product) => (product.updatedAt > latest ? product.updatedAt : latest), new Date(0));
  // 后台关闭 AI 雷达后，不把 /radar 相关地址写进 sitemap
  const { radarEnabled } = await getSiteConfig();

  // AI 雷达的最新动态时间，用于 sitemap 的 lastModified
  const [radarLatest] = radarEnabled
    ? await db
        .select({ publishedAt: schema.radarPosts.publishedAt })
        .from(schema.radarPosts)
        .where(eq(schema.radarPosts.status, "published"))
        .orderBy(desc(schema.radarPosts.publishedAt))
        .limit(1)
    : [];

  return [
    {
      url: absoluteUrl("/"),
      lastModified: latestUpdate > new Date(0) ? latestUpdate : new Date(),
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: absoluteUrl("/products"),
      lastModified: latestUpdate > new Date(0) ? latestUpdate : new Date(),
      changeFrequency: "daily",
      priority: 0.95,
    },
    ...(radarEnabled
      ? [
          {
            url: absoluteUrl("/radar"),
            lastModified: radarLatest?.publishedAt ?? new Date(),
            changeFrequency: "hourly" as const,
            priority: 0.9,
          },
          {
            url: absoluteUrl("/radar/codex"),
            lastModified: new Date(),
            changeFrequency: "hourly" as const,
            priority: 0.8,
          },
        ]
      : []),
    ...rows.map((product) => ({
      url: absoluteUrl(`/products/${product.slug}`),
      lastModified: product.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
      images: product.image ? [absoluteUrl(product.image)] : undefined,
    })),
  ];
}
