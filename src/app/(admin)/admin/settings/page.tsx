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
import { FlashBanner } from "@/components/flash-banner";
import { getSettingsMap } from "@/lib/admin-data";
import { requireAdmin } from "@/lib/auth/admin";
import { env } from "@/lib/env";
import { readFlash } from "@/lib/flash";
import { getMailStatus } from "@/lib/mail/config";
import { getAlipayStatus } from "@/lib/payment/config";
import { isSettingsTab, type SettingsTabId } from "@/lib/settings-tabs";
import { getSiteConfig, SITE_SETTING_KEYS } from "@/lib/site-config";

export const metadata: Metadata = { title: "站点设置" };

export default async function AdminSettingsPage({ searchParams }: PageProps<"/admin/settings">) {
  await connection();
  const admin = await requireAdmin();
  const sp = await searchParams;

  // URL 只用来记分区；所有提示走一次性 cookie（flash），不再拼在地址栏里
  const tab: SettingsTabId = isSettingsTab(sp.tab) ? sp.tab : "site";
  const flash = await readFlash();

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

  // 结果提示统一放在分区切换上方：保存后由 action 带着 ?tab= 回跳，落在对应分区也不会看不到提示
  const services = [
    {
      label: "支付渠道",
      value: pay.mode === "alipay" ? `支付宝网站支付 · ${pay.sandbox ? "沙箱" : "正式"}` : "模拟支付",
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

      <FlashBanner flash={flash} />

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
