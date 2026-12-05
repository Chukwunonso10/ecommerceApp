import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { apiRequest, resolveImageUrl } from '../api/client';
import { useCart } from '../context/CartContext';

export default function CartPage() {
  const { items, total, loading, updateQuantity, removeItem, refreshCart } = useCart();
  const [shippingAddress, setShippingAddress] = useState('');
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleCheckout = async (e: FormEvent) => {
    e.preventDefault();
    if (!shippingAddress.trim()) {
      setError('Please enter a shipping address.');
      return;
    }

    setPlacing(true);
    setError('');
    try {
      await apiRequest('/api/orders', {
        method: 'POST',
        body: JSON.stringify({ shipping_address: shippingAddress.trim() }),
      });
      await refreshCart();
      navigate('/orders', { state: { orderPlaced: true } });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to place order.');
    } finally {
      setPlacing(false);
    }
  };

  if (loading) {
    return (
      <div className="page-container">
        <div className="state-box">Loading your cart...</div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <h1 className="page-title">Shopping Cart</h1>

      {error && <div className="alert alert-error">{error}</div>}

      {items.length === 0 ? (
        <div className="state-box">
          <ShoppingBag size={40} className="muted-icon" />
          <p>Your shopping cart is currently empty.</p>
          <Link to="/" className="btn btn-primary">
            Browse Products
          </Link>
        </div>
      ) : (
        <div className="cart-layout">
          <div className="cart-items-list">
            {items.map((item) => (
              <div key={item.id} className="cart-item-row">
                <img
                  src={resolveImageUrl(item.image_url)}
                  alt={item.name}
                  className="cart-item-img"
                />
                <div className="cart-item-info">
                  <Link to={`/products/${item.product_id}`} className="cart-item-name">
                    {item.name}
                  </Link>
                  <p className="cart-item-unit">${Number(item.price).toFixed(2)} each</p>
                </div>

                <div className="qty-control">
                  <button
                    type="button"
                    onClick={() =>
                      item.quantity > 1
                        ? updateQuantity(item.id, item.quantity - 1).catch((err) => setError(err.message))
                        : removeItem(item.id).catch((err) => setError(err.message))
                    }
                    aria-label="Decrease quantity"
                  >
                    -
                  </button>
                  <span>{item.quantity}</span>
                  <button
                    type="button"
                    disabled={item.quantity >= item.stock}
                    onClick={() =>
                      updateQuantity(item.id, item.quantity + 1).catch((err) => setError(err.message))
                    }
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>

                <div className="cart-item-subtotal">
                  ${Number(item.subtotal).toFixed(2)}
                </div>

                <button
                  type="button"
                  className="btn-icon-danger"
                  onClick={() => removeItem(item.id).catch((err) => setError(err.message))}
                  aria-label="Remove item"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            ))}
          </div>

          <aside className="cart-summary-card">
            <h2>Order Summary</h2>
            <div className="summary-row">
              <span>Subtotal</span>
              <span>${total.toFixed(2)}</span>
            </div>
            <div className="summary-row">
              <span>Shipping</span>
              <span>Free</span>
            </div>
            <div className="summary-row total">
              <span>Total</span>
              <span>${total.toFixed(2)}</span>
            </div>

            <form onSubmit={handleCheckout} className="checkout-form">
              <label htmlFor="shipping_address">Shipping Address</label>
              <textarea
                id="shipping_address"
                rows={3}
                placeholder="Street, City, State/Region"
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                required
              />
              <button type="submit" className="btn btn-primary btn-full" disabled={placing}>
                {placing ? 'Placing Order...' : 'Place Order'}
                <ArrowRight size={16} />
              </button>
            </form>
          </aside>
        </div>
      )}
    </div>
  );
}
