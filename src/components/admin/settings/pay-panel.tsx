import { CircleDashed, KeyRound, Save, ShieldCheck, WalletCards } from "lucide-react";
import { SubmitButton } from "@/components/admin/submit-button";
import { saveAlipaySettingsAction, testAlipayAction } from "@/lib/actions/settings";
import { ALIPAY_GATEWAY_PROD, ALIPAY_GATEWAY_SANDBOX, type getAlipayStatus } from "@/lib/payment/config";

type PayStatus = Awaited<ReturnType<typeof getAlipayStatus>>;

export function PayPanel({ pay }: { pay: PayStatus }) {
  return (
    <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <section className="rounded-2xl border border-foreground/[0.07] bg-background/70 p-4 backdrop-blur sm:p-5">
        <div className="flex items-start gap-3">
          <span className="grid size-8 place-items-center rounded-lg bg-[#1677ff]/10 text-[#1677ff]">
            <WalletCards className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-semibold">支付渠道</h3>
              <span
                className={
                  pay.ready
                    ? "rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400"
                    : pay.mode === "alipay"
                      ? "rounded-full bg-rose-500/10 px-2 py-0.5 text-[11px] font-medium text-rose-600 dark:text-rose-400"
                      : "rounded-full bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-600 dark:text-amber-400"
                }
              >
                {pay.ready ? "真实收款中" : pay.mode === "alipay" ? `配置不完整（缺 ${pay.missing.join("、")}）` : "模拟支付"}
              </span>
              {pay.mode === "alipay" && (
                <span className="rounded-full bg-foreground/[0.06] px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                  跳转收银台 · {pay.sandbox ? "沙箱环境" : "正式环境"}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-[13px] text-muted-foreground">支付宝参数在后台配置即可生效，换密钥、切沙箱 / 正式都不需要改代码重启。</p>
          </div>
        </div>

        <form action={saveAlipaySettingsAction} className="mt-4 space-y-3">
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-foreground/10 bg-foreground/[0.015] p-3 transition has-checked:border-brand/40 has-checked:bg-brand/[0.06]">
              <input type="radio" name="payMode" value="mock" defaultChecked={pay.mode === "mock"} className="mt-0.5 size-3.5 accent-[var(--brand)]" />
              <span className="min-w-0">
                <span className="block text-xs font-medium">模拟支付</span>
                <span className="mt-0.5 block text-[11px] leading-relaxed text-muted-foreground">订单页展示占位二维码 +「模拟支付成功」按钮，用于流程联调</span>
              </span>
            </label>
            <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-foreground/10 bg-foreground/[0.015] p-3 transition has-checked:border-brand/40 has-checked:bg-brand/[0.06]">
              <input type="radio" name="payMode" value="alipay" defaultChecked={pay.mode === "alipay"} className="mt-0.5 size-3.5 accent-[var(--brand)]" />
              <span className="min-w-0">
                <span className="block text-xs font-medium">支付宝网站支付（跳转收银台）</span>
                <span className="mt-0.5 block text-[11px] leading-relaxed text-muted-foreground">电脑 / 手机跳转支付宝收银台付款，需签约「电脑网站支付 / 手机网站支付」</span>
              </span>
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium">App ID</span>
              <input
                name="alipayAppId"
                defaultValue={pay.appId}
                maxLength={64}
                inputMode="numeric"
                placeholder="2021xxxxxxxxxxxx"
                className="h-9 w-full rounded-lg border border-foreground/10 bg-background px-3 font-mono text-xs outline-none transition placeholder:font-sans placeholder:text-muted-foreground/50 focus:border-transparent focus:ring-[1.5px] focus:ring-brand"
              />
              <span className="mt-1 block text-[12px] text-muted-foreground">开放平台应用详情页的 APPID（16 位数字）</span>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium">网关地址</span>
              <input
                name="alipayGateway"
                defaultValue={pay.gateway}
                list="alipay-gateway-presets"
                maxLength={191}
                className="h-9 w-full rounded-lg border border-foreground/10 bg-background px-3 font-mono text-[11px] outline-none transition focus:border-transparent focus:ring-[1.5px] focus:ring-brand"
              />
              <datalist id="alipay-gateway-presets">
                <option value={ALIPAY_GATEWAY_PROD}>正式环境</option>
                <option value={ALIPAY_GATEWAY_SANDBOX}>沙箱环境</option>
              </datalist>
              <span className="mt-1 block text-[12px] text-muted-foreground">沙箱联调用沙箱网关，上线换正式网关即可</span>
            </label>
          </div>

          <label className="block">
            <span className="mb-1.5 flex items-center gap-1.5 text-xs font-medium">
              <KeyRound className="size-3.5 text-muted-foreground" />
              应用私钥
              {pay.privateKeySet && <span className="rounded bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">已配置</span>}
            </span>
            <textarea
              name="alipayPrivateKey"
              rows={3}
              placeholder={pay.privateKeySet ? "已配置，留空则保持不变" : "粘贴「应用私钥」（支持单行 base64 或完整 PEM）"}
              className="w-full resize-y break-all rounded-xl border border-foreground/10 bg-background px-3 py-2 font-mono text-[11px] leading-relaxed outline-none transition placeholder:font-sans placeholder:text-muted-foreground/50 focus:border-transparent focus:ring-[1.5px] focus:ring-brand"
            />
            <span className="mt-1 block text-[12px] leading-relaxed text-muted-foreground">
              加密后存入数据库，页面不会回显；更换 <code className="rounded bg-foreground/[0.06] px-1 font-mono">AUTH_SECRET</code> 后需要重新填写。
              {pay.privateKeySet && (
                <label className="ml-2 inline-flex cursor-pointer items-center gap-1 text-rose-500">
                  <input type="checkbox" name="clearAlipayPrivateKey" value="1" className="size-3 accent-rose-500" />
                  清除已保存的私钥
                </label>
              )}
            </span>
          </label>

          <label className="block">
            <span className="mb-1.5 flex items-center gap-1.5 text-xs font-medium">
              <ShieldCheck className="size-3.5 text-muted-foreground" />
              支付宝公钥
              {pay.publicKeySet && <span className="rounded bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">已配置</span>}
            </span>
            <textarea
              name="alipayPublicKey"
              rows={3}
              placeholder="粘贴开放平台上的「支付宝公钥」，用于校验异步通知签名"
              className="w-full resize-y break-all rounded-xl border border-foreground/10 bg-background px-3 py-2 font-mono text-[11px] leading-relaxed outline-none transition placeholder:font-sans placeholder:text-muted-foreground/50 focus:border-transparent focus:ring-[1.5px] focus:ring-brand"
            />
            <span className="mt-1 block text-[12px] text-muted-foreground">
              注意不是「应用公钥」；填错会导致异步通知验签失败、订单不自动发货
              {pay.publicKeySet && (
                <label className="ml-2 inline-flex cursor-pointer items-center gap-1 text-rose-500">
                  <input type="checkbox" name="clearAlipayPublicKey" value="1" className="size-3 accent-rose-500" />
                  清除已保存的公钥
                </label>
              )}
            </span>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium">异步通知地址</span>
            <input
              name="alipayNotifyUrl"
              defaultValue={pay.notifyUrlCustom ? pay.notifyUrl : ""}
              maxLength={191}
              placeholder={pay.notifyUrl}
              className="h-9 w-full rounded-lg border border-foreground/10 bg-background px-3 font-mono text-[11px] outline-none transition placeholder:text-muted-foreground/50 focus:border-transparent focus:ring-[1.5px] focus:ring-brand"
            />
            <span className="mt-1 block text-[12px] leading-relaxed text-muted-foreground">
              留空时自动使用上方灰字地址（由 <code className="rounded bg-foreground/[0.06] px-1 font-mono">SITE_URL</code> 拼接）。必须是公网可访问的 HTTPS 地址，支付宝无法回调 http / localhost。
              {!pay.notifyReachable && <span className="ml-1 text-amber-600 dark:text-amber-400">当前地址不满足公网 HTTPS 条件，付款后不会自动发货。</span>}
            </span>
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              {pay.source === "env" ? "当前生效值来自服务器环境变量，保存后以数据库配置为准。" : pay.source === "admin" ? "当前生效值来自后台配置。" : "尚未配置。"}
            </p>
            <SubmitButton pendingText="保存中…">
              <Save className="mr-1 size-3.5" />
              保存支付配置
            </SubmitButton>
          </div>
        </form>
      </section>

      <div className="space-y-4">
        <section className="rounded-2xl border border-foreground/[0.07] bg-background/70 p-4 backdrop-blur sm:p-5">
          <div className="flex items-start gap-3">
            <span className="grid size-8 place-items-center rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400">
              <CircleDashed className="size-4" />
            </span>
            <div>
              <h3 className="text-sm font-semibold">连通性测试</h3>
              <p className="mt-0.5 text-[13px] leading-relaxed text-muted-foreground">向支付宝查询一个不存在的测试订单，验证网关、App ID 与签名，不产生任何真实交易。</p>
            </div>
          </div>
          <form action={testAlipayAction} className="mt-4">
            <SubmitButton variant="outline" pendingText="测试中…" className="h-9 w-full">
              <CircleDashed className="mr-1 size-3.5" />
              测试支付宝连通性
            </SubmitButton>
          </form>
          <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">请先保存配置再测试。返回「交易不存在」属正常，说明签名已被支付宝接受。</p>
        </section>

        <section className="rounded-2xl border border-foreground/[0.07] bg-background/70 p-4 text-[12px] leading-relaxed text-muted-foreground backdrop-blur">
          <h3 className="text-sm font-semibold text-foreground">接入顺序</h3>
          <ol className="mt-2.5 list-decimal space-y-1.5 pl-4">
            <li>开放平台创建应用，签约「电脑网站支付」「手机网站支付」</li>
            <li>用密钥工具生成密钥，上传应用公钥</li>
            <li>把 APPID、应用私钥、支付宝公钥填到左边</li>
            <li>保存 → 连通性测试通过后切到「支付宝网站支付（跳转收银台）」</li>
          </ol>
          <p className="mt-3 rounded-lg bg-amber-500/[0.06] px-2.5 py-2 text-[11px] text-amber-700 dark:text-amber-300">
            回调地址必须是公网 HTTPS 域名。本地联调请用 HTTPS 隧道，不能填 localhost。
          </p>
        </section>
      </div>
    </div>
  );
}
