import { useEffect, useState, type FormEvent } from 'react';
import { Link, NavLink, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ShoppingBag,
  ShoppingCart,
  ShieldCheck,
  LogOut,
  Package,
  Search,
  Home,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [searchText, setSearchText] = useState(() => searchParams.get('search') || '');

  useEffect(() => {
    setSearchText(searchParams.get('search') || '');
  }, [searchParams]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams(searchParams);
    if (searchText.trim()) params.set('search', searchText.trim());
    else params.delete('search');
    const qs = params.toString();
    navigate(qs ? `/?${qs}` : '/');
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="tl-header">
      <div className="tl-header-inner">
        <Link to="/" className="tl-brand">
          <span className="tl-brand-icon">
            <ShoppingBag size={18} />
          </span>
          <span>CHUKWUNONSO&apos;S COLLECTION.</span>
        </Link>

        <div className="tl-header-right">
          <form className="tl-search-pill" onSubmit={handleSearchSubmit}>
            <Search size={15} className="tl-search-icon" />
            <input
              type="search"
              placeholder="Search..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              aria-label="Search products"
            />
          </form>

          <nav className="tl-icon-nav" aria-label="Primary">
            <NavLink
              to="/"
              end
              className={({ isActive }) => `tl-icon-btn ${isActive ? 'active' : ''}`}
              title="Home"
              aria-label="Home"
            >
              <Home size={18} />
            </NavLink>

            {user && (
              <NavLink
                to="/orders"
                className={({ isActive }) => `tl-icon-btn ${isActive ? 'active' : ''}`}
                title="My Orders"
                aria-label="My Orders"
              >
                <Package size={18} />
              </NavLink>
            )}

            {isAdmin && (
              <NavLink
                to="/admin"
                className={({ isActive }) => `tl-icon-btn ${isActive ? 'active' : ''}`}
                title="Admin Dashboard"
                aria-label="Admin Dashboard"
              >
                <ShieldCheck size={18} />
              </NavLink>
            )}

            <Link to="/cart" className="tl-icon-btn tl-cart-btn" title="Cart" aria-label="Shopping Cart">
              <ShoppingCart size={18} />
              {itemCount > 0 && <span className="tl-cart-badge">{itemCount}</span>}
            </Link>

            {user ? (
              <div className="tl-user-group">
                <span className="tl-user-name">{user.name.split(' ')[0]}</span>
                <button
                  type="button"
                  className="tl-icon-btn"
                  onClick={handleLogout}
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <LogOut size={17} />
                </button>
              </div>
            ) : (
              <Link to="/login" className="tl-signin-link">
                Sign in
              </Link>
            )}
          </nav>
        </div>
      </div>
    </header>
  );
}
