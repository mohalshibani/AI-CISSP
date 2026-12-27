import { createHash } from 'node:crypto';

/**
 * Formula injection defense: prepends a single quote to values starting with
 * spreadsheet trigger characters (=, +, -, @, tab, CR).
 */
export function sanitizeCsvCell(value: unknown): string {
  if (value === null || value === undefined) {
    return '';
  }
  const str = String(value);
  const triggerChars = ['=', '+', '-', '@', '\t', '\r'];
  if (triggerChars.some((char) => str.startsWith(char))) {
    return `'${str}`;
  }
  // Double-quote cells containing commas or newlines
  if (str.includes(',') || str.includes('\n') || str.includes('"')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Contextual HTML escaping to prevent XSS in generated HTML reports.
 */
export function escapeHtml(str: unknown): string {
  if (str === null || str === undefined) {
    return '';
  }
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Deterministic SHA-256 digest of arbitrary structured JSON data.
 */
export function computeDigest(data: unknown): string {
  const json = JSON.stringify(data, Object.keys(data as object).sort());
  return createHash('sha256').update(json).digest('hex');
}
