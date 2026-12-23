import type { BlockProps } from "./index";
import { Img, SectionHead, TextLink, bgClass, cx, inline, md, stagger } from "~/lib/render";

/** Entries with a meta line, title, text, optional photograph and link (events, news, voices, resources). */
export function CardList({ block, ctx }: BlockProps<"card-list">) {
  const f = block.fields;
  return (
    <section className={cx("b-card-list section", bgClass(f.background))} id={f.id || undefined}>
      <div className="wrap">
        <SectionHead eyebrow={f.eyebrow} heading={f.heading} intro={f.intro} ctx={ctx} />
        <ul className="entries">
          {block.items.map((it, i) => (
            <li data-reveal="" style={stagger(i)} key={i}>
              <article className="entry">
                {it.photo && <Img src={it.photo} alt={it.alt ?? ""} ctx={ctx} className={it.photo_whole ? "whole" : undefined} lazy />}
                <div className="entry-body">
                  {it.meta && <p className="meta">{inline(it.meta, ctx, `m${i}`)}</p>}
                  <h3>{inline(it.title, ctx, `t${i}`)}</h3>
                  {md(it.body, ctx)}
                  {it.link_label && it.url && <TextLink href={it.url}>{inline(it.link_label, ctx, `l${i}`)}</TextLink>}
                </div>
              </article>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
