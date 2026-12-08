import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

/** Top navigation. Uses React Router Link/NavLink so navigation never reloads the page. */
export default function NavBar() {
  const { user, role, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const close = () => setOpen(false);
  const handleLogout = () => {
    logout();
    close();
    navigate('/');
  };

  const linkClass = ({ isActive }) => `nav__link${isActive ? ' nav__link--active' : ''}`;

  return (
    <header className="nav">
      <div className="container nav__inner">
        <Link to="/" className="brand" onClick={close} aria-label="MediSlot home">
          <span className="brand__mark" aria-hidden="true">
            <svg viewBox="0 0 32 32" width="30" height="30">
              <rect width="32" height="32" rx="9" fill="currentColor" />
              <path d="M13 7h6v6h6v6h-6v6h-6v-6H7v-6h6z" fill="#fff" />
            </svg>
          </span>
          <span className="brand__name">
            Medi<span>Slot</span>
          </span>
        </Link>

        <button
          type="button"
          className="nav__toggle"
          aria-label="Toggle navigation menu"
          aria-expanded={open}
          aria-controls="main-nav"
          onClick={() => setOpen((o) => !o)}
        >
          <span />
          <span />
          <span />
        </button>

        <nav id="main-nav" className={`nav__links${open ? ' nav__links--open' : ''}`} aria-label="Main">
          <NavLink to="/" end className={linkClass} onClick={close}>
            Home
          </NavLink>
          <NavLink to="/book" className={linkClass} onClick={close}>
            Book Appointment
          </NavLink>
          <NavLink to="/my-appointments" className={linkClass} onClick={close}>
            My Appointments
          </NavLink>
          {role === 'doctor' && (
            <NavLink to="/doctor" className={linkClass} onClick={close}>
              Doctor Panel
            </NavLink>
          )}

          {user ? (
            <div className="nav__user">
              <span className="nav__avatar" aria-hidden="true">
                {user.name?.replace(/^Dr\.\s*/, '').charAt(0).toUpperCase()}
              </span>
              <span className="nav__username">
                {user.name}
                <small>{role}</small>
              </span>
              <button type="button" className="btn btn--ghost btn--sm" onClick={handleLogout}>
                Logout
              </button>
            </div>
          ) : (
            <div className="nav__user">
              <Link to="/" className="btn btn--ghost btn--sm" onClick={close}>
                Login
              </Link>
              <Link to="/register" className="btn btn--primary btn--sm" onClick={close}>
                Register
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
}
