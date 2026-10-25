import type { BlockProps } from "./index";
import { Img, SectionHead, TextLink, cx, inline, md } from "~/lib/render";

/** The programs stepper (directive §6.11): every stage a tile on the rail and a link to its page,
 *  one panel shown at a time; the design system's script pins or switches it. */
export function ProgramsStepper({ block, n, ctx }: BlockProps<"programs-stepper">) {
  const f = block.fields;
  const hid = `b${n}-h`;
  return (
    <section className="b-programs-stepper on-dark" data-stepper="" aria-labelledby={hid}>
      <div className="stepper-track">
        <div className="stepper-frame">
          <div className="wrap">
            <SectionHead eyebrow={f.eyebrow} heading={f.heading} headingId={hid} intro={f.intro} ctx={ctx} />
            <ol className="stepper-rail" aria-label={f.rail_label || "The five programs"}>
              {block.items.map((it, i) => (
                <li key={i}>
                  <a
                    className={cx("stage-btn", it.forthcoming && "is-future")}
                    href={it.url}
                    data-stage={i + 1}
                    aria-label={`${it.name}, ${it.ages}`}
                  >
                    <span className="tile-media">
                      <Img src={it.photo} alt="" decorative ctx={ctx} lazy position={it.photo_position || "50% 50%"} />
                    </span>
                    <span className="tile-text">
                      <span className="stage-name">
                        {inline(it.name, ctx, `n${i}`)}
                        <span className="arr" aria-hidden="true">
                          →
                        </span>
                      </span>
                      <span className="stage-ages">{inline(it.ages, ctx, `a${i}`)}</span>
                      <span className="tile-line">{inline(it.line, ctx, `l${i}`)}</span>
                      {it.forthcoming && <span className="forthcoming">{inline(it.forthcoming, ctx, `f${i}`)}</span>}
                    </span>
                  </a>
                </li>
              ))}
            </ol>
            <p className="journey-hint vendor-only" aria-hidden="true">
              <i></i>
              {f.hint || "Scroll to move through each stage"}
            </p>
            <div className="stage-panels">
              {block.items.map((it, i) => (
                <article
                  className={cx("stage-panel", i === 0 && "is-active")}
                  id={`stage-${i + 1}`}
                  aria-labelledby={`stage-${i + 1}-h`}
                  key={i}
                >
                  <p className="stage-kicker" aria-hidden="true">
                    {inline(it.ages, ctx, `k${i}`)}
                  </p>
                  <figure>
                    <Img src={it.photo} alt={it.alt} ctx={ctx} lazy position={it.photo_position || "50% 50%"} />
                    {ctx.showCaptions && it.caption && (
                      <figcaption className="prov">Provisional. {inline(it.caption, ctx, `c${i}`)}</figcaption>
                    )}
                  </figure>
                  <div className="stage-text">
                    <Img className="stage-symbol" src={it.symbol} alt={it.symbol_alt} ctx={ctx} lazy width={76} height={76} />
                    <h3 id={`stage-${i + 1}-h`}>{inline(it.panel_heading, ctx, `ph${i}`)}</h3>
                    <p className="stage-line">{inline(it.line, ctx, `pl${i}`)}</p>
                    <div className="stage-body">{md(it.body, ctx)}</div>
                    <div className="stage-foot">
                      {it.forthcoming && <span className="forthcoming">{inline(it.forthcoming, ctx, `pf${i}`)}</span>}
                      <TextLink href={it.url}>{inline(it.link_label, ctx, `ll${i}`)}</TextLink>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
