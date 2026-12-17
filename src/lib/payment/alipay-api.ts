import "server-only";
import { createSign, createVerify } from "node:crypto";
import type { AlipayConfig } from "./config";

/**
 * 支付宝开放平台调用（RSA2 签名）。
 * 只依赖 Node 内置 crypto，不引入官方 SDK，部署时无需额外依赖。
 */

/** 支付宝要求 timestamp 为北京时间（GMT+8），不能直接用 toISOString() */
export function alipayTimestamp(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const pick = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${pick("year")}-${pick("month")}-${pick("day")} ${pick("hour")}:${pick("minute")}:${pick("second")}`;
}

/**
 * 待签名字符串（**请求签名用**）：剔除 sign 与空值，按 key 升序拼接。
 *
 * 关键：sign_type 必须参与请求签名。支付宝官方 Java SDK 的 getSignContent()
 * 只过滤空值、不剔除 sign_type，网关验签时也是带着 sign_type 一起算的。
 * 剔掉 sign_type 会稳定报 isv.invalid-signature（实测）。
 */
export function signContent(params: Record<string, string>) {
  return Object.keys(params)
    .filter((key) => key !== "sign" && params[key] !== "" && params[key] !== undefined)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
}

/**
 * 待验签字符串（**异步通知验签用**）：剔除 sign 和 sign_type 与空值。
 * 对应官方 SDK 的 rsaCheckV2 / getSignCheckContentV2。
 */
export function verifyContent(params: Record<string, string>) {
  return Object.keys(params)
    .filter((key) => key !== "sign" && key !== "sign_type" && params[key] !== "" && params[key] !== undefined)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
}

/** 用应用私钥给参数签名（原地写入 sign 字段） */
function signParams(config: AlipayConfig, params: Record<string, string>) {
  const signer = createSign("RSA-SHA256");
  signer.update(signContent(params), "utf8");
  params.sign = signer.sign(config.privateKey, "base64");
  return params;
}

type AlipayResponse = {
  code: string;
  msg: string;
  sub_code?: string;
  sub_msg?: string;
  [key: string]: unknown;
};

/** 调用一个支付宝接口，返回已拆包的业务响应节点 */
export async function alipayRequest(config: AlipayConfig, method: string, bizContent: Record<string, unknown>, options?: { notifyUrl?: string }) {
  if (!config.appId || !config.privateKey) throw new Error("支付宝 App ID 或应用私钥未配置");

  const params: Record<string, string> = {
    app_id: config.appId,
    method,
    format: "JSON",
    charset: "utf-8",
    sign_type: "RSA2",
    timestamp: alipayTimestamp(),
    version: "1.0",
    biz_content: JSON.stringify(bizContent),
  };
  if (options?.notifyUrl) params.notify_url = options.notifyUrl;
  signParams(config, params);

  const response = await fetch(config.gateway, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded;charset=utf-8" },
    body: new URLSearchParams(params),
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });
  const payload = (await response.json().catch(() => null)) as Record<string, unknown> | null;
  if (!payload) throw new Error(`支付宝接口返回异常（HTTP ${response.status}），请检查网关地址`);

  // 响应节点名：alipay.trade.query → alipay_trade_query_response
  const nodeKey = `${method.replace(/\./g, "_")}_response`;
  const result = payload[nodeKey] as AlipayResponse | undefined;
  if (!result) throw new Error("支付宝接口返回结构异常，请检查网关地址是否指向沙箱 / 正式环境");
  return result;
}

/**
 * 生成「跳转支付宝收银台」的签名地址（浏览器直接打开即可付款）。
 * 用于电脑网站支付（alipay.trade.page.pay）与手机网站支付（alipay.trade.wap.pay）：
 * 不预先下单，用户跳到支付宝页面时才创建交易；支付结果仍走同一套异步通知。
 */
export function alipayPageUrl(config: AlipayConfig, method: string, bizContent: Record<string, unknown>, options: { returnUrl: string; notifyUrl: string }) {
  if (!config.appId || !config.privateKey) throw new Error("支付宝 App ID 或应用私钥未配置");

  const params: Record<string, string> = {
    app_id: config.appId,
    method,
    format: "JSON",
    charset: "utf-8",
    sign_type: "RSA2",
    timestamp: alipayTimestamp(),
    version: "1.0",
    notify_url: options.notifyUrl,
    return_url: options.returnUrl,
    biz_content: JSON.stringify(bizContent),
  };
  signParams(config, params);
  return `${config.gateway}?${new URLSearchParams(params).toString()}`;
}

/** 是否为「签名 / AppID 不匹配」这类配置错误 */
export function isCredentialError(result: AlipayResponse) {
  return ["isv.invalid-signature", "isv.invalid-app-id", "isv.invalid-signature-type", "isv.missing-signature"].includes(result.sub_code ?? "");
}

/** 校验异步通知签名 */
export function verifyAlipayNotification(params: Record<string, string>, config: AlipayConfig) {
  if (!params.sign || !config.publicKey) return false;
  try {
    const verifier = createVerify("RSA-SHA256");
    verifier.update(verifyContent(params), "utf8");
    return verifier.verify(config.publicKey, params.sign, "base64");
  } catch {
    return false;
  }
}

/**
 * 连通性自检：用 trade.query 查一个不存在的订单号。
 * 不产生任何交易，但能验证「网关地址 + AppID + 应用私钥签名」是否被支付宝接受：
 *   - 返回 ACQ.TRADE_NOT_EXIST：签名通过、AppID 正确
 *   - 返回 isv.invalid-signature / invalid-app-id：密钥或 AppID 配错
 */
export async function testAlipayCredentials(config: AlipayConfig) {
  if (!config.appId) return { ok: false as const, message: "请先填写 App ID" };
  if (!config.privateKey) return { ok: false as const, message: "请先填写应用私钥" };

  let result: AlipayResponse;
  try {
    result = await alipayRequest(config, "alipay.trade.query", { out_trade_no: `SELFTEST${Date.now()}` });
  } catch (error) {
    return { ok: false as const, message: error instanceof Error ? error.message : "无法连接支付宝网关" };
  }

  if (result.code === "10000") return { ok: true as const, message: "网关连通，签名校验通过" };
  if (result.sub_code === "ACQ.TRADE_NOT_EXIST") {
    return { ok: true as const, message: "网关连通，签名校验通过（查询的测试订单不存在属正常）" };
  }
  // 签名已经过了，卡在应用状态 / 产品签约上，提示要说清楚下一步做什么
  if (result.sub_code === "isv.not-online-app") {
    return { ok: false as const, message: "签名校验已通过，但应用还没上线：请到支付宝开放平台「控制台 → 我的应用」把应用提交上线后再测" };
  }
  if (result.sub_code === "isv.insufficient-isv-permissions") {
    return { ok: false as const, message: "签名校验已通过，但应用没有该接口权限：请到开放平台为应用签约「电脑网站支付 / 手机网站支付」产品后再测" };
  }
  if (isCredentialError(result)) {
    return { ok: false as const, message: `密钥或 App ID 不匹配：${result.sub_code} ${result.sub_msg ?? ""}`.trim() };
  }
  return { ok: false as const, message: `支付宝返回：${result.sub_code ?? result.code} ${result.sub_msg ?? result.msg}`.trim() };
}
