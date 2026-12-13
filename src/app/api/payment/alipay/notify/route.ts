import { markOrderPaidFromAlipay } from "@/lib/orders";
import { verifyAlipayNotification } from "@/lib/payment/alipay-api";
import { getAlipayConfig } from "@/lib/payment/config";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * 支付宝异步通知。
 * 配置来自后台「设置 → 支付渠道」（env 兜底），换密钥不需要改代码重启。
 * 处理顺序：验签 → 校验 trade_status → 校验金额 → 幂等标记已支付。
 * 必须返回纯文本 success，否则支付宝会持续重试。
 */
function reply(body: "success" | "failure", status = 200) {
  return new Response(body, { status, headers: { "content-type": "text/plain; charset=utf-8" } });
}

export async function POST(request: Request) {
  const form = await request.formData().catch(() => null);
  if (!form) return reply("failure", 400);

  const params: Record<string, string> = {};
  for (const [key, value] of form.entries()) {
    if (typeof value === "string") params[key] = value;
  }

  const config = await getAlipayConfig();
  if (!config.appId || !config.publicKey) {
    console.error("[alipay notify] 支付宝配置不完整（缺少 App ID 或公钥），无法验签");
    return reply("failure", 503);
  }
  if (params.app_id !== config.appId) {
    console.error("[alipay notify] app_id 与当前配置不一致", { received: params.app_id });
    return reply("failure", 400);
  }
  if (!verifyAlipayNotification(params, config)) {
    console.error("[alipay notify] 验签失败", { outTradeNo: params.out_trade_no });
    return reply("failure", 400);
  }
  // 只有成功状态才发货；其余状态（WAIT_BUYER_PAY / TRADE_CLOSED）确认收到即可
  if (params.trade_status !== "TRADE_SUCCESS" && params.trade_status !== "TRADE_FINISHED") {
    return reply("success");
  }

  try {
    await markOrderPaidFromAlipay(params.out_trade_no ?? "", params.total_amount ?? "", params.trade_no ?? "");
    return reply("success");
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    // 订单不存在通常是对着别的环境（沙箱 / 测试）发的通知，重试也没意义，直接确认避免无限重推
    if (message.includes("订单不存在")) {
      console.warn("[alipay notify] 收到未知订单的通知，已忽略", { outTradeNo: params.out_trade_no });
      return reply("success");
    }
    console.error("[alipay notify] 支付确认失败", error);
    return reply("failure", 500);
  }
}
