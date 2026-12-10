"use client";

import { useState } from "react";
import Image from "next/image";
import { ImageIcon, Star } from "lucide-react";
import { cn } from "@/lib/utils";

type Option = { id: number; name: string };

export type RadarPostFormValues = {
  id?: number;
  title: string;
  lead: string;
  body: string;
  originalText: string;
  postCategory: string;
  tags: string[];
  mediaUrl: string;
  mediaKind: string;
  mediaWidth: number;
  mediaHeight: number;
  originalUrl: string;
  publishedAt: string;
  status: string;
  featured: boolean;
  sort: number;
  authorId: number;
  categoryId: number;
};

const POST_CATEGORIES = [
  { value: "update", label: "动态" },
  { value: "new_feature", label: "新功能" },
  { value: "model_release", label: "模型发布" },
  { value: "pricing_quota", label: "价格额度" },
];

const fieldClass =
  "w-full rounded-lg border border-foreground/10 bg-background px-2.5 py-2 text-[13px] outline-none transition placeholder:text-muted-foreground/50 focus:border-transparent focus:ring-[1.5px] focus:ring-brand";

function Label({ children, hint }: { children: React.ReactNode; hint?: string }) {
  return (
    <div className="mb-1.5 flex items-baseline justify-between gap-2">
      <span className="text-[12px] font-medium">{children}</span>
      {hint && <span className="text-[10px] text-muted-foreground">{hint}</span>}
    </div>
  );
}

export function RadarPostForm({
  action,
  values,
  categories,
  authors,
  submitText,
}: {
  action: (fd: FormData) => void | Promise<void>;
  values: RadarPostFormValues;
  categories: Option[];
  authors: (Option & { handle: string })[];
  submitText: string;
}) {
  const [mediaUrl, setMediaUrl] = useState(values.mediaUrl);

  return (
    <form action={action} className="grid gap-4 lg:grid-cols-[1fr_320px]">
      {values.id ? <input type="hidden" name="id" value={values.id} /> : null}

      <div className="space-y-3">
        <div className="rounded-2xl border border-foreground/[0.07] bg-background/70 p-4 backdrop-blur sm:p-5">
          <div className="space-y-3">
            <div>
              <Label hint="前台卡片的大标题">标题</Label>
              <input name="title" defaultValue={values.title} required maxLength={300} className={fieldClass} placeholder="例如：OpenAI 发布 GPT-6.2" />
            </div>
            <div>
              <Label hint="一句话导语，可留空">导语</Label>
              <input name="lead" defaultValue={values.lead} maxLength={500} className={fieldClass} placeholder="卡片上标题下方的一句话概括" />
            </div>
            <div>
              <Label hint="支持换行">正文</Label>
              <textarea name="body" defaultValue={values.body} rows={8} className={cn(fieldClass, "resize-y leading-relaxed")} placeholder="中文正文内容" />
            </div>
            <div>
              <Label hint="原推英文内容，前台不展示">原文</Label>
              <textarea name="originalText" defaultValue={values.originalText} rows={4} className={cn(fieldClass, "resize-y font-mono text-[12px] leading-relaxed")} placeholder="Original tweet text" />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-foreground/[0.07] bg-background/70 p-4 backdrop-blur sm:p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label hint="站内路径或外链，如 /radar/media/xxx.webp">配图</Label>
              <input
                name="mediaUrl"
                value={mediaUrl}
                onChange={(e) => setMediaUrl(e.target.value)}
                className={fieldClass}
                placeholder="/radar/media/xxx.webp"
              />
              {mediaUrl && (
                <div className="mt-2 overflow-hidden rounded-xl border border-foreground/[0.07] bg-foreground/[0.02]">
                  <Image src={mediaUrl} alt="配图预览" width={640} height={360} className="h-auto max-h-56 w-full object-cover" unoptimized />
                </div>
              )}
            </div>
            <div>
              <Label>媒体类型</Label>
              <select name="mediaKind" defaultValue={values.mediaKind} className={fieldClass}>
                <option value="">无</option>
                <option value="photo">图片</option>
                <option value="video">视频封面</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>宽</Label>
                <input name="mediaWidth" type="number" defaultValue={values.mediaWidth || ""} className={fieldClass} />
              </div>
              <div>
                <Label>高</Label>
                <input name="mediaHeight" type="number" defaultValue={values.mediaHeight || ""} className={fieldClass} />
              </div>
            </div>
            <div className="sm:col-span-2">
              <Label hint="用于「查看原帖」">原帖链接</Label>
              <input name="originalUrl" defaultValue={values.originalUrl} className={fieldClass} placeholder="https://x.com/..." />
            </div>
          </div>
        </div>
      </div>

      <aside className="space-y-3">
        <div className="rounded-2xl border border-foreground/[0.07] bg-background/70 p-4 backdrop-blur">
          <div className="space-y-3">
            <div>
              <Label>厂商分类</Label>
              <select name="categoryId" defaultValue={values.categoryId || ""} required className={fieldClass}>
                <option value="">请选择</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label>发布账号</Label>
              <select name="authorId" defaultValue={values.authorId || ""} required className={fieldClass}>
                <option value="">请选择</option>
                {authors.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name} (@{a.handle})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label>内容类型</Label>
              <select name="postCategory" defaultValue={values.postCategory} className={fieldClass}>
                {POST_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label hint="前台按此时间倒序">发布时间</Label>
              <input name="publishedAt" type="datetime-local" defaultValue={values.publishedAt} required className={fieldClass} />
            </div>
            <div>
              <Label hint="逗号或空格分隔">标签</Label>
              <input name="tags" defaultValue={values.tags.join(", ")} className={fieldClass} placeholder="Grok, 直播" />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-foreground/[0.07] bg-background/70 p-4 backdrop-blur">
          <div className="space-y-3">
            <div>
              <Label>状态</Label>
              <select name="status" defaultValue={values.status} className={fieldClass}>
                <option value="published">已发布</option>
                <option value="hidden">隐藏</option>
                <option value="draft">草稿</option>
              </select>
            </div>
            <div>
              <Label hint="数字越小越靠前">排序</Label>
              <input name="sort" type="number" defaultValue={values.sort} className={fieldClass} />
            </div>
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-foreground/10 px-2.5 py-2 text-[12px]">
              <input type="checkbox" name="featured" value="1" defaultChecked={values.featured} className="size-3.5 accent-[var(--brand)]" />
              <Star className="size-3 text-amber-500" />
              设为精选（前台置顶）
            </label>
          </div>
        </div>

        <button
          type="submit"
          className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-foreground text-[13px] font-medium text-background transition hover:opacity-90"
        >
          <ImageIcon className="hidden" />
          {submitText}
        </button>
      </aside>
    </form>
  );
}
