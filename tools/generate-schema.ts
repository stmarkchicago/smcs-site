/**
 * Generates app/schema/blocks.generated.ts from the school's block inventory
 * (Documentation/.../block-inventory.md). The inventory is the contract: every page
 * is assembled only from these blocks, and this file is the one place their fields are typed.
 *
 *   npm run schema:generate
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const ROOT = resolve(import.meta.dirname, "..");
const INVENTORY = resolve(
  ROOT,
  "Documentation/261005-SMCS-V6-Design-Package/SMCS-V6-Design-Package/block-inventory.md",
);
const OUT = resolve(ROOT, "app/schema/blocks.generated.ts");

interface Field {
  name: string;
  type: string; // text | md | url | img | flag | enum:a|b | list | int | plain
  required: boolean;
  default: string;
}
interface Block {
  name: string;
  description: string;
  fields: Field[];
  items?: { min: number; max: number; fields: Field[] };
}

const src = readFileSync(INVENTORY, "utf8").replace(/\r\n?/g, "\n");
const sections = src.split(/^## `/m).slice(1);
const blocks: Block[] = [];

function parseTable(text: string): Field[] {
  const rows = text
    .split("\n")
    .filter((l) => l.startsWith("| `"))
    .map((l) => l.split("|").map((c) => c.trim()));
  return rows.map((cells) => {
    // The type cell of an enum is written "enum:a|b|c" with unescaped pipes, so the row
    // splits into extra cells; the required cell (yes/no) marks where the type ends.
    let k = 2;
    const typeParts: string[] = [];
    while (k < cells.length && !/^(yes|no)$/i.test(cells[k])) typeParts.push(cells[k++]);
    return {
      name: cells[1].replace(/`/g, ""),
      type: typeParts.join("|"),
      required: /^yes$/i.test(cells[k] ?? ""),
      default: cells[k + 1] ?? "",
    };
  });
}

for (const sec of sections) {
  const name = sec.slice(0, sec.indexOf("`"));
  const body = sec.slice(sec.indexOf("`") + 1);
  const description =
    body
      .split("\n")
      .map((l) => l.trim())
      .find((l) => l && !l.startsWith("**")) ?? "";
  const itemMatch = /Repeated `\[item\]` entries: (\d+) to (\d+)\./.exec(body);
  let fields: Field[] = [];
  let items: Block["items"];
  if (itemMatch) {
    const idx = body.indexOf(itemMatch[0]);
    fields = parseTable(body.slice(0, idx));
    items = { min: Number(itemMatch[1]), max: Number(itemMatch[2]), fields: parseTable(body.slice(idx)) };
  } else {
    fields = parseTable(body);
  }
  blocks.push({ name, description, fields, items });
}

// The `mission` inventory row compresses the button fields into one line; expand it.
const mission = blocks.find((b) => b.name === "mission");
if (mission) {
  mission.fields = mission.fields.filter((f) => !f.name.includes("..."));
  for (const n of ["1", "2"]) {
    mission.fields.push(
      { name: `button${n}_label`, type: "text", required: false, default: "" },
      { name: `button${n}_url`, type: "url", required: false, default: "" },
      {
        name: `button${n}_style`,
        type: "enum:inquire|visit|apply|dhb|outline-dhb|ivory|tuition",
        required: false,
        default: "outline-dhb",
      },
    );
  }
}

// Part 11 of the directive: every section block also takes an optional eyebrow, a background
// and an id. mockup_note is a review aid the content files carry and the build leaves out.
const COMMON: Field[] = [
  { name: "id", type: "plain", required: false, default: "" },
  { name: "eyebrow", type: "text", required: false, default: "" },
  { name: "background", type: "enum:parchment|ivory|dhb", required: false, default: "parchment" },
  { name: "mockup_note", type: "text", required: false, default: "" },
];

// Fields the pages and the CMS need that the inventory's tables leave implicit (each is optional).
const SOURCE: Field = { name: "source", type: "plain", required: false, default: "" };
const EXTRA_FIELDS: Record<string, Field[]> = {
  "fact-strip": [{ name: "intro", type: "md", required: false, default: "" }],
  // The homepage hero may carry a looping clip (MP4 or WebM) over its photograph, which stays as the
  // poster and the fallback (template 1; asked for on 18 October 2026). Not in the school's inventory.
  "hero-home": [{ name: "video", type: "img", required: false, default: "" }],
  "programs-stepper": [{ name: "hint", type: "text", required: false, default: "" }],
  // Blocks whose items may come from a CMS collection instead of the page (directive §13.2).
  "card-list": [SOURCE, { name: "category", type: "text", required: false, default: "" }, { name: "limit", type: "int", required: false, default: "" }],
  "staff-grid": [SOURCE],
  partnering: [SOURCE],
  notice: [{ name: "body", type: "md", required: false, default: "" }],
  "feature-grid": [{ name: "cols", type: "int", required: false, default: "" }],
  cards: [{ name: "cols", type: "int", required: false, default: "" }],
};
const EXTRA_ITEM_FIELDS: Record<string, Field[]> = {
  // An entry's photograph fills a 3:2 frame, cropped; this shows the whole image instead (asked for in December 2026).
  "card-list": [{ name: "photo_whole", type: "flag", required: false, default: "False" }],
  "resource-list": [
    { name: "note", type: "text", required: false, default: "" },
    { name: "link_label", type: "text", required: false, default: "Open" },
  ],
  "staff-grid": [
    { name: "photo", type: "img", required: false, default: "" },
    { name: "alt", type: "text", required: false, default: "" },
    { name: "bio_url", type: "url", required: false, default: "" },
  ],
};
for (const b of blocks) {
  const seen = new Set(b.fields.map((f) => f.name));
  for (const f of EXTRA_FIELDS[b.name] ?? []) if (!seen.has(f.name)) b.fields.push(f);
  if (b.items) {
    const seenItems = new Set(b.items.fields.map((f) => f.name));
    for (const f of EXTRA_ITEM_FIELDS[b.name] ?? []) if (!seenItems.has(f.name)) b.items.fields.push(f);
  }
}

function zodFor(f: Field): string {
  const t = f.type;
  let z: string;
  if (t.startsWith("enum:")) {
    const values = t.slice(5).split("|").map((v) => JSON.stringify(v));
    z = `z.enum([${values.join(", ")}])`;
  } else if (t === "flag") z = "z.boolean()";
  else if (t === "int") z = "z.number().int()";
  else if (t === "list") z = "z.array(z.string())";
  else z = f.required ? 'z.string().min(1, "required")' : "z.string()";
  return f.required ? z : `${z}.optional()`;
}

function specLiteral(f: Field): string {
  const isEnum = f.type.startsWith("enum:");
  return `{ name: ${JSON.stringify(f.name)}, type: ${JSON.stringify(isEnum ? "enum" : f.type)}${
    isEnum ? `, values: ${JSON.stringify(f.type.slice(5).split("|"))}` : ""
  }, required: ${f.required}, default: ${JSON.stringify(f.default)} }`;
}

const ident = (name: string) => name.replace(/-([a-z0-9])/g, (_, c: string) => c.toUpperCase());
const withCommon = (b: Block) => {
  const seen = new Set(b.fields.map((f) => f.name));
  return [...b.fields, ...COMMON.filter((f) => !seen.has(f.name))];
};

const out: string[] = [];
out.push("// GENERATED by tools/generate-schema.ts from the school's block-inventory.md. Do not edit by hand.");
out.push('import { z } from "zod";', "");
out.push("/** Field types as the inventory names them, for the CMS form generator. */");
out.push('export type FieldType = "text" | "md" | "url" | "img" | "flag" | "enum" | "list" | "int" | "plain";');
out.push(
  "export interface FieldSpec { name: string; type: FieldType; values?: string[]; required: boolean; default: string; }",
);
out.push(
  "export interface BlockSpec { name: string; description: string; fields: FieldSpec[]; items?: { min: number; max: number; fields: FieldSpec[] }; }",
  "",
);
out.push("export const BLOCK_SPECS: Record<string, BlockSpec> = {");
for (const b of blocks) {
  out.push(`  ${JSON.stringify(b.name)}: {`);
  out.push(`    name: ${JSON.stringify(b.name)},`);
  out.push(`    description: ${JSON.stringify(b.description)},`);
  out.push(`    fields: [${withCommon(b).map(specLiteral).join(", ")}],`);
  if (b.items)
    out.push(
      `    items: { min: ${b.items.min}, max: ${b.items.max}, fields: [${b.items.fields.map(specLiteral).join(", ")}] },`,
    );
  out.push("  },");
}
out.push("};", "");

for (const b of blocks) {
  out.push(`export const ${ident(b.name)}Schema = z.object({`);
  out.push(`  type: z.literal(${JSON.stringify(b.name)}),`);
  out.push("  fields: z.object({");
  for (const f of withCommon(b)) out.push(`    ${JSON.stringify(f.name)}: ${zodFor(f)},`);
  out.push("  }).loose(),");
  if (b.items) {
    out.push("  items: z.array(z.object({");
    for (const f of b.items.fields) out.push(`    ${JSON.stringify(f.name)}: ${zodFor(f)},`);
    const min = (EXTRA_FIELDS[b.name] ?? []).some((f) => f.name === "source") ? 0 : b.items.min;
    out.push(`  }).loose()).min(${min}).max(${b.items.max}),`);
  } else {
    out.push("  items: z.array(z.record(z.string(), z.unknown())).max(0).optional(),");
  }
  out.push("});", "");
}
out.push('export const BlockSchema = z.discriminatedUnion("type", [');
for (const b of blocks) out.push(`  ${ident(b.name)}Schema,`);
out.push("]);", "");
out.push("export type Block = z.infer<typeof BlockSchema>;");
out.push('export type BlockType = Block["type"];');
out.push(`export const BLOCK_TYPES = [${blocks.map((b) => JSON.stringify(b.name)).join(", ")}] as const;`);
out.push("");

writeFileSync(OUT, out.join("\n"));
console.log(`wrote ${OUT}: ${blocks.length} blocks`);
