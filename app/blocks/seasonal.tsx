import type { BlockProps } from "./index";
import { Img, bgClass, cx, inline, linkHref, md, stagger } from "~/lib/render";

/** The seasonal feature (the Gala): announced, thank-you or hidden. Built on the two-column block. */
export function Seasonal({ block, ctx }: BlockProps<"seasonal">) {
  const f = block.fields;
  if ((f.state ?? "hidden") === "hidden") return null;
  // Called where the button is drawn, after the text above it, so that a mark in the address keeps its number on the page.
  const button = () => {
    const href = f.button_label ? linkHref(f.button_url, ctx) : undefined;
    return (
      href && (
        <p className="btn-row">
          <a className={`btn btn-${f.button_style ?? "dhb"}`} href={href}>
            {f.button_label}
          </a>
        </p>
      )
    );
  };
  return (
    <section
      className={cx(
        "b-seasonal b-two-column section",
        bgClass(f.background),
        `image-${f.image_side ?? "left"}`,
        f.arch && "arch",
      )}
      id={f.id || undefined}
      data-state={f.state}
    >
      <div className="wrap cols">
        <div className="col-text" data-reveal="">
          {f.eyebrow && <p className="eyebrow">{inline(f.eyebrow, ctx, "eb")}</p>}
          <h2 className="h2">{inline(f.heading, ctx, "h")}</h2>
          {md(f.body, ctx)}
          {button()}
        </div>
        <figure className="col-media" data-reveal="" style={stagger(1)}>
          <Img src={f.photo} alt={f.alt} ctx={ctx} lazy position={f.photo_position || "50% 50%"} />
          {ctx.showCaptions && f.caption && <figcaption className="prov">Provisional. {inline(f.caption, ctx, "cap")}</figcaption>}
        </figure>
      </div>
    </section>
  );
}
