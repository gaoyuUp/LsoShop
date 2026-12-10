import { ArrowUpRight, Link2, Quote } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * 正文里的富文本：@提及、#标签、链接都要有样式，
 * 不能像原来那样直接把「[Quoted @xxx]:」原样打出来。
 */
const TOKEN_RE = /(https?:\/\/[^\s<>"'）)，。；]+)|(@[A-Za-z0-9_]{2,30})|(#[\p{L}\p{N}_-]{1,24})/gu;

type Token = { type: "text" | "url" | "mention" | "tag"; value: string };

export function tokenize(text: string): Token[] {
  const tokens: Token[] = [];
  let last = 0;
  for (const match of text.matchAll(TOKEN_RE)) {
    const index = match.index ?? 0;
    if (index > last) tokens.push({ type: "text", value: text.slice(last, index) });
    const raw = match[0];
    tokens.push({
      type: raw.startsWith("http") ? "url" : raw.startsWith("@") ? "mention" : "tag",
      value: raw,
    });
    last = index + raw.length;
  }
  if (last < text.length) tokens.push({ type: "text", value: text.slice(last) });
  return tokens;
}

/** 长链接显示成「域名/路径…」 */
function prettyUrl(url: string) {
  const clean = url.replace(/^https?:\/\//, "").replace(/\/$/, "");
  return clean.length > 46 ? `${clean.slice(0, 45)}…` : clean;
}

const onlyUrlRe = /^https?:\/\/\S+$/;

/** 引用块：来源站把引用写成「[Quoted @handle]: 正文」，这里拆成独立卡片 */
export function splitQuoted(body: string): { main: string; quote: { handle: string; text: string } | null } {
  const match = /\[Quoted @([A-Za-z0-9_]+)\]:\s*([\s\S]*)$/.exec(body);
  if (!match) return { main: body.trim(), quote: null };
  return {
    main: body.slice(0, match.index).trim(),
    quote: { handle: match[1], text: match[2].trim() },
  };
}

function Inline({ text, tone }: { text: string; tone: "muted" | "strong" }) {
  return (
    <>
      {tokenize(text).map((token, index) => {
        if (token.type === "url") {
          return (
            <a
              key={index}
              href={token.value}
              target="_blank"
              rel="noreferrer noopener nofollow"
              className="break-all text-brand/90 underline decoration-brand/30 underline-offset-2 transition-colors hover:text-brand hover:decoration-brand"
            >
              {prettyUrl(token.value)}
            </a>
          );
        }
        if (token.type === "mention") {
          return (
            <span key={index} className="font-medium text-brand/90">
              {token.value}
            </span>
          );
        }
        if (token.type === "tag") {
          return (
            <span key={index} className="font-medium text-brand/75">
              {token.value}
            </span>
          );
        }
        return (
          <span key={index} className={tone === "strong" ? "text-foreground/90" : undefined}>
            {token.value}
          </span>
        );
      })}
    </>
  );
}

/** 段落数组：空行分段，段内保留换行 */
function paragraphs(text: string) {
  return text
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean);
}

export function RichBody({ text, tone = "muted" }: { text: string; tone?: "muted" | "strong" }) {
  return (
    <div className="space-y-2.5">
      {paragraphs(text).map((para, index) =>
        onlyUrlRe.test(para) ? (
          <a
            key={index}
            href={para}
            target="_blank"
            rel="noreferrer noopener nofollow"
            className="flex w-fit max-w-full items-center gap-1.5 rounded-lg border border-foreground/10 bg-foreground/[0.03] px-2.5 py-1 text-[11px] font-medium text-foreground/80 transition-colors hover:border-brand/40 hover:text-brand"
          >
            <Link2 className="size-3 shrink-0 text-muted-foreground" />
            <span className="truncate font-mono">{prettyUrl(para)}</span>
            <ArrowUpRight className="size-3 shrink-0 opacity-70" />
          </a>
        ) : (
          <p
            key={index}
            className={cn(
              "whitespace-pre-line break-words text-[13px] leading-relaxed",
              tone === "muted" ? "text-muted-foreground" : "text-foreground/90",
            )}
          >
            <Inline text={para} tone={tone} />
          </p>
        ),
      )}
    </div>
  );
}

/** 引用卡片：左侧色条 + 「引用 @handle」头 + 引用正文 */
export function QuotedBlock({ handle, text }: { handle: string; text: string }) {
  return (
    <figure className="mt-3 overflow-hidden rounded-xl border border-foreground/[0.09] border-l-[2.5px] border-l-brand/45 bg-foreground/[0.025] px-3.5 pb-3 pt-2.5 transition-colors hover:border-l-brand/70">
      <figcaption className="mb-1.5 flex items-center gap-1.5 text-[11px] text-muted-foreground">
        <Quote className="size-3 shrink-0 text-brand/70" />
        <span>引用</span>
        <a
          href={`https://x.com/${handle}`}
          target="_blank"
          rel="noreferrer noopener nofollow"
          className="font-mono font-medium text-foreground transition-colors hover:text-brand"
        >
          @{handle}
        </a>
      </figcaption>
      <blockquote className="space-y-2">
        <RichBody text={text} tone="strong" />
      </blockquote>
    </figure>
  );
}
