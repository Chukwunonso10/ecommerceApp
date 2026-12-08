import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ShieldCheck, Truck, RotateCcw, Zap, X } from 'lucide-react';
import { apiRequest } from '../api/client';
import type { Category, Product } from '../types';
import ProductCard from '../components/ProductCard';

type PriceRange = 'all' | 'under25' | '25to50' | 'over50';

export default function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('search') || '';
  const selectedCategory = searchParams.get('category') || 'all';

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [sort, setSort] = useState('newest');
  const [priceRange, setPriceRange] = useState<PriceRange>('all');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<{ categories: Category[] }>('/api/categories')
      .then((data) => setCategories(Array.isArray(data.categories) ? data.categories : []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set('search', search.trim());
        if (selectedCategory !== 'all') params.set('category', selectedCategory);
        if (sort !== 'newest') params.set('sort', sort);

        const data = await apiRequest<{ products: Product[] }>(`/api/products?${params.toString()}`);
        if (!cancelled) setProducts(Array.isArray(data.products) ? data.products : []);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load products.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 150);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search, selectedCategory, sort]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const price = Number(p.price);
      if (inStockOnly && p.stock <= 0) return false;
      if (priceRange === 'under25' && price >= 25) return false;
      if (priceRange === '25to50' && (price < 25 || price > 50)) return false;
      if (priceRange === 'over50' && price <= 50) return false;
      return true;
    });
  }, [products, inStockOnly, priceRange]);

  const setCategoryFilter = (catId: string) => {
    const next = new URLSearchParams(searchParams);
    if (catId === 'all') next.delete('category');
    else next.set('category', catId);
    setSearchParams(next);
  };

  const clearAllFilters = () => {
    setSearchParams({});
    setPriceRange('all');
    setInStockOnly(false);
    setSort('newest');
  };

  const hasActiveFilters = Boolean(search || selectedCategory !== 'all' || priceRange !== 'all' || inStockOnly);

  return (
    <div className="page-container">
      {/* Marketplace Promo Banner */}
      <section className="mkt-hero">
        <div className="hero-glow" aria-hidden="true" />
        <div className="mkt-hero-content">
          <span className="mkt-hero-tag">Official Marketplace</span>
          <h1>Everything You Need, Delivered Fast</h1>
          <p>
            Shop electronics, apparel, home essentials, and study gear at everyday marketplace prices.
          </p>
        </div>
        <div className="mkt-trust-strip">
          <div className="mkt-trust-item">
            <Truck size={18} />
            <span>Free Delivery</span>
          </div>
          <div className="mkt-trust-item">
            <Zap size={18} />
            <span>Instant Cart Sync</span>
          </div>
          <div className="mkt-trust-item">
            <ShieldCheck size={18} />
            <span>Secure Checkout</span>
          </div>
          <div className="mkt-trust-item">
            <RotateCcw size={18} />
            <span>Live Order Tracking</span>
          </div>
        </div>
      </section>

      {/* Two-Column Marketplace Layout: Left Filter Sidebar + Catalogue Grid */}
      <div className="mkt-layout">
        <aside className="mkt-sidebar">
          <div className="mkt-filter-block">
            <h3>Departments</h3>
            <ul className="mkt-dept-list">
              <li>
                <button
                  type="button"
                  className={selectedCategory === 'all' ? 'active' : ''}
                  onClick={() => setCategoryFilter('all')}
                >
                  <span>All Departments</span>
                </button>
              </li>
              {categories.map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    className={selectedCategory === String(cat.id) ? 'active' : ''}
                    onClick={() => setCategoryFilter(String(cat.id))}
                  >
                    <span>{cat.name}</span>
                    {cat.product_count !== undefined && (
                      <small className="mkt-dept-count">{cat.product_count}</small>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="mkt-filter-block">
            <h3>Price</h3>
            <div className="mkt-radio-list">
              {[
                { key: 'all', label: 'Any Price' },
                { key: 'under25', label: 'Under $25' },
                { key: '25to50', label: '$25 to $50' },
                { key: 'over50', label: '$50 & Above' },
              ].map((opt) => (
                <label key={opt.key} className="mkt-radio-item">
                  <input
                    type="radio"
                    name="priceRange"
                    checked={priceRange === opt.key}
                    onChange={() => setPriceRange(opt.key as PriceRange)}
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="mkt-filter-block">
            <h3>Availability</h3>
            <label className="mkt-radio-item">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
              />
              <span>In Stock Only</span>
            </label>
          </div>
        </aside>

        <section className="mkt-results-col">
          <div className="mkt-results-bar">
            <div className="mkt-results-meta">
              <strong>{filteredProducts.length}</strong>{' '}
              {filteredProducts.length === 1 ? 'result' : 'results'}
              {search && (
                <span>
                  {' '}
                  for <em>&ldquo;{search}&rdquo;</em>
                </span>
              )}
              {hasActiveFilters && (
                <button type="button" className="mkt-clear-btn" onClick={clearAllFilters}>
                  <X size={13} /> Clear filters
                </button>
              )}
            </div>

            <select
              className="select-input select-sm"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label="Sort products"
            >
              <option value="newest">Sort by: Featured</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="name_asc">Name: A to Z</option>
            </select>
          </div>

          {loading ? (
            <div className="mkt-product-grid" aria-label="Loading products">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="skeleton-card">
                  <div className="skeleton-img shimmer" />
                  <div className="skeleton-body">
                    <div className="skeleton-line wide shimmer" />
                    <div className="skeleton-line shimmer" />
                    <div className="skeleton-line short shimmer" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="alert alert-error">{error}</div>
          ) : filteredProducts.length === 0 ? (
            <div className="state-box">
              <p>No products matched your current filters.</p>
              <button type="button" className="btn btn-amber" onClick={clearAllFilters}>
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="mkt-product-grid">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
