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
        <span className="brand-mark">S</span>
        <span>SwiftParcel</span>
      </Link>
      <nav aria-label="Main navigation">
        {token ? (
          <>
            {role === 'customer' && (
              <>
                <NavLink to="/book">Book parcel</NavLink>
                <NavLink to="/my-parcels">My parcels</NavLink>
              </>
            )}
            {role === 'agent' && <NavLink to="/agent">Agent panel</NavLink>}
            {role === 'admin' && <NavLink to="/admin">Admin panel</NavLink>}
            <span className="nav-greeting">{customer?.name}</span>
            <button className="button button-quiet" onClick={handleLogout}>Log out</button>
          </>
        ) : (
          <Link to="/">Customer sign in</Link>
        )}
      </nav>
    </header>
  );
}
