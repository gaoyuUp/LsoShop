import "server-only";
import { env } from "@/lib/env";
import { alipayRequest, isCredentialError } from "./alipay-api";
import { getAlipayConfig } from "./config";

/**
 * 支付渠道抽象。
 * mock：模拟支付，页面展示二维码 + 「模拟支付成功」按钮
 * alipay：当面付（alipay.trade.precreate）预下单拿 qr_code，异步通知走 /api/payment/alipay/notify
 *
 * 配置来源见 ./config.ts：后台「设置 → 支付渠道」优先，环境变量兜底，
 * 因此线上切换渠道 / 换密钥不需要改代码重启。
 */
type PaymentSession = {
  /** 二维码内容（支付宝返回的 qr_code 链接） */
  qrContent: string;
  /** 是否为模拟支付 */
  mock: boolean;
};

type CreatePaymentInput = { orderNo: string; subject: string; totalCents: number };

interface PaymentProvider {
  createPayment(input: CreatePaymentInput): Promise<PaymentSession>;
}

const mockProvider: PaymentProvider = {
  async createPayment({ orderNo }) {
    return { qrContent: `${env.siteUrl}/order/${orderNo}?mockpay=1`, mock: true };
  },
};

/**
 * 预下单结果缓存：订单页会每 8 秒轮询一次，避免每次轮询都请求支付宝。
 * 同一订单并发请求用 in-flight 合并，只发一次。
 */
const CACHE_LIMIT = 500;
const paymentCache = new Map<string, { expiresAt: number; session: PaymentSession }>();
const paymentInFlight = new Map<string, Promise<PaymentSession>>();

function pruneCache() {
  if (paymentCache.size <= CACHE_LIMIT) return;
  const now = Date.now();
  for (const [key, item] of paymentCache) {
    if (item.expiresAt <= now) paymentCache.delete(key);
  }
  // 仍然超量时按插入顺序丢弃最早的
  for (const key of paymentCache.keys()) {
    if (paymentCache.size <= CACHE_LIMIT) break;
    paymentCache.delete(key);
  }
}

const alipayProvider: PaymentProvider = {
  async createPayment(input) {
    const cached = paymentCache.get(input.orderNo);
    if (cached && cached.expiresAt > Date.now()) return cached.session;

    let pending = paymentInFlight.get(input.orderNo);
    if (!pending) {
      pending = createAlipayPayment(input);
      paymentInFlight.set(input.orderNo, pending);
    }
    try {
      const session = await pending;
      paymentCache.set(input.orderNo, { session, expiresAt: Date.now() + env.orderExpireMinutes * 60_000 });
      pruneCache();
      return session;
    } finally {
      if (paymentInFlight.get(input.orderNo) === pending) paymentInFlight.delete(input.orderNo);
    }
  },
};

async function createAlipayPayment({ orderNo, subject, totalCents }: CreatePaymentInput): Promise<PaymentSession> {
  const config = await getAlipayConfig();
  if (!config.appId || !config.privateKey) throw new Error("支付宝 App ID 或应用私钥未配置，请在后台「设置 → 支付渠道」中填写");

  const result = await alipayRequest(
    config,
    "alipay.trade.precreate",
    {
      out_trade_no: orderNo,
      total_amount: (totalCents / 100).toFixed(2),
      subject: subject.slice(0, 128),
      timeout_express: `${env.orderExpireMinutes}m`,
    },
    { notifyUrl: config.notifyUrl },
  );

  if (result.code !== "10000" || typeof result.qr_code !== "string") {
    const detail = [result.sub_code, result.sub_msg || result.msg].filter(Boolean).join(" ");
    if (isCredentialError(result)) {
      throw new Error(`支付宝密钥配置有误，请到后台「设置 → 支付渠道」重新填写：${detail}`);
    }
    if (result.sub_code === "isv.not-online-app") {
      throw new Error("支付宝应用还没上线：请到开放平台把应用提交上线后再收款");
    }
    throw new Error(`支付宝下单失败${detail ? `：${detail}` : "，请检查后台支付配置"}`);
  }
  return { qrContent: result.qr_code, mock: false };
}

/** 当前生效的支付渠道 */
export async function getPaymentProvider(): Promise<PaymentProvider> {
  const config = await getAlipayConfig();
  return config.mode === "alipay" ? alipayProvider : mockProvider;
}

/** 是否为模拟支付（决定是否展示「模拟支付成功」按钮、是否允许 mock-pay 接口） */
export async function isMockPayment() {
  const config = await getAlipayConfig();
  return config.mode !== "alipay";
}

