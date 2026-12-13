/**
 * 一次性提示的共享定义。
 * 单独放非 server-only 模块：Server Action 侧（lib/flash）和渲染侧（FlashBanner）都要用。
 */
export const FLASH_COOKIE = "lso_flash";

export type FlashTone = "ok" | "warn" | "error";
export type Flash = { tone: FlashTone; text: string };
