import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ProductDetailView } from "@/components/site/product-detail-view";
import { loadAgentProductDetail } from "@/lib/product-detail";

export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

export default async function AgentProductPage({ params, searchParams }: PageProps<"/r/[code]/products/[slug]">) {
  await connection();
  const { code, slug } = await params;
  const sp = await searchParams;
  const pc = typeof sp.pc === "string" ? sp.pc : "";
  const detail = await loadAgentProductDetail(code, slug, pc);
  if (!detail) notFound();

  return <ProductDetailView {...detail} />;
}
