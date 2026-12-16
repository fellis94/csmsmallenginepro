export type OemParse = {
  brand: string | null;
  part: string | null;
  truncated: boolean;
};

/** Best-effort OEM brand and part number from a Rotary description. The raw description is kept separately. */
export function parseOem(desc: string): OemParse {
  const trimmed = desc.trim();
  const cutAt40 = trimmed.length >= 40;
  const matches = [...trimmed.matchAll(/\b(?:REPLACES|REPL|FOR)\b/gi)];
  const repl = matches.filter((match) => /^repl/i.test(match[0])).pop();
  const use = repl ?? matches.pop();
  if (!use || use.index == null) return { brand: null, part: null, truncated: cutAt40 };
  const tail = trimmed.slice(use.index + use[0].length).trim();
  const tokens = tail.split(/\s+/).filter((token) => token && !/^\(D\)$/i.test(token) && !/discontinued/i.test(token));
  let partEnd = -1;
  for (let index = tokens.length - 1; index >= 0; index -= 1) {
    if (/\d/.test(tokens[index])) {
      partEnd = index;
      break;
    }
  }
  if (partEnd === -1) return { brand: tokens.join(" ") || null, part: null, truncated: true };
  let partStart = partEnd;
  while (partStart > 0 && /\d/.test(tokens[partStart - 1])) partStart -= 1;
  const part = tokens.slice(partStart).join(" ");
  const brand = tokens.slice(0, partStart).join(" ") || null;
  return { brand, part, truncated: cutAt40 };
}

export function isDiscontinuedDescription(desc: string, category = ""): boolean {
  const text = desc.toUpperCase();
  const code = category.trim().replace(/\.0$/, "");
  return text.includes("*DISCONTINUED*") || text.includes("(D)") || code === "366";
}
