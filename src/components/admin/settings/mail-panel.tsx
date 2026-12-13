import { Mail, Save, Send } from "lucide-react";
import { SubmitButton } from "@/components/admin/submit-button";
import { saveMailSettingsAction, sendTestMailAction } from "@/lib/actions/settings";
import type { getMailStatus } from "@/lib/mail/config";
import type { getSiteConfig } from "@/lib/site-config";

type MailStatus = Awaited<ReturnType<typeof getMailStatus>>;
type Site = Awaited<ReturnType<typeof getSiteConfig>>;

export function MailPanel({ mail, site }: { mail: MailStatus; site: Site }) {
  return (
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <section className="rounded-2xl border border-foreground/[0.07] bg-background/70 p-4 backdrop-blur sm:p-5">
        <div className="flex items-start gap-3">
          <span className="grid size-8 place-items-center rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400">
            <Mail className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-semibold">邮件服务</h3>
              <span
                className={
                  mail.enabled
                    ? "rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400"
                    : "rounded-full bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-600 dark:text-amber-400"
                }
              >
                {mail.enabled ? "真实发信中" : "未启用"}
              </span>
            </div>
            <p className="mt-0.5 text-[13px] text-muted-foreground">交付邮件通过这里的 SMTP 发送。换邮箱或授权码后，在后台保存即可，无需改代码重启。</p>
          </div>
        </div>

        <form action={saveMailSettingsAction} className="mt-4 space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="mb-1.5 block text-xs font-medium">SMTP 服务器</span>
              <input
                name="mailHost"
                defaultValue={mail.host}
                maxLength={191}
                placeholder="smtp.qiye.aliyun.com"
                className="h-9 w-full rounded-lg border border-foreground/10 bg-background px-3 font-mono text-xs outline-none transition placeholder:text-muted-foreground/50 focus:border-transparent focus:ring-[1.5px] focus:ring-brand"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium">端口</span>
              <input
                name="mailPort"
                type="number"
                min={1}
                max={65535}
                defaultValue={mail.port}
                className="h-9 w-full rounded-lg border border-foreground/10 bg-background px-3 font-mono text-xs outline-none transition focus:border-transparent focus:ring-[1.5px] focus:ring-brand"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium">加密方式</span>
              <select
                name="mailSecure"
                defaultValue={mail.secure ? "1" : "0"}
                className="h-9 w-full rounded-lg border border-foreground/10 bg-background px-2.5 text-xs outline-none transition focus:border-transparent focus:ring-[1.5px] focus:ring-brand"
              >
                <option value="1">SSL / TLS（常用 465）</option>
                <option value="0">STARTTLS（常用 587）</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium">发件邮箱（SMTP 账号）</span>
              <input
                name="mailUser"
                type="email"
                defaultValue={mail.user}
                maxLength={191}
                placeholder="postmaster@example.com"
                className="h-9 w-full rounded-lg border border-foreground/10 bg-background px-3 text-xs outline-none transition placeholder:text-muted-foreground/50 focus:border-transparent focus:ring-[1.5px] focus:ring-brand"
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium">授权码 / 密码</span>
              <input
                name="mailPass"
                type="password"
                autoComplete="new-password"
                maxLength={200}
                placeholder={mail.passwordSet ? "已配置，留空则保持不变" : "请输入 SMTP 授权码"}
                className="h-9 w-full rounded-lg border border-foreground/10 bg-background px-3 text-xs outline-none transition placeholder:text-muted-foreground/50 focus:border-transparent focus:ring-[1.5px] focus:ring-brand"
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="mb-1.5 block text-xs font-medium">发件人显示</span>
              <input
                name="mailFrom"
                defaultValue={mail.from}
                maxLength={255}
                placeholder={`${site.name} <postmaster@example.com>`}
                className="h-9 w-full rounded-lg border border-foreground/10 bg-background px-3 text-xs outline-none transition placeholder:text-muted-foreground/50 focus:border-transparent focus:ring-[1.5px] focus:ring-brand"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
              <input type="checkbox" name="mailEnabled" value="1" defaultChecked={mail.enabled} className="size-3.5 accent-emerald-500" />
              启用真实发信
              <span className="text-[11px] text-muted-foreground/60">关闭后邮件只记录不发送</span>
            </label>
            <SubmitButton pendingText="保存中…">
              <Save className="mr-1 size-3.5" />
              保存邮件配置
            </SubmitButton>
          </div>
        </form>
      </section>

      <div className="space-y-4">
        <section className="rounded-2xl border border-foreground/[0.07] bg-background/70 p-4 backdrop-blur sm:p-5">
          <div className="flex items-start gap-3">
            <span className="grid size-8 place-items-center rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400">
              <Send className="size-4" />
            </span>
            <div>
              <h3 className="text-sm font-semibold">发送测试邮件</h3>
              <p className="mt-0.5 text-[13px] leading-relaxed text-muted-foreground">先保存配置再测试，收不到时先看「邮件」页的错误信息。</p>
            </div>
          </div>
          <form action={sendTestMailAction} className="mt-4 space-y-2">
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                name="to"
                type="email"
                defaultValue={mail.user}
                maxLength={191}
                placeholder="测试收件邮箱"
                className="h-9 w-full rounded-lg border border-foreground/10 bg-background pl-9 pr-3 text-xs outline-none transition placeholder:text-muted-foreground/50 focus:border-transparent focus:ring-[1.5px] focus:ring-brand"
              />
            </div>
            <SubmitButton variant="outline" pendingText="发送中…" className="h-9 w-full">
              <Send className="mr-1 size-3.5" />
              发送测试邮件
            </SubmitButton>
          </form>
        </section>

        <section className="rounded-2xl border border-foreground/[0.07] bg-background/70 p-4 text-[12px] leading-relaxed text-muted-foreground backdrop-blur">
          <h3 className="text-sm font-semibold text-foreground">说明</h3>
          <p className="mt-2">
            授权码会加密保存在数据库，导出数据库时不会以明文出现；更换 <code className="rounded bg-foreground/[0.06] px-1 font-mono">AUTH_SECRET</code> 后需要重新填写。
          </p>
          <p className="mt-2">未启用时邮件只写入「邮件记录」，不影响下单与发货流程。</p>
        </section>
      </div>
    </div>
  );
}
