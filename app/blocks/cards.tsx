import type { BlockProps } from "./index";
import { SectionHead, TextLink, bgClass, cx, inline, md, stagger } from "~/lib/render";

/** Two to six cards with a coloured top border: conviction, option and Montessori area cards. */
export function Cards({ block, n, ctx }: BlockProps<"cards">) {
  const f = block.fields;
  const hid = `b${n}-h`;
  const cols = f.cols ?? (block.items.length === 4 || block.items.length === 2 ? block.items.length : 3);
  return (
    <section className={cx("b-cards section", bgClass(f.background))} id={f.id || undefined} aria-labelledby={hid}>
      <div className="wrap">
        <SectionHead eyebrow={f.eyebrow} heading={f.heading} headingId={hid} intro={f.intro} ctx={ctx} reveal />
        <ul className={cx("cards", `cols-${cols}`, f.align === "center" ? "center" : "left")}>
          {block.items.map((it, i) => (
            <li data-reveal="" style={stagger(i)} key={i}>
              <article className={`card accent-${f.accent ?? "gold"}`}>
                {it.ribbon && <p className="card-ribbon">{inline(it.ribbon, ctx, `rb${i}`)}</p>}
                <h3 className="card-title">{inline(it.title, ctx, `t${i}`)}</h3>
                <div className="card-body">{md(it.body, ctx)}</div>
                {it.link_label && it.url && <TextLink href={it.url}>{inline(it.link_label, ctx, `l${i}`)}</TextLink>}
                {it.button_label && it.button_url && (
                  <a className={`btn btn-${it.button_style ?? "inquire"}`} href={it.button_url}>
                    {it.button_label}
                  </a>
                )}
              </article>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
