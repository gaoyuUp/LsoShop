import { cn } from "@/lib/utils";
import { CountUp } from "@/components/site/count-up";

/**
 * Codex 重置的三张统计卡，口径与来源站一致：
 * 1) 距上次重置 vs 官方平均间隔（超了就显示超出多少，没超显示还差多少）
 * 2) 累计重置 = 官方 stats.total，并按全员/重置卡拆分
 * 3) 近 30 天 / 再往前 30 天，都按公告时间落在窗口内的事件数
 */
export function CodexStats({
  avgIntervalDays,
  elapsedDays,
  total,
  regularCount,
  bankedCount,
  last30Days,
  prev30Days,
}: {
  avgIntervalDays: number;
  elapsedDays: number;
  total: number;
  regularCount: number;
  bankedCount: number;
  last30Days: number;
  prev30Days: number;
}) {
  const overdue = elapsedDays > avgIntervalDays;
  const overdueDays = Math.max(0, elapsedDays - avgIntervalDays);
  const remainingDays = Math.max(0, avgIntervalDays - elapsedDays);
  // 进度条刻度：让「平均」刻度和当前进度都落在条内
  const scale = Math.max(avgIntervalDays, elapsedDays, 1) * 1.6;
  const fillPercent = Math.min(100, (elapsedDays / scale) * 100);
  const markerPercent = Math.min(100, (avgIntervalDays / scale) * 100);
  const regularPercent = total > 0 ? (regularCount / total) * 100 : 0;

  /** 距上次重置多久：不足 1 分钟说「刚刚」，不足 1 小时按分钟，再往上按小时 / 天 */
  const elapsedText = (() => {
    const minutes = Math.floor(elapsedDays * 24 * 60);
    if (minutes < 1) return "刚刚";
    if (minutes < 60) return `${minutes} 分钟`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} 小时`;
    return `${elapsedDays.toFixed(1)} 天`;
  })();

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {/* 距上次重置 vs 平均间隔 */}
      <div className="rounded-2xl border border-foreground/[0.07] bg-background/70 p-4 backdrop-blur-xl">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[11px] text-muted-foreground">{overdue ? "已超过平均间隔" : "距平均间隔还有"}</span>
          <span className="whitespace-nowrap text-[10px] text-muted-foreground/75">平均每 {avgIntervalDays} 天一次</span>
        </div>
        <div className="mt-1 flex items-baseline gap-1">
          <CountUp value={overdue ? overdueDays : remainingDays} decimals={1} className={cn("font-mono text-[26px] font-semibold leading-none tabular-nums", overdue && "text-amber-400")} />
          <span className="text-[11px] text-muted-foreground">天</span>
        </div>
        <div className="relative mt-3 h-1.5 rounded-full bg-foreground/[0.08]">
          <div className={cn("absolute inset-y-0 left-0 rounded-full transition-[width] duration-700", overdue ? "bg-amber-400/90" : "bg-brand")} style={{ width: `${fillPercent}%` }} />
          <span className="absolute -top-0.5 h-2.5 w-px bg-foreground/40" style={{ left: `${markerPercent}%` }} aria-hidden />
        </div>
        <div className="relative mt-1 h-3 text-[9px] text-muted-foreground/70">
          <span className="absolute -translate-x-1/2" style={{ left: `${markerPercent}%` }}>
            平均
          </span>
        </div>
        <p className="mt-1 text-[10px] text-muted-foreground/80">距上次重置 {elapsedText}</p>
      </div>

      {/* 累计重置 */}
      <div className="rounded-2xl border border-foreground/[0.07] bg-background/70 p-4 backdrop-blur-xl">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[11px] text-muted-foreground">累计重置</span>
        </div>
        <div className="mt-1 flex items-baseline gap-1">
          <CountUp value={total} className="font-mono text-[26px] font-semibold leading-none tabular-nums" />
          <span className="text-[11px] text-muted-foreground">次</span>
        </div>
        <div className="mt-3 flex h-1.5 gap-1">
          <span className="h-full rounded-full bg-brand transition-[width] duration-700" style={{ width: `${regularPercent}%` }} />
          <span className="h-full flex-1 rounded-full bg-amber-400/90" />
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-brand" />
            全员重置 {regularCount}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-1.5 rounded-full bg-amber-400" />
            重置卡 {bankedCount}
          </span>
        </div>
      </div>

      {/* 近 30 天 */}
      <div className="rounded-2xl border border-foreground/[0.07] bg-background/70 p-4 backdrop-blur-xl">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[11px] text-muted-foreground">近 30 天</span>
        </div>
        <div className="mt-1 flex items-baseline gap-1">
          <CountUp value={last30Days} className="font-mono text-[26px] font-semibold leading-none tabular-nums" />
          <span className="text-[11px] text-muted-foreground">次</span>
        </div>
        <p className={cn("mt-3 text-[10px] text-muted-foreground/80")}>再往前 30 天是 {prev30Days} 次</p>
      </div>
    </div>
  );
}
