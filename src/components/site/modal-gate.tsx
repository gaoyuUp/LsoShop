"use client";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

function normalize(path: string) {
  let out = path;
  try {
    out = decodeURIComponent(path);
  } catch {
    // 保留原样
  }
  return out.length > 1 && out.endsWith("/") ? out.slice(0, -1) : out;
}

/**
 * 拦截路由弹层的门闸。
 * Next 的平行路由槽在软导航到其它页面时会保留槽内上一次的子页（即使不再匹配当前 URL），
 * 导致点导航菜单切走后详情卡片还残留在新页面上。
 * 这里按当前 pathname 校验：一旦 URL 不再是这条详情地址，直接卸载弹层（连带恢复 body 滚动锁）。
 */
export function ModalGate({ path, children }: { path: string; children: ReactNode }) {
  const pathname = usePathname();
  if (normalize(pathname) !== normalize(path)) return null;
  return <>{children}</>;
}
