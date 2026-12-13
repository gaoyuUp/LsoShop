import type { Metadata } from "next";
import { connection } from "next/server";
import { CreditCard, Database, Mail, UploadCloud } from "lucide-react";
import { MailPanel } from "@/components/admin/settings/mail-panel";
import { PayPanel } from "@/components/admin/settings/pay-panel";
import { PromoPanel } from "@/components/admin/settings/promo-panel";
import { ServiceStatus } from "@/components/admin/settings/service-status";
import { SitePanel } from "@/components/admin/settings/site-panel";
import { SystemPanel } from "@/components/admin/settings/system-panel";
import { SettingsTabs } from "@/components/admin/settings/tabs";
import { getSettingsMap } from "@/lib/admin-data";
import { requireAdmin } from "@/lib/auth/admin";
import { env } from "@/lib/env";
import { getMailStatus } from "@/lib/mail/config";
import { getAlipayStatus } from "@/lib/payment/config";
import { isSettingsTab, type SettingsTabId } from "@/lib/settings-tabs";
import { getSiteConfig, SITE_SETTING_KEYS } from "@/lib/site-config";

export const metadata: Metadata = { title: "站点设置" };

type Notice = { text: string; tone: "ok" | "error" | "warn" };

export default async function AdminSettingsPage({ searchParams }: PageProps<"/admin/settings">) {
  await connection();
  const admin = await requireAdmin();
  const sp = await searchParams;

  const tab: SettingsTabId = isSettingsTab(sp.tab) ? sp.tab : "site";
  const saved = sp.saved === "1";
  const seoSaved = sp.seoSaved === "1";
  const password = sp.password === "1";
  const mailSaved = sp.mailSaved === "1";
  const promoSaved = sp.promoSaved === "1";
  const paySaved = sp.paySaved === "1";
  const mailTest = typeof sp.mailTest === "string" ? sp.mailTest : "";
  const payTest = typeof sp.payTest === "string" ? sp.payTest : "";
  const payTestMsg = typeof sp.payTestMsg === "string" ? sp.payTestMsg : "";
  const error = typeof sp.error === "string" ? sp.error : "";

  const [settings, mail, site, pay] = await Promise.all([
    getSettingsMap([
      "announcement",
      "supportQQ",
      "supportWechat",
      "supportEmail",
      "supportTelegram",
      "promo_min_withdraw_cents",
      "promo_commission_rate",
      "promo_invite_ttl_days",
      "promo_max_price_codes",
      ...SITE_SETTING_KEYS,
    ]),
    getMailStatus(),
    getSiteConfig(),
    getAlipayStatus(),
  ]);

  // 结果提示统一放在 tab 上方：保存后由 action 带着 ?tab= 回跳，落在对应分区也不会看不到提示
  const notices: Notice[] = [];
  if (saved) notices.push({ text: "站点设置已保存，前台已同步更新", tone: "ok" });
  if (seoSaved) notices.push({ text: "品牌与 SEO 设置已保存，前台已同步更新", tone: "ok" });
  if (password) notices.push({ text: "密码已更新，下次登录请使用新密码", tone: "ok" });
  if (mailSaved) notices.push({ text: "邮件服务配置已保存，新的配置立即生效", tone: "ok" });
  if (paySaved) notices.push({ text: "支付渠道配置已保存，新订单立即使用新配置（无需重启服务）", tone: "ok" });
  if (promoSaved) notices.push({ text: "推广设置已保存", tone: "ok" });
  if (mailTest === "sent") notices.push({ text: "测试邮件已发送成功，请检查收件箱（以及垃圾箱）", tone: "ok" });
  if (mailTest === "failed") notices.push({ text: "测试邮件发送失败，请检查服务器、端口与授权码，详细错误见「邮件」页", tone: "error" });
  if (mailTest === "skipped") notices.push({ text: "邮箱服务未启用或配置不完整，邮件仅记录未发送", tone: "warn" });
  if (payTest === "ok") notices.push({ text: "支付宝连通性正常：网关可访问，App ID 与应用私钥签名已通过校验", tone: "ok" });
  if (payTest === "failed") notices.push({ text: `支付宝连通性测试未通过：${payTestMsg || "请检查 App ID、私钥与网关地址"}`, tone: "error" });
  if (error) notices.push({ text: error, tone: "error" });

  const services = [
    {
      label: "支付渠道",
      value: pay.mode === "alipay" ? `支付宝当面付 · ${pay.sandbox ? "沙箱" : "正式"}` : "模拟支付",
      ok: pay.ready,
      hint: pay.mode === "alipay" ? (pay.ready ? "真实收款已开启" : `还缺：${pay.missing.join("、")}`) : "可在「支付」中切换到支付宝",
      icon: CreditCard,
    },
    {
      label: "邮件服务",
      value: mail.enabled ? `SMTP · ${mail.host}` : mail.passwordSet ? "已填写，但未启用" : "未配置（仅记录）",
      ok: mail.enabled,
      hint: mail.enabled ? `${mail.user} · 真实发信已开启` : "可在「邮件」中配置",
      icon: Mail,
    },
    {
      label: "数据库",
      value: "MySQL · 已连接",
      ok: true,
      hint: "全链路 UTC 存储，北京时间展示",
      icon: Database,
    },
    {
      label: "图片存储",
      value: env.uploadDir,
      ok: true,
      hint: "随项目 storage 目录一起备份",
      icon: UploadCloud,
    },
  ];

  return (
    <div className="space-y-4">
      <ServiceStatus items={services} />

      {notices.map((notice) => (
        <div
          key={notice.text}
          className={
            notice.tone === "ok"
              ? "rounded-xl border border-emerald-500/20 bg-emerald-500/[0.07] px-4 py-3 text-xs text-emerald-600 dark:text-emerald-400"
              : notice.tone === "warn"
                ? "rounded-xl border border-amber-500/20 bg-amber-500/[0.07] px-4 py-3 text-xs text-amber-600 dark:text-amber-400"
                : "rounded-xl border border-rose-500/20 bg-rose-500/[0.07] px-4 py-3 text-xs leading-relaxed text-rose-600 dark:text-rose-400"
          }
        >
          {notice.text}
        </div>
      ))}

      <SettingsTabs
        initial={tab}
        alerts={{ pay: pay.mode === "alipay" && !pay.ready, mail: !mail.enabled }}
        panels={{
          site: <SitePanel settings={settings} site={site} />,
          pay: <PayPanel pay={pay} />,
          mail: <MailPanel mail={mail} site={site} />,
          promo: <PromoPanel settings={settings} />,
          system: <SystemPanel username={admin.username} uploadDir={env.uploadDir} />,
        }}
      />
    </div>
  );
}
