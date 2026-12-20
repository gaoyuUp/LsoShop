"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";
import { CODEX_CALENDAR_WEEKS, codexCalendarStartDate } from "@/lib/radar-shared";

type CalendarRecord = { id: number; date: string; type: string; text: string };

type DayCell = { key: string; date: Date; events: CalendarRecord[]; type: string; future: boolean };

type HoverState = {
  key: string;
  date: Date;
  events: CalendarRecord[];
  left: number;
  top: number;
  placement: "top" | "bottom";
  anchorTop: number;
  anchorBottom: number;
};

const WEEKDAY_LABELS = ["一", "", "三", "", "五", "", ""];
const WEEKDAY_FULL = ["日", "一", "二", "三", "四", "五", "六"];
const MONTH_LABELS = ["1月", "2月", "3月", "4月", "5月", "6月", "7月", "8月", "9月", "10月", "11月", "12月"];

function toKey(d: Date) {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
}

function dateLabel(d: Date) {
  return `${d.getUTCFullYear()}年${d.getUTCMonth() + 1}月${d.getUTCDate()}日周${WEEKDAY_FULL[d.getUTCDay()]}`;
}

function typeLabel(type: string) {
  return type === "regular" ? "全员重置" : type === "banked" ? "重置卡" : "重置";
}

function typeColor(type: string) {
  return type === "banked" ? "#f59e0b" : "var(--brand)";
}

/**
 * 重置日历：GitHub 贡献图样式的热力图。
 * 一周一列、周一在上，全员重置与重置卡用两种颜色区分。
 * 所有日期计算走 UTC，保证服务端与客户端渲染结果一致。
 * 悬停格子时：底部文案显示当天日期与状态；有重置的格子额外弹出浮层展示公告内容。
 */
export function ResetCalendar({
  records,
  today,
  count,
  weeks = CODEX_CALENDAR_WEEKS,
}: {
  records: CalendarRecord[];
  today: string;
  /** 日历区间内的重置次数，由服务端算好传入，口径与 53 周网格一致 */
  count: number;
  weeks?: number;
}) {
  const [hover, setHover] = useState<HoverState | null>(null);
  const tipRef = useRef<HTMLDivElement | null>(null);

  // 浮层渲染后测量：上方放不下就翻到下方，下方放不下且上方够高就翻回上方，避免被视口裁掉
  useLayoutEffect(() => {
    const el = tipRef.current;
    if (!hover || !el) return;
    const r = el.getBoundingClientRect();
    if (hover.placement === "top" && r.top < 12) {
      setHover({ ...hover, placement: "bottom", top: hover.anchorBottom });
    } else if (hover.placement === "bottom" && r.bottom > window.innerHeight - 12 && hover.anchorTop - r.height >= 12) {
      setHover({ ...hover, placement: "top", top: hover.anchorTop });
    }
  }, [hover]);

  const { columns, monthMarks } = useMemo(() => {
    // 同一天可能既有全员重置又有重置卡：都保留（浮层里逐条展示），色块优先显示全员重置
    const map = new Map<string, CalendarRecord[]>();
    for (const r of records) {
      const list = map.get(r.date);
      if (list) list.push(r);
      else map.set(r.date, [r]);
    }
    for (const list of map.values()) {
      list.sort((a, b) => (a.type === b.type ? a.id - b.id : a.type === "regular" ? -1 : 1));
    }

    const todayDate = new Date(`${today}T00:00:00Z`);
    const start = codexCalendarStartDate(today, weeks);

    const cols: { key: string; days: DayCell[] }[] = [];
    const marks: { index: number; label: string }[] = [];
    let lastMonth = -1;

    for (let w = 0; w < weeks; w++) {
      const days: DayCell[] = [];
      for (let d = 0; d < 7; d++) {
        const date = new Date(start);
        date.setUTCDate(start.getUTCDate() + w * 7 + d);
        const key = toKey(date);
        const future = date.getTime() > todayDate.getTime();
        const events = future ? [] : (map.get(key) ?? []);
        const type = events.length === 0 ? "" : events.some((e) => e.type === "regular") ? "regular" : events[0].type;
        days.push({ key, date, events, type, future });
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

  // 滚动时关掉浮层，避免 fixed 定位错位
  useEffect(() => {
    if (!hover) return;
    const hide = () => setHover(null);
    window.addEventListener("scroll", hide, true);
    return () => window.removeEventListener("scroll", hide, true);
  }, [hover]);

  const handleEnter = (e: React.MouseEvent<HTMLSpanElement>, day: DayCell) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const half = Math.min(170, window.innerWidth / 2 - 12);
    const left = Math.min(Math.max(rect.left + rect.width / 2, half + 12), window.innerWidth - half - 12);
    const placement: HoverState["placement"] = rect.top > 210 ? "top" : "bottom";
    setHover({
      key: day.key,
      date: day.date,
      events: day.events,
      left,
      top: placement === "top" ? rect.top - 10 : rect.bottom + 10,
      placement,
      anchorTop: rect.top - 10,
      anchorBottom: rect.bottom + 10,
    });
  };

  const hoverSummary = hover ? (hover.events.length > 0 ? [...new Set(hover.events.map((e) => typeLabel(e.type)))].join(" / ") : "没有重置") : "";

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

          <div className="flex gap-[3px]" onMouseLeave={() => setHover(null)}>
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
                  const isRegular = day.type === "regular";
                  const isBanked = day.type === "banked";
                  return (
                    <span
                      key={day.key}
                      aria-label={`${dateLabel(day.date)}${day.events.length ? ` · ${[...new Set(day.events.map((e) => typeLabel(e.type)))].join(" / ")}` : " · 没有重置"}`}
                      onMouseEnter={(e) => handleEnter(e, day)}
                      className={cn(
                        "relative aspect-square w-full cursor-default rounded-[3px] transition-[transform,background-color] duration-150 hover:z-10 hover:scale-110 hover:ring-2 hover:ring-foreground/60 hover:ring-offset-2 hover:ring-offset-background",
                        !isRegular && !isBanked && "bg-foreground/[0.055] hover:bg-foreground/[0.14]",
                        day.future && "opacity-35",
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
        {hover ? (
          <span>
            {dateLabel(hover.date)} · {hoverSummary}
          </span>
        ) : (
          <span className="font-mono tabular-nums">这段时间重置了 {count} 次</span>
        )}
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

      {/* 悬停浮层：展示当天重置类型与公告内容（挂到 body，避免被卡片的 backdrop-filter 当成定位容器） */}
      {hover &&
        hover.events.length > 0 &&
        createPortal(
          <div
            ref={tipRef}
            role="tooltip"
            className="pointer-events-none fixed z-[80] w-max max-w-[min(340px,calc(100vw-24px))] rounded-2xl border border-foreground/10 bg-popover px-3.5 py-3 text-popover-foreground shadow-2xl shadow-black/25"
            style={{
              left: hover.left,
              top: hover.top,
              transform: `translate(-50%, ${hover.placement === "top" ? "-100%" : "0"})`,
            }}
          >
            <div className="text-[12px] font-semibold">{dateLabel(hover.date)}</div>
            <div className="mt-2 space-y-2.5">
              {hover.events.map((ev) => (
                <div key={ev.id}>
                  <div className="flex items-center gap-1.5 text-[11px] font-medium" style={{ color: typeColor(ev.type) }}>
                    <span className="size-1.5 shrink-0 rounded-full" style={{ backgroundColor: typeColor(ev.type) }} />
                    {typeLabel(ev.type)}
                  </div>
                  {ev.text ? (
                    <p className="mt-1 line-clamp-3 break-words text-[12px] leading-relaxed text-muted-foreground">{ev.text}</p>
                  ) : (
                    <p className="mt-1 text-[12px] text-muted-foreground/70">暂无公告内容</p>
                  )}
                </div>
              ))}
            </div>
            <span
              aria-hidden
              className={cn(
                "absolute left-1/2 size-2.5 -translate-x-1/2 rotate-45 border-foreground/10 bg-popover",
                hover.placement === "top" ? "-bottom-[5px] border-b border-r" : "-top-[5px] border-l border-t",
              )}
            />
          </div>,
          document.body,
        )}
    </div>
  );
}
