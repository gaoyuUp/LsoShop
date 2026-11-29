import type { Metadata } from "next";
import { OrdersClient } from "@/components/site/orders-client";
import { getCurrentAffiliate } from "@/lib/auth/affiliate-server";
import { getDictionary } from "@/i18n";

export const metadata: Metadata = {
  title: "我的订单",
  description: "查看保存在本机的订单，或用订单号 + 查询口令 / 下单邮箱跨设备查询。",
  robots: { index: false, follow: false, nocache: true },
};

export default async function OrdersPage() {
  const t = getDictionary();
  const agent = await getCurrentAffiliate();
  return (
    <OrdersClient
      title={t.orders.title}
      desc={
        agent
          ? "代理账号已登录，新订单不会记录到本机；登录前的本机订单仍可在下方查看，自购/客户订单请在推广中心查看。"
          : t.orders.desc
      }
      agent={agent ? { nickname: agent.nickname, code: agent.code } : null}
    />
  );
}
