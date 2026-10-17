import type { BlockProps } from "./index";
import { Img, SectionHead, TextLink, bgClass, cx, inline, md } from "~/lib/render";

/** One uncropped image (the Holistic Formation Diagram) with optional text and links. */
export function Figure({ block, ctx }: BlockProps<"figure">) {
  const f = block.fields;
  const links = [1, 2]
    .map((i) => ({ label: f[`link${i}_label` as "link1_label"], url: f[`link${i}_url` as "link1_url"] }))
    .filter((l) => l.label && l.url);
  return (
    <section className={cx("b-figure section", bgClass(f.background))} id={f.id || undefined}>
      <div className="wrap">
        <SectionHead eyebrow={f.eyebrow} heading={f.heading} intro={f.intro} ctx={ctx} />
        <figure className={`figure-media size-${f.size ?? "medium"}`} data-reveal="">
          <Img src={f.image} alt={f.alt} ctx={ctx} lazy />
        </figure>
        {ctx.showCaptions && f.caption && <p className="prov-static figure-prov">{inline(f.caption, ctx, "cap")}</p>}
        {f.body && <div className="figure-body">{md(f.body, ctx)}</div>}
        {links.length > 0 && (
          <p className="figure-links">
            {links.map((l) => (
              <TextLink href={l.url!} key={l.url}>
                {inline(l.label!, ctx, l.url!)}
              </TextLink>
            ))}
          </p>
        )}
      </div>
    </section>
  );
}
