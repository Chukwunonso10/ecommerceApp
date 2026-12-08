import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Footer() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <footer className="app-footer">
      <div className="footer-inner">
        <div className="footer-brand-col">
          <Link to="/" className="mkt-brand">
            <ShoppingBag size={20} />
            <span>
              Velo<strong>Market</strong>
            </span>
          </Link>
          <p className="footer-tagline">
            Your everyday marketplace for curated electronics, apparel, and home essentials.
          </p>
        </div>

        <div className="footer-col">
          <h4>Shop</h4>
          <Link to="/">All Products</Link>
          <Link to="/cart">Shopping Cart</Link>
          {user && <Link to="/orders">Order History</Link>}
        </div>

        <div className="footer-col">
          <h4>Account</h4>
          {user ? (
            <>
              <span className="footer-user-name">Signed in as {user.name}</span>
              {isAdmin && <Link to="/admin">Admin Dashboard</Link>}
              <button type="button" className="footer-link-btn" onClick={handleLogout}>
                Sign Out
              </button>
            </>
          ) : (
            <>
              <Link to="/login">Sign In</Link>
              <Link to="/register">Create Account</Link>
            </>
          )}
        </div>

        <div className="footer-col">
          <h4>Promise</h4>
          <span>Verified Quality</span>
          <span>Fast Delivery</span>
          <span>Secure Checkout</span>
        </div>
      </div>

      <div className="footer-bottom">
        <span>&copy; {new Date().getFullYear()} VeloMarket. All rights reserved.</span>
        <span>Built with React, Express &amp; MySQL</span>
      </div>
    </footer>
  );
}
