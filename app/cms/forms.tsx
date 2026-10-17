/**
 * Form generation from field specs (the block inventory and the collection specs) and the
 * reverse: reading a submitted form back into typed fields. Plain HTML forms that work with
 * or without JavaScript.
 */
import type { FieldSpec } from "~/schema/blocks.generated";

export function fieldLabel(name: string): string {
  return name.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
}

export function Field({ spec, value, name, mediaIds, mdRows = 6 }: { spec: FieldSpec; value: unknown; name: string; mediaIds?: string[]; mdRows?: number }) {
  const id = name.replace(/[^a-z0-9]+/gi, "-");
  const label = (
    <label htmlFor={id}>
      {fieldLabel(spec.name)}
      {spec.required && <span className="req"> *</span>}
      <span className="type">{spec.type}</span>
    </label>
  );
  switch (spec.type) {
    case "md":
      return (
        <div className="field field-md">
          {label}
          <textarea id={id} name={name} rows={mdRows} defaultValue={typeof value === "string" ? value : ""} />
        </div>
      );
    case "flag":
      return (
        <div className="field field-flag">
          <label htmlFor={id}>
            <input type="checkbox" id={id} name={name} value="yes" defaultChecked={value === true} /> {fieldLabel(spec.name)}
          </label>
        </div>
      );
    case "enum":
      return (
        <div className="field">
          {label}
          <select id={id} name={name} defaultValue={typeof value === "string" ? value : (spec.default ?? "")}>
            {(spec.values ?? []).map((v) => (
              <option value={v} key={v}>
                {v === "" ? "(none)" : v}
              </option>
            ))}
          </select>
        </div>
      );
    case "int":
      return (
        <div className="field">
          {label}
          <input type="number" id={id} name={name} defaultValue={typeof value === "number" ? value : ""} />
        </div>
      );
    case "list":
      return (
        <div className="field">
          {label}
          <input type="text" id={id} name={name} defaultValue={Array.isArray(value) ? value.join(" · ") : ""} />
          <small>Items separated by a middle dot ( · )</small>
        </div>
      );
    case "img":
      return (
        <div className="field">
          {label}
          <input type="text" id={id} name={name} list="media-ids" defaultValue={typeof value === "string" ? value : ""} placeholder="images/…" />
          {mediaIds && (
            <datalist id="media-ids">
              {mediaIds.map((m) => (
                <option value={m} key={m} />
              ))}
            </datalist>
          )}
        </div>
      );
    default:
      return (
        <div className="field">
          {label}
          <input type="text" id={id} name={name} defaultValue={typeof value === "string" ? value : ""} />
        </div>
      );
  }
}

/** Read one field's submitted value in its type; empty optional values are left out. */
export function readField(form: FormData, name: string, spec: FieldSpec): unknown {
  const raw = form.get(name);
  switch (spec.type) {
    case "flag":
      return raw === "yes";
    case "int": {
      const s = String(raw ?? "").trim();
      return s === "" ? undefined : Number(s);
    }
    case "list": {
      const s = String(raw ?? "").trim();
      return s === "" ? [] : s.split("·").map((x) => x.trim()).filter(Boolean);
    }
    default: {
      const s = String(raw ?? "").replace(/\r\n?/g, "\n");
      const v = spec.type === "md" ? s.replace(/\s+$/, "") : s.trim();
      return v === "" && !spec.required ? undefined : v;
    }
  }
}

export function readFields(form: FormData, prefix: string, specs: FieldSpec[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const spec of specs) {
    const v = readField(form, prefix + spec.name, spec);
    if (v !== undefined) out[spec.name] = v;
  }
  return out;
}

export function readItems(form: FormData, count: number, specs: FieldSpec[]): Record<string, unknown>[] {
  const items: Record<string, unknown>[] = [];
  for (let i = 0; i < count; i++) items.push(readFields(form, `i.${i}.`, specs));
  return items;
}
