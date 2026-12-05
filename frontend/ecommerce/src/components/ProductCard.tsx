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

export default function ProductCard({ product }: ProductCardProps) {
  const { user } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();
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
    <article className="product-card">
      <Link to={`/products/${product.id}`} className="product-image-wrap">
        <img
          src={resolveImageUrl(product.image_url)}
          alt={product.name}
          className="product-image"
          loading="lazy"
        />
        <span className="category-badge">{product.category_name}</span>
      </Link>

      <div className="product-body">
        <Link to={`/products/${product.id}`} className="product-title">
          {product.name}
        </Link>
        <p className="product-desc">
          {product.description || 'Quality item curated for the TECH4YOUTH store.'}
        </p>

        <div className="product-meta">
          <span className="product-price">${Number(product.price).toFixed(2)}</span>
          <span className={`stock-label ${outOfStock ? 'out' : 'in'}`}>
            {outOfStock ? 'Out of stock' : `${product.stock} in stock`}
          </span>
        </div>

        {error && <p className="inline-error">{error}</p>}

        <button
          type="button"
          className={`btn ${added ? 'btn-success' : 'btn-primary'} btn-full`}
          disabled={outOfStock || adding}
          onClick={handleAdd}
        >
          {added ? (
            <>
              <Check size={16} /> Added to Cart
            </>
          ) : (
            <>
              <ShoppingCart size={16} /> {adding ? 'Adding...' : outOfStock ? 'Unavailable' : 'Add to Cart'}
            </>
          )}
        </button>
      </div>
    </article>
  );
}
