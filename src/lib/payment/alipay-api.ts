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

/** 待签名字符串：剔除 sign / sign_type 与空值，按 key 升序拼接 */
export function canonicalize(params: Record<string, string>) {
  return Object.keys(params)
    .filter((key) => key !== "sign" && key !== "sign_type" && params[key] !== "" && params[key] !== undefined)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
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

  const signer = createSign("RSA-SHA256");
  signer.update(canonicalize(params), "utf8");
  params.sign = signer.sign(config.privateKey, "base64");

  const response = await fetch(config.gateway, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded;charset=utf-8" },
    body: new URLSearchParams(params),
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });
  const payload = (await response.json().catch(() => null)) as Record<string, unknown> | null;
  if (!payload) throw new Error(`支付宝接口返回异常（HTTP ${response.status}），请检查网关地址`);

  // 响应节点名：alipay.trade.precreate → alipay_trade_precreate_response
  const nodeKey = `${method.replace(/\./g, "_")}_response`;
  const result = payload[nodeKey] as AlipayResponse | undefined;
  if (!result) throw new Error("支付宝接口返回结构异常，请检查网关地址是否指向沙箱 / 正式环境");
  return result;
}

/** 是否为「签名 / AppID 不匹配」这类配置错误 */
export function isCredentialError(result: AlipayResponse) {
  return ["isv.invalid-signature", "isv.invalid-app-id", "isv.invalid-signature-type", "isv.missing-signature", "isv.insufficient-isv-permissions"].includes(result.sub_code ?? "");
}

/** 校验异步通知签名 */
export function verifyAlipayNotification(params: Record<string, string>, config: AlipayConfig) {
  if (!params.sign || !config.publicKey) return false;
  try {
    const verifier = createVerify("RSA-SHA256");
    verifier.update(canonicalize(params), "utf8");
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
  if (isCredentialError(result)) {
    return { ok: false as const, message: `密钥或 App ID 不匹配：${result.sub_code} ${result.sub_msg ?? ""}`.trim() };
  }
  return { ok: false as const, message: `支付宝返回：${result.sub_code ?? result.code} ${result.sub_msg ?? result.msg}`.trim() };
}
