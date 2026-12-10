"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGrid, Megaphone, Radar, ReceiptText } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "全部商品", icon: LayoutGrid, match: (p: string) => p === "/" || p.startsWith("/products/") || p.startsWith("/r/") },
  { href: "/radar", label: "AI雷达", icon: Radar, match: (p: string) => p.startsWith("/radar") },
  { href: "/orders", label: "我的订单", icon: ReceiptText, match: (p: string) => p === "/orders" || p.startsWith("/order/") },
  { href: "/promote", label: "推广中心", icon: Megaphone, match: (p: string) => p.startsWith("/promote") },
];

export function MobileBottomNav({
  showPromote = false,
  productsHref = "/#products",
  ordersHref = "/orders",
  radarHref = "/radar",
}: {
  showPromote?: boolean;
  productsHref?: string;
  ordersHref?: string;
  radarHref?: string;
}) {
  const pathname = usePathname();
  const items = showPromote ? NAV : NAV.filter((item) => item.href !== "/promote");

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(10px,env(safe-area-inset-bottom))] md:hidden">
      <div className="mx-auto flex max-w-[338px] items-center gap-0.5 rounded-[22px] border border-black/[0.07] bg-white/75 p-1 shadow-[0_12px_36px_-22px_rgba(30,20,80,0.5)] backdrop-blur-2xl dark:border-white/[0.12] dark:bg-[#15101f]/85">
        {items.map((item) => {
          const active = item.match(pathname);
          const Icon = item.icon;
          const href =
            item.href === "/"
              ? productsHref
              : item.href === "/orders"
                ? ordersHref
                : item.href === "/radar"
                  ? radarHref
                  : item.href;
          const className = cn(
            "relative flex h-10 min-w-0 flex-1 touch-manipulation flex-col items-center justify-center gap-0 rounded-[17px] text-[10px] transition-colors",
            active ? "font-medium text-brand" : "text-muted-foreground",
          );
          const content = (
            <>
              {active && (
                <span
                  aria-hidden
                  className="absolute inset-0 -z-10 rounded-[17px] bg-brand/[0.1] ring-1 ring-brand/10 dark:bg-brand/[0.16]"
                />
              )}
              <Icon className={cn("size-4", active ? "text-brand" : "text-muted-foreground/75")} />
              <span className="truncate">{item.label}</span>
            </>
          );
          // 跨路由跳到首页 #products 时用整页导航，避免部分移动端浏览器在客户端哈希跳转后缩放页面。
          if (item.href === "/" && pathname !== "/") {
            return (
              <a key={item.href} href={href} aria-current={active ? "page" : undefined} className={className}>
                {content}
              </a>
            );
          }
          return (
            <Link key={item.href} href={href} aria-current={active ? "page" : undefined} className={className}>
              {content}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
