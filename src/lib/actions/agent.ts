"use server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { flashRedirect } from "@/lib/flash";
import { db, schema } from "@/db";
import {
  AffiliateError,
  cancelWithdrawal,
  createPriceCode,
  createWithdrawal,
  deletePriceCode,
  getAgentPriceCode,
  saveAgentPricing,
  togglePriceCode,
  updateBindingRemark,
} from "@/lib/affiliate";
import { requireAffiliate } from "@/lib/auth/affiliate-server";
import { getShopTheme } from "@/lib/shop-themes";
import { isValidAgentAvatarId, validateAgentNickname } from "@/lib/agent-avatars";

const { affiliates } = schema;

function text(fd: FormData, key: string, max = 200) {
  return String(fd.get(key) ?? "").trim().slice(0, max);
}

function yuanToCents(value: string) {
  const amount = Number(value.replace(/[^\d.]/g, ""));
  return Number.isFinite(amount) ? Math.round(amount * 100) : 0;
}



export async function saveAgentPricingAction(fd: FormData) {
  const agent = await requireAffiliate();
  const rawPriceCodeId = Number(fd.get("priceCodeId") ?? 0);
  const priceCodeId = Number.isFinite(rawPriceCodeId) && rawPriceCodeId > 0 ? rawPriceCodeId : null;

  if (priceCodeId) {
    const code = await getAgentPriceCode(agent.id, priceCodeId);
    if (!code) return await flashRedirect("/promote/pricing", "error", "价位码不存在");
  }

  const entries: { variantId: number; priceCents: number }[] = [];
  for (const [key, value] of fd.entries()) {
    if (!key.startsWith("price_")) continue;
    const variantId = Number(key.slice(6));
    if (!Number.isFinite(variantId) || typeof value !== "string" || !value.trim()) continue;
    entries.push({ variantId, priceCents: yuanToCents(value) });
  }

  try {
    await saveAgentPricing(agent.id, priceCodeId, entries);
  } catch (e) {
    if (e instanceof AffiliateError) return await flashRedirect(`/promote/pricing${priceCodeId ? `?pc=${priceCodeId}` : "?pc=0"}`, "error", e.message);
    throw e;
  }

  revalidatePath("/promote/pricing");
  revalidatePath("/promote", "layout");
  revalidatePath("/", "layout");
  revalidatePath(`/r/${agent.code}`);
  revalidatePath("/");
  return await flashRedirect(`/promote/pricing?pc=${priceCodeId ?? 0}`, "ok", "价位码已保存");
}

export async function saveAgentThemeAction(fd: FormData) {
  const agent = await requireAffiliate();
  const raw = String(fd.get("theme") ?? "").trim();
  const theme = raw ? getShopTheme(raw) : null;
  if (raw && !theme) return await flashRedirect("/promote/theme", "error", "没有这个主题，请重新选择");

  await db
    .update(affiliates)
    .set({ shopTheme: theme?.id ?? "" })
    .where(eq(affiliates.id, agent.id));

  revalidatePath("/promote/theme");
  revalidatePath(`/r/${agent.code}`, "layout");
  return await flashRedirect("/promote/theme", "ok", theme ? `店铺风格已切换为「${theme.name}」` : "已恢复平台默认风格");
}

export async function saveAgentContactAction(fd: FormData) {
  const agent = await requireAffiliate();
  await db
    .update(affiliates)
    .set({
      nickname: text(fd, "nickname", 60),
      wechat: text(fd, "wechat", 120),
      wechatQr: text(fd, "wechatQr", 500),
      qq: text(fd, "qq", 120),
      telegram: text(fd, "telegram", 191),
    })
    .where(eq(affiliates.id, agent.id));
  revalidatePath("/promote/contact");
  revalidatePath("/promote", "layout");
  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath(`/r/${agent.code}`);
  return await flashRedirect("/promote/contact", "ok", "联系方式已保存，概览第一步已自动完成");
}

/**
 * 排行榜里改代理展示名 + 默认头像（与联系方式页的「代理展示名」是同一字段）。
 * 昵称留空 + 头像传空 = 恢复匿名；头像只接受预设 id，不支持自定义上传。
 */
export async function updateAgentProfileAction(input: {
  nickname: string;
  avatar: string;
}): Promise<{ ok: true; nickname: string; avatar: string } | { ok: false; error: string }> {
  const agent = await requireAffiliate();
  const checked = validateAgentNickname(String(input?.nickname ?? ""));
  if (!checked.ok) return { ok: false, error: checked.error };
  const avatar = String(input?.avatar ?? "").trim();
  if (avatar && !isValidAgentAvatarId(avatar)) return { ok: false, error: "头像不在可选范围内，请重新选择" };
  await db.update(affiliates).set({ nickname: checked.value, avatar }).where(eq(affiliates.id, agent.id));
  revalidatePath("/promote/leaderboard");
  revalidatePath("/promote/contact");
  revalidatePath("/promote", "layout");
  revalidatePath("/", "layout");
  revalidatePath("/");
  revalidatePath(`/r/${agent.code}`);
  return { ok: true, nickname: checked.value, avatar };
}

/** 推广中心导航位置：left（左侧栏）/ top（顶部横向，内容居中） */
export async function savePromoteNavAction(fd: FormData) {
  const agent = await requireAffiliate();
  const nav = String(fd.get("nav") ?? "") === "top" ? "top" : "left";
  await db.update(affiliates).set({ promoteNav: nav }).where(eq(affiliates.id, agent.id));
  revalidatePath("/promote", "layout");
  return await flashRedirect("/promote/layout", "ok", nav === "top" ? "已切换为顶部导航，内容居中展示" : "已切换为左侧导航");
}

export async function createPriceCodeAction(fd: FormData) {
  const agent = await requireAffiliate();
  const name = text(fd, "name", 60);
  const copyCurrent = fd.get("copyCurrent") === "1";
  let id = 0;
  try {
    id = await createPriceCode(agent.id, name, copyCurrent);
  } catch (e) {
    if (e instanceof AffiliateError) return await flashRedirect("/promote/pricing", "error", e.message);
    throw e;
  }
  revalidatePath("/promote/pricing");
  revalidatePath("/", "layout");
  return await flashRedirect(`/promote/pricing?pc=${id}`, "ok", "价位码已创建");
}

export async function deletePriceCodeAction(fd: FormData) {
  const agent = await requireAffiliate();
  const id = Number(fd.get("id"));
  try {
    if (Number.isFinite(id) && id > 0) await deletePriceCode(agent.id, id);
  } catch (e) {
    if (e instanceof AffiliateError) return await flashRedirect("/promote/pricing", "error", e.message);
    throw e;
  }
  revalidatePath("/promote/pricing");
  revalidatePath("/", "layout");
  revalidatePath(`/r/${agent.code}`);
  return await flashRedirect("/promote/pricing", "ok", "价位码已删除");
}

export async function togglePriceCodeAction(fd: FormData) {
  const agent = await requireAffiliate();
  const id = Number(fd.get("id"));
  const active = String(fd.get("active") ?? "") === "1";
  if (Number.isFinite(id) && id > 0) {
    await togglePriceCode(agent.id, id, active);
  }
  revalidatePath("/promote/pricing");
  revalidatePath("/promote", "layout");
  revalidatePath("/", "layout");
  revalidatePath(`/r/${agent.code}`);
  redirect("/promote/pricing");
}

export async function updateCustomerRemarkAction(fd: FormData) {
  const agent = await requireAffiliate();
  const id = Number(fd.get("id"));
  if (Number.isFinite(id) && id > 0) {
    await updateBindingRemark(agent.id, id, text(fd, "remark", 200));
  }
  revalidatePath("/promote/customers");
  return await flashRedirect("/promote/customers", "ok", "客户备注已保存");
}

export async function requestWithdrawalAction(fd: FormData) {
  const agent = await requireAffiliate();
  try {
    await createWithdrawal(agent.id, {
      amountCents: yuanToCents(String(fd.get("amount") ?? "")),
      alipayAccount: text(fd, "alipayAccount", 191),
      payeeName: text(fd, "payeeName", 60),
    });
  } catch (e) {
    if (e instanceof AffiliateError) return await flashRedirect("/promote/withdrawals", "error", e.message);
    throw e;
  }
  revalidatePath("/promote/withdrawals");
  revalidatePath("/promote");
  return await flashRedirect("/promote/withdrawals", "ok", "提现申请已提交，等待审核");
}

export async function cancelWithdrawalAction(fd: FormData) {
  const agent = await requireAffiliate();
  const id = Number(fd.get("id"));
  try {
    if (Number.isFinite(id) && id > 0) await cancelWithdrawal(agent.id, id);
  } catch (e) {
    if (e instanceof AffiliateError) return await flashRedirect("/promote/withdrawals", "error", e.message);
    throw e;
  }
  revalidatePath("/promote/withdrawals");
  revalidatePath("/promote");
  return await flashRedirect("/promote/withdrawals", "ok", "提现申请已取消");
}
