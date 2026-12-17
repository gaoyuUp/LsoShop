"use client";
import { motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { useCallback, useEffect, useState, type ReactNode } from "react";

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * 商品详情外壳：让详情页看起来像「从列表里浮出来的弹窗」。
 * - overlay=true：拦截路由渲染在列表之上，返回时先播收回动画再 router.back()，列表原样保留不刷新
 * - overlay=false：直接访问（刷新 / 分享链接）时的完整页面，同一套居中卡片样式 + 入场动画
 */
export function DetailFrame({
  overlay,
  homeHref,
  backLabel,
  children,
}: {
  overlay: boolean;
  homeHref: string;
  backLabel: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const [closing, setClosing] = useState(false);

  const close = useCallback(() => {
    if (!overlay || closing) return;
    setClosing(true);
    window.setTimeout(() => router.back(), 230);
  }, [closing, overlay, router]);

  // 弹层模式：锁住底层列表滚动 + 支持 ESC 关闭
  useEffect(() => {
    if (!overlay) return;
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [close, overlay]);

  const closeClass =
    "absolute right-3 top-3 z-20 grid size-9 place-items-center rounded-full bg-foreground/[0.06] text-muted-foreground backdrop-blur-md transition hover:bg-foreground/[0.12] hover:text-foreground active:scale-95 sm:right-4 sm:top-4";

  const closeOnBackdrop = (event: React.MouseEvent<HTMLDivElement>) => {
    if (overlay && event.target === event.currentTarget) close();
  };

  return (
    <div
      className={
        // 层级要低于顶部导航 / 全局弹层（z-50）：导航里的客服、代理账号等 Popover 是 portal 到 body 的 z-50，
        // 之前用 z-[120] 会把它们压到详情卡片下面；这里取 45：盖住页面内容与移动端底部导航(z-40)，又让出 z-50 给弹层
        overlay
          ? "fixed inset-x-0 bottom-0 top-[64px] z-[45] overflow-y-auto overscroll-contain"
          : "relative flex flex-1 flex-col"
      }
    >
      {/* 背景：暗化 / 毛玻璃遮罩 + 品牌色柔光 */}
      <motion.div
        aria-hidden
        className={overlay ? "pointer-events-none fixed inset-x-0 bottom-0 top-[64px] bg-background/65 backdrop-blur-2xl" : "pointer-events-none absolute inset-0 -z-10"}
        initial={{ opacity: 0 }}
        animate={{ opacity: closing ? 0 : 1 }}
        transition={{ duration: 0.28, ease: EASE }}
      >
        <span className="absolute -left-40 top-1/4 size-[520px] rounded-full bg-brand/20 blur-[130px]" />
        <span className="absolute -right-32 bottom-0 size-[460px] rounded-full bg-brand-2/20 blur-[130px]" />
        <span className="absolute left-1/2 top-0 h-[280px] w-[620px] -translate-x-1/2 rounded-full bg-brand/[0.08] blur-[120px]" />
      </motion.div>

      {overlay && <button type="button" aria-label="关闭详情" tabIndex={-1} onClick={close} className="absolute inset-0 cursor-default" />}

      <div
        className="relative mx-auto flex min-h-full w-full max-w-[1240px] flex-1 flex-col px-3 pb-4 pt-2.5 sm:px-6 sm:pb-5 sm:pt-4 lg:px-8 lg:pb-4"
        onClick={closeOnBackdrop}
      >
        <div className="flex flex-1 items-center justify-center" onClick={closeOnBackdrop}>
          <motion.div
            className="relative flex w-full max-w-[1180px] flex-col overflow-clip rounded-[26px] border border-foreground/[0.09] bg-background/92 shadow-[0_40px_120px_-48px_rgba(15,17,23,0.55),0_2px_10px_-4px_rgba(15,17,23,0.12)] backdrop-blur-2xl lg:max-h-[min(860px,calc(100dvh-104px))] lg:overflow-hidden"
            style={{ transformPerspective: 1400 }}
            initial={{ opacity: 0, y: 34, scale: 0.93, rotateX: 7 }}
            animate={closing ? { opacity: 0, y: 22, scale: 0.95, rotateX: -6 } : { opacity: 1, y: 0, scale: 1, rotateX: 0 }}
            transition={{ duration: closing ? 0.22 : 0.46, ease: EASE }}
          >
            {/* 关闭入口：融在卡片右上角；弹层模式走 history.back()，列表不重新加载 */}
            {overlay ? (
              <button type="button" onClick={close} className={closeClass} aria-label="关闭详情">
                <X className="size-4" strokeWidth={2.2} aria-hidden />
              </button>
            ) : (
              <Link href={homeHref} className={closeClass} aria-label={`关闭详情，返回${backLabel}`}>
                <X className="size-4" strokeWidth={2.2} aria-hidden />
              </Link>
            )}
            {children}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
