/**
 * Normalizes a phone typed by a customer to E.164 (`+525512345678`).
 * Accepts spaces, dashes, dots and parentheses. Numbers without a leading
 * `+` or `00` get `defaultCallingCode`. Returns null when it can't be a
 * valid E.164 number (8–15 digits, first digit non-zero).
 */
export function normalizePhone(input: string, defaultCallingCode: string): string | null {
  const trimmed = input.trim();
  if (!/^[+\d\s().-]+$/.test(trimmed)) return null;

  let digits = trimmed.replace(/\D/g, "");
  if (trimmed.startsWith("+")) {
    // already international
  } else if (digits.startsWith("00")) {
    digits = digits.slice(2);
  } else {
    digits = defaultCallingCode + digits;
  }

  return /^[1-9]\d{7,14}$/.test(digits) ? `+${digits}` : null;
}
