"use client";
import { usePathname } from "next/navigation";

/**
 * 后台路由切换动效：
 * 只做 opacity / transform，不阻塞导航，也不等待接口返回。
 * key 只取 pathname：筛选条件变化（同一个页面换 query）不重播入场动画，
 * 否则边输入边筛选会一直闪，输入框也会丢焦点。
 */
export function AdminPageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div key={pathname} className="admin-page-in">
      {children}
    </div>
  );
}
