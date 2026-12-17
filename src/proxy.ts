import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, verifyAdminSession } from "@/lib/auth/session";
import { AFFILIATE_COOKIE, verifyAffiliateSession } from "@/lib/auth/affiliate";
import { normalizeAgentRef } from "@/lib/agent-ref";

const AFF_COOKIE = "lso_aff";

/** 写入归因 cookie：CODE:PRICECODE:SRC（空段留空），页面与下单接口会再次校验代理有效性 */
function withAffCookie(response: NextResponse, code: string, priceCode: string, src: string) {
  response.cookies.set(AFF_COOKIE, [code, priceCode, src].join(":"), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 30 * 86_400,
  });
  return response;
}

/** 主站导航页对应的代理店铺路由；不在列表里返回 null（主站保持原样） */
function storefrontPath(pathname: string, code: string): string | null {
  if (pathname === "/products") return `/r/${code}`;
  if (pathname.startsWith("/products/") || pathname === "/orders" || pathname.startsWith("/order/") || pathname === "/radar" || pathname.startsWith("/radar/")) {
    return `/r/${code}${pathname}`;
  }
  return null;
}

export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;

  // 推广链接：先写入归因 cookie，页面与下单接口都会再次校验代理有效性
  if (pathname.startsWith("/r/")) {
    const parts = pathname.split("/").filter(Boolean);
    const code = (parts[1] ?? "").slice(0, 16).toUpperCase();
    if (code) {
      const priceCode = (searchParams.get("pc") ?? "").slice(0, 16).toUpperCase();
      const src = (searchParams.get("src") ?? "").replace(/:/g, "-").slice(0, 40);
      return withAffCookie(NextResponse.next(), code, priceCode, src);
    }
    return NextResponse.next();
  }

  if (pathname === "/admin/login") return NextResponse.next();

  if (pathname === "/promote" || pathname.startsWith("/promote/")) {
    const affiliate = await verifyAffiliateSession(request.cookies.get(AFFILIATE_COOKIE)?.value);
    if (!affiliate) {
      const url = request.nextUrl.clone();
      url.pathname = "/join";
      url.search = "?login=1&next=/promote";
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  // 非后台页面：带 ?ref=CODE 的店铺导航页（订单 / 订单详情 / 雷达 / 商品）内部重写到 /r/:code 下渲染，
  // 这样这些页面也能沿用代理店铺风格（地址栏不变）；不带 ref 的主站页面完全保持平台默认
  if (!pathname.startsWith("/admin")) {
    const ref = normalizeAgentRef(searchParams.get("ref"));
    if (!ref) return NextResponse.next();
    const storefront = storefrontPath(pathname, ref);
    const response = storefront ? NextResponse.rewrite(new URL(storefront + request.nextUrl.search, request.url)) : NextResponse.next();
    const [currentCode] = (request.cookies.get(AFF_COOKIE)?.value ?? "").split(":");
    // 同一代理已归因：保留原有价格码与来源，不覆盖
    if (currentCode === ref) return response;
    const src = (searchParams.get("src") ?? "").replace(/:/g, "-").slice(0, 40);
    return withAffCookie(response, ref, "", src);
  }

  const session = await verifyAdminSession(request.cookies.get(ADMIN_COOKIE)?.value);
  if (!session) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin",
    "/admin/:path*",
    "/promote",
    "/promote/:path*",
    "/r/:path*",
    "/orders",
    "/order/:path*",
    "/radar",
    "/radar/:path*",
    "/products",
    "/products/:path*",
  ],
};
