import { useEffect, useState, type FormEvent } from 'react';
import { Link, NavLink, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ShoppingBag,
  ShoppingCart,
  ShieldCheck,
  LogOut,
  Package,
  Search,
  User as UserIcon,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import type { Category } from '../types';

export default function Navbar() {
  const { user, isAdmin, logout } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [categories, setCategories] = useState<Category[]>([]);
  const [searchText, setSearchText] = useState(() => searchParams.get('search') || '');
  const [selectedCat, setSelectedCat] = useState(() => searchParams.get('category') || 'all');

  useEffect(() => {
    setSearchText(searchParams.get('search') || '');
    setSelectedCat(searchParams.get('category') || 'all');
  }, [searchParams]);

  useEffect(() => {
    apiRequest<{ categories: Category[] }>('/api/categories')
      .then((data) => setCategories(Array.isArray(data.categories) ? data.categories : []))
      .catch(() => {});
  }, []);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchText.trim()) params.set('search', searchText.trim());
    if (selectedCat !== 'all') params.set('category', selectedCat);
    const qs = params.toString();
    navigate(qs ? `/?${qs}` : '/');
  };

  const handleQuickCategory = (catId: string) => {
    const params = new URLSearchParams();
    if (searchText.trim()) params.set('search', searchText.trim());
    if (catId !== 'all') params.set('category', catId);
    const qs = params.toString();
    navigate(qs ? `/?${qs}` : '/');
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="mkt-header">
      {/* Top Tier: Brand, Integrated Search, Account, Cart */}
      <div className="mkt-topbar">
        <div className="mkt-topbar-inner">
          <Link to="/" className="mkt-brand">
            <ShoppingBag size={22} />
            <span>
              Velo<strong>Market</strong>
            </span>
          </Link>

          <form className="mkt-search-form" onSubmit={handleSearchSubmit}>
            <select
              className="mkt-search-cat"
              value={selectedCat}
              onChange={(e) => setSelectedCat(e.target.value)}
              aria-label="Search department"
            >
              <option value="all">All</option>
              {categories.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.name}
                </option>
              ))}
            </select>
            <input
              type="search"
              className="mkt-search-input"
              placeholder="Search products, brands, and essentials..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              aria-label="Search products"
            />
            <button type="submit" className="mkt-search-btn" aria-label="Search">
              <Search size={18} />
            </button>
          </form>

          <div className="mkt-nav-actions">
            {user ? (
              <div className="mkt-account-group">
                <span className="mkt-account-chip">
                  <UserIcon size={15} />
                  <span>
                    <small>Hello,</small> {user.name.split(' ')[0]}
                  </span>
                </span>
                <NavLink to="/orders" className={({ isActive }) => `mkt-top-link ${isActive ? 'active' : ''}`}>
                  <Package size={16} />
                  <span>Orders</span>
                </NavLink>
                {isAdmin && (
                  <NavLink to="/admin" className={({ isActive }) => `mkt-top-link ${isActive ? 'active' : ''}`}>
                    <ShieldCheck size={16} />
                    <span>Admin</span>
                  </NavLink>
                )}
                <button type="button" className="mkt-top-link mkt-logout-btn" onClick={handleLogout}>
                  <LogOut size={15} />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <div className="mkt-account-group">
                <Link to="/login" className="mkt-top-link">
                  Sign In
                </Link>
                <Link to="/register" className="mkt-signup-pill">
                  Create Account
                </Link>
              </div>
            )}

            <Link to="/cart" className="mkt-cart-btn" aria-label="Shopping Cart">
              <div className="mkt-cart-icon-wrap">
                <ShoppingCart size={21} />
                <span className="mkt-cart-count">{itemCount}</span>
              </div>
              <span className="mkt-cart-label">Cart</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Second Tier: Department Quick-Strip */}
      <nav className="mkt-subbar" aria-label="Departments">
        <div className="mkt-subbar-inner">
          <button
            type="button"
            className={`mkt-sublink ${selectedCat === 'all' ? 'active' : ''}`}
            onClick={() => handleQuickCategory('all')}
          >
            All Departments
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`mkt-sublink ${selectedCat === String(cat.id) ? 'active' : ''}`}
              onClick={() => handleQuickCategory(String(cat.id))}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </nav>
    </header>
  );
}
