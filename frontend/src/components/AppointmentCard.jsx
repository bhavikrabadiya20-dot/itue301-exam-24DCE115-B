import { formatDate, formatINR } from '../utils/format.js';

/**
 * Purely presentational appointment card.
 * It NEVER calls the API: cancelling just calls onCancel(appointmentNo) and lets the parent decide.
 *
 * Status badge colours (see .badge--* in global.css):
 *   booked = blue · checked-in = teal · in-consultation = orange · completed = green · cancelled = grey
 */
export default function AppointmentCard({
  appointmentNo,
  doctorName,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
  cancelling = false,
}) {
  const isVideo = visitType === 'video';

  return (
    <article className={`appt-card appt-card--${status}`} aria-label={`Appointment ${appointmentNo}`}>
      <header className="appt-card__head">
        <div>
          <p className="appt-card__no">{appointmentNo}</p>
          <h3 className="appt-card__doctor">Dr. {doctorName}</h3>
        </div>
        <div className="appt-card__tags">
          {isVideo && <span className="tag tag--video">VIDEO</span>}
          <span className={`badge badge--${status}`}>{status}</span>
        </div>
      </header>

      <dl className="appt-card__meta">
        <div>
          <dt>Date</dt>
          <dd>{formatDate(date)}</dd>
        </div>
        <div>
          <dt>Time</dt>
          <dd>{timeSlot}</dd>
        </div>
        <div>
          <dt>Visit type</dt>
          <dd className="capitalize">{visitType}</dd>
        </div>
        <div>
          <dt>Fee</dt>
          <dd>{formatINR(fee)}</dd>
        </div>
      </dl>

      {status === 'booked' && (
        <footer className="appt-card__foot">
          <button
            type="button"
            className="btn btn--danger-ghost btn--sm"
            onClick={() => onCancel?.(appointmentNo)}
            disabled={cancelling}
          >
            {cancelling ? 'Cancelling…' : 'Cancel appointment'}
          </button>
        </footer>
      )}
    </article>
  );
}
