import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AppointmentCard from '../components/AppointmentCard.jsx';
import Loading from '../components/Loading.jsx';
import { appointmentApi, getErrorMessage } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { STATUSES, VISIT_TYPES } from '../utils/format.js';

const LOAD_ERROR = 'Unable to load your appointments. Please try again.';

/**
 * Patient appointment history.
 * - Fetches once with useEffect (GET /appointments/my) into appointments / loading / error state.
 * - Status + visit-type filters run client-side on the already-fetched array (no new request).
 * - Cancel patches one appointment and replaces it in local state with the server's response.
 * - Any 401 logs the user out and redirects to "/".
 */
export default function MyAppointmentsPage() {
  const { role, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [statusFilter, setStatusFilter] = useState('all');
  const [visitFilter, setVisitFilter] = useState('all');
  const [cancellingNo, setCancellingNo] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (role === 'doctor') {
      setLoading(false);
      return undefined;
    }

    let active = true;
    setLoading(true);
    setError('');

    appointmentApi
      .mine()
      .then((res) => {
        if (active) setAppointments(res.data.appointments);
      })
      .catch((err) => {
        if (!active) return;
        if (err.response?.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        setError(LOAD_ERROR);
      })
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, [role, logout, navigate, reloadKey]);

  const handleCancel = async (appointmentNo) => {
    const target = appointments.find((a) => a.appointmentNo === appointmentNo);
    if (!target) return;
    if (!window.confirm(`Cancel appointment ${appointmentNo}?`)) return;

    setCancellingNo(appointmentNo);
    try {
      const { data } = await appointmentApi.cancel(target._id);
      // Replace only that appointment, using the server's returned document. No refetch.
      setAppointments((list) => list.map((a) => (a._id === data.appointment._id ? data.appointment : a)));
      toast.success(`Appointment ${appointmentNo} cancelled.`);
    } catch (err) {
      if (err.response?.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      toast.error(getErrorMessage(err, 'Could not cancel the appointment.'));
    } finally {
      setCancellingNo(null);
    }
  };

  // Both filters combined, derived from the fetched array on every render.
  const visible = appointments.filter(
    (a) => (statusFilter === 'all' || a.status === statusFilter) && (visitFilter === 'all' || a.visitType === visitFilter)
  );

  if (role === 'doctor') {
    return (
      <section className="section">
        <div className="container">
          <div className="card empty">
            <h1>My Appointments is for patients</h1>
            <p className="muted">As a doctor, your schedule lives in the Doctor Panel.</p>
            <Link to="/doctor" className="btn btn--primary">
              Open Doctor Panel
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="section">
      <div className="container">
        <div className="page-head page-head--row">
          <div>
            <span className="eyebrow">Your visits</span>
            <h1>My appointments</h1>
          </div>
          <Link to="/book" className="btn btn--primary">
            + Book appointment
          </Link>
        </div>

        <div className="filters card" role="group" aria-label="Filter appointments">
          <div className="field field--inline">
            <label htmlFor="statusFilter">Status</label>
            <select id="statusFilter" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="field field--inline">
            <label htmlFor="visitFilter">Visit Type</label>
            <select id="visitFilter" value={visitFilter} onChange={(e) => setVisitFilter(e.target.value)}>
              <option value="all">All</option>
              {VISIT_TYPES.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>
          <p className="filters__count muted">
            Showing <strong>{visible.length}</strong> of {appointments.length}
          </p>
        </div>

        {loading && <Loading message="Loading your appointments…" />}

        {!loading && error && (
          <div className="alert alert--error" role="alert">
            {error}
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => setReloadKey((k) => k + 1)}>
              Retry
            </button>
          </div>
        )}

        {!loading && !error && appointments.length === 0 && (
          <div className="card empty">
            <h2>No appointments yet</h2>
            <p className="muted">When you book a visit it will show up here.</p>
            <Link to="/book" className="btn btn--primary">
              Book your first appointment
            </Link>
          </div>
        )}

        {!loading && !error && appointments.length > 0 && visible.length === 0 && (
          <div className="card empty">
            <h2>No matches</h2>
            <p className="muted">No appointments match these filters.</p>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => {
                setStatusFilter('all');
                setVisitFilter('all');
              }}
            >
              Clear filters
            </button>
          </div>
        )}

        {!loading && !error && visible.length > 0 && (
          <div className="appt-grid">
            {visible.map((a) => (
              <AppointmentCard
                key={a._id}
                appointmentNo={a.appointmentNo}
                doctorName={a.doctorId?.name ?? 'Unknown'}
                date={a.date}
                timeSlot={a.timeSlot}
                visitType={a.visitType}
                status={a.status}
                fee={a.fee}
                onCancel={handleCancel}
                cancelling={cancellingNo === a.appointmentNo}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
