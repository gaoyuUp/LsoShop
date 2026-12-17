"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

function formatNumber(value: number, decimals: number) {
  return decimals > 0
    ? value.toFixed(decimals)
    : Math.round(value).toLocaleString("en-US");
}

/**
 * 数字滚动：进入页面（或切到这一页）时从 0 滚到目标值，
 * 之后再变化（比如倒计时每秒跳）就直接跟随，不再重播。
 *
 * 服务端先渲染真实数值（无 JS 也能看），客户端在首次绘制前归零再滚上去，
 * 所以既不会闪一下终值，也不会出现水合不一致。
 */
export function CountUp({
  value,
  decimals = 0,
  duration = 900,
  delay = 0,
  className,
}: {
  value: number;
  decimals?: number;
  duration?: number;
  /** 延迟多少毫秒再开始滚动（列表错峰用） */
  delay?: number;
  className?: string;
}) {
  const [display, setDisplay] = useState(value);
  const animated = useRef(false);
  const frame = useRef(0);

  useIsoLayoutEffect(() => {
    const reduce =
      typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !Number.isFinite(value)) {
      animated.current = true;
      return;
    }
    const start = performance.now() + delay;
    setDisplay(0);
    const tick = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - start) / duration));
      setDisplay(value * easeOutCubic(progress));
      if (progress < 1) {
        frame.current = requestAnimationFrame(tick);
      } else {
        setDisplay(value);
        animated.current = true;
      }
    };
    frame.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame.current);
    // 只在挂载时播一次，后续 value 变化走下面的同步逻辑
  }, []);

  useEffect(() => {
    if (animated.current) setDisplay(value);
  }, [value]);

  return (
    <span className={className} suppressHydrationWarning>
      {formatNumber(display, decimals)}
    </span>
  );
}
