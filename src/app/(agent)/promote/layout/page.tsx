import { FlashBanner } from "@/components/flash-banner";
import { PromoteLayoutPicker } from "@/components/agent/promote-layout-picker";
import { readFlash } from "@/lib/flash";
import { requireAffiliate } from "@/lib/auth/affiliate-server";

export default async function AgentPromoteLayoutPage() {
  const [flash, agent] = await Promise.all([readFlash(), requireAffiliate()]);

  return (
    <div className="space-y-4">
      <FlashBanner flash={flash} />
      <h1 className="sr-only">导航设置</h1>
      <PromoteLayoutPicker current={agent.promoteNav === "top" ? "top" : "left"} />
    </div>
  );
}
