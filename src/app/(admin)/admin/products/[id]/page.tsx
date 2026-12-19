import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, Copy, ExternalLink, ShoppingBag, Trash2 } from "lucide-react";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { readFlash } from "@/lib/flash";
import { FlashBanner } from "@/components/flash-banner";
import { ProductForm } from "@/components/admin/product-form";
import { ProductTabs } from "@/components/admin/product-tabs";
import { VariantsEditor } from "@/components/admin/variants-editor";
import { deleteProductAction, duplicateProductAction, updateProductAction } from "@/lib/actions/products";
import { getAdminProduct, listCategoryOptions } from "@/lib/admin-data";

export const metadata: Metadata = { title: "编辑商品" };

export default async function EditProductPage({ params, searchParams }: PageProps<"/admin/products/[id]">) {
  await connection();
  const flash = await readFlash();
  const { id } = await params;
  const sp = await searchParams;
  const initialTab = typeof sp.tab === "string" ? sp.tab : undefined;
  const [product, categories] = await Promise.all([getAdminProduct(Number(id)), listCategoryOptions()]);
  if (!product) notFound();

  return (
    <div className="space-y-4">
      <FlashBanner flash={flash} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/admin/products"
          className="inline-flex items-center gap-1.5 rounded-full px-1 py-1 text-xs text-muted-foreground transition hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          返回商品列表
        </Link>
        <div className="flex items-center gap-2 text-[12px] text-muted-foreground">
          <span className="font-mono">ID #{product.id}</span>
          <span className="h-3 w-px bg-foreground/10" />
          <span className="font-mono">/products/{product.slug}</span>
          <Link
            href={`/products/${product.slug}`}
            target="_blank"
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 transition hover:bg-foreground/[0.05] hover:text-foreground"
          >
            <ExternalLink className="size-3" />
            前台查看
          </Link>
        </div>
      </div>

      <ProductTabs
        initialKey={initialTab}
        tabs={[
          {
            key: "info",
            label: "商品信息",
            content: (
              <ProductForm
                action={updateProductAction}
                mode="edit"
                categories={categories}
                values={{
                  id: product.id,
                  categoryId: product.categoryId,
                  name: product.name,
                  slug: product.slug,
                  subtitle: product.subtitle,
                  badge: product.badge,
                  description: product.description ?? "",
                  image: product.image,
                  deliveryHint: product.deliveryHint,
                  warnings: product.warnings ?? [],
                  notes: product.notes ?? [],
                  requireEmail: product.requireEmail,
                  buyerInputLabel: product.buyerInputLabel,
                  buyerInputPlaceholder: product.buyerInputPlaceholder,
                  buyerInputHint: product.buyerInputHint,
                  buyerInputLength: product.buyerInputLength,
                  isExpiring: product.isExpiring,
                  validityDays: product.validityDays || 30,
                  listed: product.listed,
                  sort: product.sort,
                }}
              />
            ),
          },
          {
            key: "variants",
            label: "规格与价格",
            badge: String(product.variants.length),
            content: <VariantsEditor productId={product.id} variants={product.variants} />,
          },
          {
            key: "more",
            label: "复制与删除",
            content: (
              <div className="space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="flex items-center justify-between gap-3 rounded-2xl border border-foreground/[0.07] bg-background/70 p-4">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-medium">
                        <Copy className="size-3.5 text-muted-foreground" />
                        复制商品
                      </div>
                      <p className="mt-1 text-[12px] text-muted-foreground">连同规格复制一份，默认下架，方便快速上新品</p>
                    </div>
                    <form action={duplicateProductAction}>
                      <input type="hidden" name="id" value={product.id} />
                      <button
                        type="submit"
                        className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-foreground/10 px-3 text-[13px] transition hover:border-foreground/25"
                      >
                        复制
                      </button>
                    </form>
                  </div>
                  <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-500/15 bg-rose-500/[0.03] p-4">
                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400">
                        <Trash2 className="size-3.5" />
                        删除商品
                      </div>
                      <p className="mt-1 text-[12px] text-muted-foreground">已有订单的商品无法删除，建议下架保留数据</p>
                    </div>
                    <form action={deleteProductAction}>
                      <input type="hidden" name="id" value={product.id} />
                      <ConfirmSubmit
                        message={`确定删除「${product.name}」吗？\n\n商品、规格和未售出的库存都会被删除，此操作不可恢复。已有订单时无法删除。`}
                        dialogTitle="删除商品？"
                        confirmText="确认删除"
                        className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-rose-500/10 px-3 text-[13px] text-rose-600 transition hover:bg-rose-500/15 dark:text-rose-400"
                      >
                        删除
                      </ConfirmSubmit>
                    </form>
                  </div>
                </div>
                <p className="px-1 text-[12px] text-muted-foreground">提示：复制后的商品默认下架，确认规格与价格后再手动上架。</p>
              </div>
            ),
          },
        ]}
      />

      <div className="flex items-center justify-center gap-2 pb-2 text-[12px] text-muted-foreground">
        <ShoppingBag className="size-3" />
        商品编辑与规格修改会立即同步到前台，无需重新部署
      </div>
    </div>
  );
}
