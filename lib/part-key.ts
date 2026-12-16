/** Compare part numbers without dashes, spaces, or letter case. */
export function partKey(value: string): string {
  return value.toLowerCase().replace(/[-\s]/g, "");
}

export function splitBrandQuery(query: string): { text: string; key: string; brand: string; brandKey: string } {
  const text = query.trim();
  const pieces = text.split(/\s+/).filter(Boolean);
  if (pieces.length >= 2) {
    return { text, key: partKey(text), brand: pieces[0].toLowerCase(), brandKey: partKey(pieces.slice(1).join(" ")) };
  }
  return { text, key: partKey(text), brand: "", brandKey: "" };
}
