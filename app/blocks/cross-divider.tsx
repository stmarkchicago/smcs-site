import type { BlockProps } from "./index";
import { Img } from "~/lib/render";

/** The gold divider band on Warm Ivory, or the crimson anchor: the Golden Coptic Cross at 42px
 *  on the dark ground above a statement band (directive Part 7). */
export function CrossDivider({ block, ctx }: BlockProps<"cross-divider">) {
  const tone = block.fields.cross === "crimson" ? "crimson" : "gold";
  const size = tone === "crimson" ? 42 : 24;
  return (
    <div className={`b-cross-divider cross-${tone} ${tone === "crimson" ? "bg-dhb" : "bg-ivory"}`}>
      <div className="wrap cross-row">
        <span className="cross-rule"></span>
        <Img src="images/cross-gold.svg" alt="" decorative ctx={ctx} width={size} height={size} />
        <span className="cross-rule"></span>
      </div>
    </div>
  );
}
