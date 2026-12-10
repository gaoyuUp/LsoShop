/**
 * AI 雷达数据导入：pnpm db:radar
 *
 * 读取 scripts/data/radar-seed.json（由参考站抓取整理而来），
 * 按「分类 → 账号 → 动态 → 重置记录」顺序写入数据库。
 * 全部使用唯一键 upsert，可以重复执行，不会产生重复数据，
 * 也不会覆盖后台已经改过的内容（仅更新抓取来源字段）。
 */
import { config } from "dotenv";
config({ path: ".env.production" });
config({ path: ".env.local" });
config();

import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as schema from "../src/db/schema";
import seed from "./data/radar-seed.json";

type Seed = typeof seed;

async function main() {
  const conn = await mysql.createConnection(process.env.DATABASE_URL!);
  await conn.query("SET time_zone = '+00:00'");
  const db = drizzle(conn, { schema, mode: "default" });
  const data = seed as Seed;

  // 1. 厂商分类
  const categoryIds = new Map<string, number>();
  for (const c of data.categories) {
    await db
      .insert(schema.radarCategories)
      .values({ slug: c.slug, name: c.name, color: c.color, sort: c.sort })
      .onDuplicateKeyUpdate({ set: { name: c.name, color: c.color, sort: c.sort } });
    const [row] = await db
      .select({ id: schema.radarCategories.id })
      .from(schema.radarCategories)
      .where(eq(schema.radarCategories.slug, c.slug));
    categoryIds.set(c.slug, row.id);
  }
  console.log(`✓ 分类 ${categoryIds.size} 个`);

  // 2. 追踪账号
  const authorIds = new Map<string, number>();
  for (const [index, a] of data.authors.entries()) {
    const categoryId = categoryIds.get(a.vendor);
    if (!categoryId) continue;
    await db
      .insert(schema.radarAuthors)
      .values({
        handle: a.handle,
        name: a.name,
        roleZh: a.roleZh,
        roleEn: a.roleEn,
        company: a.company,
        avatar: a.avatar,
        categoryId,
        sort: index,
      })
      .onDuplicateKeyUpdate({
        set: { name: a.name, roleZh: a.roleZh, roleEn: a.roleEn, company: a.company, avatar: a.avatar, categoryId },
      });
    const [row] = await db
      .select({ id: schema.radarAuthors.id })
      .from(schema.radarAuthors)
      .where(eq(schema.radarAuthors.handle, a.handle));
    authorIds.set(a.handle, row.id);
  }
  console.log(`✓ 账号 ${authorIds.size} 个`);

  // 3. 动态条目
  let posts = 0;
  for (const p of data.posts) {
    const authorId = authorIds.get(p.authorHandle);
    const categoryId = categoryIds.get(p.vendor);
    if (!authorId || !categoryId) continue;
    await db
      .insert(schema.radarPosts)
      .values({
        externalId: p.externalId,
        authorId,
        categoryId,
        postCategory: p.postCategory,
        title: p.title,
        lead: p.lead,
        body: p.body,
        originalText: p.originalText,
        tags: p.tags,
        mediaUrl: p.mediaUrl,
        mediaKind: p.mediaKind,
        mediaWidth: p.mediaWidth,
        mediaHeight: p.mediaHeight,
        mediaItems: p.mediaUrl
          ? [{ url: p.mediaUrl, kind: p.mediaKind || "photo", width: p.mediaWidth, height: p.mediaHeight }]
          : [],
        originalUrl: p.originalUrl,
        publishedAt: new Date(p.publishedAt),
      })
      .onDuplicateKeyUpdate({
        set: {
          title: p.title,
          lead: p.lead,
          body: p.body,
          originalText: p.originalText,
          tags: p.tags,
          mediaUrl: p.mediaUrl,
          mediaKind: p.mediaKind,
          mediaWidth: p.mediaWidth,
          mediaHeight: p.mediaHeight,
          mediaItems: p.mediaUrl
            ? [{ url: p.mediaUrl, kind: p.mediaKind || "photo", width: p.mediaWidth, height: p.mediaHeight }]
            : [],
          originalUrl: p.originalUrl,
          publishedAt: new Date(p.publishedAt),
        },
      });
    posts++;
  }
  console.log(`✓ 动态 ${posts} 条`);

  // 4. Codex 重置记录
  let resets = 0;
  for (const r of data.resets) {
    await db
      .insert(schema.codexResets)
      .values({
        externalId: r.externalId,
        type: r.type,
        text: r.text,
        url: r.url,
        announcedAt: new Date(r.announcedAt),
      })
      .onDuplicateKeyUpdate({
        set: { type: r.type, text: r.text, url: r.url, announcedAt: new Date(r.announcedAt) },
      });
    resets++;
  }
  console.log(`✓ 重置记录 ${resets} 条`);

  await conn.end();
  console.log("完成。前台查看：/radar 与 /radar/codex");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
