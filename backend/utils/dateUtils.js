/**
 * Converts a "YYYY-MM-DD" string (or anything Date can parse) to midnight UTC of that calendar day.
 * Returns null for invalid input.
 */
function toUtcMidnight(value) {
  if (typeof value !== 'string' && !(value instanceof Date)) return null;

  // Prefer strict YYYY-MM-DD parsing so the calendar day chosen by the patient is preserved.
  if (typeof value === 'string') {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim());
    if (match) {
      const [, y, m, d] = match.map(Number);
      const date = new Date(Date.UTC(y, m - 1, d));
      // Reject rolled-over dates such as 2026-02-31.
      if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;
      return date;
    }
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return new Date(Date.UTC(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate()));
}

/** Midnight UTC of "today". */
function todayUtcMidnight() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

module.exports = { toUtcMidnight, todayUtcMidnight };
