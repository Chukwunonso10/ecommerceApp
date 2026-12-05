import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { PackageCheck } from 'lucide-react';
import { apiRequest, resolveImageUrl } from '../api/client';
import type { Order } from '../types';

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const location = useLocation();
  const orderPlaced = Boolean((location.state as { orderPlaced?: boolean } | null)?.orderPlaced);

  useEffect(() => {
    apiRequest<{ orders: Order[] }>('/api/orders/my')
      .then((data) => setOrders(data.orders))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load orders.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="page-container">
        <div className="state-box">Loading your order history...</div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <h1 className="page-title">My Orders</h1>

      {orderPlaced && (
        <div className="alert alert-success">
          <PackageCheck size={18} /> Your order has been placed successfully!
        </div>
      )}

      {error && <div className="alert alert-error">{error}</div>}

      {orders.length === 0 ? (
        <div className="state-box">
          <p>You have not placed any orders yet.</p>
          <Link to="/" className="btn btn-primary">Start Shopping</Link>
        </div>
      ) : (
        <div className="orders-list">
          {orders.map((order) => (
            <article key={order.id} className="order-card">
              <div className="order-header">
                <div>
                  <h3>Order #{order.id}</h3>
                  <span className="order-date">
                    {new Date(order.created_at).toLocaleString()}
                  </span>
                </div>
                <div className="order-header-right">
                  <span className={`status-badge status-${order.status}`}>{order.status}</span>
                  <span className="order-total">${Number(order.total_amount).toFixed(2)}</span>
                </div>
              </div>

              <p className="order-address">
                <strong>Shipping to:</strong> {order.shipping_address}
              </p>

              {order.items && order.items.length > 0 && (
                <div className="order-items-grid">
                  {order.items.map((item, idx) => (
                    <div key={`${order.id}-${item.product_id}-${idx}`} className="order-item-chip">
                      <img src={resolveImageUrl(item.image_url)} alt={item.name} />
                      <div>
                        <p className="order-item-name">{item.name}</p>
                        <p className="order-item-meta">
                          Qty: {item.quantity} × ${Number(item.unit_price).toFixed(2)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
