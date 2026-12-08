import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { authApi, getErrorMessage } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const EMAIL_RE = /^\S+@\S+\.\S+$/;
const PHONE_RE = /^\d{10}$/;

/** Patient registration – POST /api/v1/auth/register. The server always assigns role "patient". */
export default function RegisterPage() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  if (user) return <Navigate to="/" replace />;

  const handleChange = (e) => {
    const { name, value } = e.target;
    // Phone: keep digits only so the 10-digit rule is easy to satisfy.
    const clean = name === 'phone' ? value.replace(/\D/g, '').slice(0, 10) : value;
    setForm((f) => ({ ...f, [name]: clean }));
    setErrors((er) => ({ ...er, [name]: undefined }));
    setServerError('');
  };

  const validate = () => {
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Please enter your full name.';
    if (!EMAIL_RE.test(form.email.trim())) next.email = 'Enter a valid email address.';
    if (!PHONE_RE.test(form.phone)) next.phone = 'Phone number must be exactly 10 digits.';
    if (form.password.length < 6) next.password = 'Password must be at least 6 characters.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      await authApi.register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone,
        password: form.password,
      });
      toast.success('Account created! Please sign in.');
      navigate('/', { state: { email: form.email.trim() } });
    } catch (err) {
      setServerError(getErrorMessage(err, 'Registration failed. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const fields = [
    { name: 'name', label: 'Full Name', type: 'text', autoComplete: 'name', placeholder: 'e.g. Aarav Kulkarni' },
    { name: 'email', label: 'Email', type: 'email', autoComplete: 'email', placeholder: 'you@example.com' },
    { name: 'phone', label: 'Phone', type: 'tel', autoComplete: 'tel', placeholder: '10-digit mobile number', inputMode: 'numeric' },
  ];

  return (
    <section className="section section--narrow">
      <div className="container">
        <div className="card auth-card auth-card--page">
          <form onSubmit={handleSubmit} noValidate aria-labelledby="register-heading">
            <span className="eyebrow">New patient</span>
            <h1 id="register-heading">Create your MediSlot account</h1>
            <p className="muted">It takes a minute, and you can book straight after.</p>

            {serverError && (
              <div className="alert alert--error" role="alert">
                {serverError}
              </div>
            )}

            {fields.map((f) => (
              <div className="field" key={f.name}>
                <label htmlFor={`reg-${f.name}`}>{f.label}</label>
                <input
                  id={`reg-${f.name}`}
                  name={f.name}
                  type={f.type}
                  inputMode={f.inputMode}
                  autoComplete={f.autoComplete}
                  placeholder={f.placeholder}
                  value={form[f.name]}
                  onChange={handleChange}
                  aria-invalid={Boolean(errors[f.name])}
                  aria-describedby={errors[f.name] ? `reg-${f.name}-err` : undefined}
                />
                {errors[f.name] && (
                  <p id={`reg-${f.name}-err`} className="field__error">
                    {errors[f.name]}
                  </p>
                )}
              </div>
            ))}

            <div className="field">
              <label htmlFor="reg-password">Password</label>
              <div className="input-group">
                <input
                  id="reg-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="At least 6 characters"
                  value={form.password}
                  onChange={handleChange}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? 'reg-password-err' : undefined}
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
                <p id="reg-password-err" className="field__error">
                  {errors.password}
                </p>
              )}
            </div>

            <button type="submit" className="btn btn--primary btn--block" disabled={submitting}>
              {submitting ? (
                <>
                  <span className="spinner spinner--sm" aria-hidden="true" /> Creating account…
                </>
              ) : (
                'Create account'
              )}
            </button>

            <p className="auth-card__switch">
              Already registered? <Link to="/">Sign in</Link>
            </p>
          </form>
        </div>
      </div>
    </section>
  );
}
