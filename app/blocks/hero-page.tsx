import type { BlockProps } from "./index";
import { Img, Prov, inline } from "~/lib/render";

/** Interior hero (directive §6.3): photograph under the overlay, label, title, sub-headline,
 *  breadcrumb; the four Formation pages carry the crimson-cross watermark. */
export function HeroPage({ block, n, ctx }: BlockProps<"hero-page">) {
  const f = block.fields;
  const hid = `b${n}-h`;
  const page = ctx.page;
  return (
    <section className="b-hero-page on-dark" aria-labelledby={hid}>
      {f.photo && (
        <div className="hero-media">
          <Img src={f.photo} alt={f.alt ?? ""} ctx={ctx} position={f.photo_position || "50% 40%"} posVar priority />
        </div>
      )}
      {f.watermark && <img className="watermark" src="/images/cross-crimson.svg" alt="" data-decorative="" />}
      <div className="wrap hero-content">
        {f.label && <p className="page-label">{inline(f.label, ctx, "lbl")}</p>}
        <h1 id={hid}>{inline(f.title, ctx, "t")}</h1>
        {f.subheadline && <p className="page-sub">{inline(f.subheadline, ctx, "sub")}</p>}
        <nav className="breadcrumb" aria-label="Breadcrumb">
          <ol>
            <li>
              <a href="/">Home</a>
            </li>
            {page.section && (
              <li>
                <span>{page.section}</span>
              </li>
            )}
            <li>
              <span>{inline(page.title, ctx, "bc")}</span>
            </li>
          </ol>
        </nav>
      </div>
      {f.photo && <Prov caption={f.caption} ctx={ctx} />}
    </section>
  );
}
