"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const DEBOUNCE_TYPES = new Set(["text", "search", "email", "tel", "url", "number"]);

/**
 * 后台筛选表单：改动即生效，不用再点「搜索 / 筛选」。
 * - 下拉框、勾选：立即生效
 * - 输入框：停止输入 350ms 后生效（中文输入法组合期间不触发）
 * - 回车：立即生效
 * - 翻页参数 page 会被自动丢弃，回到第一页
 */
export function FilterForm({
  className,
  children,
  debounce = 350,
  ...props
}: React.ComponentProps<"form"> & { debounce?: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const formRef = useRef<HTMLFormElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const composingRef = useRef(false);
  const lastUrlRef = useRef<Record<string, string>>({});
  const [pending, startTransition] = useTransition();

  // URL 变化（点「清除」、浏览器前进后退）时，把表单值同步回 URL 状态。
  // 只同步 URL 里真的变过的字段，正在输入的内容不会被覆盖。
  useEffect(() => {
    const form = formRef.current;
    if (!form) return;
    for (const el of Array.from(form.elements)) {
      if (!(el instanceof HTMLInputElement || el instanceof HTMLSelectElement)) continue;
      const name = el.name;
      if (!name || name === "page") continue;
      const next = searchParams.get(name) ?? "";
      const prev = lastUrlRef.current[name] ?? "";
      if (next !== prev) {
        if (el instanceof HTMLSelectElement) {
          const fallback = el.options[0]?.value ?? "";
          const target = next && Array.from(el.options).some((o) => o.value === next) ? next : fallback;
          if (el.value !== target) el.value = target;
        } else if (el.value !== next) {
          el.value = next;
        }
      }
      lastUrlRef.current[name] = next;
    }
  }, [searchParams]);

  const apply = (delay: number) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    const run = () => {
      const form = formRef.current;
      if (!form) return;
      const params = new URLSearchParams();
      for (const el of Array.from(form.elements)) {
        if (!(el instanceof HTMLInputElement || el instanceof HTMLSelectElement)) continue;
        const name = el.name;
        if (!name || name === "page") continue;
        if (el instanceof HTMLInputElement && (el.type === "checkbox" || el.type === "radio") && !el.checked) continue;
        // 下拉框停在下拉第一项，视为「不筛选」，保持地址栏干净
        if (el instanceof HTMLSelectElement && el.selectedIndex === 0) continue;
        const value = el.value.trim();
        if (value) params.set(name, value);
      }
      const qs = params.toString();
      startTransition(() => {
        router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
      });
    };
    if (delay > 0) timerRef.current = setTimeout(run, delay);
    else run();
  };

  return (
    <form
      {...props}
      ref={formRef}
      onSubmit={(event) => {
        event.preventDefault();
        apply(0);
      }}
      onChange={(event) => {
        const target = event.target;
        if (!(target instanceof HTMLInputElement || target instanceof HTMLSelectElement)) return;
        if (composingRef.current) return;
        const isTyping = target instanceof HTMLInputElement && DEBOUNCE_TYPES.has(target.type);
        apply(isTyping ? debounce : 0);
      }}
      onCompositionStart={() => {
        composingRef.current = true;
      }}
      onCompositionEnd={() => {
        composingRef.current = false;
        apply(debounce);
      }}
      className={cn("relative", className)}
      data-filtering={pending ? "" : undefined}
    >
      {children}
      <button type="submit" hidden tabIndex={-1} aria-hidden />
      <Loader2
        aria-hidden
        className={cn(
          "size-3.5 shrink-0 text-muted-foreground transition-opacity duration-150",
          pending ? "animate-spin opacity-100" : "opacity-0",
        )}
      />
      <span className="sr-only" role="status">
        {pending ? "正在筛选" : ""}
      </span>
    </form>
  );
}
