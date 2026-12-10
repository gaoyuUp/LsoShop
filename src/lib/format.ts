export function formatPrice(cents: number) {
  return (cents / 100).toFixed(2);
}

export function formatDateTime(d: Date | string | null | undefined) {
  if (!d) return "-";
  const date = typeof d === "string" ? new Date(d) : d;
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(date);
}

/** 精确到分钟（列表里不用显示秒）：2026/12/03 15:47 */
export function formatDateTimeMinute(d: Date | string | null | undefined) {
  if (!d) return "-";
  const date = typeof d === "string" ? new Date(d) : d;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}/${get("month")}/${get("day")} ${get("hour")}:${get("minute")}`;
}

/** 相对时间：刚刚 / 12 分钟前 / 3 小时前 / 2 天前，超过 30 天回落到日期 */
export function formatRelativeTime(d: Date | string | null | undefined) {
  if (!d) return "-";
  const time = (typeof d === "string" ? new Date(d) : d).getTime();
  const diff = Date.now() - time;
  if (diff < 60_000) return "刚刚";
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 60) return `${minutes} 分钟前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} 小时前`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} 天前`;
  return new Intl.DateTimeFormat("zh-CN", { timeZone: "Asia/Shanghai", month: "2-digit", day: "2-digit" }).format(
    new Date(time),
  );
}

/** 转成 <input type="datetime-local"> 用的北京时间字符串：2026-12-03T15:47 */
export function formatDateTimeInput(d: Date | string | null | undefined) {
  if (!d) return "";
  const date = typeof d === "string" ? new Date(d) : d;
  if (Number.isNaN(date.getTime())) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

export const ORDER_STATUS: Record<string, { label: string; tone: "amber" | "sky" | "emerald" | "zinc" | "rose" }> = {
  pending: { label: "待支付", tone: "amber" },
  paid: { label: "待发货", tone: "sky" },
  delivered: { label: "已发货", tone: "emerald" },
  closed: { label: "已关闭", tone: "zinc" },
  refunded: { label: "已退款", tone: "rose" },
};
