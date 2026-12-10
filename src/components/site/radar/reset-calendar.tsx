"use client";

import { useMemo } from "react";
import { cn } from "@/lib/utils";

type CalendarRecord = { date: string; type: string };

const WEEKDAY_LABELS = ["一", "", "三", "", "五", "", ""];
const MONTH_LABELS = ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"];

function toKey(d: Date) {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

/**
 * 重置日历：GitHub 贡献图样式的热力图。
 * 一周一列、周一在上，全员重置与重置卡用两种颜色区分。
 * 所有日期计算走 UTC，保证服务端与客户端渲染结果一致。
 */
export function ResetCalendar({
  records,
  today,
  count,
  weeks = 53,
}: {
  records: CalendarRecord[];
  today: string;
  /** 区间内的重置次数，由服务端算好传入，避免和统计卡口径不一致 */
  count: number;
  weeks?: number;
}) {
  const { columns, monthMarks } = useMemo(() => {
    // 同一天可能既有全员重置又有重置卡：色块优先显示全员重置
    const map = new Map<string, string>();
    for (const r of records) {
      const prev = map.get(r.date);
      if (!prev || (prev !== "regular" && r.type === "regular")) map.set(r.date, r.type);
    }

    const todayDate = new Date(`${today}T00:00:00Z`);
    const weekday = (todayDate.getUTCDay() + 6) % 7; // 周一=0
    const thisMonday = new Date(todayDate);
    thisMonday.setUTCDate(thisMonday.getUTCDate() - weekday);
    const start = new Date(thisMonday);
    start.setUTCDate(start.getUTCDate() - (weeks - 1) * 7);

    const cols: { key: string; days: { key: string; date: Date; type: string }[] }[] = [];
    const marks: { index: number; label: string }[] = [];
    let lastMonth = -1;

    for (let w = 0; w < weeks; w++) {
      const days: { key: string; date: Date; type: string }[] = [];
      for (let d = 0; d < 7; d++) {
        const date = new Date(start);
        date.setUTCDate(start.getUTCDate() + w * 7 + d);
        const key = toKey(date);
        const type = date > todayDate ? "" : (map.get(key) ?? "");
        days.push({ key, date, type });
      }
      const firstOfWeek = days[0].date;
      const month = firstOfWeek.getUTCMonth();
      if (month !== lastMonth && firstOfWeek.getUTCDate() <= 7) {
        marks.push({ index: w, label: MONTH_LABELS[month] });
        lastMonth = month;
      }
      cols.push({ key: `w-${w}`, days });
    }
    return { columns: cols, monthMarks: marks };
  }, [records, today, weeks]);

  return (
    <div>
      <div>
        <h2 className="text-sm font-semibold">重置日历</h2>
        <p className="mt-0.5 text-[11px] text-muted-foreground">有记录以来，哪些天有重置</p>
      </div>

      <div className="thin-scroll mt-4 overflow-x-auto pb-1">
        <div className="min-w-[640px]">
          <div className="flex gap-[3px] pl-5">
            {columns.map((col, index) => {
              const mark = monthMarks.find((m) => m.index === index);
              return (
                <div key={col.key} className="radar-week flex-1" style={{ "--i": index } as React.CSSProperties}>
                  <div className="h-4 whitespace-nowrap text-[10px] leading-4 text-muted-foreground/70">
                    {mark ? mark.label : ""}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex gap-[3px]">
            <div className="grid w-4 shrink-0 grid-rows-7 gap-[3px] text-[9px] leading-none text-muted-foreground/70">
              {WEEKDAY_LABELS.map((label, index) => (
                <span key={index} className="flex items-center">
                  {label}
                </span>
              ))}
            </div>
            {columns.map((col, columnIndex) => (
              <div
                key={col.key}
                className="radar-week grid flex-1 grid-rows-7 gap-[3px]"
                style={{ "--i": columnIndex } as React.CSSProperties}
              >
                {col.days.map((day) => {
                  const isFuture = day.date.getTime() > new Date(`${today}T00:00:00Z`).getTime();
                  const isRegular = day.type === "regular";
                  const isBanked = day.type === "banked";
                  return (
                    <span
                      key={day.key}
                      title={`${day.key}${isRegular ? " · 全员重置" : isBanked ? " · 重置卡" : ""}`}
                      className={cn(
                        "aspect-square w-full rounded-[3px] transition-transform duration-150 hover:scale-125",
                        !isRegular && !isBanked && "bg-foreground/[0.055]",
                        isFuture && "opacity-35",
                      )}
                      style={
                        isRegular
                          ? { backgroundColor: "var(--brand)" }
                          : isBanked
                            ? { backgroundColor: "#fbbf24" }
                            : undefined
                      }
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-[11px] text-muted-foreground">
        <span className="font-mono tabular-nums">这段时间重置了 {count} 次</span>
        <span className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-[3px]" style={{ backgroundColor: "var(--brand)" }} />
            全员重置
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-[3px]" style={{ backgroundColor: "#fbbf24" }} />
            重置卡
          </span>
        </span>
      </div>
    </div>
  );
}
