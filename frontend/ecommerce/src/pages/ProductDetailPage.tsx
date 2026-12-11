import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, ShoppingCart } from 'lucide-react';
import { apiRequest, resolveImageUrl } from '../api/client';
import type { Product } from '../types';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

const DETAIL_SIZES = ['XS', 'S', 'M', 'L', 'XL'];
const DETAIL_COLORS = ['#64748b', '#7c3aed', '#15803d'];

export default function ProductDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();

  const [product, setProduct] = useState<Product | null>(null);
  const [selectedSize, setSelectedSize] = useState('M');
  const [selectedColor, setSelectedColor] = useState(DETAIL_COLORS[0]);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setLoading(true);
    setError('');
    apiRequest<{ product: Product }>(`/api/products/${id}`)
      .then((data) => setProduct(data.product))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load product.'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleAdd = async (goToCart = false) => {
    if (!product) return;
    if (!user) {
      navigate('/login');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await addToCart(product.id, quantity);
      if (goToCart) navigate('/cart');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add item to cart.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="tl-page">
        <div className="state-box">Loading product details...</div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="tl-page">
        <div className="alert alert-error">{error || 'Product not found.'}</div>
        <Link to="/" className="btn btn-ghost">
          <ArrowLeft size={16} /> Back to Shop
        </Link>
      </div>
    );
  }

  const outOfStock = product.stock <= 0;

  return (
    <div className="tl-page">
      <Link to="/" className="back-link">
        <ArrowLeft size={16} /> Back to Catalogue
      </Link>

      <div className="tl-detail-grid">
        <div className="tl-detail-img-box">
          <img src={resolveImageUrl(product.image_url)} alt={product.name} />
        </div>

        <div className="tl-detail-info">
          <span className="tl-detail-cat">{product.category_name}</span>
          <h1 className="tl-detail-title">{product.name}</h1>
          <p className="tl-detail-desc">
            {product.description || "Quality item curated for Chukwunonso's Collection."}
          </p>

          <div className="tl-detail-price">${Number(product.price).toFixed(2)}</div>

          <p className={`tl-detail-stock ${outOfStock ? 'out' : 'in'}`}>
            {outOfStock ? 'Currently out of stock' : `${product.stock} units in stock`}
          </p>

          {error && <div className="alert alert-error">{error}</div>}

          {!outOfStock && (
            <div className="tl-detail-controls">
              <div className="tl-qty-block">
                <span className="tl-qty-label">Size</span>
                <div className="tl-size-pills">
                  {DETAIL_SIZES.map((s) => (
                    <button
                      key={s}
                      type="button"
                      className={`tl-size-pill ${selectedSize === s ? 'active' : ''}`}
                      onClick={() => setSelectedSize(s)}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div className="tl-qty-block">
                <span className="tl-qty-label">Color</span>
                <div className="tl-color-squares">
                  {DETAIL_COLORS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      className={`tl-color-square ${selectedColor === hex ? 'active' : ''}`}
                      style={{ backgroundColor: hex }}
                      onClick={() => setSelectedColor(hex)}
                      aria-label={`Select color ${hex}`}
                    />
                  ))}
                </div>
              </div>

              <div className="tl-qty-block">
                <span className="tl-qty-label">Quantity</span>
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
                className="tl-btn-dark tl-btn-block"
                disabled={submitting}
                onClick={() => handleAdd(false)}
              >
                <Plus size={16} />
                {submitting ? 'Adding...' : 'Add to Cart'}
              </button>

              <button
                type="button"
                className="tl-btn-outline tl-btn-block"
                disabled={submitting}
                onClick={() => handleAdd(true)}
              >
                <ShoppingCart size={16} />
                Buy this Item
              </button>
            </div>
          )}

          <div className="tl-payment-badges">
            <span className="tl-pay-pill">VISA</span>
            <span className="tl-pay-pill">Mastercard</span>
            <span className="tl-pay-pill">Stripe</span>
          </div>

          <p className="tl-legal-note">
            Fast delivery on all orders. Protected by Chukwunonso&apos;s Collection secure checkout and return policy.
          </p>
        </div>
      </div>
    </div>
  );
}
