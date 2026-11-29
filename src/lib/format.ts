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

export const ORDER_STATUS: Record<string, { label: string; tone: "amber" | "sky" | "emerald" | "zinc" | "rose" }> = {
  pending: { label: "待支付", tone: "amber" },
  paid: { label: "待发货", tone: "sky" },
  delivered: { label: "已发货", tone: "emerald" },
  closed: { label: "已关闭", tone: "zinc" },
  refunded: { label: "已退款", tone: "rose" },
};
