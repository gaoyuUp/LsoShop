import type { ReactNode } from "react";
import { getAgentAvatarPreset, presetFromSeed, type AgentAvatarPattern } from "@/lib/agent-avatars";
import { cn } from "@/lib/utils";

const CENTER = 32;

function polygonPoints(sides: number, radius: number, rotationDeg = -90) {
  return Array.from({ length: sides }, (_, i) => {
    const a = ((rotationDeg + (360 / sides) * i) * Math.PI) / 180;
    return `${(CENTER + Math.cos(a) * radius).toFixed(2)},${(CENTER + Math.sin(a) * radius).toFixed(2)}`;
  }).join(" ");
}

function starPoints(spikes: number, outer: number, inner: number, rotationDeg = -90) {
  return Array.from({ length: spikes * 2 }, (_, i) => {
    const a = ((rotationDeg + (180 / spikes) * i) * Math.PI) / 180;
    const r = i % 2 === 0 ? outer : inner;
    return `${(CENTER + Math.cos(a) * r).toFixed(2)},${(CENTER + Math.sin(a) * r).toFixed(2)}`;
  }).join(" ");
}

function rotate(deg: number, children: ReactNode, key?: number) {
  return (
    <g key={key} transform={`rotate(${deg} ${CENTER} ${CENTER})`}>
      {children}
    </g>
  );
}

function patternArt(pattern: AgentAvatarPattern): ReactNode {
  switch (pattern) {
    case "rosette":
      return (
        <>
          {Array.from({ length: 8 }, (_, i) => rotate(i * 45, <ellipse cx={CENTER} cy={19} rx={6.4} ry={12.5} />, i))}
          <circle cx={CENTER} cy={CENTER} r={3} />
        </>
      );
    case "star":
      return (
        <>
          <polygon points={starPoints(5, 25, 11)} />
          <polygon points={starPoints(5, 12, 5.5, -54)} />
          <circle cx={CENTER} cy={CENTER} r={2.4} />
        </>
      );
    case "clover":
      return (
        <>
          <circle cx={CENTER} cy={22} r={10} />
          <circle cx={42} cy={CENTER} r={10} />
          <circle cx={CENTER} cy={42} r={10} />
          <circle cx={22} cy={CENTER} r={10} />
          <circle cx={CENTER} cy={CENTER} r={3} />
        </>
      );
    case "cloud":
      return (
        <>
          <path d="M18 43h28a9 9 0 0 0 1-18 12 12 0 0 0-23-3 10 10 0 0 0-6 21z" />
          <path d="M24 43c0 3 2 5 5 5M38 43c0 3 2 5 5 5" />
        </>
      );
    case "burst":
      return (
        <>
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i * 30 * Math.PI) / 180;
            const r1 = 13;
            const r2 = i % 2 === 0 ? 25 : 20;
            return (
              <line
                key={i}
                x1={(CENTER + Math.cos(a) * r1).toFixed(2)}
                y1={(CENTER + Math.sin(a) * r1).toFixed(2)}
                x2={(CENTER + Math.cos(a) * r2).toFixed(2)}
                y2={(CENTER + Math.sin(a) * r2).toFixed(2)}
              />
            );
          })}
          <circle cx={CENTER} cy={CENTER} r={6.5} />
        </>
      );
    case "orbit":
      return (
        <>
          {rotate(0, <ellipse cx={CENTER} cy={CENTER} rx={24} ry={9.5} />)}
          {rotate(60, <ellipse cx={CENTER} cy={CENTER} rx={24} ry={9.5} />)}
          {rotate(120, <ellipse cx={CENTER} cy={CENTER} rx={24} ry={9.5} />)}
          <circle cx={CENTER} cy={CENTER} r={3.2} />
        </>
      );
    case "wave":
      return (
        <>
          <path d="M12 40c6-11 14-11 20 0s14 11 20 0" />
          <path d="M12 30c6-11 14-11 20 0s14 11 20 0" />
          <path d="M12 20c6-11 14-11 20 0s14 11 20 0" />
          <circle cx={CENTER} cy={CENTER} r={2.4} />
        </>
      );
    case "snow":
      return (
        <>
          {Array.from({ length: 6 }, (_, i) => (
            <g key={i} transform={`rotate(${i * 60} ${CENTER} ${CENTER})`}>
              <line x1={CENTER} y1={CENTER - 24} x2={CENTER} y2={CENTER + 24} />
              <path d={`M${CENTER} ${CENTER - 17}l-5-4M${CENTER} ${CENTER - 17}l5-4M${CENTER} ${CENTER + 17}l-5 4M${CENTER} ${CENTER + 17}l5 4`} />
            </g>
          ))}
          <circle cx={CENTER} cy={CENTER} r={3.2} />
        </>
      );
    case "leaf":
      return (
        <>
          {Array.from({ length: 4 }, (_, i) =>
            rotate(
              i * 90,
              <path d="M32 33C23 23 23 12 32 8c9 4 9 15 0 25z" />,
              i,
            ),
          )}
          <circle cx={CENTER} cy={CENTER} r={3} />
        </>
      );
    case "hex":
      return (
        <>
          <polygon points={polygonPoints(6, 25)} />
          <polygon points={polygonPoints(6, 16)} />
          <polygon points={polygonPoints(6, 7.5)} />
        </>
      );
    case "pinwheel":
      return (
        <>
          {Array.from({ length: 6 }, (_, i) =>
            rotate(
              i * 60,
              <path d="M32 32c4-12 14-16 19-11 0 8-8 14-19 11z" />,
              i,
            ),
          )}
          <circle cx={CENTER} cy={CENTER} r={3} />
        </>
      );
    case "daisy":
      return (
        <>
          {Array.from({ length: 12 }, (_, i) => rotate(i * 30, <ellipse cx={CENTER} cy={19} rx={3.2} ry={12} />, i))}
          <circle cx={CENTER} cy={CENTER} r={4} />
        </>
      );
  }
}

/**
 * 代理默认头像：几何花纹 SVG（24 个预设）。
 * 未选择时按种子稳定分配一个；live 为 true 时持续缓慢旋转（弹窗预览用），平时悬停才转。
 */
export function AgentAvatar({
  avatarId,
  name,
  seed,
  size = 36,
  ring = false,
  live = false,
  className,
}: {
  avatarId?: string;
  name: string;
  seed?: string;
  size?: number;
  ring?: boolean;
  live?: boolean;
  className?: string;
}) {
  const preset = getAgentAvatarPreset(avatarId ?? "") ?? presetFromSeed(seed || name);
  return (
    <span
      style={{ width: size, height: size, backgroundColor: preset.bg }}
      className={cn(
        "agent-avatar relative grid shrink-0 place-items-center overflow-hidden rounded-full",
        ring && "ring-2 ring-background ring-offset-1 ring-offset-foreground/[0.08]",
        className,
      )}
      aria-hidden
    >
      <svg
        viewBox="0 0 64 64"
        className={cn("agent-avatar-art size-full", live && "agent-avatar-art-live")}
        fill="none"
        stroke={preset.ink}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {patternArt(preset.pattern)}
      </svg>
    </span>
  );
}
