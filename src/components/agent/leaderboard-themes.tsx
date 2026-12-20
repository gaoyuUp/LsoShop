import { Sun, TreePine, type LucideIcon } from "lucide-react";

export type LeaderboardThemeId = "porcelain" | "forest";

export type LeaderboardTheme = {
  id: LeaderboardThemeId;
  name: string;
  tagline: string;
  swatch: string;
  Icon: LucideIcon;
  /** 领奖台容器（边框 / 背景 / 文字基准色），白天 + dark: 黑夜两套 */
  container: string;
  nameText: string;
  value: string;
  /** 3D 柱子：正面（象牙陶瓷块）/ 顶面 / 右侧面 / 内芯（填住圆角缝隙，避免露黑）/ 数字 */
  block: string;
  blockCore: string;
  blockTop: string;
  blockSide: string;
  blockNumber: string;
  /** 头像外圈奖牌环（金 / 银 / 铜） */
  medal: [string, string, string];
};

export const LEADERBOARD_THEMES: LeaderboardTheme[] = [
  {
    id: "porcelain",
    name: "原版白瓷",
    tagline: "素白陶瓷领奖台",
    swatch: "linear-gradient(135deg,#fffdf8 0%,#f2ead8 55%,#d9c9a8 100%)",
    Icon: Sun,
    container:
      "border-[#e7e1d5] bg-[#f6f3ec] text-[#2b2721] dark:border-white/[0.08] dark:bg-[#16140f] dark:text-[#f4efe4]",
    nameText: "text-[#6f675a] dark:text-white/65",
    value: "text-[#2b2721] dark:text-white",
    block: "border border-white/85 bg-gradient-to-b from-[#fffdf8] via-[#f7f1e3] to-[#e8dcc4] shadow-[inset_0_3px_0_rgba(255,255,255,0.95),inset_3px_0_0_rgba(255,255,255,0.6),inset_0_-18px_26px_rgba(160,138,96,0.2),0_20px_28px_-16px_rgba(72,58,32,0.5)] dark:border-white/70 dark:shadow-[inset_0_3px_0_rgba(255,255,255,0.95),inset_3px_0_0_rgba(255,255,255,0.6),inset_0_-18px_26px_rgba(160,138,96,0.22),0_24px_36px_-14px_rgba(0,0,0,0.8)]",
    blockCore: "bg-[#f7f1e3]",
    blockTop: "bg-gradient-to-b from-[#fffefb] to-[#f0e8d6]",
    blockSide: "bg-gradient-to-b from-[#e3d7bd] via-[#cdbd9c] to-[#b5a37e]",
    blockNumber: "text-[#c8b384] dark:text-[#cdb888]",
    medal: ["from-[#f6e3b4] via-[#d9b25f] to-[#a97a2e]", "from-[#f1f2f4] via-[#c7cbd1] to-[#8c929c]", "from-[#f4d2b0] via-[#c98a58] to-[#8e5630]"],
  },
  {
    id: "forest",
    name: "林间风格",
    tagline: "雾林雪地里的领奖台",
    swatch: "linear-gradient(135deg,#eef5ec 0%,#c9dccb 55%,#3f6b52 100%)",
    Icon: TreePine,
    container:
      "border-[#cfdccd] bg-[#e7efe6] text-[#1e2c22] dark:border-white/[0.08] dark:bg-[#0b1712] dark:text-[#eef6ef]",
    nameText: "text-[#4d6656] dark:text-white/65",
    value: "text-[#1e2c22] dark:text-white",
    block: "border border-white/85 bg-gradient-to-b from-[#fdfcf7] via-[#f5f2e6] to-[#e6e0cd] shadow-[inset_0_3px_0_rgba(255,255,255,0.95),inset_3px_0_0_rgba(255,255,255,0.55),inset_0_-18px_26px_rgba(92,112,82,0.18),0_20px_28px_-16px_rgba(30,62,42,0.48)] dark:border-white/70 dark:shadow-[inset_0_3px_0_rgba(255,255,255,0.95),inset_3px_0_0_rgba(255,255,255,0.55),inset_0_-18px_26px_rgba(92,112,82,0.2),0_24px_36px_-14px_rgba(0,0,0,0.8)]",
    blockCore: "bg-[#f5f2e6]",
    blockTop: "bg-gradient-to-b from-[#fffefa] to-[#f1efdf]",
    blockSide: "bg-gradient-to-b from-[#dedbc6] via-[#c8c5ad] to-[#aeab93]",
    blockNumber: "text-[#b9b394] dark:text-[#c2bd9e]",
    medal: ["from-[#f6e3b4] via-[#d9b25f] to-[#a97a2e]", "from-[#f1f2f4] via-[#c7cbd1] to-[#8c929c]", "from-[#f4d2b0] via-[#c98a58] to-[#8e5630]"],
  },
];

export function getLeaderboardTheme(id: string): LeaderboardTheme {
  return LEADERBOARD_THEMES.find((t) => t.id === id) ?? LEADERBOARD_THEMES[0];
}

export function isLeaderboardThemeId(id: string): id is LeaderboardThemeId {
  return LEADERBOARD_THEMES.some((t) => t.id === id);
}

function Pine({ x, y, h, color, opacity = 1 }: { x: number; y: number; h: number; color: string; opacity?: number }) {
  const w = h * 0.42;
  const tiers = 4;
  return (
    <g opacity={opacity}>
      <rect x={x - w * 0.06} y={y - h * 0.18} width={w * 0.12} height={h * 0.18} fill="#4c3a2a" opacity={0.55} />
      {Array.from({ length: tiers }, (_, i) => {
        const ty = y - h * 0.14 - (h * 0.86 * i) / tiers;
        const tw = w * (1 - i * 0.2);
        const th = (h * 0.86) / tiers + h * 0.12;
        return <path key={i} d={`M${x} ${ty - th} L${x + tw / 2} ${ty} L${x - tw / 2} ${ty} Z`} fill={color} />;
      })}
    </g>
  );
}

/** 领奖台背景场景：按主题切换，且每个主题都有白天 / 黑夜两套（跟随站点深浅色） */
export function LeaderboardScene({ themeId }: { themeId: LeaderboardThemeId }) {
  if (themeId === "porcelain") {
    return (
      <>
        {/* 白天：白瓷 */}
        <div className="pointer-events-none absolute inset-0 dark:hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_62%_58%_at_50%_0%,#ffffff_0%,transparent_72%)]" />
          <div
            className="absolute inset-0 opacity-60"
            style={{
              backgroundImage:
                "linear-gradient(rgba(120,105,80,0.07) 1px, transparent 1px), linear-gradient(90deg, rgba(120,105,80,0.07) 1px, transparent 1px)",
              backgroundSize: "32px 32px",
              maskImage: "radial-gradient(78% 88% at 50% 42%, #000 10%, transparent 85%)",
              WebkitMaskImage: "radial-gradient(78% 88% at 50% 42%, #000 10%, transparent 85%)",
            }}
          />
          <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#e9e2d4]/80 via-[#efe9dc]/40 to-transparent" />
          <div className="lb-float absolute left-[16%] top-[22%] size-1.5 rounded-full bg-[#d9c9a8]/70" />
          <div className="lb-float absolute right-[18%] top-[30%] size-1 rounded-full bg-[#d9c9a8]/60 [animation-delay:1.4s]" />
          <div className="lb-float absolute left-[30%] top-[12%] size-1 rounded-full bg-[#d9c9a8]/50 [animation-delay:2.2s]" />
        </div>
        {/* 黑夜：暖调暗场，象牙白瓷被月光打亮 */}
        <div className="pointer-events-none absolute inset-0 hidden dark:block">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_62%_58%_at_50%_0%,rgba(255,236,196,0.16)_0%,transparent_70%)]" />
          <div
            className="absolute inset-0 opacity-60"
            style={{
              backgroundImage:
                "linear-gradient(rgba(255,236,196,0.055) 1px, transparent 1px), linear-gradient(90deg, rgba(255,236,196,0.055) 1px, transparent 1px)",
              backgroundSize: "32px 32px",
              maskImage: "radial-gradient(78% 88% at 50% 42%, #000 10%, transparent 85%)",
              WebkitMaskImage: "radial-gradient(78% 88% at 50% 42%, #000 10%, transparent 85%)",
            }}
          />
          <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/55 via-black/20 to-transparent" />
          <div className="lb-float absolute left-[16%] top-[22%] size-1.5 rounded-full bg-[#e8d3a4]/60 shadow-[0_0_10px_2px_rgba(232,211,164,0.35)]" />
          <div className="lb-float absolute right-[18%] top-[30%] size-1 rounded-full bg-[#e8d3a4]/50 shadow-[0_0_8px_2px_rgba(232,211,164,0.3)] [animation-delay:1.4s]" />
          <div className="lb-float absolute left-[30%] top-[12%] size-1 rounded-full bg-[#e8d3a4]/40 [animation-delay:2.2s]" />
        </div>
      </>
    );
  }

  // forest
  return (
    <>
      {/* 白天：雾林雪地 */}
      <div className="pointer-events-none absolute inset-0 dark:hidden">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_55%_at_50%_0%,#ffffff_0%,transparent_70%)]" />
        <svg className="absolute inset-0 size-full" viewBox="0 0 800 380" preserveAspectRatio="xMidYMax slice" aria-hidden>
          <defs>
            <linearGradient id="lb-forest-fog-day" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#eef5ec" stopOpacity="0" />
              <stop offset="62%" stopColor="#eef5ec" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#f7fbf5" stopOpacity="0.92" />
            </linearGradient>
            <linearGradient id="lb-forest-ground-day" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f6faf5" />
              <stop offset="100%" stopColor="#e6efe4" />
            </linearGradient>
          </defs>
          <g>
            <Pine x={30} y={360} h={240} color="#2f5a44" opacity={0.85} />
            <Pine x={92} y={360} h={300} color="#3a6a50" opacity={0.9} />
            <Pine x={158} y={360} h={210} color="#4c7d60" opacity={0.8} />
            <Pine x={214} y={360} h={150} color="#5f9072" opacity={0.7} />
            <Pine x={770} y={360} h={250} color="#2f5a44" opacity={0.85} />
            <Pine x={706} y={360} h={310} color="#3a6a50" opacity={0.9} />
            <Pine x={642} y={360} h={215} color="#4c7d60" opacity={0.8} />
            <Pine x={586} y={360} h={150} color="#5f9072" opacity={0.7} />
          </g>
          <path d="M0 344 Q200 326 400 340 T800 342 L800 380 L0 380 Z" fill="url(#lb-forest-ground-day)" />
          <rect x="0" y="0" width="800" height="380" fill="url(#lb-forest-fog-day)" />
        </svg>
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#dfe9dc]/70 to-transparent" />
      </div>
      {/* 黑夜：夜林 + 月光 + 萤火 */}
      <div className="pointer-events-none absolute inset-0 hidden dark:block">
        <div className="absolute inset-0 bg-gradient-to-b from-[#07140f] via-[#0a1c15] to-[#0c241a]" />
        <div className="absolute left-[66%] top-[8%] size-24 rounded-full bg-[radial-gradient(circle,rgba(220,240,255,0.22)_0%,rgba(180,220,255,0)_70%)]" />
        <svg className="absolute inset-0 size-full" viewBox="0 0 800 380" preserveAspectRatio="xMidYMax slice" aria-hidden>
          <defs>
            <linearGradient id="lb-forest-fog-night" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#07140f" stopOpacity="0" />
              <stop offset="62%" stopColor="#0d2a1e" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#123524" stopOpacity="0.85" />
            </linearGradient>
            <linearGradient id="lb-forest-ground-night" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#143726" />
              <stop offset="100%" stopColor="#0b1f16" />
            </linearGradient>
          </defs>
          <g>
            <Pine x={30} y={360} h={240} color="#0f2f22" opacity={0.95} />
            <Pine x={92} y={360} h={300} color="#143a2a" opacity={0.95} />
            <Pine x={158} y={360} h={210} color="#1a4632" opacity={0.9} />
            <Pine x={214} y={360} h={150} color="#215440" opacity={0.85} />
            <Pine x={770} y={360} h={250} color="#0f2f22" opacity={0.95} />
            <Pine x={706} y={360} h={310} color="#143a2a" opacity={0.95} />
            <Pine x={642} y={360} h={215} color="#1a4632" opacity={0.9} />
            <Pine x={586} y={360} h={150} color="#215440" opacity={0.85} />
          </g>
          <path d="M0 344 Q200 326 400 340 T800 342 L800 380 L0 380 Z" fill="url(#lb-forest-ground-night)" />
          <rect x="0" y="0" width="800" height="380" fill="url(#lb-forest-fog-night)" />
        </svg>
        <div className="lb-float absolute left-[22%] top-[38%] size-1 rounded-full bg-[#d9f99d]/80 shadow-[0_0_10px_2px_rgba(217,249,157,0.45)]" />
        <div className="lb-float absolute left-[34%] top-[56%] size-1 rounded-full bg-[#d9f99d]/70 shadow-[0_0_8px_2px_rgba(217,249,157,0.4)] [animation-delay:1.2s]" />
        <div className="lb-float absolute right-[26%] top-[46%] size-1 rounded-full bg-[#d9f99d]/80 shadow-[0_0_10px_2px_rgba(217,249,157,0.45)] [animation-delay:2.4s]" />
        <div className="lb-float absolute right-[38%] top-[64%] size-1 rounded-full bg-[#d9f99d]/60 shadow-[0_0_8px_2px_rgba(217,249,157,0.35)] [animation-delay:3.2s]" />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#08130e]/85 to-transparent" />
      </div>
    </>
  );
}
