import type { CSSProperties } from "react";

/**
 * 代理店铺背景主题（DARK HORIZON 系列 10 套）。
 * 每个主题只有四个基调色：底色 / 亮部 / 主强调 / 深强调，
 * 其余设计令牌由 globals.css 的 .dark[data-shop-theme] 统一派生。
 */
export type ShopThemeId =
  | "wonder-horizon"
  | "keynote-solar"
  | "velvet-eclipse"
  | "aurora-slate"
  | "opera-rose"
  | "kyoto-dusk"
  | "glacier-violet"
  | "copper-mirage"
  | "emerald-nocturne"
  | "titanium-mist";

export type ShopTheme = {
  id: ShopThemeId;
  /** 中文名，选择器上展示 */
  name: string;
  /** 系列里的英文名 */
  en: string;
  /** 一句话描述 */
  caption: string;
  colors: { base: string; light: string; mid: string; deep: string };
};

export const SHOP_THEMES: readonly ShopTheme[] = [
  {
    id: "wonder-horizon",
    name: "幻暮紫霞",
    en: "Wonder Horizon",
    caption: "暮紫渐染的丝绒夜空",
    colors: { base: "#0D0614", light: "#D7B7A6", mid: "#C64A9E", deep: "#4F6A7E" },
  },
  {
    id: "keynote-solar",
    name: "晨曦金曜",
    en: "Keynote Solar",
    caption: "深夜黑曜石透出一线液态晨光",
    colors: { base: "#08080B", light: "#F4D5A6", mid: "#D6652E", deep: "#212D52" },
  },
  {
    id: "velvet-eclipse",
    name: "丝绒绯月",
    en: "Velvet Eclipse",
    caption: "古铜香槟与烟熏红宝石",
    colors: { base: "#0A070A", light: "#CFA06A", mid: "#9A2E4B", deep: "#3E254D" },
  },
  {
    id: "aurora-slate",
    name: "极光石板",
    en: "Aurora Slate",
    caption: "极夜深蓝下升起的冷冽青绿",
    colors: { base: "#060B10", light: "#BBE9F4", mid: "#2B8B84", deep: "#243D78" },
  },
  {
    id: "opera-rose",
    name: "玫瑰歌剧",
    en: "Opera Rose",
    caption: "珍珠粉与哑光玫瑰覆于丝绒黑",
    colors: { base: "#0D080B", light: "#F0D5D4", mid: "#B55B72", deep: "#493148" },
  },
  {
    id: "kyoto-dusk",
    name: "京都暮色",
    en: "Kyoto Dusk",
    caption: "暖灯与青瓷暮霭",
    colors: { base: "#0A0D0E", light: "#E8D5B8", mid: "#5B8A85", deep: "#273852" },
  },
  {
    id: "glacier-violet",
    name: "冰川紫罗兰",
    en: "Glacier Violet",
    caption: "霜银穿过烟熏鸢尾",
    colors: { base: "#080912", light: "#DDE4F4", mid: "#7C6EB8", deep: "#2A436E" },
  },
  {
    id: "copper-mirage",
    name: "铜镜暖阳",
    en: "Copper Mirage",
    caption: "暖砂晕成磨光紫铜",
    colors: { base: "#0B0807", light: "#EDD4BA", mid: "#B5633A", deep: "#472B24" },
  },
  {
    id: "emerald-nocturne",
    name: "翡翠夜曲",
    en: "Emerald Nocturne",
    caption: "月光露水悬于深松与孔雀蓝",
    colors: { base: "#060D0C", light: "#D4EAE0", mid: "#2E7D6B", deep: "#18364A" },
  },
  {
    id: "titanium-mist",
    name: "钛雾灰",
    en: "Titanium Mist",
    caption: "液态铂金浮于纯黑曜石",
    colors: { base: "#07080A", light: "#E6E4DF", mid: "#8E8B86", deep: "#3A4654" },
  },
];

const BY_ID = new Map<string, ShopTheme>(SHOP_THEMES.map((t) => [t.id, t]));

/** 主题 id → 主题；空值或未知值都返回 null（按「跟随平台默认」处理） */
export function getShopTheme(value: string | null | undefined): ShopTheme | null {
  if (!value) return null;
  return BY_ID.get(value) ?? null;
}

/** 四个基调色落成 CSS 变量，挂在带 [data-shop-theme] 的容器上 */
export function shopThemeVars(theme: ShopTheme | null): CSSProperties | undefined {
  if (!theme) return undefined;
  return {
    "--ab-base": theme.colors.base,
    "--ab-light": theme.colors.light,
    "--ab-mid": theme.colors.mid,
    "--ab-deep": theme.colors.deep,
  } as CSSProperties;
}

/* ---------------- 店铺商品排列方式 ---------------- */

export type ShopLayoutId = "horizontal" | "vertical";

export const SHOP_LAYOUTS: readonly { id: ShopLayoutId; name: string; caption: string }[] = [
  { id: "horizontal", name: "横排卡片", caption: "一行 3 个 · 图左文右，信息更紧凑" },
  { id: "vertical", name: "竖排卡片", caption: "一行 4 个 · 上图下文，商品图更突出" },
];

/** 排列值归一：未知或空值回退默认「横排卡片」 */
export function getShopLayout(value: string | null | undefined): ShopLayoutId {
  return value === "vertical" ? "vertical" : "horizontal";
}
