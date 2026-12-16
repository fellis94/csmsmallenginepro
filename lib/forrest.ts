export const FORREST_EMAILS = new Set(["forrestellis94@gmail.com", "craftedsteelmechanics@gmail.com"]);

export function isCraftedSteelOwner(email: string): boolean {
  return FORREST_EMAILS.has(email.trim().toLowerCase());
}
