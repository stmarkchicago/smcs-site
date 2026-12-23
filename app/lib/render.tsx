/**
 * Rendering helpers shared by every block: the inline and paragraph markup the content
 * files use, image tags with their pixel size, and the per-page context (CONFIRM numbering,
 * whether the provisional captions show).
 *
 * The markup rules reproduce the design package's mockups exactly:
 *   **bold** → <strong>, *italic* → <em>, [text](url) → <a>, ![alt text](images/name.jpg) → <img>
 *   [[CONFIRM: …]] → <span class="confirm" data-confirm="confirm-N">, numbered per page,
 *                    the same text sharing one number
 *   a year range 2027-2028 or a telephone number → <span class="nowrap">
 *   paragraphs separated by a blank line; "- " lists; "## " and "### " headings;
 *   "> " lines → a verse figure (the quotation, then its reference); [cross: gold] → ornament
 */
import type { ReactNode } from "react";
import type { SiteSettings } from "./types";

export interface RenderCtx {
  settings: SiteSettings;
  images: Record<string, { width: number; height: number }>;
  /** Review aids (photograph captions) are shown only when the site setting says so. */
  showCaptions: boolean;
  /** The open CONFIRM marks are a review aid too: shown in the CMS's draft preview and to the build's checks
   *  (SHOW_CONFIRM_MARKS=true), never on the deployed public site, where a mark would read as an error. */
  showConfirms: boolean;
  /** Number of the CONFIRM mark with this text on this page (1-based, shared by equal texts). */
  confirm: (text: string) => number;
  /** The page's address, for aria-current in the menus. */
  path: string;
  /** The page itself, for the breadcrumb. */
  page: { title: string; section: string };
}

export function createCtx(init: Omit<RenderCtx, "confirm">): RenderCtx {
  const ids = new Map<string, number>();
  return {
    ...init,
    confirm(text: string) {
      let n = ids.get(text);
      if (n === undefined) {
        n = ids.size + 1;
        ids.set(text, n);
      }
      return n;
    },
  };
}

/* ---------- inline ---------- */

const NOWRAP = /(\b\d{4}-\d{4}\b|\(\d{3}\) \d{3}-\d{4})/g;

function nowrap(text: string, key: string): ReactNode[] {
  const parts = text.split(NOWRAP);
  return parts.map((p, i) =>
    i % 2 === 1 ? (
      <span className="nowrap" key={`${key}-${i}`}>
        {p}
      </span>
    ) : (
      p
    ),
  );
}

const INLINE = /(\[\[CONFIRM:[^\]]*\]\])|\[([^\]]+)\]\(([^)\s]+)\)|\*\*(.+?)\*\*|\*(?!\*)((?:\*\*.+?\*\*|[^*])+?)\*(?!\*)|!\[([^\]]*)\]\(([^)\s]+)\)/g;

/** One line of text with inline marks. */
export function inline(text: string, ctx: RenderCtx, key = "i"): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let k = 0;
  for (const m of text.matchAll(INLINE)) {
    if (m.index! > last) out.push(...nowrap(text.slice(last, m.index), `${key}-t${k++}`));
    if (m[1]) {
      const n = ctx.confirm(m[1]);
      if (ctx.showConfirms) out.push(
        <span className="confirm" data-confirm={`confirm-${n}`} key={`${key}-c${k++}`}>
          {m[1]}
        </span>,
      );
    } else if (m[2] !== undefined) {
      out.push(
        <a href={m[3]} key={`${key}-a${k++}`}>
          {inline(m[2], ctx, `${key}-a${k}`)}
        </a>,
      );
    } else if (m[4] !== undefined) {
      out.push(<strong key={`${key}-b${k++}`}>{inline(m[4], ctx, `${key}-b${k}`)}</strong>);
    } else if (m[5] !== undefined) {
      out.push(<em key={`${key}-e${k++}`}>{inline(m[5], ctx, `${key}-e${k}`)}</em>);
    } else if (m[7] !== undefined) {
      // An image in the text, by its library path (with or without the leading slash) or a full address.
      out.push(<Img className="md-img" src={m[7].replace(/^\/(?=(images|videos)\/)/, "")} alt={m[6]} ctx={ctx} lazy key={`${key}-g${k++}`} />);
    }
    last = m.index! + m[0].length;
  }
  if (last < text.length) out.push(...nowrap(text.slice(last), `${key}-t${k++}`));
  return out;
}

/** True when a one-line field holds a CONFIRM mark (used for link fields that are still open). */
export function isConfirm(text: string | undefined): boolean {
  return !!text && /^\[\[CONFIRM:/.test(text.trim());
}

/** A link field: its address, or, while it still holds a CONFIRM mark, the mark's anchor where the marks are
 *  shown and nothing where they are not (the link is then left out). */
export function linkHref(url: string | undefined, ctx: RenderCtx): string | undefined {
  if (!url) return undefined;
  if (!isConfirm(url)) return url;
  const n = ctx.confirm(url.trim());
  return ctx.showConfirms ? `#confirm-${n}` : undefined;
}

/** True when a text is nothing but CONFIRM marks that this page does not show. */
export function onlyHiddenMarks(text: string, ctx: RenderCtx): boolean {
  return !ctx.showConfirms && /\[\[CONFIRM:/.test(text) && text.replace(/\[\[CONFIRM:[^\]]*\]\]/g, "").trim() === "";
}

/* ---------- paragraphs ---------- */

export interface MdOptions {
  /** The first paragraph carries the page's drop cap. */
  dropcap?: boolean;
  /** "## " headings in a document block take this class. */
  h2Class?: string;
}

type Para = { kind: "p" | "quote" | "h2" | "h3" | "ul" | "cross"; lines: string[] };

function paragraphs(text: string): Para[] {
  const out: Para[] = [];
  let cur: Para | null = null;
  for (const raw of text.replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw.trimEnd();
    if (line.trim() === "") {
      cur = null;
      continue;
    }
    if (/^- /.test(line)) {
      if (cur?.kind === "ul") cur.lines.push(line.slice(2));
      else out.push((cur = { kind: "ul", lines: [line.slice(2)] }));
      continue;
    }
    if (/^> ?/.test(line)) {
      if (cur?.kind === "quote") cur.lines.push(line.replace(/^> ?/, ""));
      else out.push((cur = { kind: "quote", lines: [line.replace(/^> ?/, "")] }));
      continue;
    }
    if (/^### /.test(line)) {
      out.push({ kind: "h3", lines: [line.slice(4)] });
      cur = null;
      continue;
    }
    if (/^## /.test(line)) {
      out.push({ kind: "h2", lines: [line.slice(3)] });
      cur = null;
      continue;
    }
    const cross = /^\[cross: *(gold|crimson)\]$/.exec(line.trim());
    if (cross) {
      out.push({ kind: "cross", lines: [cross[1]] });
      cur = null;
      continue;
    }
    if (cur?.kind === "p") cur.lines.push(line);
    else out.push((cur = { kind: "p", lines: [line] }));
  }
  return out;
}

export function CrossOrnament({ tone, ctx }: { tone: "gold" | "crimson"; ctx: RenderCtx }) {
  return (
    <div className={`cross-ornament cross-${tone}`}>
      <span className="cross-rule"></span>
      <Img src={`images/cross-${tone}.svg`} alt="" decorative ctx={ctx} width={24} height={24} />
      <span className="cross-rule"></span>
    </div>
  );
}

/** A multi-line field as paragraphs, lists, headings and verse figures. */
export function md(text: string | undefined, ctx: RenderCtx, opts: MdOptions = {}): ReactNode[] {
  if (!text) return [];
  const paras = paragraphs(text);
  const out: ReactNode[] = [];
  let firstP = true;
  for (let i = 0; i < paras.length; i++) {
    const p = paras[i];
    const key = `p${i}`;
    // A paragraph, heading or list item that is only a mark leaves no empty element behind where marks are hidden.
    if (p.kind === "ul") p.lines = p.lines.filter((l) => !onlyHiddenMarks(l, ctx));
    if (p.kind !== "cross" && (p.lines.length === 0 || onlyHiddenMarks(p.lines.join(" "), ctx))) continue;
    switch (p.kind) {
      case "p": {
        const cls = firstP && opts.dropcap ? "dropcap" : undefined;
        firstP = false;
        out.push(
          <p className={cls} key={key}>
            {inline(p.lines.join(" "), ctx, key)}
          </p>,
        );
        break;
      }
      case "ul":
        out.push(
          <ul key={key}>
            {p.lines.map((l, j) => (
              <li key={j}>{inline(l, ctx, `${key}-${j}`)}</li>
            ))}
          </ul>,
        );
        break;
      case "h2":
        out.push(
          <h2 className={opts.h2Class ?? "md-h2"} key={key}>
            {inline(p.lines[0], ctx, key)}
          </h2>,
        );
        break;
      case "h3":
        out.push(
          <h3 className="md-h3" key={key}>
            {inline(p.lines[0], ctx, key)}
          </h3>,
        );
        break;
      case "cross":
        out.push(<CrossOrnament tone={p.lines[0] as "gold" | "crimson"} ctx={ctx} key={key} />);
        break;
      case "quote": {
        // A verse: the quotation paragraph(s), then the reference paragraph that follows it.
        const next = paras[i + 1];
        const ref = next?.kind === "quote" ? next : null;
        if (!ref) {
          out.push(
            <blockquote key={key}>
              <p>{inline(p.lines.join(" "), ctx, key)}</p>
            </blockquote>,
          );
          break;
        }
        i++;
        out.push(
          <figure className="verse" key={key}>
            <blockquote>
              <p>{inline(p.lines.join(" "), ctx, key)}</p>
            </blockquote>
            <figcaption className="ref">{inline(ref.lines.join(" "), ctx, `${key}-r`)}</figcaption>
          </figure>,
        );
        break;
      }
    }
  }
  return out;
}

/* ---------- images ---------- */

export function imgSrc(path: string): string {
  return path.startsWith("images/") || path.startsWith("videos/") ? "/" + path : path;
}

export function Img(props: {
  src: string;
  alt: string;
  ctx: RenderCtx;
  className?: string;
  decorative?: boolean;
  lazy?: boolean;
  priority?: boolean;
  position?: string;
  /** style="--pos: x y" (heroes) instead of object-position */
  posVar?: boolean;
  width?: number;
  height?: number;
}) {
  const size = props.ctx.images[props.src];
  const style: Record<string, string> = {};
  if (props.position) {
    if (props.posVar) style["--pos"] = props.position;
    else style.objectPosition = props.position;
  }
  return (
    <img
      className={props.className}
      src={imgSrc(props.src)}
      alt={props.alt}
      data-decorative={props.decorative ? "" : undefined}
      width={props.width ?? size?.width}
      height={props.height ?? size?.height}
      loading={props.lazy ? "lazy" : undefined}
      fetchPriority={props.priority ? "high" : undefined}
      style={Object.keys(style).length ? (style as React.CSSProperties) : undefined}
    />
  );
}

/* ---------- small shared pieces ---------- */

export function bgClass(background: string | undefined): string {
  const bg = background || "parchment";
  return bg === "dhb" ? "bg-dhb on-dark" : `bg-${bg}`;
}

export function cx(...parts: (string | false | undefined | null)[]): string {
  return parts.filter(Boolean).join(" ");
}

/** The stagger index the mockups write on list items: --i:0 … --i:5. */
export function stagger(i: number): React.CSSProperties {
  return { "--i": String(Math.min(i, 5)) } as React.CSSProperties;
}

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a className="text-link" href={href}>
      {children}
      <span className="arr" aria-hidden="true">
        →
      </span>
    </a>
  );
}

/** The optional eyebrow, heading and introduction that open most sections. */
export function SectionHead(props: {
  eyebrow?: string;
  heading?: string;
  headingId?: string;
  intro?: string;
  ctx: RenderCtx;
  reveal?: boolean;
  className?: string;
}) {
  // An introduction that is only a hidden CONFIRM mark draws nothing, so it leaves no empty frame either.
  const intro = props.intro && !onlyHiddenMarks(props.intro, props.ctx) ? props.intro : undefined;
  if (!props.eyebrow && !props.heading && !intro) return null;
  return (
    <div className={cx("section-head", props.className)} data-reveal={props.reveal ? "" : undefined}>
      {props.eyebrow && <p className="eyebrow">{inline(props.eyebrow, props.ctx, "eb")}</p>}
      {props.heading && (
        <h2 className="h2" id={props.headingId}>
          {inline(props.heading, props.ctx, "h")}
        </h2>
      )}
      {intro && <div className="intro">{md(intro, props.ctx)}</div>}
    </div>
  );
}

/** The provisional-photograph caption, a review aid shown only while the setting allows it. */
export function Prov({ caption, ctx, prefix = "Provisional photograph. " }: { caption?: string; ctx: RenderCtx; prefix?: string }) {
  if (!ctx.showCaptions || !caption) return null;
  return (
    <p className="prov">
      {prefix}
      {inline(caption, ctx, "prov")}
    </p>
  );
}
