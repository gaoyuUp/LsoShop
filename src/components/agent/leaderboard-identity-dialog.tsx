"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, RefreshCw, X } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { AgentAvatar } from "./agent-avatar";
import { AGENT_AVATAR_PRESETS, AGENT_AVATAR_PRESET_IDS, isValidAgentAvatarId, presetFromSeed, validateAgentNickname } from "@/lib/agent-avatars";
import { updateAgentProfileAction } from "@/lib/actions/agent";
import { cn } from "@/lib/utils";

const BATCH_SIZE = 8;

/**
 * 排行榜身份弹窗：改名字 + 从默认几何花纹头像里挑一个（不支持自定义上传）。
 * 名字留空即匿名；「恢复匿名」会同时清空名字和头像选择。
 */
export function LeaderboardIdentityDialog({
  agentCode,
  alias,
  initialName,
  initialAvatar,
  onClose,
}: {
  agentCode: string;
  /** 匿名时的展示名（留空 placeholder 用） */
  alias: string;
  /** 数据库里的原始昵称（空 = 匿名） */
  initialName: string;
  initialAvatar: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const initialId = isValidAgentAvatarId(initialAvatar) ? initialAvatar : presetFromSeed(agentCode).id;
  const [name, setName] = useState(initialName);
  const [avatar, setAvatar] = useState(initialId);
  const [batch, setBatch] = useState(Math.max(0, Math.floor(AGENT_AVATAR_PRESET_IDS.indexOf(initialId) / BATCH_SIZE)));
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const batchCount = Math.ceil(AGENT_AVATAR_PRESETS.length / BATCH_SIZE);
  const batchPresets = AGENT_AVATAR_PRESETS.slice(batch * BATCH_SIZE, batch * BATCH_SIZE + BATCH_SIZE);
  const nameLen = [...name.trim()].length;

  function save(nextName: string, nextAvatar: string) {
    const checked = validateAgentNickname(nextName);
    if (!checked.ok) {
      setError(checked.error);
      return;
    }
    setError("");
    startTransition(async () => {
      const res = await updateAgentProfileAction({ nickname: checked.value, avatar: nextAvatar });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      toast.success(res.nickname ? "名字和头像已更新" : "已恢复匿名");
      onClose();
      router.refresh();
    });
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !pending) onClose();
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="max-w-[min(620px,calc(100vw-24px))] gap-0 overflow-hidden rounded-[28px] border border-foreground/10 bg-background p-0 shadow-2xl sm:max-w-[620px]"
      >
        <div className="px-5 pt-5 sm:px-7 sm:pt-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <DialogTitle className="text-[19px] font-semibold tracking-tight">排行榜上的你</DialogTitle>
              <DialogDescription className="mt-1.5 max-w-md text-[12px] leading-relaxed text-muted-foreground">
                默认是匿名的。改了名字和头像，其他代理会在排行榜上看到；随时可以改回匿名。
              </DialogDescription>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭"
              className="grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-foreground/[0.06] hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          </div>

          <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-6">
            <div className="flex shrink-0 justify-center sm:justify-start">
              <AgentAvatar
                avatarId={avatar}
                name={name || alias}
                seed={agentCode}
                size={88}
                live
                className="shadow-[0_14px_30px_-18px_rgba(0,0,0,0.45)] ring-4 ring-background"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between text-[12px]">
                <span className="font-medium">名字</span>
                <span className="font-mono text-[11px] tabular-nums text-muted-foreground">{nameLen}/12</span>
              </div>
              <input
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError("");
                }}
                maxLength={12}
                placeholder={alias}
                aria-label="排行榜名字"
                className="mt-1.5 h-11 w-full rounded-xl border border-foreground/15 bg-background px-3.5 text-[13px] text-foreground outline-none transition placeholder:text-muted-foreground/60 focus:border-brand/50 focus:ring-2 focus:ring-brand/15"
              />
              <p className="mt-1.5 text-[11px] text-muted-foreground">2-12 个字，不能带联系方式；留空即匿名</p>
              {error && <p className="mt-1 text-[11px] text-rose-500">{error}</p>}
            </div>
          </div>

          <div className="mt-5">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium">头像</span>
              <button
                type="button"
                onClick={() => setBatch((b) => (b + 1) % batchCount)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground transition hover:text-foreground"
              >
                <RefreshCw className="size-3" /> 换一批
              </button>
            </div>
            <div className="mt-2.5 grid grid-cols-4 justify-items-center gap-2.5 sm:grid-cols-8">
              {batchPresets.map((p) => {
                const selected = p.id === avatar;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setAvatar(p.id)}
                    aria-label={`选择头像 ${p.id}`}
                    aria-pressed={selected}
                    className={cn(
                      "group relative grid place-items-center rounded-full p-0.5 transition-transform duration-200",
                      selected ? "ring-2 ring-brand ring-offset-2 ring-offset-background" : "hover:scale-105",
                    )}
                  >
                    <AgentAvatar avatarId={p.id} name={p.id} size={48} />
                    {selected && (
                      <span className="absolute -bottom-0.5 -right-0.5 grid size-4 place-items-center rounded-full bg-brand text-white ring-2 ring-background">
                        <Check className="size-2.5" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <p className="mt-2.5 text-[11px] text-muted-foreground">默认头像由几何花纹自动生成，暂不支持上传照片。</p>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-foreground/[0.07] bg-foreground/[0.02] px-5 py-4 sm:px-7">
          <button
            type="button"
            onClick={() => save("", "")}
            disabled={pending}
            className="text-[12px] font-medium text-muted-foreground transition hover:text-foreground disabled:opacity-50"
          >
            恢复匿名
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={pending}
              className="h-9 rounded-full border border-foreground/10 px-4 text-[12px] font-medium transition hover:bg-foreground/[0.04] disabled:opacity-50"
            >
              取消
            </button>
            <button
              type="button"
              onClick={() => save(name, avatar)}
              disabled={pending}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-gradient-to-r from-brand to-brand-2 px-5 text-[12px] font-medium text-white transition hover:opacity-90 disabled:opacity-50"
            >
              {pending && <Loader2 className="size-3.5 animate-spin" />}
              保存
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
