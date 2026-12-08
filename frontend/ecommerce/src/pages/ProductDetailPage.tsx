import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ShoppingCart, Check, Truck, ShieldCheck } from 'lucide-react';
import { apiRequest, resolveImageUrl } from '../api/client';
import type { Product } from '../types';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function ProductDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();

  const [product, setProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError('');
    apiRequest<{ product: Product }>(`/api/products/${id}`)
      .then((data) => setProduct(data.product))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load product.'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleAddToCart = async () => {
    if (!product) return;
    if (!user) {
      navigate('/login');
      return;
    }
    setSubmitting(true);
    setError('');
    setActionMsg('');
    try {
      await addToCart(product.id, quantity);
      setActionMsg('Added to your cart!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add item to cart.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="page-container">
        <div className="state-box">Loading product details...</div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="page-container">
        <div className="alert alert-error">{error || 'Product not found.'}</div>
        <Link to="/" className="btn btn-ghost">
          <ArrowLeft size={16} /> Back to Marketplace
        </Link>
      </div>
    );
  }

  const outOfStock = product.stock <= 0;
  const [wholePrice, centsPrice] = Number(product.price).toFixed(2).split('.');

  return (
    <div className="page-container">
      <Link to="/" className="back-link">
        <ArrowLeft size={16} /> Back to Marketplace
      </Link>

      <div className="mkt-detail-grid">
        <div className="detail-image-box">
          <img src={resolveImageUrl(product.image_url)} alt={product.name} />
        </div>

        <div className="detail-info">
          <span className="mkt-product-cat">{product.category_name}</span>
          <h1>{product.name}</h1>

          <div className="mkt-price detail-mkt-price">
            <span className="mkt-price-symbol">$</span>
            <span className="mkt-price-whole">{wholePrice}</span>
            <span className="mkt-price-cents">{centsPrice}</span>
          </div>

          <p className="detail-desc">
            {product.description || 'No additional description provided.'}
          </p>

          <div className="mkt-detail-perks">
            <div><Truck size={16} /> Free standard delivery on all orders</div>
            <div><ShieldCheck size={16} /> Verified VeloMarket quality guarantee</div>
          </div>
        </div>

        {/* Classic Marketplace Buy Box */}
        <aside className="mkt-buy-box">
          <div className="mkt-price">
            <span className="mkt-price-symbol">$</span>
            <span className="mkt-price-whole">{wholePrice}</span>
            <span className="mkt-price-cents">{centsPrice}</span>
          </div>

          <p className="mkt-delivery-line">
            <Truck size={15} /> <strong>FREE Delivery</strong> available
          </p>

          <p className={`stock-label ${outOfStock ? 'out' : 'in'}`}>
            {outOfStock ? 'Currently Out of Stock' : `In Stock (${product.stock} available)`}
          </p>

          {error && <div className="alert alert-error">{error}</div>}
          {actionMsg && (
            <div className="alert alert-success">
              <Check size={16} /> {actionMsg}{' '}
              <Link to="/cart" className="underline-link">View Cart</Link>
            </div>
          )}

          {!outOfStock && (
            <>
              <div className="mkt-buy-qty">
                <span>Quantity</span>
                <div className="qty-control">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                  >
                    -
                  </button>
                  <span>{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>
              </div>

              <button
                type="button"
                className="btn btn-amber btn-full"
                disabled={submitting}
                onClick={handleAddToCart}
              >
                <ShoppingCart size={18} />
                {submitting ? 'Adding...' : 'Add to Cart'}
              </button>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
