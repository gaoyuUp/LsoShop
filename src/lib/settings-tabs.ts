/**
 * 设置页分区元信息。
 * 单独放在非 client 模块里：页面（服务端）要用它校验 ?tab= 参数，
 * client 组件要用它渲染 tab 栏，两边共享同一份定义。
 */
export type SettingsTabId = "site" | "pay" | "mail" | "promo" | "system";

export const SETTINGS_TABS: { id: SettingsTabId; label: string; caption: string }[] = [
  { id: "site", label: "站点", caption: "品牌、SEO、公告与客服" },
  { id: "pay", label: "支付", caption: "支付宝参数与连通性" },
  { id: "mail", label: "邮件", caption: "SMTP 与发信测试" },
  { id: "promo", label: "推广", caption: "佣金与提现规则" },
  { id: "system", label: "系统", caption: "账号安全与部署备份" },
];

export function isSettingsTab(value: unknown): value is SettingsTabId {
  return typeof value === "string" && SETTINGS_TABS.some((t) => t.id === value);
}
