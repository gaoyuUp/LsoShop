import OrderPage, { metadata } from "@/app/(shop)/order/[orderNo]/page";

export { metadata };

// 代理店铺内沿用主站订单详情页，页面外壳与店铺风格由 /r/[code] 布局提供；
// 把店铺入口码传下去，订单页里的「联系客服」才和店铺头部一致（代理客服，没配置回退平台客服）
export default async function AgentOrderPage({ params, searchParams }: PageProps<"/r/[code]/order/[orderNo]">) {
  const { code } = await params;
  return <OrderPage params={params} searchParams={searchParams} shopCode={code} />;
}
