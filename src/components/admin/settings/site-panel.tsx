import { Megaphone, Save, Search, Store } from "lucide-react";
import { ImageField } from "@/components/admin/image-field";
import { SubmitButton } from "@/components/admin/submit-button";
import { SupportChannelIcon } from "@/components/site/support-icons";
import { saveSeoSettingsAction, saveSettingsAction } from "@/lib/actions/settings";
import type { getSiteConfig } from "@/lib/site-config";

type Site = Awaited<ReturnType<typeof getSiteConfig>>;

export function SitePanel({ settings, site }: { settings: Record<string, string>; site: Site }) {
  const siteNameValue = settings.siteName || site.name;
  const siteSloganValue = settings.siteSlogan || site.slogan;
  const siteTaglineValue = settings.siteTagline || site.tagline;
  const siteLogoValue = settings.siteLogo ?? "";
  const siteIconValue = settings.siteIcon || site.iconUrl;
  const siteOgImageValue = settings.siteOgImage || site.ogImageUrl;

  return (
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <section className="rounded-2xl border border-foreground/[0.07] bg-background/70 p-4 backdrop-blur sm:p-5">
        <div className="flex items-start gap-3">
          <span className="grid size-8 place-items-center rounded-lg bg-brand/10 text-brand">
            <Search className="size-4" />
          </span>
          <div>
            <h3 className="text-sm font-semibold">品牌与 SEO</h3>
            <p className="mt-0.5 text-[13px] text-muted-foreground">站点名称、副标题、Logo、浏览器图标与分享图；留空的图片会使用当前默认样式。</p>
          </div>
        </div>

        <form action={saveSeoSettingsAction} className="mt-4 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium">
                站点名称 <span className="text-rose-500">*</span>
              </span>
              <input
                name="siteName"
                required
                maxLength={40}
                defaultValue={siteNameValue}
                placeholder="灵搜小店"
                className="h-9 w-full rounded-lg border border-foreground/10 bg-background px-3 text-xs outline-none transition placeholder:text-muted-foreground/50 focus:border-transparent focus:ring-[1.5px] focus:ring-brand"
              />
              <span className="mt-1 block text-[12px] text-muted-foreground">用于浏览器标题、Logo 旁名称和邮件署名</span>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium">
                站点副标题 <span className="text-rose-500">*</span>
              </span>
              <input
                name="siteSlogan"
                required
                maxLength={60}
                defaultValue={siteSloganValue}
                placeholder="精选 AI 账号与订阅服务"
                className="h-9 w-full rounded-lg border border-foreground/10 bg-background px-3 text-xs outline-none transition placeholder:text-muted-foreground/50 focus:border-transparent focus:ring-[1.5px] focus:ring-brand"
              />
              <span className="mt-1 block text-[12px] text-muted-foreground">显示在站点名称后，例如「灵搜小店 · 精选 AI 账号与订阅服务」</span>
            </label>
            <label className="block sm:col-span-2">
              <span className="mb-1.5 block text-xs font-medium">补充说明</span>
              <input
                name="siteTagline"
                maxLength={120}
                defaultValue={siteTaglineValue}
                placeholder="付款即发货 · 交付内容随时可查"
                className="h-9 w-full rounded-lg border border-foreground/10 bg-background px-3 text-xs outline-none transition placeholder:text-muted-foreground/50 focus:border-transparent focus:ring-[1.5px] focus:ring-brand"
              />
              <span className="mt-1 block text-[12px] text-muted-foreground">用于自动组合 SEO 描述；SEO 描述留空时生效</span>
            </label>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div>
              <span className="mb-2 block text-xs font-medium">站点 Logo</span>
              <ImageField
                name="siteLogo"
                defaultValue={siteLogoValue}
                defaultPreviewUrl="/logo.png"
                defaultPreviewLabel="默认 Logo"
                previewClassName="aspect-square w-full sm:w-28"
                imageClassName="size-full object-contain p-2"
                uploadLabel="上传 Logo"
                hint="建议上传 1:1 图片；留空使用内置矢量 Logo（自动适配日夜间）。"
                presets={[]}
              />
              <div className="mt-2 flex flex-wrap items-center gap-1">
                <span className="text-[11px] text-muted-foreground">展示位置</span>
                {["顶部导航", "首页主视觉", "页脚", "开通页", "管理后台", "推广卡片"].map((position) => (
                  <span key={position} className="rounded-full border border-foreground/10 px-2 py-0.5 text-[10px] text-muted-foreground">
                    {position}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <span className="mb-2 block text-xs font-medium">站点图标</span>
              <ImageField
                name="siteIcon"
                defaultValue={siteIconValue}
                previewClassName="aspect-square w-full sm:w-28"
                imageClassName="size-full object-contain p-3"
                uploadLabel="上传图标"
                hint="浏览器标签页图标，建议 1:1，支持 PNG / SVG / ICO。"
                presets={[]}
                accept="image/*,.ico"
              />
            </div>
          </div>

          <div>
            <span className="mb-2 block text-xs font-medium">社交分享图</span>
            <ImageField
              name="siteOgImage"
              defaultValue={siteOgImageValue}
              previewClassName="aspect-video w-full sm:w-56"
              uploadLabel="上传分享图"
              hint="用于微信、社交平台和搜索引擎的分享预览，建议尺寸 1200×630。"
              presets={[]}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="mb-1.5 block text-xs font-medium">SEO 描述</span>
              <textarea
                name="seoDescription"
                rows={2}
                maxLength={200}
                defaultValue={settings.seoDescription ?? ""}
                placeholder={site.description}
                className="w-full resize-y rounded-xl border border-foreground/10 bg-background px-3 py-2.5 text-xs leading-relaxed outline-none transition placeholder:text-muted-foreground/50 focus:border-transparent focus:ring-[1.5px] focus:ring-brand"
              />
              <span className="mt-1 block text-[12px] text-muted-foreground">留空时自动使用「副标题，补充说明」</span>
            </label>
            <label className="block sm:col-span-2">
              <span className="mb-1.5 block text-xs font-medium">SEO 关键词</span>
              <input
                name="seoKeywords"
                maxLength={300}
                defaultValue={settings.seoKeywords ?? ""}
                placeholder={site.keywords.join("，")}
                className="h-9 w-full rounded-lg border border-foreground/10 bg-background px-3 text-xs outline-none transition placeholder:text-muted-foreground/50 focus:border-transparent focus:ring-[1.5px] focus:ring-brand"
              />
              <span className="mt-1 block text-[12px] text-muted-foreground">多个关键词用逗号分隔；留空使用默认关键词</span>
            </label>
          </div>

          <div className="flex justify-end">
            <SubmitButton pendingText="保存中…">
              <Save className="mr-1 size-3.5" />
              保存品牌与 SEO
            </SubmitButton>
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-foreground/[0.07] bg-background/70 p-4 backdrop-blur sm:p-5">
        <div className="flex items-start gap-3">
          <span className="grid size-8 place-items-center rounded-lg bg-brand/10 text-brand">
            <Store className="size-4" />
          </span>
          <div>
            <h3 className="text-sm font-semibold">站点内容</h3>
            <p className="mt-0.5 text-[13px] text-muted-foreground">公告显示在首页顶部；联系支持显示在订单详情页底部，点击后弹窗展示已填写的渠道</p>
          </div>
        </div>

        <form action={saveSettingsAction} className="mt-4 space-y-4">
          <label className="block">
            <span className="mb-1.5 flex items-center gap-1.5 text-xs font-medium">
              <Megaphone className="size-3.5 text-muted-foreground" />
              首页公告
            </span>
            <textarea
              name="announcement"
              defaultValue={settings.announcement ?? ""}
              rows={3}
              maxLength={300}
              placeholder="例如：付款后自动发货，交付内容可在「我的订单」中查看"
              className="w-full resize-y rounded-xl border border-foreground/10 bg-background px-3 py-2.5 text-xs leading-relaxed outline-none transition placeholder:text-muted-foreground/50 focus:border-transparent focus:ring-[1.5px] focus:ring-brand"
            />
            <span className="mt-1 block text-[12px] text-muted-foreground">留空则不在首页展示公告条</span>
          </label>

          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-foreground/10 bg-foreground/[0.015] p-3 transition has-checked:border-brand/40 has-checked:bg-brand/[0.06]">
            <input type="checkbox" name="radarEnabled" value="1" defaultChecked={settings.radarEnabled !== "0"} className="mt-0.5 size-4 shrink-0 accent-[var(--brand)]" />
            <span className="min-w-0">
              <span className="block text-xs font-medium">展示 AI 雷达</span>
              <span className="mt-0.5 block text-[11px] leading-relaxed text-muted-foreground">
                关闭后隐藏顶部 / 底部导航里的「AI雷达」入口，直接访问 /radar 返回 404，sitemap 也不再收录；后台雷达管理不受影响。
              </span>
            </span>
          </label>

          <div className="border-t border-foreground/[0.06] pt-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold">联系支持</span>
              <span className="text-[11px] text-muted-foreground">只填需要的渠道，未填写的不会出现在前台</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 flex items-center gap-1.5 text-xs font-medium">
                  <SupportChannelIcon channel="qq" className="size-3.5 text-[#12b7f5]" />
                  QQ
                </span>
                <input
                  name="supportQQ"
                  defaultValue={settings.supportQQ ?? ""}
                  maxLength={120}
                  placeholder="QQ 号"
                  className="h-9 w-full rounded-lg border border-foreground/10 bg-background px-3 font-mono text-xs outline-none transition placeholder:font-sans placeholder:text-muted-foreground/50 focus:border-transparent focus:ring-[1.5px] focus:ring-brand"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 flex items-center gap-1.5 text-xs font-medium">
                  <SupportChannelIcon channel="wechat" className="size-3.5 text-[#07c160]" />
                  微信
                </span>
                <input
                  name="supportWechat"
                  defaultValue={settings.supportWechat ?? ""}
                  maxLength={120}
                  placeholder="微信号"
                  className="h-9 w-full rounded-lg border border-foreground/10 bg-background px-3 font-mono text-xs outline-none transition placeholder:font-sans placeholder:text-muted-foreground/50 focus:border-transparent focus:ring-[1.5px] focus:ring-brand"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 flex items-center gap-1.5 text-xs font-medium">
                  <SupportChannelIcon channel="email" className="size-3.5 text-brand" />
                  邮箱
                </span>
                <input
                  name="supportEmail"
                  type="email"
                  defaultValue={settings.supportEmail ?? ""}
                  maxLength={191}
                  placeholder="support@example.com"
                  className="h-9 w-full rounded-lg border border-foreground/10 bg-background px-3 text-xs outline-none transition placeholder:text-muted-foreground/50 focus:border-transparent focus:ring-[1.5px] focus:ring-brand"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 flex items-center gap-1.5 text-xs font-medium">
                  <SupportChannelIcon channel="telegram" className="size-3.5 text-[#229ed9]" />
                  Telegram
                </span>
                <input
                  name="supportTelegram"
                  defaultValue={settings.supportTelegram ?? ""}
                  maxLength={191}
                  placeholder="@username 或 t.me 链接"
                  className="h-9 w-full rounded-lg border border-foreground/10 bg-background px-3 font-mono text-xs outline-none transition placeholder:font-sans placeholder:text-muted-foreground/50 focus:border-transparent focus:ring-[1.5px] focus:ring-brand"
                />
              </label>
            </div>
          </div>

          <div className="flex justify-end">
            <SubmitButton pendingText="保存中…">
              <Save className="mr-1 size-3.5" />
              保存设置
            </SubmitButton>
          </div>
        </form>
      </section>
    </div>
  );
}
