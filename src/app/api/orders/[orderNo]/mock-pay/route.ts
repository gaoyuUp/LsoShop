import { json } from "@/lib/http";
import { lookupOrder, markOrderPaid, OrderError } from "@/lib/orders";
import { isMockPayment } from "@/lib/payment";

/** 模拟支付（仅支付渠道为「模拟支付」时可用，配置见后台「设置 → 支付渠道」） */
export async function POST(req: Request, ctx: RouteContext<"/api/orders/[orderNo]/mock-pay">) {
  if (!(await isMockPayment())) return json({ error: "模拟支付未开启" }, 403);
  const { orderNo } = await ctx.params;
  const body = (await req.json().catch(() => ({}))) as { credential?: string };
  const credential = String(body.credential ?? "");
  const order = await lookupOrder(orderNo, credential);
  if (!order) return json({ error: "订单不存在" }, 404);
  if (order.status !== "pending") return json(order);
  try {
    await markOrderPaid(order.orderNo, `MOCK${Date.now()}`);
  } catch (e) {
    return json({ error: e instanceof OrderError ? e.message : "支付处理失败" }, 400);
  }
  return json(await lookupOrder(orderNo, credential));
}
