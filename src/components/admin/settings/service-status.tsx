import { CircleCheck, CircleDashed } from "lucide-react";

type ServiceItem = {
  label: string;
  value: string;
  ok: boolean;
  hint: string;
  icon: typeof CircleCheck;
};

/** 顶部服务状态条：常驻可见，不随 tab 切换隐藏 */
export function ServiceStatus({ items }: { items: ServiceItem[] }) {
  return (
    <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="min-w-0 rounded-xl border border-foreground/[0.07] bg-background/70 px-3 py-2.5 backdrop-blur">
          <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <item.icon className="size-3 shrink-0" />
            <span className="truncate">{item.label}</span>
            {item.ok ? <CircleCheck className="ml-auto size-3 shrink-0 text-emerald-500" /> : <CircleDashed className="ml-auto size-3 shrink-0 text-amber-500" />}
          </div>
          <div className="mt-1 truncate text-[12px] font-medium" title={item.value}>
            {item.value}
          </div>
          <div className="mt-0.5 truncate text-[10px] text-muted-foreground/70" title={item.hint}>
            {item.hint}
          </div>
        </div>
      ))}
    </div>
  );
}
