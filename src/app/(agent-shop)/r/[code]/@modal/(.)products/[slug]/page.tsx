import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ModalGate } from "@/components/site/modal-gate";
import { ProductDetailView } from "@/components/site/product-detail-view";
import { loadAgentProductDetail } from "@/lib/product-detail";

/** 代理店铺列表点进详情：拦截为店铺主题下的弹层 */
export default async function AgentProductModalPage({
  params,
  searchParams,
}: {
  params: Promise<{ code: string; slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await connection();
  const [{ code, slug }, sp] = await Promise.all([params, searchParams]);
  const pc = typeof sp.pc === "string" ? sp.pc : "";
  const detail = await loadAgentProductDetail(code, slug, pc);
  if (!detail) notFound();
  return (
    <ModalGate path={`/r/${code}/products/${slug}`}>
      <ProductDetailView {...detail} overlay />
    </ModalGate>
  );
}
