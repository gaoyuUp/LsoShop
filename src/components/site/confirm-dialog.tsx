"use client";

import { AlertTriangle, Info } from "lucide-react";
import type { ReactNode } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";

const TONE = {
  danger: {
    icon: AlertTriangle,
    iconBox: "bg-rose-500/10 text-rose-600 ring-rose-500/15 dark:text-rose-400",
    glow: "from-rose-500/[0.1]",
    action: "bg-rose-600 text-white hover:bg-rose-500",
  },
  info: {
    icon: Info,
    iconBox: "bg-brand/10 text-brand ring-brand/15",
    glow: "from-brand/[0.1]",
    action: "bg-foreground text-background hover:opacity-90",
  },
} as const;

export function ConfirmDialog({
  trigger,
  title,
  description,
  confirmText = "确认",
  cancelText = "取消",
  onConfirm,
  tone = "danger",
}: {
  trigger: ReactNode;
  title: string;
  description: ReactNode;
  confirmText?: string;
  cancelText?: string;
  onConfirm?: () => void;
  tone?: keyof typeof TONE;
}) {
  const style = TONE[tone];
  const Icon = style.icon;

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
      <AlertDialogContent className="max-w-[420px] gap-0 overflow-hidden rounded-[26px] data-[size=default]:sm:max-w-[420px] border border-foreground/10 bg-popover/95 p-0 shadow-[0_30px_80px_-24px_rgba(0,0,0,0.65)] backdrop-blur-xl">
        <div className="relative px-5 pb-5 pt-6 sm:px-6">
          <div className={cn("pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b to-transparent", style.glow)} />
          <div className={cn("relative grid size-11 place-items-center rounded-2xl ring-1", style.iconBox)}>
            <Icon className="size-5" />
          </div>
          <AlertDialogTitle className="relative mt-4 text-lg font-semibold tracking-tight">{title}</AlertDialogTitle>
          <AlertDialogDescription className="relative mt-1.5 max-h-[40vh] overflow-auto whitespace-pre-line text-[13px] leading-relaxed text-muted-foreground">
            {description}
          </AlertDialogDescription>
        </div>
        <div className="flex flex-col-reverse gap-2 border-t border-foreground/[0.07] bg-foreground/[0.02] px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
          <AlertDialogCancel className="h-10 rounded-xl border border-foreground/10 bg-transparent px-4 text-xs text-foreground hover:bg-foreground/[0.04]">
            {cancelText}
          </AlertDialogCancel>
          <AlertDialogAction className={cn("h-10 rounded-xl px-4 text-xs font-medium", style.action)} onClick={onConfirm}>
            {confirmText}
          </AlertDialogAction>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
