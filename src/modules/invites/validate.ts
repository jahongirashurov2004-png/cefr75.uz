/** Invite codes: 6–16 capital letters and digits. Typed codes are trimmed and upper-cased; look-alike letters are avoided in generated ones. */
export const normalizeCode = (s: unknown) => (typeof s === "string" ? s.trim().toUpperCase().replace(/[\s-]/g, "") : "");
export const isCode = (s: string) => /^[A-Z0-9]{6,16}$/.test(s);
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function generateCode(random: (n: number) => Uint8Array, length = 8): string {
  return Array.from(random(length), (b) => ALPHABET[b % ALPHABET.length]).join("");
}
