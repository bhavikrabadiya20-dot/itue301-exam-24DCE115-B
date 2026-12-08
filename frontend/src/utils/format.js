/**
 * Formats an ISO date as DD/MM/YYYY.
 * Appointment dates are stored at midnight UTC, so UTC getters are used to avoid
 * shifting the day in time zones behind UTC.
 */
export function formatDate(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${dd}/${mm}/${d.getUTCFullYear()}`;
}

/** Indian-rupee display, e.g. ₹1,200 */
export function formatINR(amount) {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) return '—';
  return `₹${Number(amount).toLocaleString('en-IN')}`;
}

/** Same rule the server uses: video = 80 % of the fee, rounded to the nearest rupee. */
export function calculateFee(consultationFee, visitType) {
  if (!consultationFee) return 0;
  return visitType === 'video' ? Math.round(consultationFee * 0.8) : consultationFee;
}

/** Local "today" as YYYY-MM-DD for <input type="date" min>. */
export function todayISO() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

export const TIME_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30'];
export const STATUSES = ['booked', 'checked-in', 'in-consultation', 'completed', 'cancelled'];
export const VISIT_TYPES = ['in-person', 'video'];
