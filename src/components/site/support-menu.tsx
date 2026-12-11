"use client";
import { motion } from "motion/react";
import { Check, Copy, ExternalLink, Headset } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { copyText } from "@/lib/clipboard";
import { SUPPORT_CHANNELS, SUPPORT_LABEL, hasSupport, supportHref, type SupportChannel, type SupportContacts } from "@/lib/support";
import { useT } from "@/i18n/provider";
import { cn } from "@/lib/utils";
import { SUPPORT_TONE, SupportChannelIcon } from "./support-icons";

/** 导航栏客服按钮：点击后在按钮下方弹出联系渠道 */
export function SupportMenu({ support }: { support: SupportContacts }) {
  const t = useT();
  const [copied, setCopied] = useState<SupportChannel | null>(null);
  const channels = SUPPORT_CHANNELS.filter((c) => support[c].trim());

  if (!hasSupport(support)) return null;

  async function copy(channel: SupportChannel) {
    const ok = await copyText(support[channel].trim());
    if (!ok) return toast.error("复制失败，请手动选择文本");
    setCopied(channel);
    toast.success("联系方式已复制");
    setTimeout(() => setCopied((c) => (c === channel ? null : c)), 1600);
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={t.nav.support}
          className="group relative inline-flex h-8 items-center gap-1.5 rounded-full border border-foreground/[0.08] bg-foreground/[0.02] px-2.5 text-[13px] text-muted-foreground transition hover:border-foreground/20 hover:bg-foreground/[0.04] hover:text-foreground data-[state=open]:border-foreground/20 data-[state=open]:bg-foreground/[0.05] data-[state=open]:text-foreground sm:px-3"
        >
          <span className="relative">
            <Headset className="size-4" />
            <span className="absolute -right-0.5 -top-0.5 size-1 rounded-full bg-emerald-500 shadow-[0_0_6px_1px] shadow-emerald-500/40" />
          </span>
          <span className="hidden sm:inline">{t.nav.support}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        side="bottom"
        sideOffset={8}
        onOpenAutoFocus={(e) => e.preventDefault()}
        onFocusOutside={(e) => e.preventDefault()}
        className="w-[248px] max-w-[calc(100vw-1.5rem)] gap-0 overflow-hidden rounded-xl border-0 bg-popover p-1.5 shadow-[0_18px_48px_-22px_rgba(20,10,60,0.42)] ring-1 ring-foreground/10"
      >
        <div className="flex items-center justify-between px-1.5 pb-1 pt-0.5">
          <span className="text-[10px] font-medium tracking-wide text-muted-foreground">联系客服</span>
          <span className="flex items-center gap-1 text-[9px] text-emerald-600 dark:text-emerald-400">
            <span className="size-1 rounded-full bg-emerald-500" />
            可联系
          </span>
        </div>

        {channels.map((channel, i) => {
          const value = support[channel].trim();
          const href = supportHref(channel, value);
          return (
            <motion.div
              key={channel}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.03 + i * 0.03, duration: 0.2 }}
              className="group flex items-center gap-1.5 rounded-lg px-1.5 py-1.5 transition-colors hover:bg-foreground/[0.045]"
            >
              <span className={cn("grid size-6 shrink-0 place-items-center rounded-md", SUPPORT_TONE[channel])}>
                <SupportChannelIcon channel={channel} className="size-3.5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate font-mono text-[11px] font-medium leading-tight" title={value}>
                  {channel === "email" && value.includes("@") ? (
                    <>
                      {value.split("@")[0]}@<wbr />
                      {value.split("@").slice(1).join("@")}
                    </>
                  ) : (
                    value
                  )}
                </div>
                <div className="text-[9px] leading-tight text-muted-foreground">{SUPPORT_LABEL[channel]}</div>
              </div>
              {href && (
                <a
                  href={href}
                  target={channel === "telegram" ? "_blank" : undefined}
                  rel={channel === "telegram" ? "noreferrer noopener" : undefined}
                  title={channel === "email" ? "发送邮件" : "打开 Telegram"}
                  className="grid size-6 shrink-0 place-items-center rounded-md text-muted-foreground/70 opacity-0 transition hover:bg-foreground/[0.07] hover:text-foreground group-hover:opacity-100"
                >
                  <ExternalLink className="size-3" />
                </a>
              )}
              <button
                type="button"
                onClick={() => copy(channel)}
                title="复制"
                className="grid size-6 shrink-0 place-items-center rounded-md text-muted-foreground/70 transition hover:bg-foreground/[0.07] hover:text-foreground"
              >
                {copied === channel ? <Check className="size-3 text-emerald-500" /> : <Copy className="size-3" />}
              </button>
            </motion.div>
          );
        })}
      </PopoverContent>
    </Popover>
  );
}
