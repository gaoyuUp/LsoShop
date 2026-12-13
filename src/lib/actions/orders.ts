"use server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/auth/admin";
import { setFlash } from "@/lib/flash";
import {
  closeOrder,
  manualDeliver,
  markOrderPaid,
  OrderError,
  sendDeliveryEmail,
} from "@/lib/orders";

const { orders } = schema;

/** 提示走一次性 cookie，URL 保持干净 */
async function done(path: string, text: string): Promise<never> {
  await setFlash("ok", text);
  redirect(path);
}
async function fail(path: string, text: string): Promise<never> {
  await setFlash("error", text);
  redirect(path);
}
async function orderById(id: number) {
  const [order] = await db.select().from(orders).where(eq(orders.id, id));
  return order ?? null;
}
function refreshAdmin(id?: number) {
  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  if (id) revalidatePath(`/admin/orders/${id}`);
  revalidatePath("/admin/emails");
}

export async function confirmPaymentAction(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id"));
  const order = id ? await orderById(id) : null;
  if (!order) return await fail("/admin/orders", "订单不存在");
  if (order.status !== "pending" && order.status !== "closed") {
    return await fail(`/admin/orders/${id}`, "当前订单不需要确认支付");
  }
  let err = "";
  try {
    await markOrderPaid(order.orderNo, `ADMIN${Date.now()}`);
  } catch (e) {
    err = e instanceof OrderError ? e.message : "确认支付失败";
  }
  if (err) return await fail(`/admin/orders/${id}`, err);
  refreshAdmin(id);
  return await done(`/admin/orders/${id}`, "已确认收款，系统已按规则自动发货");
}

export async function deliverOrderAction(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id"));
  const content = String(fd.get("content") ?? "").trim();
  const notify = fd.get("notify") === "1";
  const order = id ? await orderById(id) : null;
  if (!order) return await fail("/admin/orders", "订单不存在");
  if (!content) return await fail(`/admin/orders/${id}`, "交付内容不能为空");
  let err = "";
  try {
    await manualDeliver(id, content, notify);
  } catch (e) {
    err = e instanceof OrderError ? e.message : "发货失败";
  }
  if (err) return await fail(`/admin/orders/${id}`, err);
  refreshAdmin(id);
  return await done(`/admin/orders/${id}`, "交付内容已保存，发货通知已处理");
}

export async function resendDeliveryMailAction(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id"));
  const order = id ? await orderById(id) : null;
  if (!order) return await fail("/admin/orders", "订单不存在");
  if (!order.email) return await fail(`/admin/orders/${id}`, "订单没有收件邮箱，无法发送邮件");
  if (!order.deliveryContent) return await fail(`/admin/orders/${id}`, "订单还没有交付内容");

  let status = "";
  try {
    status = (await sendDeliveryEmail(id)) ?? "";
  } catch {
    status = "failed";
  }
  refreshAdmin(id);
  if (status === "sent") return await done(`/admin/orders/${id}`, "邮件已重新发送成功");
  if (status === "skipped") {
    await setFlash("warn", "邮箱服务未启用，本次邮件已记录但未真正发送");
    redirect(`/admin/orders/${id}`);
  }
  return await fail(`/admin/orders/${id}`, "邮件发送失败，请检查 SMTP 配置后重试");
}

export async function closeOrderAction(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id"));
  const order = id ? await orderById(id) : null;
  if (!order) return await fail("/admin/orders", "订单不存在");
  let err = "";
  try {
    await closeOrder(id);
  } catch (e) {
    err = e instanceof OrderError ? e.message : "操作失败";
  }
  if (err) return await fail(`/admin/orders/${id}`, err);
  refreshAdmin(id);
  return await done(`/admin/orders/${id}`, order.status === "pending" ? "订单已关闭，锁定库存已释放" : "订单已退款，锁定库存已释放");
}

export async function saveOrderRemarkAction(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id"));
  const remark = String(fd.get("remark") ?? "").trim().slice(0, 500);
  if (!id) return;
  await db.update(orders).set({ adminRemark: remark }).where(eq(orders.id, id));
  refreshAdmin(id);
  return await done(`/admin/orders/${id}`, "管理备注已保存");
}
