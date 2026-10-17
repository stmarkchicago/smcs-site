import type { BlockProps } from "./index";

/** The thin strip under the homepage hero (directive §6.7): the four identity items. */
export function IdentityBar({ block }: BlockProps<"identity-bar">) {
  return (
    <div className="b-identity-bar">
      <ul aria-label="The school at a glance">
        {block.fields.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
