import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowUpRight } from "lucide-react";
import { RadarShell } from "@/components/site/radar/radar-shell";
import { RadarHero } from "@/components/site/radar/radar-hero";
import { CodexCountdown } from "@/components/site/radar/reset-clock";
import { CodexStats } from "@/components/site/radar/codex-stats";
import { ResetCalendar } from "@/components/site/radar/reset-calendar";
import { RadarSyncStatus } from "@/components/site/radar/sync-status";
import { CodexTimeline } from "@/components/site/radar/codex-timeline";
import { getCodexOverview, loadCodexResetsPage } from "@/lib/radar";
import { beijingDateKey, codexCalendarStartDate } from "@/lib/radar-shared";
import { getLastSyncAt } from "@/lib/radar-sync";
import { ensureFreshRadar } from "@/lib/radar-auto-sync";
import { formatDateTimeMinute, relativeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import { normalizeAgentRef } from "@/lib/agent-ref";
import { getSiteConfig } from "@/lib/site-config";

const PAGE_SIZE = 12;

export const metadata: Metadata = {
  title: "Codex 重置雷达 · 额度重置倒计时与历史记录",
  description: "追踪 OpenAI Codex 额度全员重置与重置卡的倒计时、历次间隔和重置日历。",
  alternates: { canonical: "/radar/codex" },
};

export default async function CodexResetPage({ searchParams }: PageProps<"/radar/codex">) {
  await connection();
  // 后台「站点设置」关闭 AI 雷达后，直接访问也返回 404
  if (!(await getSiteConfig()).radarEnabled) notFound();
  const sp = await searchParams;
  const refCode = normalizeAgentRef(typeof sp.ref === "string" ? sp.ref : "");

  // 数据过期（超过 10 分钟）就先同步再渲染
  await ensureFreshRadar();

  const [overview, lastSyncAt, firstPage] = await Promise.all([getCodexOverview(), getLastSyncAt(), loadCodexResetsPage({ offset: 0, limit: PAGE_SIZE })]);
  const { resets, lastResetAt, avgIntervalDays, regularCount, bankedCount, total, last30Days, prev30Days, calendarCount, elapsedMs, todayKey, scheduled, nowMs } = overview;

  const latest = resets[0];
  const scheduledLabel = scheduled ? formatDateTimeMinute(scheduled.scheduledFor) : "";
  const scheduledAgo = scheduled ? relativeAgo(scheduled.announcedAt, nowMs) : "";
  const scheduledCountdown = scheduled ? scheduled.scheduledFor.getTime() - nowMs : 0;
  const calendarStartKey = codexCalendarStartDate(todayKey).toISOString().slice(0, 10);
  const calendarRecords = resets
    .filter((r) => beijingDateKey(r.announcedAt) >= calendarStartKey)
    .map((r) => ({
      id: r.id,
      date: beijingDateKey(r.announcedAt),
      type: r.type,
      text: r.text,
    }));
  const elapsedDays = elapsedMs / 86_400_000;
  const latestAgoLabel = latest?.agoLabel ?? "";
  const latestIsBanked = latest?.type === "banked";

  return (
    <RadarShell
      active="codex"
      refCode={refCode}
      actions={<RadarSyncStatus lastSyncAt={lastSyncAt ? lastSyncAt.toISOString() : null} />}
      hero={
        <RadarHero
          eyebrow={
            <>
              <span className="inline-flex items-center gap-1.5 text-foreground/85">
                <span className="relative flex size-1.5">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand/70" />
                  <span className="relative inline-flex size-1.5 rounded-full bg-brand" />
                </span>
                每 10 分钟更新
              </span>
            </>
          }
          accent="Codex"
          title="重置雷达"
          desc="OpenAI 会不定期把所有付费用户的 Codex 额度重置一次，或者发一张重置卡。这里盯着公告，有消息就更新。"
          footer={
            scheduled ? (
              <div className="rounded-xl border border-amber-500/25 bg-amber-500/[0.06] px-3.5 py-2.5">
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="rounded-full bg-amber-500/15 px-2 py-0.5 font-medium text-amber-600 dark:text-amber-400">{scheduledCountdown > 0 ? "预告重置" : "等待确认"}</span>
                    <span className="text-muted-foreground">公告于 {scheduledAgo}</span>
                  </div>
                  {scheduled.url && (
                    <a
                      href={scheduled.url}
                      target="_blank"
                      rel="noreferrer noopener nofollow"
                      className="inline-flex items-center gap-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:text-amber-600 dark:hover:text-amber-400"
                    >
                      查看原帖
                      <ArrowUpRight className="size-3" />
                    </a>
                  )}
                </div>
                {scheduled.text && <p className="mt-1.5 line-clamp-2 text-[12px] leading-relaxed text-foreground/85">{scheduled.text}</p>}
                <div className="mt-1 text-[10px] text-muted-foreground">
                  预计 <span className="font-mono tabular-nums text-foreground/80">{scheduledLabel}</span> 重置
                </div>
              </div>
            ) : latest ? (
              <div className="rounded-xl border border-foreground/[0.08] bg-foreground/[0.03] px-3.5 py-2.5">
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className={cn("rounded-full px-2 py-0.5 font-medium", latestIsBanked ? "bg-amber-400/15 text-amber-500" : "bg-brand/15 text-brand")}>
                      {latestIsBanked ? "重置卡" : "全员重置"}
                    </span>
                    <span className="text-muted-foreground">公告于 {latestAgoLabel}</span>
                  </div>
                  {latest.url && (
                    <a
                      href={latest.url}
                      target="_blank"
                      rel="noreferrer noopener nofollow"
                      className="inline-flex items-center gap-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:text-brand"
                    >
                      查看原帖
                      <ArrowUpRight className="size-3" />
                    </a>
                  )}
                </div>
                {latest.text && <p className="mt-1.5 line-clamp-2 text-[12px] leading-relaxed text-foreground/85">{latest.text}</p>}
              </div>
            ) : null
          }
          right={
            <CodexCountdown
              lastResetAt={lastResetAt ? lastResetAt.toISOString() : null}
              lastResetLabel={formatDateTimeMinute(lastResetAt)}
              avgIntervalDays={avgIntervalDays}
              initialNowMs={nowMs}
              scheduled={scheduled ? { scheduledFor: scheduled.scheduledFor.toISOString(), announcedAt: scheduled.announcedAt.toISOString(), label: scheduledLabel } : null}
            />
          }
        />
      }
    >
      <CodexStats avgIntervalDays={avgIntervalDays} elapsedDays={elapsedDays} total={total} regularCount={regularCount} bankedCount={bankedCount} last30Days={last30Days} prev30Days={prev30Days} />

      <section className="rounded-3xl border border-foreground/[0.07] bg-background/70 p-5 backdrop-blur-xl sm:p-6">
        <ResetCalendar records={calendarRecords} today={todayKey} count={calendarCount} />
      </section>

      <section className="rounded-3xl border border-foreground/[0.07] bg-background/70 p-5 backdrop-blur-xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold">重置记录</h2>
            <p className="mt-0.5 text-[11px] text-muted-foreground">按公告发出的时间排，新的在前</p>
          </div>
          <span className="rounded-full bg-foreground/[0.05] px-2.5 py-1 text-[11px] text-muted-foreground">共 {total} 条</span>
        </div>

        <CodexTimeline initialRows={firstPage.rows} total={firstPage.total} />
      </section>

      <p className="px-1 text-[11px] leading-relaxed text-muted-foreground/80">
        说明：重置时间为官方公告的发布时间（北京时间展示），不代表所有账号在同一时刻生效。平均间隔、累计次数直接取官方统计口径。
      </p>
    </RadarShell>
  );
}
