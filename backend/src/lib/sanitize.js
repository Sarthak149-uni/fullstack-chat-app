/**
 * Basic input sanitization utility
 * Strips HTML tags and trims whitespace to prevent XSS
 */
export function sanitizeText(str) {
  if (typeof str !== "string") return str;
  return str.replace(/<[^>]*>/g, "").trim();
}
