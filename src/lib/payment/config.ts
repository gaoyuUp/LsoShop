import "server-only";
import { inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { decryptSecret, toPem } from "@/lib/crypto";
import { env } from "@/lib/env";

/**
 * 支付渠道配置。
 * 后台「设置 → 支付渠道」保存的配置优先，环境变量作为首次部署兜底。
 * 应用私钥在数据库中加密保存，公钥为公开信息按明文存储。
 */

/** 支付宝正式网关 */
export const ALIPAY_GATEWAY_PROD = "https://openapi.alipay.com/gateway.do";
/** 支付宝沙箱网关 */
export const ALIPAY_GATEWAY_SANDBOX = "https://openapi-sandbox.dl.alipaydev.com/gateway.do";

const PAYMENT_SETTING_KEYS = [
  "payMode",
  "alipayAppId",
  "alipayPrivateKey",
  "alipayPublicKey",
  "alipayGateway",
  "alipayNotifyUrl",
] as const;

/** mock：模拟支付；alipay：跳转支付宝收银台（电脑网站支付 / 手机网站支付） */
export type PayMode = "mock" | "alipay";

export type AlipayConfig = {
  mode: PayMode;
  appId: string;
  /** 已归一化为 PEM 的应用私钥，未配置时为空串 */
  privateKey: string;
  /** 已归一化为 PEM 的支付宝公钥，未配置时为空串 */
  publicKey: string;
  gateway: string;
  notifyUrl: string;
  /** 后台是否自定义过回调地址（为空表示用 SITE_URL 派生） */
  notifyUrlCustom: boolean;
  /** 是否指向沙箱网关 */
  sandbox: boolean;
  /** 配置来源：后台 / 环境变量 / 都没有 */
  source: "admin" | "env" | "none";
};

function isSandboxGateway(gateway: string) {
  return /sandbox|alipaydev|alipaydev\.com|openapi-sandbox/i.test(gateway);
}

/** 读取当前生效的支付配置（含密钥，仅限服务端） */
export async function getAlipayConfig(): Promise<AlipayConfig> {
  const rows = await db.select().from(schema.settings).where(inArray(schema.settings.key, [...PAYMENT_SETTING_KEYS]));
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value])) as Record<string, string | undefined>;

  const storedMode = map.payMode === "alipay" || map.payMode === "mock" ? map.payMode : "";
  const mode = (storedMode || env.paymentMode) as PayMode;

  const appId = (map.alipayAppId || env.alipay.appId || "").trim();
  const storedPrivateKey = map.alipayPrivateKey ? decryptSecret(map.alipayPrivateKey) : "";
  const privateKey = toPem(storedPrivateKey || env.alipay.privateKey || "", "PRIVATE");
  const publicKey = toPem(map.alipayPublicKey || env.alipay.publicKey || "", "PUBLIC");
  const gateway = (map.alipayGateway || env.alipay.gateway || "").trim() || ALIPAY_GATEWAY_PROD;
  const notifyUrl = (map.alipayNotifyUrl || "").trim() || `${env.siteUrl}/api/payment/alipay/notify`;

  return {
    mode,
    appId,
    privateKey,
    publicKey,
    gateway,
    notifyUrl,
    notifyUrlCustom: Boolean(map.alipayNotifyUrl?.trim()),
    sandbox: isSandboxGateway(gateway),
    source: map.alipayAppId ? "admin" : env.alipay.appId ? "env" : "none",
  };
}

/** 缺哪一项就不能真实收款 */
function missingFields(config: AlipayConfig) {
  const missing: string[] = [];
  if (!config.appId) missing.push("App ID");
  if (!config.privateKey) missing.push("应用私钥");
  if (!config.publicKey) missing.push("支付宝公钥");
  return missing;
}

/** 后台展示用状态：不包含任何密钥内容 */
export async function getAlipayStatus() {
  const config = await getAlipayConfig();
  const missing = missingFields(config);
  return {
    mode: config.mode,
    appId: config.appId,
    gateway: config.gateway,
    notifyUrl: config.notifyUrl,
    /** 是否在后台自定义过回调地址；false 表示当前用的是 SITE_URL 派生的默认值 */
    notifyUrlCustom: Boolean(config.notifyUrlCustom),
    sandbox: config.sandbox,
    source: config.source,
    privateKeySet: Boolean(config.privateKey),
    publicKeySet: Boolean(config.publicKey),
    /** 密钥齐全且已切到支付宝模式，才算能真实收款 */
    ready: config.mode === "alipay" && missing.length === 0,
    missing,
    /** 回调地址是否为公网 HTTPS（支付宝要求） */
    notifyReachable: /^https:\/\//i.test(config.notifyUrl) && !/localhost|127\.0\.0\.1/i.test(config.notifyUrl),
  };
}
