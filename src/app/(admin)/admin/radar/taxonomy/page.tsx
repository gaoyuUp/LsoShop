import type { Metadata } from "next";
import Image from "next/image";
import { connection } from "next/server";
import { Plus, Tags, Trash2, UsersRound } from "lucide-react";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { RadarAdminNav } from "@/components/admin/radar-admin-nav";
import {
  createRadarAuthorAction,
  createRadarCategoryAction,
  deleteRadarAuthorAction,
  deleteRadarCategoryAction,
  updateRadarAuthorAction,
  updateRadarCategoryAction,
} from "@/lib/actions/radar";
import { getRadarTaxonomy } from "@/lib/radar";
import { VendorLogo, VENDOR_LOGO_SLUGS } from "@/components/site/radar/vendor-logos";

export const metadata: Metadata = { title: "雷达分类与账号" };

const cell =
  "h-8 w-full rounded-md border border-foreground/10 bg-background px-2 text-[12px] outline-none transition focus:border-transparent focus:ring-[1.5px] focus:ring-brand";
const saveBtn = "h-8 rounded-md border border-foreground/10 px-2 text-[11px] text-muted-foreground transition hover:border-foreground/25 hover:text-foreground";

export default async function RadarTaxonomyPage({ searchParams }: PageProps<"/admin/radar/taxonomy">) {
  await connection();
  const sp = await searchParams;
  const { categories, authors } = await getRadarTaxonomy();
  const categoryName = new Map(categories.map((c) => [c.id, c.name]));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <Tags className="size-5 text-brand" />
            雷达分类与账号
          </h1>
          <p className="mt-1 text-[13px] text-muted-foreground">厂商分类决定前台筛选栏，账号决定动态的署名与头像。</p>
        </div>
        <RadarAdminNav active="taxonomy" />
      </div>

      {sp.saved === "1" && (
        <p className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.07] px-3.5 py-2.5 text-[12px] text-emerald-600 dark:text-emerald-400">已保存</p>
      )}
      {typeof sp.error === "string" && (
        <p className="rounded-xl border border-rose-500/20 bg-rose-500/[0.07] px-3.5 py-2.5 text-[12px] text-rose-600 dark:text-rose-400">{sp.error}</p>
      )}

      {/* 分类 */}
      <section className="rounded-2xl border border-foreground/[0.07] bg-background/70 p-4 backdrop-blur sm:p-5">
        <h2 className="flex items-center gap-1.5 text-sm font-semibold">
          <Tags className="size-4" />
          厂商分类
          <span className="rounded-full bg-foreground/[0.05] px-2 py-0.5 font-mono text-[10px] text-muted-foreground">{categories.length}</span>
        </h2>

        <form action={createRadarCategoryAction} className="mt-3 grid gap-2 sm:grid-cols-[110px_1fr_110px_80px_auto]">
          <input name="slug" placeholder="标识 openai" className={cell} />
          <input name="name" placeholder="名称 OpenAI" className={cell} />
          <input name="color" placeholder="#10a37f" className={cell} />
          <input name="sort" type="number" placeholder="排序" className={cell} />
          <button type="submit" className="inline-flex h-8 items-center gap-1 rounded-md bg-foreground px-3 text-[11px] font-medium text-background">
            <Plus className="size-3" />
            添加分类
          </button>
        </form>

        <div className="mt-3 space-y-1.5">
          {categories.map((c) => (
            <div key={c.id} className="grid items-center gap-2 rounded-lg border border-foreground/[0.06] p-2 sm:grid-cols-[24px_110px_1fr_110px_70px_60px_auto]">
              <span className="grid size-4 place-items-center rounded-full border border-foreground/10 bg-foreground/[0.03]">
                {VENDOR_LOGO_SLUGS.includes(c.slug as (typeof VENDOR_LOGO_SLUGS)[number]) ? (
                  <VendorLogo slug={c.slug} className="size-2.5" />
                ) : (
                  <span className="size-2 rounded-full" style={{ backgroundColor: c.color }} />
                )}
              </span>
              <span className="font-mono text-[11px] text-muted-foreground">{c.slug}</span>
              <form action={updateRadarCategoryAction} id={`cat-${c.id}`} className="contents">
                <input type="hidden" name="id" value={c.id} />
                <input name="name" defaultValue={c.name} className={cell} />
                <input name="color" defaultValue={c.color} className={cell} />
                <input name="sort" type="number" defaultValue={c.sort} className={cell} />
                <label className="flex items-center gap-1 text-[11px] text-muted-foreground">
                  <input type="checkbox" name="enabled" value="1" defaultChecked={c.enabled} className="size-3 accent-[var(--brand)]" />
                  启用
                </label>
              </form>
              <div className="flex items-center justify-end gap-1">
                <button type="submit" form={`cat-${c.id}`} className={saveBtn}>
                  保存
                </button>
                <form action={deleteRadarCategoryAction}>
                  <input type="hidden" name="id" value={c.id} />
                  <ConfirmSubmit
                    message={`确定删除分类「${c.name}」吗？`}
                    dialogTitle="删除分类？"
                    confirmText="删除"
                    className="grid size-7 place-items-center rounded-md text-muted-foreground transition hover:bg-rose-500/10 hover:text-rose-500"
                  >
                    <Trash2 className="size-3" />
                  </ConfirmSubmit>
                </form>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 账号 */}
      <section className="rounded-2xl border border-foreground/[0.07] bg-background/70 p-4 backdrop-blur sm:p-5">
        <h2 className="flex items-center gap-1.5 text-sm font-semibold">
          <UsersRound className="size-4" />
          追踪账号
          <span className="rounded-full bg-foreground/[0.05] px-2 py-0.5 font-mono text-[10px] text-muted-foreground">{authors.length}</span>
        </h2>

        <form action={createRadarAuthorAction} className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_1fr_120px_140px_auto]">
          <input name="handle" placeholder="用户名 poteto" className={cell} />
          <input name="name" placeholder="显示名 Lauren Tan" className={cell} />
          <input name="roleZh" placeholder="中文职位" className={cell} />
          <select name="categoryId" className={cell} defaultValue={categories[0]?.id ?? ""}>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <input name="avatar" placeholder="/radar/avatars/xx.webp" className={cell} />
          <button type="submit" className="inline-flex h-8 items-center gap-1 rounded-md bg-foreground px-3 text-[11px] font-medium text-background">
            <Plus className="size-3" />
            添加账号
          </button>
        </form>

        <div className="mt-3 space-y-1.5">
          {authors.map((a) => (
            <div
              key={a.id}
              className="grid items-center gap-2 rounded-lg border border-foreground/[0.06] p-2 lg:grid-cols-[150px_1fr_1fr_1fr_60px_56px_auto]"
            >
              <div className="flex min-w-0 items-center gap-2">
                {a.avatar ? (
                  <Image src={a.avatar} alt={a.name} width={28} height={28} className="size-7 shrink-0 rounded-full object-cover ring-1 ring-foreground/10" />
                ) : (
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-foreground/[0.06] text-[10px] text-muted-foreground">
                    {a.name.slice(0, 1)}
                  </span>
                )}
                <div className="min-w-0">
                  <div className="truncate text-[12px] font-medium">{a.name}</div>
                  <div className="truncate font-mono text-[10px] text-muted-foreground">@{a.handle}</div>
                </div>
              </div>

              <form action={updateRadarAuthorAction} id={`au-${a.id}`} className="contents">
                <input type="hidden" name="id" value={a.id} />
                <input type="hidden" name="handle" value={a.handle} />
                <input type="hidden" name="avatar" value={a.avatar} />
                <input type="hidden" name="company" value={a.company} />
                <input type="hidden" name="roleEn" value={a.roleEn} />
                <input name="name" defaultValue={a.name} className={cell} />
                <input name="roleZh" defaultValue={a.roleZh} className={cell} placeholder="中文职位" />
                <select name="categoryId" defaultValue={a.categoryId} className={cell}>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <input name="sort" type="number" defaultValue={a.sort} className={cell} />
                <label className="flex items-center gap-1 text-[11px] text-muted-foreground">
                  <input type="checkbox" name="enabled" value="1" defaultChecked={a.enabled} className="size-3 accent-[var(--brand)]" />
                  启用
                </label>
              </form>

              <div className="flex items-center justify-end gap-1">
                <span className="mr-auto text-[10px] text-muted-foreground">{categoryName.get(a.categoryId)}</span>
                <button type="submit" form={`au-${a.id}`} className={saveBtn}>
                  保存
                </button>
                <form action={deleteRadarAuthorAction}>
                  <input type="hidden" name="id" value={a.id} />
                  <ConfirmSubmit
                    message={`确定删除账号 @${a.handle} 吗？`}
                    dialogTitle="删除账号？"
                    confirmText="删除"
                    className="grid size-7 place-items-center rounded-md text-muted-foreground transition hover:bg-rose-500/10 hover:text-rose-500"
                  >
                    <Trash2 className="size-3" />
                  </ConfirmSubmit>
                </form>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
