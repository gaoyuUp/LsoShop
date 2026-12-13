import { CloudCog, Download, KeyRound, ShieldCheck, UploadCloud } from "lucide-react";
import { CopyButton } from "@/components/admin/copy-button";
import { SubmitButton } from "@/components/admin/submit-button";
import { changePasswordAction } from "@/lib/actions/settings";

const COMMANDS = [
  { title: "导出数据库（本地 / 线上）", cmd: "pnpm db:export", desc: "生成 backups/lsoshop-日期.sql，可直接导入线上 MySQL" },
  { title: "初始化 / 升级数据库", cmd: "pnpm db:setup", desc: "自动建库、执行迁移并创建管理员与初始商品" },
  { title: "生产构建与启动", cmd: "pnpm build && pnpm start", desc: "Next.js standalone 输出，适合 Node 服务器部署" },
];

export function SystemPanel({ username, uploadDir }: { username: string; uploadDir: string }) {
  return (
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
      <div className="space-y-4">
        <section className="rounded-2xl border border-foreground/[0.07] bg-background/70 p-4 backdrop-blur sm:p-5">
          <div className="flex items-start gap-3">
            <span className="grid size-8 place-items-center rounded-lg bg-violet-500/10 text-violet-600 dark:text-violet-400">
              <KeyRound className="size-4" />
            </span>
            <div>
              <h3 className="text-sm font-semibold">账号安全</h3>
              <p className="mt-0.5 text-[13px] text-muted-foreground">
                当前管理员 <span className="font-mono text-foreground">{username}</span>
              </p>
            </div>
          </div>
          <form action={changePasswordAction} className="mt-4 space-y-3">
            <label className="block">
              <span className="mb-1.5 block text-[12px] font-medium text-muted-foreground">当前密码</span>
              <input
                name="current"
                type="password"
                autoComplete="current-password"
                required
                className="h-9 w-full rounded-lg border border-foreground/10 bg-background px-3 text-xs outline-none transition focus:border-transparent focus:ring-[1.5px] focus:ring-brand"
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-[12px] font-medium text-muted-foreground">新密码</span>
                <input
                  name="next"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  placeholder="至少 8 位"
                  className="h-9 w-full rounded-lg border border-foreground/10 bg-background px-3 text-xs outline-none transition placeholder:text-muted-foreground/50 focus:border-transparent focus:ring-[1.5px] focus:ring-brand"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[12px] font-medium text-muted-foreground">确认新密码</span>
                <input
                  name="confirm"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  className="h-9 w-full rounded-lg border border-foreground/10 bg-background px-3 text-xs outline-none transition focus:border-transparent focus:ring-[1.5px] focus:ring-brand"
                />
              </label>
            </div>
            <div className="flex justify-end">
              <SubmitButton variant="outline" pendingText="更新中…">
                <ShieldCheck className="mr-1 size-3.5" />
                更新密码
              </SubmitButton>
            </div>
          </form>
        </section>

        <section className="rounded-2xl border border-foreground/[0.07] bg-background/70 p-4 text-[12px] leading-relaxed text-muted-foreground backdrop-blur">
          <div className="flex items-center gap-2 text-[13px] font-medium text-foreground">
            <Download className="size-3.5" />
            备份建议
          </div>
          <p className="mt-2">
            每周执行一次 <code className="rounded bg-foreground/[0.06] px-1 font-mono">pnpm db:export</code>，并备份{" "}
            <code className="rounded bg-foreground/[0.06] px-1 font-mono">storage/</code> 目录与{" "}
            <code className="rounded bg-foreground/[0.06] px-1 font-mono">.env.local</code>。导出的 SQL 文件包含商品、规格、库存、订单与邮件记录。
          </p>
        </section>
      </div>

      <section className="rounded-2xl border border-foreground/[0.07] bg-background/70 p-4 backdrop-blur sm:p-5">
        <div className="flex items-start gap-3">
          <span className="grid size-8 place-items-center rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400">
            <CloudCog className="size-4" />
          </span>
          <div>
            <h3 className="text-sm font-semibold">部署与备份</h3>
            <p className="mt-0.5 text-[13px] text-muted-foreground">上线时只需迁移数据库、上传代码与配置环境变量</p>
          </div>
        </div>

        <div className="mt-4 space-y-2.5">
          {COMMANDS.map((item) => (
            <div key={item.cmd} className="rounded-xl border border-foreground/[0.06] bg-foreground/[0.015] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[13px] font-medium">{item.title}</span>
                <div className="flex items-center gap-1">
                  <code className="rounded bg-foreground/[0.06] px-2 py-1 font-mono text-[12px]">{item.cmd}</code>
                  <CopyButton text={item.cmd} />
                </div>
              </div>
              <p className="mt-1 text-[12px] text-muted-foreground">{item.desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-500/15 bg-amber-500/[0.04] px-3 py-2.5 text-[12px] leading-relaxed text-amber-700 dark:text-amber-300">
          <UploadCloud className="mt-0.5 size-3.5 shrink-0" />
          <p>
            商品图片保存在 <code className="rounded bg-amber-500/10 px-1 font-mono">{uploadDir}</code>
            ，备份数据库时请一并备份该目录，避免线上图片丢失。环境变量请从本地 <code className="rounded bg-amber-500/10 px-1 font-mono">.env.local</code> 迁移到线上。
          </p>
        </div>
      </section>
    </div>
  );
}
