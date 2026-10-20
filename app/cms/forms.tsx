/**
 * Form generation from field specs and the reverse: reading a submitted form back into typed
 * values. One renderer serves the block inventory's fields (FieldSpec) and the object types'
 * fields (ObjectField), nested objects and arrays included. Plain HTML forms that work with or
 * without JavaScript: repeated groups are added and removed with submit buttons named
 *   intent = array:add:<path>  |  array:remove:<path>:<index>  |  array:move:<path>:<index>:up|down
 */
import type { FieldSpec } from "~/schema/blocks.generated";
import type { ObjectField } from "./objects";

export type AnyField = ObjectField | (FieldSpec & { fields?: undefined; label?: string; hint?: string });

export function fieldLabel(f: AnyField): string {
  return (f as ObjectField).label ?? f.name.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
}

const idFor = (name: string) => name.replace(/[^a-z0-9]+/gi, "-");

function Label({ f, name }: { f: AnyField; name: string }) {
  return (
    <label htmlFor={idFor(name)}>
      {fieldLabel(f)}
      {f.required && <span className="req"> *</span>}
      <span className="type">{f.type}</span>
    </label>
  );
}

export function Field({ spec, value, name, mediaIds, mdRows = 6 }: { spec: AnyField; value: unknown; name: string; mediaIds?: string[]; mdRows?: number }) {
  const id = idFor(name);
  const hint = (spec as ObjectField).hint;
  switch (spec.type) {
    case "md":
      return (
        <div className="field field-md">
          <Label f={spec} name={name} />
          <textarea id={id} name={name} rows={mdRows} defaultValue={typeof value === "string" ? value : ""} />
          {hint && <small>{hint}</small>}
        </div>
      );
    case "flag":
      return (
        <div className="field field-flag">
          <label htmlFor={id}>
            <input type="checkbox" id={id} name={name} value="yes" defaultChecked={value === true} /> {fieldLabel(spec)}
          </label>
          {hint && <small>{hint}</small>}
        </div>
      );
    case "enum":
      return (
        <div className="field">
          <Label f={spec} name={name} />
          <select id={id} name={name} defaultValue={typeof value === "string" ? value : String(spec.default ?? "")}>
            {(spec.values ?? []).map((v) => (
              <option value={v} key={v}>
                {v === "" ? "(none)" : v}
              </option>
            ))}
          </select>
          {hint && <small>{hint}</small>}
        </div>
      );
    case "int":
      return (
        <div className="field">
          <Label f={spec} name={name} />
          <input type="number" id={id} name={name} defaultValue={typeof value === "number" ? value : ""} />
          {hint && <small>{hint}</small>}
        </div>
      );
    case "list":
      return (
        <div className="field">
          <Label f={spec} name={name} />
          <input type="text" id={id} name={name} defaultValue={Array.isArray(value) ? value.join(" · ") : ""} />
          <small>{hint ?? "Items separated by a middle dot ( · )"}</small>
        </div>
      );
    case "img":
      return (
        <div className="field">
          <Label f={spec} name={name} />
          <input type="text" id={id} name={name} list="media-ids" defaultValue={typeof value === "string" ? value : ""} placeholder="images/…" />
          {mediaIds && (
            <datalist id="media-ids">
              {mediaIds.map((m) => (
                <option value={m} key={m} />
              ))}
            </datalist>
          )}
          {hint && <small>{hint}</small>}
        </div>
      );
    case "object": {
      const v = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
      return (
        <fieldset>
          <legend>{fieldLabel(spec)}</legend>
          {hint && <small>{hint}</small>}
          {((spec as ObjectField).fields ?? []).map((f) => (
            <Field spec={f} value={v[f.name]} name={`${name}.${f.name}`} mediaIds={mediaIds} mdRows={4} key={f.name} />
          ))}
        </fieldset>
      );
    }
    case "array": {
      const rows = (Array.isArray(value) ? value : []) as Record<string, unknown>[];
      const fields = (spec as ObjectField).fields ?? [];
      return (
        <fieldset>
          <legend>
            {fieldLabel(spec)} ({rows.length})
          </legend>
          {hint && <small>{hint}</small>}
          <input type="hidden" name={`${name}.count`} value={rows.length} />
          {rows.map((row, i) => (
            <fieldset key={i} id={idFor(`${name}.${i}`)}>
              <legend>
                {i + 1}
                <span className="actions" style={{ display: "inline-flex", marginLeft: ".75rem" }}>
                  <button name="intent" value={`array:move:${name}:${i}:up`} className="small" disabled={i === 0} formNoValidate>
                    ↑
                  </button>
                  <button name="intent" value={`array:move:${name}:${i}:down`} className="small" disabled={i === rows.length - 1} formNoValidate>
                    ↓
                  </button>
                  <button name="intent" value={`array:remove:${name}:${i}`} className="small danger" formNoValidate>
                    Remove
                  </button>
                </span>
              </legend>
              {fields.map((f) => (
                <Field spec={f} value={row[f.name]} name={`${name}.${i}.${f.name}`} mediaIds={mediaIds} mdRows={3} key={f.name} />
              ))}
            </fieldset>
          ))}
          <button name="intent" value={`array:add:${name}`} className="small" formNoValidate>
            Add
          </button>
        </fieldset>
      );
    }
    case "map": {
      const entries = Object.entries((value && typeof value === "object" ? value : {}) as Record<string, string>);
      return (
        <div className="field field-md">
          <Label f={spec} name={name} />
          <textarea id={id} name={name} rows={Math.max(3, entries.length + 1)} defaultValue={entries.map(([k, v]) => `${k} = ${v}`).join("\n")} />
          <small>{hint ? hint + " · " : ""}One per line: key = value</small>
        </div>
      );
    }
    default:
      return (
        <div className="field">
          <Label f={spec} name={name} />
          <input type="text" id={id} name={name} defaultValue={typeof value === "string" ? value : ""} />
          {hint && <small>{hint}</small>}
        </div>
      );
  }
}

/** Read one field's submitted value in its type; empty optional values are left out. */
export function readField(form: FormData, name: string, spec: AnyField): unknown {
  switch (spec.type) {
    case "flag":
      return form.get(name) === "yes";
    case "int": {
      const s = String(form.get(name) ?? "").trim();
      return s === "" ? undefined : Number(s);
    }
    case "list": {
      const s = String(form.get(name) ?? "").trim();
      return s === "" ? [] : s.split("·").map((x) => x.trim()).filter(Boolean);
    }
    case "object":
      return readFields(form, name + ".", (spec as ObjectField).fields ?? []);
    case "array": {
      const count = Number(form.get(`${name}.count`) ?? 0);
      const rows: Record<string, unknown>[] = [];
      for (let i = 0; i < count; i++) rows.push(readFields(form, `${name}.${i}.`, (spec as ObjectField).fields ?? []));
      return rows;
    }
    case "map": {
      const out: Record<string, string> = {};
      for (const line of String(form.get(name) ?? "").split(/\r?\n/)) {
        const m = /^\s*([^=\s]+)\s*=\s*(.*?)\s*$/.exec(line);
        if (m) out[m[1]] = m[2];
      }
      return out;
    }
    default: {
      const s = String(form.get(name) ?? "").replace(/\r\n?/g, "\n");
      const v = spec.type === "md" ? s.replace(/\s+$/, "") : s.trim();
      return v === "" && !spec.required ? undefined : v;
    }
  }
}

export function readFields(form: FormData, prefix: string, specs: AnyField[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const spec of specs) {
    const v = readField(form, prefix + spec.name, spec);
    if (v !== undefined) out[spec.name] = v;
  }
  return out;
}

export function readItems(form: FormData, count: number, specs: AnyField[]): Record<string, unknown>[] {
  const items: Record<string, unknown>[] = [];
  for (let i = 0; i < count; i++) items.push(readFields(form, `i.${i}.`, specs));
  return items;
}

/* ---------- repeated groups: the intents the array fieldsets submit ---------- */

export interface ArrayIntent {
  action: "add" | "remove" | "move";
  path: string;
  index?: number;
  direction?: "up" | "down";
}

export function parseArrayIntent(intent: string): ArrayIntent | null {
  const m = /^array:(add|remove|move):([^:]+)(?::(\d+))?(?::(up|down))?$/.exec(intent);
  if (!m) return null;
  return { action: m[1] as ArrayIntent["action"], path: m[2], index: m[3] !== undefined ? Number(m[3]) : undefined, direction: m[4] as ArrayIntent["direction"] };
}

/** Applies an array intent to a value read from the form. The path is the form name without its prefix. */
export function applyArrayIntent(value: Record<string, unknown>, intent: ArrayIntent, fields: AnyField[], prefix: string): void {
  const rel = intent.path.startsWith(prefix) ? intent.path.slice(prefix.length) : intent.path;
  const parts = rel.split(".");
  let node: unknown = value;
  let specs: AnyField[] = fields;
  for (let i = 0; i < parts.length - 1; i++) {
    const p = parts[i];
    const spec = specs.find((f) => f.name === p) as ObjectField | undefined;
    if (!spec) return;
    const isIndex = /^\d+$/.test(parts[i + 1] ?? "");
    const obj = node as Record<string, unknown>;
    if (spec.type === "array") {
      obj[p] ??= [];
      const arrv = obj[p] as unknown[];
      const idx = Number(parts[i + 1]);
      arrv[idx] ??= {};
      node = arrv[idx];
      specs = spec.fields ?? [];
      i++;
      if (!isIndex) return;
    } else {
      obj[p] ??= {};
      node = obj[p];
      specs = spec.fields ?? [];
    }
  }
  const last = parts[parts.length - 1];
  const spec = specs.find((f) => f.name === last) as ObjectField | undefined;
  if (!spec || spec.type !== "array") return;
  const obj = node as Record<string, unknown>;
  const arrv = ((obj[last] as unknown[] | undefined) ?? (obj[last] = [])) as Record<string, unknown>[];
  if (intent.action === "add") arrv.push({});
  if (intent.action === "remove" && intent.index !== undefined) arrv.splice(intent.index, 1);
  if (intent.action === "move" && intent.index !== undefined) {
    const j = intent.direction === "up" ? intent.index - 1 : intent.index + 1;
    if (j >= 0 && j < arrv.length) [arrv[intent.index], arrv[j]] = [arrv[j], arrv[intent.index]];
  }
}
