import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { appointmentApi, doctorApi, getErrorMessage } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Loading from '../components/Loading.jsx';
import { TIME_SLOTS, calculateFee, formatDate, formatINR, todayISO } from '../utils/format.js';

const EMPTY_FORM = { doctorId: '', date: '', timeSlot: '', visitType: 'in-person' };

/**
 * Controlled booking form (useState).
 * The payable fee is DERIVED during render from the selected doctor + visit type;
 * it is intentionally not kept in its own state variable. The server recalculates it anyway.
 */
export default function BookAppointmentPage() {
  const { role, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [confirmation, setConfirmation] = useState(null);

  useEffect(() => {
    let active = true;
    doctorApi
      .list()
      .then((res) => active && setDoctors(res.data.doctors))
      .catch((err) => active && setLoadError(getErrorMessage(err, 'Unable to load doctors.')))
      .finally(() => active && setLoadingDoctors(false));
    return () => {
      active = false;
    };
  }, []);

  // ---- Derived values (no extra state) ----
  const selectedDoctor = doctors.find((d) => d._id === form.doctorId);
  const payableFee = selectedDoctor ? calculateFee(selectedDoctor.consultationFee, form.visitType) : 0;
  const savings = selectedDoctor && form.visitType === 'video' ? selectedDoctor.consultationFee - payableFee : 0;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((er) => ({ ...er, [name]: undefined }));
    setServerError('');
  };

  const validate = () => {
    const next = {};
    if (!form.doctorId) next.doctorId = 'Please choose a doctor.';
    else if (!selectedDoctor?.isAvailable) next.doctorId = 'This doctor is currently unavailable.';
    if (!form.date) next.date = 'Please choose a date.';
    else if (form.date < todayISO()) next.date = 'Date cannot be in the past.';
    if (!TIME_SLOTS.includes(form.timeSlot)) next.timeSlot = 'Please choose a time slot.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      // No fee is sent – the server is the only authority on price.
      const { data } = await appointmentApi.book(form);
      setConfirmation(data.appointment);
      toast.success(`Appointment ${data.appointment.appointmentNo} booked!`);
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      // e.g. 409 "This doctor is already booked for the selected time slot."
      const message = getErrorMessage(err, 'Booking failed. Please try again.');
      setServerError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const bookAnother = () => {
    setConfirmation(null);
    setForm(EMPTY_FORM);
  };

  if (role === 'doctor') {
    return (
      <section className="section">
        <div className="container">
          <div className="card empty">
            <h1>Booking is for patients</h1>
            <p className="muted">Doctor accounts manage appointments from the Doctor Panel.</p>
            <Link to="/doctor" className="btn btn--primary">
              Open Doctor Panel
            </Link>
          </div>
        </div>
      </section>
    );
  }

  // ---- Confirmation screen ----
  if (confirmation) {
    return (
      <section className="section">
        <div className="container container--md">
          <div className="card confirm" role="status" aria-live="polite">
            <div className="confirm__icon" aria-hidden="true">✓</div>
            <h1>Appointment confirmed</h1>
            <p className="muted">An SMS reminder is being sent to your registered number.</p>

            <p className="confirm__no">
              <span>Appointment number</span>
              <strong>{confirmation.appointmentNo}</strong>
            </p>

            <dl className="summary">
              <div>
                <dt>Doctor</dt>
                <dd>
                  Dr. {confirmation.doctor.name}
                  <small>{confirmation.doctor.specialization}</small>
                </dd>
              </div>
              <div>
                <dt>Date</dt>
                <dd>{formatDate(confirmation.date)}</dd>
              </div>
              <div>
                <dt>Time</dt>
                <dd>{confirmation.timeSlot}</dd>
              </div>
              <div>
                <dt>Visit type</dt>
                <dd className="capitalize">{confirmation.visitType}</dd>
              </div>
              <div className="summary__total">
                <dt>Total payable</dt>
                <dd>{formatINR(confirmation.fee)}</dd>
              </div>
            </dl>

            <div className="row">
              <Link to="/my-appointments" className="btn btn--primary">
                View my appointments
              </Link>
              <button type="button" className="btn btn--ghost" onClick={bookAnother}>
                Book another
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // ---- Booking form ----
  return (
    <section className="section">
      <div className="container">
        <div className="page-head">
          <span className="eyebrow">New appointment</span>
          <h1>Book an appointment</h1>
          <p className="muted">Choose a doctor, a day and a half-hour slot. Video visits are 20% cheaper.</p>
        </div>

        {loadingDoctors ? (
          <Loading message="Loading doctors…" />
        ) : loadError ? (
          <div className="alert alert--error">{loadError}</div>
        ) : (
          <div className="book-grid">
            <form className="card form-card" onSubmit={handleSubmit} noValidate>
              {serverError && (
                <div className="alert alert--error" role="alert">
                  {serverError}
                </div>
              )}

              <div className="field">
                <label htmlFor="doctorId">Select Doctor</label>
                <select
                  id="doctorId"
                  name="doctorId"
                  value={form.doctorId}
                  onChange={handleChange}
                  aria-invalid={Boolean(errors.doctorId)}
                >
                  <option value="">— Choose a doctor —</option>
                  {doctors.map((d) => (
                    <option key={d._id} value={d._id} disabled={!d.isAvailable}>
                      Dr. {d.name} · {d.specialization} · {formatINR(d.consultationFee)}
                      {d.isAvailable ? '' : ' (unavailable)'}
                    </option>
                  ))}
                </select>
                {errors.doctorId && <p className="field__error">{errors.doctorId}</p>}
              </div>

              <div className="field">
                <label htmlFor="date">Appointment Date</label>
                <input
                  id="date"
                  name="date"
                  type="date"
                  min={todayISO()}
                  value={form.date}
                  onChange={handleChange}
                  aria-invalid={Boolean(errors.date)}
                />
                {errors.date && <p className="field__error">{errors.date}</p>}
              </div>

              <fieldset className="field">
                <legend>Time Slot</legend>
                <div className="slot-grid">
                  {TIME_SLOTS.map((slot) => (
                    <label key={slot} className={`slot${form.timeSlot === slot ? ' slot--active' : ''}`}>
                      <input
                        type="radio"
                        name="timeSlot"
                        value={slot}
                        checked={form.timeSlot === slot}
                        onChange={handleChange}
                      />
                      {slot}
                    </label>
                  ))}
                </div>
                {errors.timeSlot && <p className="field__error">{errors.timeSlot}</p>}
              </fieldset>

              <fieldset className="field">
                <legend>Visit Type</legend>
                <div className="segmented">
                  {[
                    { value: 'in-person', label: 'In-person', hint: 'Visit the clinic' },
                    { value: 'video', label: 'Video', hint: '20% off' },
                  ].map((opt) => (
                    <label
                      key={opt.value}
                      className={`segmented__opt${form.visitType === opt.value ? ' segmented__opt--active' : ''}`}
                    >
                      <input
                        type="radio"
                        name="visitType"
                        value={opt.value}
                        checked={form.visitType === opt.value}
                        onChange={handleChange}
                      />
                      <strong>{opt.label}</strong>
                      <small>{opt.hint}</small>
                    </label>
                  ))}
                </div>
              </fieldset>

              <button type="submit" className="btn btn--primary btn--block btn--lg" disabled={submitting}>
                {submitting ? (
                  <>
                    <span className="spinner spinner--sm" aria-hidden="true" /> Booking…
                  </>
                ) : (
                  `Confirm booking${selectedDoctor ? ` · ${formatINR(payableFee)}` : ''}`
                )}
              </button>
            </form>

            <aside className="card summary-card" aria-label="Booking summary">
              <h2>Summary</h2>
              {selectedDoctor ? (
                <dl className="summary">
                  <div>
                    <dt>Doctor</dt>
                    <dd>
                      Dr. {selectedDoctor.name}
                      <small>{selectedDoctor.specialization}</small>
                    </dd>
                  </div>
                  <div>
                    <dt>Date</dt>
                    <dd>{form.date ? formatDate(form.date) : '—'}</dd>
                  </div>
                  <div>
                    <dt>Time</dt>
                    <dd>{form.timeSlot || '—'}</dd>
                  </div>
                  <div>
                    <dt>Consultation fee</dt>
                    <dd>{formatINR(selectedDoctor.consultationFee)}</dd>
                  </div>
                  {savings > 0 && (
                    <div className="summary__discount">
                      <dt>Video discount (20%)</dt>
                      <dd>− {formatINR(savings)}</dd>
                    </div>
                  )}
                  <div className="summary__total">
                    <dt>Total payable</dt>
                    <dd>{formatINR(payableFee)}</dd>
                  </div>
                </dl>
              ) : (
                <p className="muted">Select a doctor to see the fee.</p>
              )}
            </aside>
          </div>
        )}
      </div>
    </section>
  );
}
