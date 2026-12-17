import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ModalGate } from "@/components/site/modal-gate";
import { ProductDetailView } from "@/components/site/product-detail-view";
import { loadMainProductDetail } from "@/lib/product-detail";

/** 从商品列表点进详情：拦截为列表之上的弹层，返回不刷新列表 */
export default async function ProductModalPage({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const { slug } = await params;
  const detail = await loadMainProductDetail(slug);
  if (!detail) notFound();
  return (
    <ModalGate path={`/products/${slug}`}>
      <ProductDetailView {...detail} overlay />
    </ModalGate>
  );
}
