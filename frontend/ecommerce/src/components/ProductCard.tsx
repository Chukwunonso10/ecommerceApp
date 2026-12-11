import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Check } from 'lucide-react';
import type { Product } from '../types';
import { resolveImageUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

interface ProductCardProps {
  product: Product;
}

const DEFAULT_SIZES = ['S', 'M', 'L', 'XL'];
const DEFAULT_COLORS = ['#64748b', '#7c3aed', '#15803d'];

export default function ProductCard({ product }: ProductCardProps) {
  const { user } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();

  const [selectedSize, setSelectedSize] = useState('S');
  const [selectedColor, setSelectedColor] = useState(DEFAULT_COLORS[0]);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [error, setError] = useState('');

  const handleAdd = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    setAdding(true);
    setError('');
    try {
      await addToCart(product.id, 1);
      setAdded(true);
      setTimeout(() => setAdded(false), 1400);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add to cart');
    } finally {
      setAdding(false);
    }
  };

  const outOfStock = product.stock <= 0;

  return (
    <article className="tl-card">
      <Link to={`/products/${product.id}`} className="tl-card-img-wrap">
        <img
          src={resolveImageUrl(product.image_url)}
          alt={product.name}
          className="tl-card-img"
          loading="lazy"
        />
        {outOfStock && <span className="tl-stock-pill out">Out of Stock</span>}
      </Link>

      <div className="tl-card-body">
        <Link to={`/products/${product.id}`} className="tl-card-title">
          {product.name}
        </Link>

        <p className="tl-card-desc">
          {product.description || "Quality item curated for Chukwunonso's Collection."}
        </p>

        {/* Size & Color Variant Row */}
        <div className="tl-variant-row">
          <div className="tl-variant-group">
            <span className="tl-variant-label">Size</span>
            <select
              className="tl-size-select"
              value={selectedSize}
              onChange={(e) => setSelectedSize(e.target.value)}
              aria-label={`Select size for ${product.name}`}
            >
              {DEFAULT_SIZES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="tl-variant-group">
            <span className="tl-variant-label">Color</span>
            <div className="tl-color-dots">
              {DEFAULT_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  className={`tl-color-dot ${selectedColor === hex ? 'active' : ''}`}
                  style={{ backgroundColor: hex }}
                  onClick={() => setSelectedColor(hex)}
                  aria-label={`Select color ${hex}`}
                />
              ))}
            </div>
          </div>
        </div>

        {error && <p className="inline-error">{error}</p>}

        <div className="tl-card-footer">
          <span className="tl-card-price">${Number(product.price).toFixed(2)}</span>

          <button
            type="button"
            className={`tl-add-btn ${added ? 'added' : ''}`}
            disabled={outOfStock || adding}
            onClick={handleAdd}
          >
            {added ? (
              <>
                <Check size={14} /> Added
              </>
            ) : (
              <>
                <ShoppingCart size={14} /> {adding ? 'Adding...' : outOfStock ? 'Sold Out' : 'Add to Cart'}
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
