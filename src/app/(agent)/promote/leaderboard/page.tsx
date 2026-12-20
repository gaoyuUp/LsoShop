import { agentLeaderboard } from "@/lib/affiliate";
import { getListedProducts } from "@/lib/catalog";
import { requireAffiliate } from "@/lib/auth/affiliate-server";
import { LeaderboardView } from "@/components/agent/leaderboard-view";

const PERIODS = [1, 7, 30, 0] as const;

export default async function AgentLeaderboardPage({ searchParams }: PageProps<"/promote/leaderboard">) {
  const agent = await requireAffiliate();
  const sp = await searchParams;
  const productId = Number(sp.product);
  const metric = sp.metric === "orders" ? "orders" : "revenue";
  const period = (PERIODS as readonly number[]).includes(Number(sp.days)) ? (Number(sp.days) as 0 | 1 | 7 | 30) : 30;
  const [products, rows] = await Promise.all([
    getListedProducts(),
    agentLeaderboard({ productId: productId > 0 ? productId : undefined, metric, days: period }),
  ]);

  return (
    <div className="space-y-4">
      <h1 className="sr-only">排行榜</h1>
      <LeaderboardView
        products={products.map((p) => ({ id: p.id, name: p.name }))}
        rows={rows}
        agentId={agent.id}
        agentName={agent.nickname}
        agentCode={agent.code}
        agentAvatar={agent.avatar}
        productId={productId > 0 ? productId : 0}
        metric={metric}
        days={period}
      />
    </div>
  );
}
