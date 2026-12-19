"use client";

import { useReducedMotion, motion, useMotionTemplate, useMotionValue, useSpring, useTransform } from "motion/react";
import { LogoMark } from "./logo";

type BankCardOrder = {
  orderNo: string;
  productName: string;
  variantName: string;
  productImage: string;
  quantity: number;
  buyerInputLabel?: string;
  buyerInput?: string;
  createdAt: string;
};

const fmtDay = (value: string) => {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("zh-CN", { timeZone: "Asia/Shanghai", month: "2-digit", day: "2-digit" }).format(d);
};

export function SharedOrderBankCard({
  order,
  brandName,
  logoUrl,
  statusLabel,
  statusTone,
  delivered,
}: {
  order: BankCardOrder;
  brandName: string;
  logoUrl?: string;
  statusLabel: string;
  statusTone: string;
  delivered?: boolean;
}) {
  const reduceMotion = useReducedMotion();
  const pointerX = useMotionValue(0.5);
  const pointerY = useMotionValue(0.5);
  const spring = { stiffness: 180, damping: 22 };
  const rotateX = useSpring(useTransform(pointerY, [0, 1], [6, -6]), spring);
  const rotateY = useSpring(useTransform(pointerX, [0, 1], [-8, 8]), spring);
  const lift = useSpring(0, spring);
  const z = useTransform(lift, [0, 1], [0, 16]);
  const glareX = useTransform(pointerX, [0, 1], [8, 92]);
  const glareY = useTransform(pointerY, [0, 1], [8, 92]);
  const glare = useMotionTemplate`radial-gradient(420px circle at ${glareX}% ${glareY}%, rgba(255,255,255,0.24), transparent 46%)`;

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (reduceMotion || e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    pointerX.set((e.clientX - rect.left) / rect.width);
    pointerY.set((e.clientY - rect.top) / rect.height);
  }
  function onPointerEnter() {
    if (reduceMotion) return;
    lift.set(1);
  }
  function onPointerLeave() {
    pointerX.set(0.5);
    pointerY.set(0.5);
    lift.set(0);
  }

  return (
    <div style={{ perspective: 1200 }} className="mx-auto w-full max-w-[520px]">
      <motion.div
        onPointerMove={onPointerMove}
        onPointerEnter={onPointerEnter}
        onPointerLeave={onPointerLeave}
        style={{ rotateX, rotateY, transformStyle: "preserve-3d", z }}
        className="group/card relative aspect-[1.586/1] w-full overflow-hidden rounded-[22px] border border-white/12 bg-[#141022] p-4 text-white shadow-[0_30px_70px_-34px_rgba(88,52,200,0.85)] transition-shadow duration-300 sm:p-5"
      >
        {/* 品牌底纹 */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse at 84% 6%, color-mix(in oklch, var(--brand) 52%, transparent), transparent 60%), radial-gradient(ellipse at 2% 100%, color-mix(in oklch, var(--brand-2) 34%, transparent), transparent 58%), linear-gradient(155deg, rgba(255,255,255,0.07), transparent 44%)",
          }}
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.13]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.055) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.055) 1px, transparent 1px)",
            backgroundSize: "42px 42px",
          }}
        />
        <span className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/40 to-transparent" />
        <motion.div
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover/card:opacity-100"
          style={{ background: glare }}
        />

        {/* 右侧水印：商品图或品牌标识 */}
        <div className="pointer-events-none absolute -bottom-6 -right-5 opacity-[0.16]">
          {order.productImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={order.productImage} alt="" className="size-40 object-contain sm:size-48" />
          ) : (
            <LogoMark className="size-44 text-white sm:size-52" />
          )}
        </div>

        <div className="relative flex h-full flex-col justify-between" style={{ transform: "translateZ(24px)" }}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2">
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logoUrl} alt={brandName} className="size-8 shrink-0 rounded-lg object-contain" />
              ) : (
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-brand to-brand-2 text-white">
                  <LogoMark className="size-5" />
                </span>
              )}
              <span className="truncate text-[13px] font-semibold tracking-tight text-white/95">{brandName}</span>
            </div>
            <span className={`shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-medium backdrop-blur ${statusTone}`}>{statusLabel}</span>
          </div>

          <div style={{ transform: "translateZ(16px)" }}>
            <div className="text-[8px] font-medium uppercase tracking-[0.28em] text-white/40">Digital pass</div>
            <h2 className="mt-1.5 truncate text-[22px] font-semibold tracking-tight sm:text-[28px]">{order.productName}</h2>
            <p className="mt-1 truncate text-[11px] text-white/55 sm:text-xs">
              {order.variantName}
              {order.quantity > 1 ? ` · ${order.quantity} 份` : ""}
            </p>
            {order.buyerInput && (
              <p className="mt-2 truncate font-mono text-[11px] text-white/70 sm:text-[12px]">{order.buyerInput}</p>
            )}
          </div>

          <div className="flex items-end justify-between gap-3 text-[9px] text-white/45 sm:text-[10px]">
            <span className="truncate font-mono tracking-[0.08em]">{order.orderNo}</span>
            <span className="shrink-0">
              {delivered ? "交付于 " : "下单于 "}
              {fmtDay(order.createdAt)}
            </span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
