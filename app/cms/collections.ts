/**
 * The content collections (punch list §3, directive §13.2) and the form each takes.
 * Every record carries the fields of the block item that shows it, so a page block with
 * `source: <collection>` renders the records as its items.
 */
import { z } from "zod";
import type { FieldSpec } from "~/schema/blocks.generated";
import type { CollectionName } from "./types";

export interface CollectionSpec {
  name: CollectionName;
  label: string;
  singular: string;
  description: string;
  fields: FieldSpec[];
  /** the field shown as the record's title in lists */
  titleField: string;
  categories?: string[];
}

const text = (name: string, required = false, def = ""): FieldSpec => ({ name, type: "text", required, default: def });
const md = (name: string, required = false): FieldSpec => ({ name, type: "md", required, default: "" });
const img = (name: string, required = false): FieldSpec => ({ name, type: "img", required, default: "" });
const url = (name: string, required = false): FieldSpec => ({ name, type: "url", required, default: "" });
const flag = (name: string, def = "no"): FieldSpec => ({ name, type: "flag", required: false, default: def });
const plain = (name: string, required = false): FieldSpec => ({ name, type: "plain", required, default: "" });
const enumf = (name: string, values: string[], def = ""): FieldSpec => ({ name, type: "enum", values, required: false, default: def });

export const COLLECTIONS: Record<CollectionName, CollectionSpec> = {
  news: {
    name: "news",
    label: "News & Stories",
    singular: "post",
    description: "Posts: title, excerpt, body, author, category (including Monthly Highlights), thumbnail, date, web address, featured flag.",
    titleField: "title",
    categories: ["School Life", "Academics", "Parish & Faith", "Community", "Monthly Highlights", "Announcements"],
    fields: [
      text("title", true),
      md("body", true),
      text("meta"),
      enumf("category", ["School Life", "Academics", "Parish & Faith", "Community", "Monthly Highlights", "Announcements"]),
      plain("date"),
      text("author"),
      img("photo"),
      text("alt"),
      text("caption"),
      text("link_label"),
      url("url"),
      flag("featured"),
      flag("sample"),
    ],
  },
  events: {
    name: "events",
    label: "Events",
    singular: "event",
    description: "Events: title, date, category (Gala, Parish Feast Day, School Event, No School), description, link.",
    titleField: "title",
    categories: ["Gala", "Parish Feast Day", "School Event", "No School"],
    fields: [
      text("title", true),
      md("body", true),
      text("meta"),
      enumf("category", ["Gala", "Parish Feast Day", "School Event", "No School"]),
      plain("date"),
      text("calendar_label"),
      text("link_label"),
      url("url"),
      flag("sample"),
    ],
  },
  voices: {
    name: "voices",
    label: "Voices of St. Mark's",
    singular: "entry",
    description: "Entries: title, author, author title, author photograph, category, body, date, featured.",
    titleField: "title",
    categories: ["Theology & Education", "Classroom Reflections", "Classical Education", "Orthodox Life", "School Leadership"],
    fields: [
      text("title", true),
      md("body", true),
      text("meta"),
      text("author"),
      text("author_title"),
      img("author_photo"),
      enumf("category", ["Theology & Education", "Classroom Reflections", "Classical Education", "Orthodox Life", "School Leadership"]),
      plain("date"),
      text("link_label"),
      url("url"),
      flag("featured"),
      flag("sample"),
    ],
  },
  staff: {
    name: "staff",
    label: "Faculty & Staff",
    singular: "person",
    description: "Each person: name, title, group, photograph, biography, active or inactive.",
    titleField: "name",
    fields: [
      text("name", true),
      text("role", true),
      enumf("group", ["School Leadership", "Administration", "Elementary", "Foundations", "Early Childhood", "Support Staff"]),
      img("photo"),
      text("alt"),
      md("bio"),
      url("bio_url"),
    ],
  },
  testimonials: {
    name: "testimonials",
    label: "Testimonials",
    singular: "testimonial",
    description: "Homepage testimonials: the quotation and the family's initials, or a full name only with written permission on file.",
    titleField: "attribution",
    fields: [md("quote", true), text("attribution", true), flag("permission_on_file")],
  },
};

export function recordSchema(name: CollectionName) {
  const spec = COLLECTIONS[name];
  const shape: Record<string, z.ZodTypeAny> = {};
  for (const f of spec.fields) {
    let t: z.ZodTypeAny;
    if (f.type === "flag") t = z.boolean();
    else if (f.type === "int") t = z.number().int();
    else if (f.type === "enum") t = z.enum(["", ...(f.values ?? [])]);
    else t = z.string();
    shape[f.name] = f.required ? (f.type === "flag" ? t : (t as z.ZodString).min(1, "required")) : t.optional();
  }
  return z.object(shape).loose();
}
