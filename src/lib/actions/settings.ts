"use server";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth/admin";
import { encryptSecret, isValidKey, toPem } from "@/lib/crypto";
import { setFlash } from "@/lib/flash";
import { sendMail } from "@/lib/mail";
import { getMailConfig } from "@/lib/mail/config";
import { getAlipayConfig } from "@/lib/payment/config";
import { testAlipayCredentials } from "@/lib/payment/alipay-api";
import { getSiteConfig } from "@/lib/site-config";

const { settings, admins } = schema;

type SettingsTab = "site" | "pay" | "mail" | "promo" | "system";

/** 失败回跳：提示走一次性 cookie，URL 只保留分区，不带任何提示参数 */
async function fail(text: string, tab: SettingsTab = "site"): Promise<never> {
  await setFlash("error", text);
  redirect(`/admin/settings?tab=${tab}`);
}

/** 成功回跳 */
async function done(text: string, tab: SettingsTab = "site"): Promise<never> {
  await setFlash("ok", text);
  redirect(`/admin/settings?tab=${tab}`);
}

async function upsertSettings(values: Record<string, string>) {
  for (const [key, value] of Object.entries(values)) {
    await db.insert(settings).values({ key, value }).onDuplicateKeyUpdate({ set: { value } });
  }
}

export async function saveSettingsAction(fd: FormData) {
  await requireAdmin();
  const values: Record<string, string> = {
    announcement: String(fd.get("announcement") ?? "").trim().slice(0, 300),
    supportQQ: String(fd.get("supportQQ") ?? "").trim().slice(0, 120),
    supportWechat: String(fd.get("supportWechat") ?? "").trim().slice(0, 120),
    supportEmail: String(fd.get("supportEmail") ?? "").trim().slice(0, 191),
    supportTelegram: String(fd.get("supportTelegram") ?? "").trim().slice(0, 191),
    radarEnabled: fd.get("radarEnabled") === "1" ? "1" : "0",
  };
  if (values.supportEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.supportEmail)) {
    return await fail("客服邮箱格式不正确");
  }
  await upsertSettings(values);
  revalidatePath("/", "layout");
  revalidatePath("/admin/settings");
  return await done("站点设置已保存，前台已同步更新");
}

function isAssetUrl(value: string) {
  if (!value) return true;
  if (value.startsWith("/") && !value.startsWith("//")) return true;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

export async function saveSeoSettingsAction(fd: FormData) {
  await requireAdmin();
  const values: Record<string, string> = {
    siteName: String(fd.get("siteName") ?? "").trim().slice(0, 40),
    siteSlogan: String(fd.get("siteSlogan") ?? "").trim().slice(0, 60),
    siteTagline: String(fd.get("siteTagline") ?? "").trim().slice(0, 120),
    seoDescription: String(fd.get("seoDescription") ?? "").trim().slice(0, 200),
    seoKeywords: String(fd.get("seoKeywords") ?? "").trim().slice(0, 300),
    siteLogo: String(fd.get("siteLogo") ?? "").trim().slice(0, 512),
    siteIcon: String(fd.get("siteIcon") ?? "").trim().slice(0, 512),
    siteOgImage: String(fd.get("siteOgImage") ?? "").trim().slice(0, 512),
  };

  if (!values.siteName) return await fail("站点名称不能为空");
  if (!values.siteSlogan) return await fail("站点副标题不能为空");
  if (!isAssetUrl(values.siteLogo)) return await fail("Logo 地址格式不正确");
  if (!isAssetUrl(values.siteIcon)) return await fail("站点图标地址格式不正确");
  if (!isAssetUrl(values.siteOgImage)) return await fail("分享图地址格式不正确");

  await upsertSettings(values);
  revalidatePath("/", "layout");
  revalidatePath("/admin/settings");
  return await done("品牌与 SEO 设置已保存，前台已同步更新");
}

export async function changePasswordAction(fd: FormData) {
  const session = await requireAdmin();
  const current = String(fd.get("current") ?? "");
  const next = String(fd.get("next") ?? "");
  const confirm = String(fd.get("confirm") ?? "");

  if (!current || !next) return await fail("请填写当前密码和新密码", "system");
  if (next.length < 8) return await fail("新密码至少需要 8 位", "system");
  if (next !== confirm) return await fail("两次输入的新密码不一致", "system");

  const [admin] = await db.select().from(admins).where(eq(admins.id, Number(session.sub)));
  if (!admin) return await fail("管理员不存在，请重新登录", "system");
  const ok = await bcrypt.compare(current, admin.passwordHash);
  if (!ok) return await fail("当前密码不正确", "system");

  await db.update(admins).set({ passwordHash: await bcrypt.hash(next, 10) }).where(eq(admins.id, admin.id));
  return await done("密码已更新，下次登录请使用新密码", "system");
}


export async function saveMailSettingsAction(fd: FormData) {
  await requireAdmin();

  const host = String(fd.get("mailHost") ?? "").trim().slice(0, 191);
  const port = Number(fd.get("mailPort"));
  const secure = String(fd.get("mailSecure") ?? "1") === "1";
  const user = String(fd.get("mailUser") ?? "").trim().slice(0, 191);
  const pass = String(fd.get("mailPass") ?? "").trim();
  const rawFrom = String(fd.get("mailFrom") ?? "").trim().slice(0, 255);
  const enabled = fd.get("mailEnabled") === "1";
  const from = rawFrom || user;

  if (host && !/^[a-z0-9.-]+$/i.test(host)) return await fail("SMTP 服务器地址格式不正确", "mail");
  if (!Number.isInteger(port) || port < 1 || port > 65535) return await fail("SMTP 端口需在 1-65535 之间", "mail");
  if (user && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(user)) return await fail("发件邮箱格式不正确", "mail");
  if (from && !from.includes("@")) return await fail("发件人地址格式不正确", "mail");

  if (enabled) {
    if (!host || !user || !from) return await fail("启用真实发信前，请填写服务器、发件邮箱和发件人", "mail");
    const current = await getMailConfig();
    if (!pass && !current.passwordSet) return await fail("请填写 SMTP 授权码 / 密码", "mail");
  }

  const values: Record<string, string> = {
    mailHost: host,
    mailPort: String(port),
    mailSecure: secure ? "1" : "0",
    mailUser: user,
    mailFrom: from,
    mailEnabled: enabled ? "1" : "0",
  };
  // 密码留空表示保持原密码不变
  if (pass) values.mailPass = encryptSecret(pass);

  await upsertSettings(values);
  revalidatePath("/admin/settings");
  revalidatePath("/admin/emails");
  revalidatePath("/admin");
  return await done("邮件服务配置已保存，新的配置立即生效", "mail");
}

export async function sendTestMailAction(fd: FormData) {
  await requireAdmin();
  const to = String(fd.get("to") ?? "").trim().slice(0, 191);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return await fail("请填写正确的测试收件邮箱", "mail");

  const site = await getSiteConfig();
  const result = await sendMail({
    to,
    subject: `【${site.name}】SMTP 配置测试`,
    html: `<!doctype html><html><body style="margin:0;background:#f4f4f6;padding:32px 12px;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif">
      <div style="max-width:560px;margin:0 auto;background:#fff;border-radius:20px;padding:32px;border:1px solid #ececf0">
        <div style="font-size:20px;font-weight:600;color:#18181b">${site.name} · 邮件测试</div>
        <p style="color:#52525b;font-size:14px;line-height:1.8">这是一封来自${site.name}后台的 SMTP 测试邮件。</p>
        <p style="color:#52525b;font-size:14px;line-height:1.8">如果你收到了它，说明发件配置已经生效，订单交付邮件会正常发送。</p>
        <p style="color:#a1a1aa;font-size:12px;margin-top:24px">测试时间：${new Date().toLocaleString("zh-CN", { timeZone: "Asia/Shanghai" })}</p>
      </div></body></html>`,
  });

  revalidatePath("/admin/settings");
  revalidatePath("/admin/emails");
  if (result === "sent") return await done("测试邮件已发送成功，请检查收件箱（以及垃圾箱）", "mail");
  if (result === "failed") return await fail("测试邮件发送失败，请检查服务器、端口与授权码，详细错误见「邮件」页", "mail");
  await setFlash("warn", "邮箱服务未启用或配置不完整，邮件仅记录未发送");
  redirect("/admin/settings?tab=mail");
}

export async function savePromoSettingsAction(fd: FormData) {
  await requireAdmin();
  const minYuan = Number(fd.get("promoMinWithdraw"));
  const rate = Number(fd.get("promoCommissionRate"));
  const ttl = Number(fd.get("promoInviteTtlDays"));
  const maxCodes = Number(fd.get("promoMaxPriceCodes"));
  if (!Number.isFinite(minYuan) || minYuan < 0) return await fail("最低提现金额不正确", "promo");
  if (!Number.isFinite(rate) || rate < 0 || rate > 100) return await fail("佣金比例需在 0-100 之间", "promo");
  if (!Number.isFinite(ttl) || ttl < 1 || ttl > 365) return await fail("邀请码有效期需在 1-365 天之间", "promo");
  if (!Number.isFinite(maxCodes) || maxCodes < 1 || maxCodes > 50) return await fail("价位码数量需在 1-50 之间", "promo");
  await upsertSettings({
    promo_min_withdraw_cents: String(Math.round(minYuan * 100)),
    promo_commission_rate: String(Math.round(rate)),
    promo_invite_ttl_days: String(Math.round(ttl)),
    promo_max_price_codes: String(Math.round(maxCodes)),
  });
  revalidatePath("/admin/settings");
  revalidatePath("/admin/agents");
  revalidatePath("/promote");
  revalidatePath("/promote/pricing");
  return await done("推广设置已保存", "promo");
}

/**
 * 保存支付渠道配置。
 * 密钥留空表示保持原值不变（与邮件授权码一致）；填入新值则覆盖。
 */
export async function saveAlipaySettingsAction(fd: FormData) {
  await requireAdmin();

  const rawMode = String(fd.get("payMode") ?? "mock");
  const mode = rawMode === "alipay" ? "alipay" : "mock";
  const appId = String(fd.get("alipayAppId") ?? "").trim().slice(0, 64);
  const rawPrivateKey = String(fd.get("alipayPrivateKey") ?? "").trim();
  const rawPublicKey = String(fd.get("alipayPublicKey") ?? "").trim();
  const gateway = String(fd.get("alipayGateway") ?? "").trim().slice(0, 191);
  const notifyUrl = String(fd.get("alipayNotifyUrl") ?? "").trim().slice(0, 191);
  const clearPrivateKey = fd.get("clearAlipayPrivateKey") === "1";

  if (appId && !/^\d{10,24}$/.test(appId)) return await fail("App ID 通常是 16 位纯数字，请检查是否粘贴了多余字符", "pay");
  if (gateway && !/^https:\/\/[^\s]+$/i.test(gateway)) return await fail("支付宝网关必须是 https 地址", "pay");
  if (notifyUrl && !/^https:\/\/[^\s]+$/i.test(notifyUrl)) return await fail("回调地址必须是公网 HTTPS 地址，支付宝无法访问 http / localhost", "pay");

  const values: Record<string, string> = {
    payMode: mode,
    alipayAppId: appId,
    alipayGateway: gateway,
    alipayNotifyUrl: notifyUrl,
  };

  if (rawPrivateKey) {
    const pem = toPem(rawPrivateKey, "PRIVATE");
    if (!isValidKey(pem, "PRIVATE")) return await fail("应用私钥格式不正确，请粘贴支付宝密钥工具生成的完整私钥", "pay");
    values.alipayPrivateKey = encryptSecret(pem);
  } else if (clearPrivateKey) {
    values.alipayPrivateKey = "";
  }

  if (rawPublicKey) {
    const pem = toPem(rawPublicKey, "PUBLIC");
    if (!isValidKey(pem, "PUBLIC")) return await fail("支付宝公钥格式不正确，请确认粘贴的是「支付宝公钥」而不是应用公钥", "pay");
    values.alipayPublicKey = pem;
  } else if (fd.get("clearAlipayPublicKey") === "1") {
    values.alipayPublicKey = "";
  }

  // 切到真实收款前，必须密钥齐全，否则前台下单会直接失败
  if (mode === "alipay") {
    const current = await getAlipayConfig();
    const privateKey = rawPrivateKey ? values.alipayPrivateKey : clearPrivateKey ? "" : current.privateKey ? "set" : "";
    const publicKey = rawPublicKey ? values.alipayPublicKey : fd.get("clearAlipayPublicKey") === "1" ? "" : current.publicKey;
    if (!appId || !privateKey || !publicKey) return await fail("切换到支付宝收款前，请填写 App ID、应用私钥和支付宝公钥", "pay");
  }

  await upsertSettings(values);
  revalidatePath("/admin/settings");
  revalidatePath("/admin/orders");
  return await done("支付渠道配置已保存，新订单立即使用新配置（无需重启服务）", "pay");
}

/** 用 trade.query 查一个不存在的订单，验证 AppID / 私钥签名是否被支付宝接受 */
export async function testAlipayAction() {
  await requireAdmin();
  const config = await getAlipayConfig();
  const result = await testAlipayCredentials(config);
  if (result.ok) return await done("支付宝连通性正常：网关可访问，App ID 与应用私钥签名已通过校验", "pay");
  return await fail(`支付宝连通性测试未通过：${result.message}`, "pay");
}

