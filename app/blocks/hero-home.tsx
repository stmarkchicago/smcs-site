import type { BlockProps } from "./index";
import { Img, Prov, TextLink, imgSrc, inline } from "~/lib/render";

/** Homepage hero (directive §6.3, Part 8 element 1): one photograph, the optional announcement pill,
 *  the school name, the tagline as the H1, the headline, Inquire with Visit as a text link.
 *  An optional looping clip plays over the photograph where motion is allowed (hero-video.js);
 *  the photograph is its poster and the fallback, so the page reads the same without it. */
export function HeroHome({ block, n, ctx }: BlockProps<"hero-home">) {
  const f = block.fields;
  const hid = `b${n}-h`;
  return (
    <section className="b-hero-home on-dark" aria-labelledby={hid}>
      <div className="hero-media">
        <Img src={f.photo} alt={f.alt} ctx={ctx} position={f.photo_position || "50% 0%"} posVar priority />
        {f.video && (
          <video className="bg-video" muted playsInline loop preload="none" aria-hidden="true" poster={imgSrc(f.photo)} data-src={imgSrc(f.video)} data-phone-off="" />
        )}
      </div>
      <div className="wrap hero-content">
        <div className="hero-text">
          {f.announcement && (
            <a className="hero-pill" href={f.announcement_link}>
              {f.announcement_tag && <b>{f.announcement_tag}</b>}
              <span>{inline(f.announcement, ctx, "ann")}</span>
            </a>
          )}
          <p className="hero-name">{f.school_name}</p>
          <h1 className="hero-tagline" id={hid}>
            {inline(f.tagline, ctx, "tag")}
          </h1>
          <p className="hero-headline">{inline(f.headline, ctx, "hl")}</p>
          <div className="hero-actions">
            <a className="btn btn-inquire" href={f.primary_link}>
              {f.primary_label}
            </a>
            <TextLink href={f.secondary_link}>{f.secondary_label}</TextLink>
          </div>
        </div>
      </div>
      <Prov caption={f.caption} ctx={ctx} />
    </section>
  );
}
