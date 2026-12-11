import { Radar } from "lucide-react";
import { RadarAdminNav } from "@/components/admin/radar-admin-nav";

/** 雷达后台统一头部：标题与子导航常驻，切换子页时不重排、不跳动 */
export default function RadarAdminLayout({ children }: LayoutProps<"/admin/radar">) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight">
            <Radar className="size-5 text-brand" />
            AI 雷达
          </h1>
          <p className="mt-1 text-[13px] text-muted-foreground">内容每 10 分钟从上游自动同步，这里以查看为主。</p>
        </div>
        <RadarAdminNav />
      </div>
      {children}
    </div>
  );
}
