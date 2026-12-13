export function normalizeAgentRef(value: string | null | undefined) {
  return (value ?? "")
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(0, 16)
    .toUpperCase();
}

export function agentRefQuery(refCode: string) {
  return refCode ? `?ref=${encodeURIComponent(refCode)}` : "";
}

export function agentOrdersHref(refCode: string) {
  return `/orders${agentRefQuery(refCode)}`;
}

/**
 * 「全部商品」入口：代理链接下就是代理店铺本身（/r/:code 落地即商品页），
 * 没有代理码时走主站的 /products。
 */
export function agentProductsHref(refCode: string) {
  return refCode ? `/r/${refCode}` : "/products";
}

/**
 * 把代理码带进任意站内链接（保留原 query 与 hash）。
 * 例：withAgentRef("/radar?v=openai", "N4R748") → "/radar?v=openai&ref=N4R748"
 */
export function withAgentRef(href: string, refCode: string) {
  const code = normalizeAgentRef(refCode);
  if (!code) return href;
  const [beforeHash, hash = ""] = href.split("#");
  const [base, query = ""] = beforeHash.split("?");
  const params = new URLSearchParams(query);
  params.set("ref", code);
  const qs = params.toString();
  return `${base}${qs ? `?${qs}` : ""}${hash ? `#${hash}` : ""}`;
}
