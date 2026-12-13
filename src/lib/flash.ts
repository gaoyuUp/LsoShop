import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { FLASH_COOKIE, type Flash, type FlashTone } from "./flash-shared";

/**
 * 一次性提示（flash message）。
 *
 * 以前是把提示塞进 URL（`?error=xxx&saved=1`），问题是错误文案会进地址栏、
 * 进浏览器历史、截图外发时被带出去，中文还会被编码成一长串 %E4%B8...
 * 现在改为：action 里写一条短时 cookie，redirect 到干净地址，页面读取后渲染并清除。
 *
 * 只在 Server Action 里调用 setFlash（RSC 渲染期不允许写 cookie）。
 */
export async function setFlash(tone: FlashTone, text: string) {
  if (!text) return;
  const store = await cookies();
  store.set(FLASH_COOKIE, encodeURIComponent(JSON.stringify({ tone, text })), {
    path: "/",
    // 只活到下一次渲染，配合客户端清除，刷新不会重复提示
    maxAge: 30,
    sameSite: "lax",
  });
}

/** 页面渲染时读取；读不到返回 null */
export async function readFlash(): Promise<Flash | null> {
  const store = await cookies();
  const raw = store.get(FLASH_COOKIE)?.value;
  if (!raw) return null;
  try {
    const parsed = JSON.parse(decodeURIComponent(raw)) as Flash;
    if (!parsed?.text || !["ok", "warn", "error"].includes(parsed.tone)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export type { Flash, FlashTone };

/**
 * 写提示并跳转，一步到位。
 * 替代以前 `redirect(`${path}?error=${encodeURIComponent(msg)}`)` 的写法。
 */
export async function flashRedirect(path: string, tone: FlashTone, text: string): Promise<never> {
  await setFlash(tone, text);
  redirect(path);
}
