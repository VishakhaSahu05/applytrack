/**
 * Escapes user input before it is used in a RegExp, so a search for
 * "c++" or "(" matches literally instead of throwing or being abused.
 */
export function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
