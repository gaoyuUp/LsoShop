"use client";

import { useState } from "react";
import Image from "next/image";
import { ArrowUpRight, Maximize2, Play, Sparkles } from "lucide-react";
import type { RadarMedia, RadarPostView } from "@/lib/radar-shared";
import { POST_CATEGORY_LABEL } from "@/lib/radar-shared";
import { formatDateTimeMinute } from "@/lib/format";
import { cn } from "@/lib/utils";
import { QuotedBlock, RichBody, splitQuoted } from "./rich-text";
import { VendorLogo, VENDOR_LOGO_SLUGS } from "./vendor-logos";

export type LightboxItem = { src: string; alt: string; width: number; height: number };
export type LightboxState = { items: LightboxItem[]; index: number };

/** 一条动态可能带 1~4 张图/视频，按张数换排版（多图并排，不再是单图大图） */
function MediaGrid({
  media,
  title,
  videoHref,
  onOpen,
}: {
  media: RadarMedia[];
  title: string;
  /** 视频封面点击后跳转的原帖地址（上游不提供视频文件，只能去 X 看） */
  videoHref: string;
  onOpen: (item: RadarMedia) => void;
}) {
  if (media.length === 0) return null;
  const count = media.length;

  const gridClass =
    count === 1
      ? "flex max-w-sm"
      : count === 2
        ? "grid max-w-lg grid-cols-2 gap-2"
        : count === 3
          ? "grid max-w-2xl grid-cols-3 gap-2"
          : "grid max-w-2xl grid-cols-2 gap-2 sm:grid-cols-4";

  const tileClass =
    count === 1
      ? "max-h-56 w-full"
      : count === 2
        ? "aspect-[4/3] max-h-56 w-full"
        : count === 3
          ? "h-28 w-full sm:h-32"
          : "h-28 w-full sm:h-32";

  return (
    <div className={cn("pt-1", gridClass)}>
      {media.map((item, index) => {
        const isVideo = item.kind === "video";
        const asLink = isVideo && Boolean(videoHref);
        const frameStyle = count === 1 && item.width && item.height ? { aspectRatio: `${item.width} / ${item.height}` } : undefined;
        const frameClass = cn(
          "group/media relative block overflow-hidden rounded-xl border border-foreground/[0.09] bg-foreground/[0.02] text-left outline-none transition-colors",
          "hover:border-brand/45 focus-visible:ring-2 focus-visible:ring-brand/40",
          tileClass,
        );
        const content = (
          <>
            <Image
              src={item.url}
              alt={title}
              width={item.width || 1200}
              height={item.height || 800}
              sizes="(max-width: 768px) 90vw, 420px"
              className="block size-full object-cover transition-transform duration-500 ease-out group-hover/media:scale-[1.04]"
            />
            {isVideo ? (
              // 视频封面：常显播放按钮，点击去 X 看原视频
              <span className="pointer-events-none absolute inset-0 grid place-items-center bg-black/10 transition-colors duration-300 group-hover/media:bg-black/25">
                <span className="grid size-10 place-items-center rounded-full bg-black/55 text-white shadow-[0_6px_18px_-6px_rgba(0,0,0,0.7)] ring-1 ring-white/30 backdrop-blur-sm transition-transform duration-300 group-hover/media:scale-110">
                  <Play className="ml-0.5 size-4 fill-current" />
                </span>
              </span>
            ) : (
              <span className="pointer-events-none absolute inset-0 grid place-items-center bg-black/0 opacity-0 transition duration-300 group-hover/media:bg-black/25 group-hover/media:opacity-100">
                <Maximize2 className="size-4 text-white drop-shadow" />
              </span>
            )}
            {count > 1 && (
              <span className="absolute right-1.5 top-1.5 rounded-full bg-black/55 px-1.5 py-0.5 font-mono text-[10px] leading-none text-white/90">
                {index + 1}/{count}
              </span>
            )}
            {isVideo && (
              <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded bg-black/60 px-1.5 py-0.5 text-[10px] leading-none text-white">
                <Play className="size-2.5 fill-current" />
                视频
              </span>
            )}
          </>
        );

        return asLink ? (
          <a
            key={`${item.url}-${index}`}
            href={videoHref}
            target="_blank"
            rel="noreferrer noopener nofollow"
            aria-label={`去 X 观看视频（${index + 1}/${count}）`}
            title="去 X 观看视频"
            style={frameStyle}
            className={frameClass}
          >
            {content}
          </a>
        ) : (
          <button
            key={`${item.url}-${index}`}
            type="button"
            onClick={() => onOpen(item)}
            aria-label={`查看大图（${index + 1}/${count}）`}
            title="点击查看大图"
            style={frameStyle}
            className={frameClass}
          >
            {content}
          </button>
        );
      })}
    </div>
  );
}

/**
 * 动态条目：左边序号 + 账号栏（头像 / 昵称 / 职位 / 时间），右边正文。
 * 正文支持 @提及、#标签、链接和「引用 @xxx」卡片；配图支持 1~4 张。
 */
export function RadarPostCard({
  post,
  index,
  onOpenMedia,
}: {
  post: RadarPostView;
  index: number;
  onOpenMedia: (state: LightboxState) => void;
}) {
  const [showOriginal, setShowOriginal] = useState(false);
  const categoryLabel = POST_CATEGORY_LABEL[post.postCategory] ?? "动态";
  const published = new Date(post.publishedAt);

  const zh = splitQuoted(post.body);
  const en = splitQuoted(post.originalText);
  const hasOriginal = post.originalText.trim().length > 0;
  const active = showOriginal && hasOriginal ? en : zh;
  const isOriginal = showOriginal && hasOriginal;

  const media: RadarMedia[] = post.media.length
    ? post.media
    : post.mediaUrl
      ? [{ url: post.mediaUrl, kind: post.mediaKind, width: post.mediaWidth, height: post.mediaHeight }]
      : [];

  // 视频封面只跳 X 原帖，不参与灯箱切换（混排时灯箱里只放图片）
  const images = media.filter((item) => item.kind !== "video");
  const openAt = (item: RadarMedia) => {
    const imageIndex = images.indexOf(item);
    if (imageIndex < 0) return;
    onOpenMedia({
      items: images.map((image) => ({
        src: image.url,
        alt: post.title,
        width: image.width || 1200,
        height: image.height || 800,
      })),
      index: imageIndex,
    });
  };

  return (
    <li className="group/entry relative px-4 py-5 transition-colors hover:bg-foreground/[0.015] sm:px-6 sm:py-6">
      <div className="grid gap-3 md:grid-cols-[2.25rem_13.5rem_minmax(0,1fr)] md:gap-5">
        {/* 序号 */}
        <div className="hidden pt-0.5 md:block">
          <span className="font-mono text-[11px] tabular-nums text-muted-foreground/55 transition-colors group-hover/entry:text-brand">
            {String(index).padStart(2, "0")}
          </span>
        </div>

        {/* 账号栏 */}
        <div className="flex flex-col gap-2">
          <div className="flex w-full items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="relative size-10 shrink-0">
                <span className="grid size-full place-items-center overflow-hidden rounded-full border border-foreground/10 bg-gradient-to-br from-brand/[0.14] to-brand/[0.03]">
                  {post.authorAvatar ? (
                    <Image
                      src={post.authorAvatar}
                      alt={post.authorName}
                      width={80}
                      height={80}
                      className="size-full object-cover transition-transform duration-300 group-hover/entry:scale-105"
                    />
                  ) : (
                    <span className="text-[13px] font-medium text-muted-foreground">{post.authorName.slice(0, 1)}</span>
                  )}
                </span>
                <span
                  aria-hidden
                  className="absolute -bottom-0.5 -right-0.5 grid size-4 place-items-center rounded-full bg-background ring-2 ring-background"
                >
                  {VENDOR_LOGO_SLUGS.includes(post.categorySlug as (typeof VENDOR_LOGO_SLUGS)[number]) ? (
                    <VendorLogo slug={post.categorySlug} className="size-3" />
                  ) : (
                    <span className="size-2 rounded-full" style={{ backgroundColor: post.categoryColor }} />
                  )}
                </span>
              </span>
              <div className="min-w-0">
                <div className="truncate text-[13px] font-semibold leading-tight">{post.authorName}</div>
                <div className="truncate font-mono text-[11px] leading-tight text-muted-foreground">@{post.authorHandle}</div>
              </div>
            </div>
            <time
              dateTime={post.publishedAt}
              className="shrink-0 font-mono text-[10px] tabular-nums text-muted-foreground md:hidden"
            >
              {formatDateTimeMinute(published)}
            </time>
          </div>

          <div className="hidden w-full space-y-1.5 md:block">
            {post.authorRole && (
              <span
                className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-foreground/10 bg-foreground/[0.03] px-2 py-0.5 text-[10px] text-muted-foreground"
                title={post.authorRole}
              >
                <span className="size-1.5 shrink-0 rounded-full" style={{ backgroundColor: post.categoryColor }} />
                <span className="truncate">{post.authorRole}</span>
              </span>
            )}
            <time dateTime={post.publishedAt} className="block font-mono text-[10px] tabular-nums text-muted-foreground/75">
              {formatDateTimeMinute(published)}
            </time>
          </div>
        </div>

        {/* 正文 */}
        <div className="min-w-0 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-2 text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                {VENDOR_LOGO_SLUGS.includes(post.categorySlug as (typeof VENDOR_LOGO_SLUGS)[number]) ? (
                  <VendorLogo slug={post.categorySlug} className="size-3.5 shrink-0" />
                ) : (
                  <span className="size-1.5 rounded-full" style={{ backgroundColor: post.categoryColor }} />
                )}
                {post.categoryName}
              </span>
              <span aria-hidden className="text-foreground/15">
                /
              </span>
              <span>{categoryLabel}</span>
            </div>
            <div className="flex items-center gap-2.5">
              {hasOriginal && (
                <button
                  type="button"
                  onClick={() => setShowOriginal((value) => !value)}
                  aria-pressed={showOriginal}
                  className={cn(
                    "inline-flex items-center gap-1 font-medium transition-colors",
                    showOriginal ? "text-brand" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Sparkles className="size-3" />
                  {showOriginal ? "看译文" : "查看原文"}
                </button>
              )}
              {post.originalUrl && (
                <>
                  {hasOriginal && (
                    <span aria-hidden className="text-foreground/15">
                      ·
                    </span>
                  )}
                  <a
                    href={post.originalUrl}
                    target="_blank"
                    rel="noreferrer noopener nofollow"
                    className="inline-flex items-center gap-0.5 font-medium text-muted-foreground transition-colors hover:text-brand"
                  >
                    查看 X 原帖
                    <ArrowUpRight className="size-3" />
                  </a>
                </>
              )}
            </div>
          </div>

          <h2 className="text-[15px] font-semibold leading-snug tracking-[-0.01em] sm:text-base">{post.title}</h2>

          {active.main && (
            <div className={cn(isOriginal && "border-l-2 border-brand/45 pl-3.5")}>
              <RichBody text={active.main} tone={isOriginal ? "strong" : "muted"} />
            </div>
          )}
          {active.quote && <QuotedBlock handle={active.quote.handle} text={active.quote.text} />}

          <MediaGrid media={media} title={post.title} videoHref={post.originalUrl} onOpen={openAt} />

          {post.tags.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-[11px] text-muted-foreground/80">
              {post.tags.slice(0, 6).map((tag) => (
                <span key={tag} className="font-mono">
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </li>
  );
}
