import "server-only";

export const env = {
  siteUrl: (process.env.SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
  authSecret: process.env.AUTH_SECRET || "",
  paymentMode: (process.env.PAYMENT_MODE || "mock") as "mock" | "alipay",
  // 支付配置优先从后台「设置 → 支付渠道」读取；环境变量仅作为首次部署 / 兜底配置。
  alipay: {
    appId: process.env.ALIPAY_APP_ID || "",
    privateKey: process.env.ALIPAY_PRIVATE_KEY || "",
    publicKey: process.env.ALIPAY_PUBLIC_KEY || "",
    gateway: process.env.ALIPAY_GATEWAY || "",
  },
  orderExpireMinutes: Number(process.env.ORDER_EXPIRE_MINUTES || 15),
  uploadDir: process.env.UPLOAD_DIR || "./storage/uploads",
  // 邮件配置优先从后台读取；环境变量仅作为首次部署 / 兜底配置。
  smtp: {
    host: process.env.MAIL_HOST || process.env.SMTP_HOST || "",
    port: Number(process.env.MAIL_PORT || process.env.SMTP_PORT || 465),
    secure: (process.env.MAIL_SECURE || process.env.SMTP_SECURE || "true") === "true",
    user: process.env.MAIL_USER || process.env.SMTP_USER || "",
    pass: process.env.MAIL_PASSWORD || process.env.SMTP_PASS || "",
    from: process.env.MAIL_FROM || "",
  },
};
