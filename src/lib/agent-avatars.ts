/** 代理默认头像预设：纯 SVG 几何花纹 + 马卡龙配色，不支持自定义上传 */

export type AgentAvatarPattern =
  | "rosette"
  | "star"
  | "clover"
  | "cloud"
  | "burst"
  | "orbit"
  | "wave"
  | "snow"
  | "leaf"
  | "hex"
  | "pinwheel"
  | "daisy";

export type AgentAvatarPreset = {
  id: string;
  bg: string;
  ink: string;
  pattern: AgentAvatarPattern;
};

const PALETTES: Array<[string, string]> = [
  ["#fde7f1", "#b03a6b"],
  ["#e6f4e8", "#2f7a4f"],
  ["#e8eefc", "#3456a8"],
  ["#fdf1dd", "#a8721f"],
  ["#e3f5f2", "#1f7d74"],
  ["#efe8fd", "#6a46b8"],
  ["#fde9e5", "#b34a3a"],
  ["#f1f3dd", "#6f7a2e"],
  ["#e3f3fb", "#2378a8"],
  ["#fdeee4", "#b4602f"],
  ["#e9e9fb", "#4747a8"],
  ["#e4f6ee", "#227a5c"],
];

const PATTERNS: AgentAvatarPattern[] = ["rosette", "star", "clover", "cloud", "burst", "orbit", "wave", "snow", "leaf", "hex", "pinwheel", "daisy"];

/** 24 个预设：12 种花纹 × 2 套配色 */
export const AGENT_AVATAR_PRESETS: AgentAvatarPreset[] = PATTERNS.flatMap((pattern, pi) =>
  [0, 1].map((k) => {
    const [bg, ink] = PALETTES[(pi + k * 6) % PALETTES.length];
    return { id: `a${String(pi * 2 + k + 1).padStart(2, "0")}`, bg, ink, pattern };
  }),
);

export const AGENT_AVATAR_PRESET_IDS = AGENT_AVATAR_PRESETS.map((p) => p.id);

export function isValidAgentAvatarId(id: string) {
  return AGENT_AVATAR_PRESETS.some((p) => p.id === id);
}

export function getAgentAvatarPreset(id: string) {
  return AGENT_AVATAR_PRESETS.find((p) => p.id === id) ?? null;
}

function hashString(value: string) {
  let h = 2166136261;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** 未选头像时按种子（代理 id / 推广码）稳定分配一个预设，保证每个人默认也有好看的头像 */
export function presetFromSeed(seed: string) {
  return AGENT_AVATAR_PRESETS[hashString(seed || "agent") % AGENT_AVATAR_PRESETS.length];
}

const ANON_ADJECTIVES = ["隐身的", "路过的", "夜行的", "安静的", "好奇的", "迷路的", "打盹的", "巡山的", "追风的", "发呆的"];
const ANON_ANIMALS = ["熊猫", "海豚", "狐狸", "猫头鹰", "水獭", "考拉", "白鲸", "小鹿", "企鹅", "松鼠"];

/** 匿名展示名：按种子稳定生成「隐身的熊猫」这类昵称，避免把邮箱前缀暴露在排行榜 */
export function anonymousAlias(seed: string | number) {
  const h = hashString(String(seed));
  return `${ANON_ADJECTIVES[h % ANON_ADJECTIVES.length]}${ANON_ANIMALS[Math.floor(h / 10) % ANON_ANIMALS.length]}`;
}

/** 昵称校验：留空 = 匿名；填写时 2-12 字，不能带联系方式 */
export function validateAgentNickname(raw: string): { ok: true; value: string } | { ok: false; error: string } {
  const value = String(raw ?? "").trim().replace(/\s+/g, " ");
  if (!value) return { ok: true, value: "" };
  const chars = [...value].length;
  if (chars < 2) return { ok: false, error: "名字至少 2 个字，留空即匿名" };
  if (chars > 12) return { ok: false, error: "名字最多 12 个字" };
  if (/https?:\/\/|www\.|\.(com|cn|net|io)\b/i.test(value)) return { ok: false, error: "名字里不能带链接或联系方式" };
  if (/@|微信|wechat|weixin|vx|v信|qq|telegram|飞机|电话|手机/i.test(value)) return { ok: false, error: "名字里不能带联系方式" };
  if (/\d{5,}/.test(value)) return { ok: false, error: "名字里不能带联系方式" };
  return { ok: true, value };
}
