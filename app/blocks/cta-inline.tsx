import type { BlockProps } from "./index";
import { bgClass, cx, inline } from "~/lib/render";

/** One button in running content, on the ground of the block before it. */
export function CtaInline({ block, ctx }: BlockProps<"cta-inline">) {
  const f = block.fields;
  return (
    <div className={cx("b-cta-inline", bgClass(f.background))} id={f.id || undefined}>
      <div className="wrap">
        {f.text && <p>{inline(f.text, ctx, "t")}</p>}
        <a className={`btn btn-${f.style ?? "inquire"}`} href={f.url}>
          {f.label}
        </a>
      </div>
    </div>
  );
}
