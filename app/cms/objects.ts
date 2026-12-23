/**
 * Object types: the CMS's content model as data. A type is a named set of fields; a
 * collection type holds many records, a singleton holds one (the site settings, the theme).
 * The types live in the repository and are edited in the CMS (Content types); the defaults
 * below seed them and define the keys the renderer reads (marked `locked`, so a type edit
 * cannot remove or rename them).
 *
 * Field types: text, md, url, img, flag, enum, int, list, plain (as the block inventory names
 * them) plus object (a nested group), array (a repeated group) and map (key → value pairs).
 */
import { z } from "zod";
import type { ContentRepository } from "./repository";

export type ObjectFieldType = "text" | "md" | "url" | "img" | "flag" | "enum" | "int" | "list" | "plain" | "object" | "array" | "map";

export interface ObjectField {
  name: string;
  type: ObjectFieldType;
  label?: string;
  required?: boolean;
  default?: unknown;
  values?: string[];
  /** a regular expression the value must match, with the message shown when it does not */
  pattern?: string;
  message?: string;
  hint?: string;
  /** nested fields for object and array */
  fields?: ObjectField[];
  /** the renderer reads this key; the type editor cannot remove or rename it */
  locked?: boolean;
}

export interface ObjectType {
  id: string;
  name: string;
  label: string;
  singular: string;
  kind: "collection" | "singleton";
  description: string;
  /** the field shown as a record's title in lists */
  titleField?: string;
  fields: ObjectField[];
  /** built-in types cannot be deleted */
  builtIn?: boolean;
  /** the later-added built-in fields this stored type has been offered; one removed since stays removed */
  offered?: string[];
  updatedAt?: string;
  updatedBy?: string;
}

const text = (name: string, o: Partial<ObjectField> = {}): ObjectField => ({ name, type: "text", ...o });
const md = (name: string, o: Partial<ObjectField> = {}): ObjectField => ({ name, type: "md", ...o });
const url = (name: string, o: Partial<ObjectField> = {}): ObjectField => ({ name, type: "url", ...o });
const img = (name: string, o: Partial<ObjectField> = {}): ObjectField => ({ name, type: "img", ...o });
const flag = (name: string, o: Partial<ObjectField> = {}): ObjectField => ({ name, type: "flag", default: false, ...o });
const plain = (name: string, o: Partial<ObjectField> = {}): ObjectField => ({ name, type: "plain", ...o });
const enumf = (name: string, values: string[], o: Partial<ObjectField> = {}): ObjectField => ({ name, type: "enum", values, ...o });
const obj = (name: string, fields: ObjectField[], o: Partial<ObjectField> = {}): ObjectField => ({ name, type: "object", fields, ...o });
const arr = (name: string, fields: ObjectField[], o: Partial<ObjectField> = {}): ObjectField => ({ name, type: "array", fields, ...o });

const NO_SESSION = { pattern: "^(?!.*[?&]session(Id|Code)=).*$", message: "FACTS addresses are written without the session query (the part from sessionId on)" };
const link = (extra: ObjectField[] = []): ObjectField[] => [text("label", { required: true, locked: true }), url("url", { required: true, locked: true }), ...extra];

/** The site settings: every key the header, footer, document and routes read (locked). */
export const SITE_TYPE: ObjectType = {
  id: "site",
  name: "site",
  label: "Site settings",
  singular: "site",
  kind: "singleton",
  description: "Held once and used everywhere: identity, contact details, social links, the menus, the buttons, the footer, the FACTS addresses, the theme and the redirects (punch list §3).",
  builtIn: true,
  fields: [
    text("siteName", { required: true, locked: true, label: "School name" }),
    text("tagline", { required: true, locked: true }),
    text("homeTitle", { required: true, locked: true, label: "Homepage title" }),
    text("titleSuffix", { required: true, locked: true, label: "Title suffix for every other page", hint: 'Follows the page title after a space: "- St. Mark Christian School", with a hyphen' }),
    url("siteUrl", { required: true, locked: true, label: "Site address" }),
    img("crest", { required: true, locked: true }),
    text("gradesServed", { locked: true, label: "Grades served (structured data)" }),
    enumf("headerStyle", ["bar", "pill"], { default: "bar", locked: true, label: "Header style" }),
    flag("showProvisionalCaptions", { locked: true, label: "Show the provisional photograph captions (off at launch)" }),
    obj(
      "theme",
      [
        enumf("name", ["vendor", "classical"], { default: "vendor", locked: true, label: "Theme", hint: "vendor: the look of the vendor's template 1 (sitebrewers.com/stmark), the default · classical: the directive's palette and type (Parts 2 and 3; the mockups)" }),
        { name: "tokens", type: "map", locked: true, label: "Colour tokens", hint: "CSS custom properties the theme reads (lapis, lapis-deep, sky, sky-ink, gilt, gilt-soft, mist, ink, ink-soft, rule)" },
      ],
      { locked: true },
    ),
    { name: "identityBar", type: "list", locked: true, label: "Identity bar items" },
    obj(
      "contact",
      [
        text("phone", { required: true, locked: true }),
        text("phoneHref", { required: true, locked: true, label: "Telephone link" }),
        text("email", { required: true, locked: true }),
        text("address", { required: true, locked: true, label: "Address, as written" }),
        text("street", { locked: true }),
        text("locality", { locked: true, label: "Town" }),
        text("region", { locked: true, label: "State" }),
        text("postalCode", { locked: true, label: "ZIP" }),
      ],
      { locked: true },
    ),
    obj("social", [url("instagram", { locked: true }), url("facebook", { locked: true }), url("youtube", { locked: true }), url("linkedin", { locked: true })], { locked: true }),
    obj(
      "facts",
      [
        url("inquiryForm", { required: true, locked: true, label: "FACTS inquiry form", ...NO_SESSION }),
        url("application", { required: true, locked: true, label: "FACTS application", ...NO_SESSION }),
        url("familyPortal", { required: true, locked: true, label: "FACTS Family Portal (Parent Portal)", ...NO_SESSION }),
        url("privacyPolicy", { locked: true, label: "FACTS privacy policy" }),
      ],
      { locked: true },
    ),
    url("donate", { locked: true, label: "Donation page" }),
    url("brightwheel", { locked: true }),
    obj("cta", [obj("inquire", link(), { locked: true }), obj("visit", link(), { locked: true }), obj("apply", link(), { locked: true }), obj("tuition", link(), { locked: true })], { locked: true, label: "Buttons" }),
    arr("menus", [text("label", { required: true, locked: true }), arr("items", link([text("tag", { hint: "the Forthcoming tag" })]), { locked: true })], { locked: true, label: "Menus" }),
    obj(
      "footer",
      [
        arr("admissions", link(), { locked: true }),
        arr("families", link(), { locked: true }),
        md("quotation", { required: true, locked: true, label: "The St. Clement quotation" }),
        text("quotationAttribution", { required: true, locked: true }),
        obj("privacyPolicy", link(), { locked: true }),
      ],
      { locked: true },
    ),
    { name: "scriptureNotices", type: "map", locked: true, label: "Scripture notices", hint: "version key (nkjv) → the publisher's notice" },
    arr("redirects", [plain("from", { required: true, locked: true, pattern: "^/", message: "a redirect's from-address starts with /" }), plain("to", { required: true, locked: true })], { locked: true, label: "Permanent redirects", hint: "A from-address ending in /* matches everything beneath it" }),
  ],
};

const entryFields = (categories: string[], extra: ObjectField[] = []): ObjectField[] => [
  text("title", { required: true }),
  md("body", { required: true }),
  text("meta", { hint: "the small line above the title" }),
  enumf("category", ["", ...categories]),
  plain("date", { hint: "YYYY-MM-DD" }),
  ...extra,
  text("link_label"),
  url("url"),
  flag("sample", { label: "A sample entry, to be replaced before launch" }),
];

export const DEFAULT_TYPES: ObjectType[] = [
  SITE_TYPE,
  {
    id: "news",
    name: "news",
    label: "News & Stories",
    singular: "post",
    kind: "collection",
    titleField: "title",
    builtIn: true,
    description: "Posts: title, excerpt, body, author, category (including Monthly Highlights), thumbnail, date, web address, featured flag.",
    fields: entryFields(["School Life", "Academics", "Parish & Faith", "Community", "Monthly Highlights", "Announcements"], [text("author"), img("photo"), flag("photo_whole", { label: "Show the whole photograph (do not crop it to the frame)" }), text("alt"), text("caption"), flag("featured")]),
  },
  {
    id: "events",
    name: "events",
    label: "Events",
    singular: "event",
    kind: "collection",
    titleField: "title",
    builtIn: true,
    description: "Events: title, date, category (Gala, Parish Feast Day, School Event, No School), description, link.",
    fields: entryFields(["Gala", "Parish Feast Day", "School Event", "No School"], [text("calendar_label", { hint: "the short label on the month grid" })]),
  },
  {
    id: "voices",
    name: "voices",
    label: "Voices of St. Mark's",
    singular: "entry",
    kind: "collection",
    titleField: "title",
    builtIn: true,
    description: "Entries: title, author, author title, author photograph, category, body, date, featured.",
    fields: entryFields(["Theology & Education", "Classroom Reflections", "Classical Education", "Orthodox Life", "School Leadership"], [text("author"), text("author_title"), img("author_photo"), img("photo"), flag("photo_whole", { label: "Show the whole photograph (do not crop it to the frame)" }), text("alt"), text("caption"), flag("featured")]),
  },
  {
    id: "staff",
    name: "staff",
    label: "Faculty & Staff",
    singular: "person",
    kind: "collection",
    titleField: "name",
    builtIn: true,
    description: "Each person: name, title, group, photograph, biography, active or inactive.",
    fields: [
      text("name", { required: true }),
      text("role", { required: true, label: "Title" }),
      enumf("group", ["", "School Leadership", "Administration", "Elementary", "Foundations", "Early Childhood", "Support Staff"]),
      img("photo"),
      text("alt"),
      md("bio", { label: "Biography" }),
      url("bio_url"),
    ],
  },
  {
    id: "testimonials",
    name: "testimonials",
    label: "Testimonials",
    singular: "testimonial",
    kind: "collection",
    titleField: "attribution",
    builtIn: true,
    description: "Homepage testimonials: the quotation and the family's initials, or a full name only with written permission on file.",
    fields: [md("quote", { required: true }), text("attribution", { required: true }), flag("permission_on_file", { label: "Written permission for a full name is on file" })],
  },
];

/* ---------- validation ---------- */

export function schemaFor(fields: ObjectField[]): z.ZodTypeAny {
  const shape: Record<string, z.ZodTypeAny> = {};
  for (const f of fields) shape[f.name] = fieldSchema(f);
  return z.object(shape).loose();
}

function fieldSchema(f: ObjectField): z.ZodTypeAny {
  let t: z.ZodTypeAny;
  switch (f.type) {
    case "flag":
      t = z.boolean();
      break;
    case "int":
      t = z.number().int();
      break;
    case "list":
      t = z.array(z.string());
      break;
    case "enum":
      t = z.enum(["", ...(f.values ?? [])]);
      break;
    case "object":
      t = schemaFor(f.fields ?? []);
      break;
    case "array":
      t = z.array(schemaFor(f.fields ?? []));
      break;
    case "map":
      t = z.record(z.string(), z.string());
      break;
    default: {
      let s = z.string();
      if (f.required) s = s.min(1, "required");
      if (f.pattern) s = s.regex(new RegExp(f.pattern), f.message ?? `must match ${f.pattern}`);
      t = s;
    }
  }
  if (f.required && (f.type === "object" || f.type === "array" || f.type === "map" || f.type === "list")) return t;
  return f.required ? t : t.optional();
}

/* ---------- the field types the block inventory shares ---------- */

const NAME = /^[a-z][a-z0-9_]*$/i;

/** Checks a type definition as the type editor saves it. */
export function validateType(type: ObjectType, previous?: ObjectType): string[] {
  const issues: string[] = [];
  if (!NAME.test(type.name)) issues.push("name: letters, digits and underscores, starting with a letter");
  if (!type.label) issues.push("label: required");
  const walk = (fields: ObjectField[], path: string, prev?: ObjectField[]) => {
    const seen = new Set<string>();
    for (const f of fields) {
      const p = path + f.name;
      if (!NAME.test(f.name)) issues.push(`${p}: a field name is letters, digits and underscores`);
      if (seen.has(f.name)) issues.push(`${p}: duplicate field`);
      seen.add(f.name);
      if (f.type === "enum" && !(f.values?.length)) issues.push(`${p}: an enum needs values`);
      if ((f.type === "object" || f.type === "array") && !f.fields?.length) issues.push(`${p}: an ${f.type} needs fields`);
      if (f.pattern) {
        try {
          new RegExp(f.pattern);
        } catch {
          issues.push(`${p}: the pattern is not a valid regular expression`);
        }
      }
      if (f.fields) walk(f.fields, p + ".", prev?.find((x) => x.name === f.name)?.fields);
    }
    for (const lf of (prev ?? []).filter((x) => x.locked)) {
      const now = fields.find((x) => x.name === lf.name);
      if (!now) issues.push(`${path}${lf.name}: the site reads this field; it cannot be removed`);
      else if (now.type !== lf.type) issues.push(`${path}${lf.name}: the site reads this field as ${lf.type}; its type cannot change`);
    }
  };
  walk(type.fields, "", previous?.fields);
  return issues;
}

/** The fields added to the built-in types' defaults since the first sites were seeded, by type. */
const ADDED_FIELDS: Record<string, string[]> = { news: ["photo_whole"], voices: ["photo_whole"] };

/** What saveType records as `offered` on a built-in type. */
export function addedFields(typeName: string): string[] {
  return ADDED_FIELDS[typeName] ?? [];
}

/**
 * The stored built-in types with the fields a newer build has added to their defaults (ADDED_FIELDS). The
 * types are seeded once and then belong to the repository, so a field added in code would otherwise never
 * reach a site that is already seeded. Only those fields go in, once: a field an administrator has removed
 * or renamed is not brought back. Nothing stored is changed; a missing field goes in after the field it
 * follows in the defaults.
 */
export function withBuiltInFields(stored: ObjectType[]): ObjectType[] {
  return stored.map((t) => {
    const def = t.builtIn ? DEFAULT_TYPES.find((d) => d.name === t.name) : undefined;
    const missing = addedFields(t.name).filter((n) => !t.offered?.includes(n) && !t.fields.some((x) => x.name === n));
    if (!def || !missing.length) return t;
    const fields = [...t.fields];
    def.fields.forEach((f, i) => {
      if (!missing.includes(f.name)) return;
      const after = fields.findIndex((x) => x.name === def.fields[i - 1]?.name);
      fields.splice(after < 0 ? fields.length : after + 1, 0, f);
    });
    return { ...t, fields };
  });
}

/** Every type, from the repository, with the defaults as a fallback before the first seed. */
export async function getTypes(repo: ContentRepository): Promise<ObjectType[]> {
  const stored = withBuiltInFields(await repo.listTypes());
  if (stored.length) return stored.sort((a, b) => (a.kind === b.kind ? a.label.localeCompare(b.label) : a.kind === "singleton" ? -1 : 1));
  return DEFAULT_TYPES;
}

export async function getType(repo: ContentRepository, name: string): Promise<ObjectType | null> {
  return (await getTypes(repo)).find((t) => t.name === name) ?? null;
}

export function collectionTypes(types: ObjectType[]): ObjectType[] {
  return types.filter((t) => t.kind === "collection");
}

/** A value with every field's default, for a new record or a type that gained a field. */
export function emptyValue(fields: ObjectField[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const f of fields) {
    if (f.type === "object") out[f.name] = emptyValue(f.fields ?? []);
    else if (f.type === "array") out[f.name] = [];
    else if (f.type === "map") out[f.name] = {};
    else if (f.type === "list") out[f.name] = [];
    else if (f.type === "flag") out[f.name] = f.default === true;
    else if (f.default !== undefined && f.default !== "") out[f.name] = f.default;
  }
  return out;
}
