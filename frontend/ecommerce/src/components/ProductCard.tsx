import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Check, Truck } from 'lucide-react';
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
  const lowStock = product.stock > 0 && product.stock <= 5;
  const [wholePrice, centsPrice] = Number(product.price).toFixed(2).split('.');

  return (
    <article className="mkt-product-card">
      <Link to={`/products/${product.id}`} className="mkt-product-img-wrap">
        <img
          src={resolveImageUrl(product.image_url)}
          alt={product.name}
          className="mkt-product-img"
          loading="lazy"
        />
        {lowStock && <span className="mkt-deal-tag">Only {product.stock} left</span>}
        {outOfStock && <span className="mkt-deal-tag out">Out of Stock</span>}
      </Link>

      <div className="mkt-product-body">
        <span className="mkt-product-cat">{product.category_name}</span>

        <Link to={`/products/${product.id}`} className="mkt-product-title">
          {product.name}
        </Link>

        <p className="mkt-product-desc">
          {product.description || 'Quality item curated for VeloMarket.'}
        </p>

        <div className="mkt-price-row">
          <div className="mkt-price">
            <span className="mkt-price-symbol">$</span>
            <span className="mkt-price-whole">{wholePrice}</span>
            <span className="mkt-price-cents">{centsPrice}</span>
          </div>
          <span className={`stock-label ${outOfStock ? 'out' : 'in'}`}>
            {outOfStock ? 'Unavailable' : `${product.stock} in stock`}
          </span>
        </div>

        <div className="mkt-delivery-line">
          <Truck size={13} />
          <span>FREE Delivery</span>
        </div>

        {error && <p className="inline-error">{error}</p>}

        <button
          type="button"
          className={`btn ${added ? 'btn-success' : 'btn-amber'} btn-full`}
          disabled={outOfStock || adding}
          onClick={handleAdd}
        >
          {added ? (
            <>
              <Check size={16} /> Added to Cart
            </>
          ) : (
            <>
              <ShoppingCart size={16} /> {adding ? 'Adding...' : outOfStock ? 'Out of Stock' : 'Add to Cart'}
            </>
          )}
        </button>
      </div>
    </article>
  );
}
