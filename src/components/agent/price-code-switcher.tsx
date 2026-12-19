"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export type PriceCodeOption = {
  id: number;
  name: string;
  code: string;
  accent: string;
};

/** 「当前正在编辑」价位码下拉切换 */
export function PriceCodeSwitcher({ options, currentId, cat }: { options: PriceCodeOption[]; currentId: number; cat: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.id === currentId) ?? options[0];

  function select(id: number) {
    setOpen(false);
    if (id === currentId) return;
    const params = new URLSearchParams();
    params.set("tab", "prices");
    if (id > 0) params.set("pc", String(id));
    if (cat > 0) params.set("cat", String(cat));
    router.push(`/promote/pricing?${params.toString()}`, { scroll: false });
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="切换正在编辑的价位码"
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-foreground/[0.08] bg-foreground/[0.03] px-3.5 text-[11px] text-muted-foreground transition hover:border-foreground/20 hover:text-foreground"
        >
          当前正在编辑：
          <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
            <span className="size-1.5 rounded-full" style={{ background: current?.accent ?? "var(--brand)" }} />
            {current?.name ?? "代理主价格"}
          </span>
          <ChevronDown className={cn("size-3.5 transition-transform duration-200", open && "rotate-180")} />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} className="w-[240px] rounded-2xl p-1.5">
        <div className="px-2.5 pb-1.5 pt-1 text-[10px] text-muted-foreground">切换价位码</div>
        <div className="space-y-0.5">
          {options.map((option) => {
            const active = option.id === currentId;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => select(option.id)}
                className={cn(
                  "flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-left text-[12px] transition",
                  active ? "bg-foreground/[0.06] font-medium text-foreground" : "text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground",
                )}
              >
                <span className="size-2 shrink-0 rounded-full" style={{ background: option.accent }} />
                <span className="min-w-0 flex-1 truncate">{option.name}</span>
                <span className="shrink-0 font-mono text-[10px] text-muted-foreground/70">{option.id === 0 ? "主价格" : option.code}</span>
                {active && <Check className="size-3.5 shrink-0 text-brand" />}
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
