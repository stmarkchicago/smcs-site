import type { BlockProps } from "./index";
import { Img, bgClass, cx, inline, md, stagger } from "~/lib/render";

/** Text beside a photograph: image left or right, optional arch crop and one button. */
export function TwoColumn({ block, ctx }: BlockProps<"two-column">) {
  const f = block.fields;
  return (
    <section
      className={cx(
        "b-two-column section",
        bgClass(f.background),
        `image-${f.image_side ?? "right"}`,
        `align-${f.align ?? "center"}`,
        f.arch && "arch",
      )}
      id={f.id || undefined}
    >
      <div className="wrap cols">
        <div className="col-text" data-reveal="">
          {f.eyebrow && <p className="eyebrow">{inline(f.eyebrow, ctx, "eb")}</p>}
          <h2 className="h2">{inline(f.heading, ctx, "h")}</h2>
          {md(f.body, ctx)}
          {f.button_label && f.button_url && (
            <p className="btn-row">
              <a className={`btn btn-${f.button_style ?? "inquire"}`} href={f.button_url}>
                {f.button_label}
              </a>
            </p>
          )}
        </div>
        <figure className="col-media" data-reveal="" style={stagger(1)}>
          <Img src={f.photo} alt={f.alt} ctx={ctx} lazy position={f.photo_position || "50% 50%"} />
          {ctx.showCaptions && f.caption && <figcaption className="prov">Provisional. {inline(f.caption, ctx, "cap")}</figcaption>}
        </figure>
      </div>
    </section>
  );
}
