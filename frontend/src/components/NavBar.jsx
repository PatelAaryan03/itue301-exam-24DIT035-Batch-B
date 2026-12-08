import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NavBar() {
  const { customer, token, role, logout } = useAuth();
  const navigate = useNavigate();
  const home = role === 'agent' ? '/agent' : role === 'admin' ? '/admin' : '/book';

  function handleLogout() {
    logout();
    navigate('/', { replace: true });
  }

  return (
    <header className="topbar">
      <Link className="brand" to={token ? home : '/'}>
        <span className="brand-mark" aria-hidden="true"><span>S</span></span>
        <span className="brand-copy">SwiftParcel<span className="brand-period">.</span></span>
      </Link>
      <nav aria-label="Main navigation">
        {token ? (
          <>
            <div className="nav-links">
              {role === 'customer' && (
                <>
                  <NavLink to="/book"><span className="nav-label-full">Send a parcel</span><span className="nav-label-short">Book</span></NavLink>
                  <NavLink to="/my-parcels"><span className="nav-label-full">Track shipments</span><span className="nav-label-short">Track</span></NavLink>
                </>
              )}
              {role === 'agent' && <NavLink to="/agent"><span className="nav-label-full">Operations</span><span className="nav-label-short">Ops</span></NavLink>}
              {role === 'admin' && <NavLink to="/admin"><span className="nav-label-full">Control center</span><span className="nav-label-short">Admin</span></NavLink>}
            </div>
            <div className="nav-account">
              <span className="nav-avatar" aria-hidden="true">{customer?.name?.slice(0, 1) || 'S'}</span>
              <span className="nav-greeting">{customer?.name}</span>
              <button className="button button-quiet" onClick={handleLogout}>Sign out</button>
            </div>
          </>
        ) : (
          <Link className="nav-signin" to="/">Sign in <span aria-hidden="true">↗</span></Link>
        )}
      </nav>
    </header>
  );
}
