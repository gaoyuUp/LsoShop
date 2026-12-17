import "server-only";
import { env } from "@/lib/env";
import { alipayPageUrl } from "./alipay-api";
import { getAlipayConfig } from "./config";

/**
 * 支付渠道抽象。
 * mock：模拟支付，页面展示占位二维码 + 「模拟支付成功」按钮
 * alipay：电脑网站支付 / 手机网站支付，跳转支付宝收银台付款
 * 异步通知都走 /api/payment/alipay/notify，验签与自动发货逻辑共用。
 *
 * 配置来源见 ./config.ts：后台「设置 → 支付渠道」优先，环境变量兜底，
 * 因此线上换密钥 / 切沙箱正式不需要改代码重启。
 */
type PaymentSession = {
  /** 二维码内容（仅模拟支付占位链接）；跳转支付宝时为空串 */
  qrContent: string;
  /** 是否为模拟支付 */
  mock: boolean;
  /** 跳转支付宝收银台：电脑网站支付地址 */
  redirectUrl?: string;
  /** 跳转支付宝收银台：手机网站支付地址 */
  wapUrl?: string;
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

/** 跳转支付宝收银台（电脑网站支付 / 手机网站支付）：只生成签名地址，不预先下单 */
const alipayProvider: PaymentProvider = {
  async createPayment(input) {
    const config = await getAlipayConfig();
    if (!config.appId || !config.privateKey) throw new Error("支付宝 App ID 或应用私钥未配置，请在后台「设置 → 支付渠道」中填写");

    const common = {
      out_trade_no: input.orderNo,
      total_amount: (input.totalCents / 100).toFixed(2),
      subject: input.subject.slice(0, 128),
      timeout_express: `${env.orderExpireMinutes}m`,
    };
    // 付完跳回订单页；订单页从本地读取查询口令，无需拼在地址里
    const returnUrl = `${env.siteUrl}/order/${input.orderNo}`;
    const options = { returnUrl, notifyUrl: config.notifyUrl };
    const redirectUrl = alipayPageUrl(config, "alipay.trade.page.pay", { ...common, product_code: "FAST_INSTANT_TRADE_PAY" }, options);
    const wapUrl = alipayPageUrl(config, "alipay.trade.wap.pay", { ...common, product_code: "QUICK_WAP_WAY", quit_url: returnUrl }, options);
    return { qrContent: "", mock: false, redirectUrl, wapUrl };
  },
};

/** 当前生效的支付渠道 */
export async function getPaymentProvider(): Promise<PaymentProvider> {
  const config = await getAlipayConfig();
  return config.mode === "alipay" ? alipayProvider : mockProvider;
}

/** 是否为模拟支付（决定是否展示「模拟支付成功」按钮、是否允许 mock-pay 接口） */
export async function isMockPayment() {
  const config = await getAlipayConfig();
  return config.mode === "mock";
}
