import { createCipheriv, createDecipheriv, createHash, createPrivateKey, createPublicKey, randomBytes } from "node:crypto";

/**
 * 敏感配置加密（SMTP 授权码等）。
 * 使用 AUTH_SECRET 派生 256 位密钥，AES-256-GCM 认证加密。
 * 注意：更换 AUTH_SECRET 后，后台已保存的邮箱密码需要重新填写。
 */
function key() {
  return createHash("sha256").update(process.env.AUTH_SECRET || "lso-local-dev-secret").digest();
}

export function encryptSecret(plain: string) {
  if (!plain) return "";
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString("base64url")}:${tag.toString("base64url")}:${enc.toString("base64url")}`;
}

export function decryptSecret(payload: string): string {
  if (!payload) return "";
  if (!payload.startsWith("v1:")) return payload; // 兼容历史明文配置
  try {
    const [, ivB64, tagB64, dataB64] = payload.split(":");
    const decipher = createDecipheriv("aes-256-gcm", key(), Buffer.from(ivB64, "base64url"));
    decipher.setAuthTag(Buffer.from(tagB64, "base64url"));
    return Buffer.concat([decipher.update(Buffer.from(dataB64, "base64url")), decipher.final()]).toString("utf8");
  } catch {
    return "";
  }
}

/**
 * 把单行 base64 或带字面量 \n 的密钥统一成 PEM。
 * 支付宝密钥工具导出的私钥常是单行，直接喂给 crypto 会报错。
 */
export function toPem(value: string, keyType: "PRIVATE" | "PUBLIC") {
  const normalized = (value || "").replace(/\\n/g, "\n").trim();
  if (!normalized) return "";
  if (normalized.includes("-----BEGIN ")) return normalized;
  const label = keyType === "PRIVATE" ? "PRIVATE KEY" : "PUBLIC KEY";
  const lines = normalized.replace(/\s+/g, "").match(/.{1,64}/g) ?? [];
  return `-----BEGIN ${label}-----\n${lines.join("\n")}\n-----END ${label}-----`;
}

/** 判断一段 PEM 是否能被 Node 正常解析（保存配置前做格式校验） */
export function isValidKey(pem: string, keyType: "PRIVATE" | "PUBLIC") {
  if (!pem.includes("-----BEGIN ")) return false;
  try {
    return Boolean(keyType === "PRIVATE" ? createPrivateKey(pem) : createPublicKey(pem));
  } catch {
    return false;
  }
}
