/**
 * Parser for the school's content files (the "text of record").
 *
 * Format, as used by every file under Documentation/.../content:
 *
 *   ---                      front matter (key: value lines)
 *   slug: home
 *   ---
 *   # a comment line (column 0, outside a multi-line field) is not built
 *   ::: block-name           opens a block
 *   key: value               a one-line field
 *   key: |                   a multi-line field: the indented lines that follow (2 spaces)
 *     paragraph one
 *
 *     paragraph two
 *   [item]                   starts a repeated item; the fields that follow belong to it
 *   :::                      closes the block
 */

export interface ParsedBlock {
  type: string;
  fields: Record<string, string>;
  items: Record<string, string>[];
  /** 1-based line number of the opening `:::` line, for error messages */
  line: number;
}

export interface ParsedPage {
  frontmatter: Record<string, string>;
  blocks: ParsedBlock[];
}

export function parseContentFile(source: string, fileName = "content"): ParsedPage {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const frontmatter: Record<string, string> = {};
  const blocks: ParsedBlock[] = [];

  let i = 0;
  if (lines[0]?.trim() === "---") {
    i = 1;
    while (i < lines.length && lines[i].trim() !== "---") {
      const m = /^([a-z0-9_]+):\s?(.*)$/.exec(lines[i]);
      if (m) frontmatter[m[1]] = m[2].trim();
      i++;
    }
    i++;
  }

  let block: ParsedBlock | null = null;
  let target: Record<string, string> | null = null;

  const readMultiline = (): string => {
    const buf: string[] = [];
    while (i < lines.length) {
      const l = lines[i];
      if (l.startsWith("  ")) {
        buf.push(l.slice(2));
        i++;
      } else if (l.trim() === "") {
        buf.push("");
        i++;
      } else {
        break;
      }
    }
    while (buf.length && buf[buf.length - 1] === "") buf.pop();
    return buf.join("\n");
  };

  while (i < lines.length) {
    const line = lines[i];
    if (block === null) {
      const open = /^:::\s*([a-z0-9-]+)\s*$/.exec(line);
      if (open) {
        block = { type: open[1], fields: {}, items: [], line: i + 1 };
        target = block.fields;
      } else if (line.trim() !== "" && !line.startsWith("#")) {
        throw new Error(`${fileName}:${i + 1}: text outside a block: ${line}`);
      }
      i++;
      continue;
    }
    if (/^:::\s*$/.test(line)) {
      blocks.push(block);
      block = null;
      target = null;
      i++;
      continue;
    }
    if (/^\[item\]\s*$/.test(line)) {
      const item: Record<string, string> = {};
      block.items.push(item);
      target = item;
      i++;
      continue;
    }
    if (line.startsWith("#") || line.trim() === "") {
      i++;
      continue;
    }
    const m = /^([a-z0-9_]+):\s?(.*)$/.exec(line);
    if (!m) throw new Error(`${fileName}:${i + 1}: cannot read line inside block "${block.type}": ${line}`);
    const key = m[1];
    const rest = m[2];
    i++;
    if (rest.trim() === "|") {
      target![key] = readMultiline();
    } else {
      target![key] = rest.trim();
    }
  }
  if (block) throw new Error(`${fileName}: block "${block.type}" opened at line ${block.line} is never closed`);
  return { frontmatter, blocks };
}

/** yes/no flags as the content files write them */
export function flag(value: string | undefined, fallback = false): boolean {
  if (value === undefined || value === "") return fallback;
  return /^(yes|true|1)$/i.test(value.trim());
}
