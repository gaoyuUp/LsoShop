import { PackageCheck, ReceiptText, WalletCards } from "lucide-react";
import { cn } from "@/lib/utils";

const stepDateFmt = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const fmtStepDate = (d?: string | null) => (d ? stepDateFmt.format(new Date(d)).replace(/\//g, "-") : "—");

export function OrderProgress({
  title = "订单进度",
  createdAt,
  paidAt,
  deliveredAt,
  delivered,
  showTimes = false,
}: {
  title?: string;
  createdAt: string;
  paidAt: string | null;
  deliveredAt: string | null;
  delivered: boolean;
  showTimes?: boolean;
}) {
  const steps = [
    { label: "创建订单", time: createdAt, done: true, icon: ReceiptText },
    { label: "完成支付", time: paidAt, done: Boolean(paidAt), icon: WalletCards },
    { label: delivered ? "已发货" : "发货", time: deliveredAt, done: Boolean(deliveredAt), icon: PackageCheck },
  ];
  const doneCount = steps.filter((step) => step.done).length;

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
      <h3 className="flex shrink-0 items-center gap-2 text-xs font-medium text-muted-foreground">
        <ReceiptText className="size-3.5 text-brand" />
        {title}
      </h3>

      <ol className="flex w-full items-center">
        {steps.map((step, i) => {
          const Icon = step.icon;
          const active = !step.done && i === doneCount;
          return (
            <li
              key={i}
              className={cn("flex min-w-0 items-center gap-1.5", i < steps.length - 1 && "flex-1")}
              title={step.time ? fmtStepDate(step.time) : undefined}
            >
              <span
                className={cn(
                  "grid size-6 shrink-0 place-items-center rounded-full",
                  step.done
                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                    : active
                      ? "bg-brand/10 text-brand ring-1 ring-brand/30"
                      : "bg-foreground/[0.05] text-muted-foreground/70",
                )}
              >
                <Icon className="size-3" />
              </span>
              <div className="flex min-w-0 flex-col gap-0.5">
                <span
                  className={cn(
                    "whitespace-nowrap text-[11px]",
                    step.done
                      ? "text-foreground/80"
                      : active
                        ? "font-medium text-brand"
                        : "text-muted-foreground/70",
                  )}
                >
                  {step.label}
                </span>
                {showTimes && (
                  <span className="whitespace-nowrap font-mono text-[10px] leading-none tabular-nums text-muted-foreground/60">
                    {fmtStepDate(step.time)}
                  </span>
                )}
              </div>
              {i < steps.length - 1 && (
                <span
                  className={cn(
                    "mx-1 h-px min-w-3 flex-1 rounded-full",
                    step.done ? "bg-emerald-500/30" : "bg-foreground/10",
                  )}
                />
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
