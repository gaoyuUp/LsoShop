"use server";
import { revalidatePath } from "next/cache";
import { flashRedirect } from "@/lib/flash";
import { requireAdmin } from "@/lib/auth/admin";
import { db, schema } from "@/db";
import {
  AffiliateError,
  createInvite,
  deleteAffiliateAccount,
  deleteInvite,
  disableInvite,
  getPromoSettings,
  processWithdrawal,
  toggleAffiliateStatus,
} from "@/lib/affiliate";



export async function createInviteAction(fd: FormData) {
  await requireAdmin();
  const remark = String(fd.get("remark") ?? "").trim().slice(0, 200);
  const settings = await getPromoSettings();
  await createInvite(remark, settings.inviteTtlDays);
  revalidatePath("/admin/agents");
  return await flashRedirect("/admin/agents", "ok", "邀请码已创建");
}

export async function disableInviteAction(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id"));
  if (Number.isFinite(id) && id > 0) await disableInvite(id);
  revalidatePath("/admin/agents");
  return await flashRedirect("/admin/agents", "ok", "邀请码已停用");
}

export async function clearTestCodesAction() {
  await requireAdmin();
  await db.delete(schema.affiliateEmailCodes);
  revalidatePath("/admin/dev/codes");
  return await flashRedirect("/admin/dev/codes", "ok", "测试验证码已清空");
}

export async function deleteInviteAction(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id"));
  try {
    if (Number.isFinite(id) && id > 0) await deleteInvite(id);
  } catch (e) {
    if (e instanceof AffiliateError) return await flashRedirect("/admin/agents", "error", e.message);
    throw e;
  }
  revalidatePath("/admin/agents");
  return await flashRedirect("/admin/agents", "ok", "邀请码已删除");
}

export async function deleteAffiliateAction(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id"));
  try {
    if (!Number.isFinite(id) || id <= 0) throw new AffiliateError("代理参数不正确");
    await deleteAffiliateAccount(id);
  } catch (e) {
    if (e instanceof AffiliateError) return await flashRedirect("/admin/agents", "error", e.message);
    throw e;
  }
  revalidatePath("/admin/agents");
  return await flashRedirect("/admin/agents", "ok", "代理已删除");
}

export async function toggleAffiliateAction(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id"));
  const status = String(fd.get("status") ?? "") === "active" ? "active" : "disabled";
  const fromList = fd.get("fromList") === "1";
  if (Number.isFinite(id) && id > 0) await toggleAffiliateStatus(id, status);
  revalidatePath("/admin/agents");
  if (Number.isFinite(id) && id > 0) revalidatePath(`/admin/agents/${id}`);
  return await flashRedirect(fromList ? "/admin/agents" : `/admin/agents${id ? `/${id}` : ""}`, "ok", "代理状态已更新");
}

export async function processWithdrawalAction(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id"));
  const action = String(fd.get("action") ?? "");
  const note = String(fd.get("note") ?? "").trim().slice(0, 300);
  if (!Number.isFinite(id) || id <= 0 || (action !== "paid" && action !== "rejected")) {
    return await flashRedirect("/admin/withdrawals", "error", "参数不正确");
  }
  try {
    await processWithdrawal(id, action, note);
  } catch (e) {
    if (e instanceof AffiliateError) return await flashRedirect("/admin/withdrawals", "error", e.message);
    throw e;
  }
  revalidatePath("/admin/withdrawals");
  revalidatePath("/admin/agents");
  revalidatePath("/promote/withdrawals");
  return await flashRedirect("/admin/withdrawals", "ok", action === "paid" ? "已标记为已打款" : "已驳回该提现申请");
}
