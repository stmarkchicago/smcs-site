import type { BlockProps } from "./index";
import { Img, SectionHead, bgClass, cx, inline, md, stagger } from "~/lib/render";

/** Three to six photo tiles, each a whole-tile link with a tag on the photograph (directive §6.5). */
export function ExploreGrid({ block, n, ctx }: BlockProps<"explore-grid">) {
  const f = block.fields;
  const hid = `b${n}-h`;
  return (
    <section className={cx("b-explore-grid section", bgClass(f.background))} id={f.id || undefined} aria-labelledby={hid}>
      <div className="wrap">
        <SectionHead eyebrow={f.eyebrow} heading={f.heading} headingId={hid} intro={f.intro} ctx={ctx} reveal />
        <ul className="tiles">
          {block.items.map((it, i) => (
            <li data-reveal="" style={stagger(i)} key={i}>
              <a className="tile" href={it.url}>
                <div className="photo">
                  <Img src={it.photo} alt={it.alt} ctx={ctx} lazy position={it.photo_position || "50% 50%"} />
                  {it.tag && <span className="tag">{inline(it.tag, ctx, `tag${i}`)}</span>}
                </div>
                <div className="body">
                  <h3>
                    {inline(it.title, ctx, `t${i}`)}
                    <span className="arr" aria-hidden="true">
                      →
                    </span>
                  </h3>
                  {md(it.line, ctx)}
                  {ctx.showCaptions && it.caption && (
                    <p className="tile-prov">Provisional photograph. {inline(it.caption, ctx, `cap${i}`)}</p>
                  )}
                </div>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
