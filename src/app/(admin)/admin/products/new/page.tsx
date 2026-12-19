import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { ProductForm } from "@/components/admin/product-form";
import { readFlash } from "@/lib/flash";
import { FlashBanner } from "@/components/flash-banner";
import { createProductAction } from "@/lib/actions/products";
import { listCategoryOptions } from "@/lib/admin-data";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "新建商品" };

const STEPS = [
  { n: 1, label: "填写基础信息", current: true },
  { n: 2, label: "添加规格与价格", current: false },
  { n: 3, label: "上架销售", current: false },
];

export default async function NewProductPage() {
  const flash = await readFlash();
  const categories = await listCategoryOptions();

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
        <span className="text-[12px] text-muted-foreground">创建后会自动跳转到「规格与价格」</span>
      </div>

      <div className="rounded-2xl border border-foreground/[0.07] bg-background/70 p-4 backdrop-blur sm:p-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          {STEPS.map((step, i) => (
            <div key={step.label} className="flex items-center gap-2">
              {i > 0 && <ChevronRight className="size-3.5 text-muted-foreground/40" />}
              <span
                className={cn(
                  "grid size-6 place-items-center rounded-full font-mono text-[11px]",
                  step.current ? "bg-brand text-white" : "bg-foreground/[0.06] text-muted-foreground",
                )}
              >
                {step.n}
              </span>
              <span className={cn("text-[13px]", step.current ? "font-medium text-foreground" : "text-muted-foreground")}>{step.label}</span>
            </div>
          ))}
        </div>
        <p className="mt-2.5 text-[12px] leading-relaxed text-muted-foreground">
          先填商品名称、分类、展示信息与商品图即可创建；创建后自动进入「规格与价格」添加规格、价格和库存，商品有规格后才会出现在前台。
        </p>
      </div>

      <ProductForm action={createProductAction} mode="create" categories={categories} compact />
    </div>
  );
}
