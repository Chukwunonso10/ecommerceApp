import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ShoppingBasket,
  Cpu,
  Shirt,
  Home as HomeIcon,
  BookOpen,
  Tag,
  X,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import type { Category, Product } from '../types';
import ProductCard from '../components/ProductCard';

function getCategoryIcon(name: string) {
  const lower = name.toLowerCase();
  if (lower.includes('electr') || lower.includes('tech')) return <Cpu size={14} />;
  if (lower.includes('fashion') || lower.includes('shirt') || lower.includes('apparel')) return <Shirt size={14} />;
  if (lower.includes('home') || lower.includes('living')) return <HomeIcon size={14} />;
  if (lower.includes('book') || lower.includes('stationery')) return <BookOpen size={14} />;
  return <Tag size={14} />;
}

export default function HomePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('search') || '';
  const selectedCategory = searchParams.get('category') || 'all';

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [sort, setSort] = useState('newest');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<{ categories: Category[] }>('/api/categories')
      .then((data) => setCategories(data.categories))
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
        if (!cancelled) setProducts(data.products);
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

  const setCategoryFilter = (catId: string) => {
    const next = new URLSearchParams(searchParams);
    if (catId === 'all') next.delete('category');
    else next.set('category', catId);
    setSearchParams(next);
  };

  const clearFilters = () => {
    setSearchParams({});
    setSort('newest');
  };

  return (
    <div className="tl-page">
      {/* Editorial Hero Banner */}
      <section className="tl-hero">
        <svg
          className="tl-hero-blob"
          viewBox="0 0 900 320"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M45,260 C15,170 95,95 215,105 C325,115 395,165 495,125 C615,78 730,35 835,95 C910,138 890,265 785,280 C665,295 570,225 445,250 C315,275 100,335 45,260 Z"
            fill="#fbbf24"
          />
        </svg>

        <div className="tl-hero-grid">
          <div className="tl-hero-left">
            <h1 className="tl-hero-show">SHOW</h1>
          </div>

          <div className="tl-hero-center">
            <img
              src="https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=700&q=85"
              alt="Featured Sneaker"
              className="tl-hero-img"
            />
          </div>

          <div className="tl-hero-right">
            <h2 className="tl-hero-sub">
              Your
              <br />
              Style.
            </h2>
          </div>
        </div>
      </section>

      {/* Horizontal Category Tab Strip */}
      <div className="tl-cat-bar-wrap">
        <div className="tl-cat-bar" role="tablist" aria-label="Product categories">
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === 'all'}
            className={`tl-cat-tab ${selectedCategory === 'all' ? 'active' : ''}`}
            onClick={() => setCategoryFilter('all')}
          >
            <ShoppingBasket size={14} />
            <span>All</span>
          </button>

          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={selectedCategory === String(cat.id)}
              className={`tl-cat-tab ${selectedCategory === String(cat.id) ? 'active' : ''}`}
              onClick={() => setCategoryFilter(String(cat.id))}
            >
              {getCategoryIcon(cat.name)}
              <span>{cat.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Toolbar: Active Search / Result Count + Sort By */}
      <div className="tl-toolbar">
        <div className="tl-toolbar-left">
          {search ? (
            <span className="tl-search-status">
              Results for <strong>&ldquo;{search}&rdquo;</strong> ({products.length})
              <button type="button" className="tl-clear-chip" onClick={clearFilters}>
                <X size={13} /> Clear
              </button>
            </span>
          ) : (
            <span className="tl-search-status">
              Showing <strong>{products.length}</strong> {products.length === 1 ? 'product' : 'products'}
            </span>
          )}
        </div>

        <label className="tl-sort-wrap">
          <span>Sort by:</span>
          <select
            className="tl-sort-select"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort products"
          >
            <option value="newest">Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="name_asc">Name: A to Z</option>
          </select>
        </label>
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="tl-grid" aria-label="Loading products">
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
      ) : products.length === 0 ? (
        <div className="state-box">
          <p>No products matched your search or category.</p>
          <button type="button" className="tl-btn-dark" onClick={clearFilters}>
            Show All Products
          </button>
        </div>
      ) : (
        <div className="tl-grid">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
