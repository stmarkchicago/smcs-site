/**
 * The [[CONFIRM: …]] marks: facts the school is still confirming (design package README).
 * A page is published only once its marks are answered, unless an administrator overrides.
 */
import type { Page } from "~/lib/types";

export interface ConfirmMark {
  blockIndex: number;
  blockType: string;
  field: string;
  text: string;
}

const RE = /\[\[CONFIRM:[^\]]*\]\]/g;

export function findConfirms(page: Page): ConfirmMark[] {
  const out: ConfirmMark[] = [];
  page.blocks.forEach((block, blockIndex) => {
    const scan = (obj: Record<string, unknown>, prefix: string) => {
      for (const [k, v] of Object.entries(obj)) {
        if (k === "mockup_note") continue; // review aids are not published
        if (typeof v === "string") for (const m of v.matchAll(RE)) out.push({ blockIndex, blockType: block.type, field: prefix + k, text: m[0] });
      }
    };
    scan(block.fields as Record<string, unknown>, "");
    (block.items ?? []).forEach((it, i) => scan(it as Record<string, unknown>, `items[${i}].`));
  });
  return out;
}

export function hasConfirms(text: string): boolean {
  return RE.test(text);
}
