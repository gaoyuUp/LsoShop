"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { LightboxState } from "./post-card";

/**
 * 点击配图后的放大预览：支持多图左右切换，ESC / 点背景 / 点关闭按钮都能关。
 * 当前看第几张由父组件持有，避免在 effect 里同步 state。
 */
export function RadarLightbox({
  state,
  onClose,
  onNavigate,
}: {
  state: LightboxState | null;
  onClose: () => void;
  onNavigate: (index: number) => void;
}) {
  const count = state?.items.length ?? 0;

  useEffect(() => {
    if (!state) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowLeft" && count > 1) onNavigate((state.index - 1 + count) % count);
      if (event.key === "ArrowRight" && count > 1) onNavigate((state.index + 1) % count);
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [state, onClose, onNavigate, count]);

  if (!state || count === 0) return null;
  const index = Math.min(state.index, count - 1);
  const current = state.items[index];
  const go = (step: number) => onNavigate((index + step + count) % count);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={current.alt}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/88 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="关闭"
        className="absolute right-4 top-4 z-10 grid size-9 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
      >
        <X className="size-4" />
      </button>

      {count > 1 && (
        <>
          <button
            type="button"
            aria-label="上一张"
            onClick={(event) => {
              event.stopPropagation();
              go(-1);
            }}
            className="absolute left-3 z-10 grid size-10 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20 sm:left-6"
          >
            <ChevronLeft className="size-5" />
          </button>
          <button
            type="button"
            aria-label="下一张"
            onClick={(event) => {
              event.stopPropagation();
              go(1);
            }}
            className="absolute right-3 z-10 grid size-10 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20 sm:right-6"
          >
            <ChevronRight className="size-5" />
          </button>
          <span className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-white/10 px-3 py-1 font-mono text-[11px] text-white/85">
            {index + 1} / {count}
          </span>
        </>
      )}

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        key={current.src}
        src={current.src}
        alt={current.alt}
        onClick={(event) => event.stopPropagation()}
        className="max-h-[88vh] max-w-[94vw] rounded-lg object-contain shadow-2xl"
      />
    </div>,
    document.body,
  );
}
