import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Loading from '../components/Loading.jsx';
import { appointmentApi, authApi, doctorApi, getErrorMessage } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate, formatINR } from '../utils/format.js';

// Only the next step is offered; the server rejects anything else with 400.
const NEXT_STATUS = { booked: 'checked-in', 'checked-in': 'in-consultation', 'in-consultation': 'completed' };
const NEXT_LABEL = { 'checked-in': 'Check in', 'in-consultation': 'Start consultation', completed: 'Mark completed' };

/**
 * Doctor dashboard (/doctor). Loaded lazily with React.lazy + Suspense, so this file
 * is emitted as its own JS chunk and downloaded only when a doctor opens /doctor.
 */
export default function DoctorPanel() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [togglingAvailability, setTogglingAvailability] = useState(false);
  const [showClosed, setShowClosed] = useState(false);

  const handle401 = (err) => {
    if (err.response?.status === 401) {
      logout();
      navigate('/', { replace: true });
      return true;
    }
    return false;
  };

  useEffect(() => {
    let active = true;
    Promise.all([authApi.me(), appointmentApi.doctorSchedule()])
      .then(([meRes, scheduleRes]) => {
        if (!active) return;
        setProfile(meRes.data.user.doctorProfile);
        setAppointments(scheduleRes.data.appointments);
      })
      .catch((err) => {
        if (!active || handle401(err)) return;
        setError(getErrorMessage(err, 'Unable to load your schedule.'));
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleAvailability = async () => {
    if (!profile) return;
    setTogglingAvailability(true);
    try {
      const { data } = await doctorApi.setAvailability(profile._id, !profile.isAvailable);
      setProfile(data.doctor);
      toast.success(data.message);
    } catch (err) {
      if (!handle401(err)) toast.error(getErrorMessage(err, 'Could not update availability.'));
    } finally {
      setTogglingAvailability(false);
    }
  };

  const advanceStatus = async (appointment) => {
    const next = NEXT_STATUS[appointment.status];
    if (!next) return;
    setBusyId(appointment._id);
    try {
      const { data } = await appointmentApi.updateStatus(appointment._id, next);
      setAppointments((list) => list.map((a) => (a._id === data.appointment._id ? data.appointment : a)));
      toast.success(`${appointment.appointmentNo} → ${next}`);
    } catch (err) {
      if (!handle401(err)) toast.error(getErrorMessage(err, 'Could not update status.'));
    } finally {
      setBusyId(null);
    }
  };

  const counts = appointments.reduce((acc, a) => ({ ...acc, [a.status]: (acc[a.status] || 0) + 1 }), {});
  const shown = showClosed ? appointments : appointments.filter((a) => !['completed', 'cancelled'].includes(a.status));

  return (
    <section className="section">
      <div className="container">
        <div className="page-head">
          <span className="eyebrow">Doctor dashboard</span>
          <h1>Welcome, {user?.name}</h1>
          <p className="muted">Manage your availability and move patients through today’s visits.</p>
        </div>

        {loading && <Loading message="Loading your schedule…" />}
        {!loading && error && <div className="alert alert--error">{error}</div>}

        {!loading && !error && (
          <>
            <div className="panel-grid">
              <div className="card doctor-info">
                <h2>Doctor information</h2>
                {profile ? (
                  <dl className="summary">
                    <div>
                      <dt>Name</dt>
                      <dd>Dr. {profile.name}</dd>
                    </div>
                    <div>
                      <dt>Specialization</dt>
                      <dd>{profile.specialization}</dd>
                    </div>
                    <div>
                      <dt>Consultation fee</dt>
                      <dd>{formatINR(profile.consultationFee)}</dd>
                    </div>
                    <div>
                      <dt>Email</dt>
                      <dd>{user?.email}</dd>
                    </div>
                    <div>
                      <dt>Availability</dt>
                      <dd>
                        <span className={`pill ${profile.isAvailable ? 'pill--on' : 'pill--off'}`}>
                          {profile.isAvailable ? 'Available' : 'Unavailable'}
                        </span>
                      </dd>
                    </div>
                  </dl>
                ) : (
                  <p className="muted">This account is not linked to a doctor profile. Run the seed script.</p>
                )}
                {profile && (
                  <button
                    type="button"
                    className="btn btn--ghost btn--block"
                    onClick={toggleAvailability}
                    disabled={togglingAvailability}
                  >
                    {togglingAvailability ? 'Updating…' : profile.isAvailable ? 'Mark me unavailable' : 'Mark me available'}
                  </button>
                )}
              </div>

              <div className="stat-grid">
                {['booked', 'checked-in', 'in-consultation', 'completed'].map((s) => (
                  <div key={s} className={`stat stat--${s}`}>
                    <span className="stat__num">{counts[s] || 0}</span>
                    <span className="stat__label">{s}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <div className="table-head">
                <h2>Appointment status updates</h2>
                <label className="check">
                  <input type="checkbox" checked={showClosed} onChange={(e) => setShowClosed(e.target.checked)} />
                  Show completed &amp; cancelled
                </label>
              </div>
              <p className="muted small">Status moves one step at a time: booked → checked-in → in-consultation → completed.</p>

              {shown.length === 0 ? (
                <p className="empty-inline muted">No appointments to show.</p>
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th scope="col">Appointment</th>
                        <th scope="col">Patient</th>
                        <th scope="col">Date</th>
                        <th scope="col">Time</th>
                        <th scope="col">Type</th>
                        <th scope="col">Status</th>
                        <th scope="col">
                          <span className="sr-only">Action</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {shown.map((a) => {
                        const next = NEXT_STATUS[a.status];
                        return (
                          <tr key={a._id}>
                            <td className="mono">{a.appointmentNo}</td>
                            <td>
                              {a.patientId?.name}
                              <small className="block muted">{a.patientId?.phone}</small>
                            </td>
                            <td>{formatDate(a.date)}</td>
                            <td>{a.timeSlot}</td>
                            <td>{a.visitType === 'video' ? <span className="tag tag--video">VIDEO</span> : 'in-person'}</td>
                            <td>
                              <span className={`badge badge--${a.status}`}>{a.status}</span>
                            </td>
                            <td>
                              {next ? (
                                <button
                                  type="button"
                                  className="btn btn--primary btn--sm"
                                  onClick={() => advanceStatus(a)}
                                  disabled={busyId === a._id}
                                >
                                  {busyId === a._id ? 'Saving…' : NEXT_LABEL[next]}
                                </button>
                              ) : (
                                <span className="muted small">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
