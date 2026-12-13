"use client";

import { useEffect, useState } from "react";
import { LogoMark } from "./logo";

/** 最少展示时长：对齐 logo 描边画完的时间点（0.76s），太快收起会只画一半 */
const MIN_VISIBLE_MS = 800;
/** 兜底：某些资源卡住时 load 事件迟迟不来，到点也收起来 */
const FAILSAFE_MS = 7_000;

/**
 * 首屏加载遮罩：刷新 / 直接访问时由服务端直接输出，不必等 JS 才出现。
 * 页面资源就绪后淡出并让出交互。
 */
export function SiteLoader({ name, logoUrl }: { name: string; logoUrl?: string }) {
  const [done, setDone] = useState(false);

  useEffect(() => {
    const start = performance.now();
    let hideTimer = 0;

    const finish = () => {
      const elapsed = performance.now() - start;
      hideTimer = window.setTimeout(() => setDone(true), Math.max(0, MIN_VISIBLE_MS - elapsed));
    };

    if (document.readyState === "complete") finish();
    else window.addEventListener("load", finish, { once: true });

    const failsafe = window.setTimeout(() => setDone(true), FAILSAFE_MS);

    return () => {
      window.removeEventListener("load", finish);
      window.clearTimeout(hideTimer);
      window.clearTimeout(failsafe);
    };
  }, []);

  return (
    <div className="site-loader" data-done={done ? "true" : "false"} aria-hidden="true">
      <span className="site-loader-glow" />
      <div className="site-loader-stage">
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logoUrl} alt="" className="site-loader-img" />
        ) : (
          <LogoMark className="site-loader-logo" />
        )}
        <div className="site-loader-name">{name}</div>
        <div className="site-loader-track">
          <span className="site-loader-bar" />
        </div>
      </div>
    </div>
  );
}
