import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { authApi, doctorApi, getErrorMessage } from '../services/api.js';
import { formatINR } from '../utils/format.js';

const EMAIL_RE = /^\S+@\S+\.\S+$/;

/**
 * Landing + login page ("/").
 * Shows the clinic introduction, the live list of doctors (from GET /doctors), a booking CTA
 * and the login form (or a welcome panel if already logged in).
 */
export default function LoginPage() {
  const { user, role, login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: location.state?.email || '', password: '' });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  const [doctors, setDoctors] = useState([]);
  const [doctorsLoading, setDoctorsLoading] = useState(true);
  const [doctorsError, setDoctorsError] = useState('');

  useEffect(() => {
    let active = true;
    doctorApi
      .list()
      .then((res) => active && setDoctors(res.data.doctors))
      .catch((err) => active && setDoctorsError(getErrorMessage(err, 'Unable to load doctors.')))
      .finally(() => active && setDoctorsLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((er) => ({ ...er, [name]: undefined }));
    setServerError('');
  };

  const validate = () => {
    const next = {};
    if (!form.email.trim()) next.email = 'Email is required.';
    else if (!EMAIL_RE.test(form.email.trim())) next.email = 'Enter a valid email address.';
    if (!form.password) next.password = 'Password is required.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const { data } = await authApi.login({ email: form.email.trim(), password: form.password });
      login(data.token, data.user);
      toast.success(`Welcome back, ${data.user.name}!`);
      // Doctors land on their panel; patients on their appointments (or the page they tried to open).
      const target = data.user.role === 'doctor' ? '/doctor' : location.state?.from && location.state.from !== '/doctor' ? location.state.from : '/my-appointments';
      navigate(target, { replace: true });
    } catch (err) {
      setServerError(getErrorMessage(err, 'Login failed. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const available = doctors.filter((d) => d.isAvailable).length;

  return (
    <>
      <section className="hero">
        <div className="container hero__grid">
          <div className="hero__copy">
            <span className="eyebrow">MediSlot Clinic · Est. care, modern booking</span>
            <h1>
              See the right doctor, <em>without the waiting room.</em>
            </h1>
            <p className="lead">
              Book an in-person or video consultation in under a minute. Pick a specialist, choose a
              half-hour slot between 9:00 and 12:30, and get your appointment number instantly — with an
              SMS reminder on its way.
            </p>
            <ul className="hero__points">
              <li>
                <strong>{doctorsLoading ? '—' : doctors.length}</strong> specialists
              </li>
              <li>
                <strong>{doctorsLoading ? '—' : available}</strong> available today
              </li>
              <li>
                <strong>20%</strong> off video visits
              </li>
            </ul>
            <div className="hero__cta">
              <Link to={user ? '/book' : '/register'} className="btn btn--primary btn--lg">
                {user ? 'Book an appointment' : 'Create a patient account'}
              </Link>
              <a href="#doctors" className="btn btn--ghost btn--lg">
                Meet our doctors
              </a>
            </div>
          </div>

          <div className="card auth-card">
            {user ? (
              <div className="welcome">
                <h2>Welcome back, {user.name}</h2>
                <p className="muted">You are signed in as a {role}.</p>
                <div className="stack">
                  {role === 'doctor' ? (
                    <Link to="/doctor" className="btn btn--primary btn--block">
                      Open Doctor Panel
                    </Link>
                  ) : (
                    <>
                      <Link to="/book" className="btn btn--primary btn--block">
                        Book an appointment
                      </Link>
                      <Link to="/my-appointments" className="btn btn--ghost btn--block">
                        View my appointments
                      </Link>
                    </>
                  )}
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate aria-labelledby="login-heading">
                <h2 id="login-heading">Sign in</h2>
                <p className="muted">Patients and doctors use the same login.</p>

                {serverError && (
                  <div className="alert alert--error" role="alert">
                    {serverError}
                  </div>
                )}

                <div className="field">
                  <label htmlFor="login-email">Email</label>
                  <input
                    id="login-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={form.email}
                    onChange={handleChange}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'login-email-err' : undefined}
                    placeholder="you@example.com"
                  />
                  {errors.email && (
                    <p id="login-email-err" className="field__error">
                      {errors.email}
                    </p>
                  )}
                </div>

                <div className="field">
                  <label htmlFor="login-password">Password</label>
                  <div className="input-group">
                    <input
                      id="login-password"
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={form.password}
                      onChange={handleChange}
                      aria-invalid={Boolean(errors.password)}
                      aria-describedby={errors.password ? 'login-password-err' : undefined}
                      placeholder="Your password"
                    />
                    <button
                      type="button"
                      className="input-group__btn"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      aria-pressed={showPassword}
                    >
                      {showPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                  {errors.password && (
                    <p id="login-password-err" className="field__error">
                      {errors.password}
                    </p>
                  )}
                </div>

                <button type="submit" className="btn btn--primary btn--block" disabled={submitting}>
                  {submitting ? (
                    <>
                      <span className="spinner spinner--sm" aria-hidden="true" /> Signing in…
                    </>
                  ) : (
                    'Sign in'
                  )}
                </button>

                <p className="auth-card__switch">
                  New patient? <Link to="/register">Create an account</Link>
                </p>
              </form>
            )}
          </div>
        </div>
      </section>

      <section id="doctors" className="section">
        <div className="container">
          <div className="section__head">
            <div>
              <span className="eyebrow">Our team</span>
              <h2>Available doctors</h2>
            </div>
            <p className="muted">Live from the clinic roster. Unavailable doctors can’t be booked until they’re back.</p>
          </div>

          {doctorsLoading && (
            <div className="loading" role="status">
              <span className="spinner" aria-hidden="true" /> Loading doctors…
            </div>
          )}
          {doctorsError && <div className="alert alert--error">{doctorsError}</div>}

          <div className="doctor-grid">
            {doctors.map((d) => (
              <article key={d._id} className={`doctor-card${d.isAvailable ? '' : ' doctor-card--off'}`}>
                <div className="doctor-card__avatar" aria-hidden="true">
                  {d.name
                    .split(' ')
                    .map((p) => p[0])
                    .join('')
                    .slice(0, 2)}
                </div>
                <div className="doctor-card__body">
                  <h3>Dr. {d.name}</h3>
                  <p className="muted">{d.specialization}</p>
                  <div className="doctor-card__row">
                    <span className="doctor-card__fee">{formatINR(d.consultationFee)}</span>
                    <span className={`pill ${d.isAvailable ? 'pill--on' : 'pill--off'}`}>
                      {d.isAvailable ? 'Available' : 'Unavailable'}
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <div className="cta-band">
            <div>
              <h3>Ready when you are</h3>
              <p>Pick a doctor and a slot — your appointment number is generated instantly.</p>
            </div>
            <Link to={user ? (role === 'doctor' ? '/doctor' : '/book') : '/register'} className="btn btn--light btn--lg">
              {user ? (role === 'doctor' ? 'Go to Doctor Panel' : 'Book now') : 'Get started'}
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
