import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Pencil, Trash2, Plus, BarChart3, Package, Layers, ClipboardList } from 'lucide-react';
import { apiRequest, resolveImageUrl } from '../api/client';
import type { Category, Order, OrderStatus, OrderSummary, Product } from '../types';

type AdminTab = 'overview' | 'products' | 'categories' | 'orders';

const ORDER_STATUSES: OrderStatus[] = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

export default function AdminDashboardPage() {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [summary, setSummary] = useState<OrderSummary | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Product form state
  const [editingProductId, setEditingProductId] = useState<number | null>(null);
  const [prodName, setProdName] = useState('');
  const [prodCategory, setProdCategory] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodStock, setProdStock] = useState('');
  const [prodDesc, setProdDesc] = useState('');
  const [prodImageUrl, setProdImageUrl] = useState('');
  const [prodImageFile, setProdImageFile] = useState<File | null>(null);
  const [savingProduct, setSavingProduct] = useState(false);

  // Category form state
  const [editingCatId, setEditingCatId] = useState<number | null>(null);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [sumRes, prodRes, catRes, ordRes] = await Promise.all([
        apiRequest<{ summary: OrderSummary }>('/api/orders/summary/stats'),
        apiRequest<{ products: Product[] }>('/api/products?limit=100'),
        apiRequest<{ categories: Category[] }>('/api/categories'),
        apiRequest<{ orders: Order[] }>('/api/orders'),
      ]);
      setSummary(sumRes.summary);
      setProducts(prodRes.products);
      setCategories(catRes.categories);
      setOrders(ordRes.orders);
      if (!prodCategory && catRes.categories.length > 0) {
        setProdCategory(String(catRes.categories[0].id));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load admin data.');
    } finally {
      setLoading(false);
    }
  }, [prodCategory]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const resetProductForm = () => {
    setEditingProductId(null);
    setProdName('');
    setProdCategory(categories[0] ? String(categories[0].id) : '');
    setProdPrice('');
    setProdStock('');
    setProdDesc('');
    setProdImageUrl('');
    setProdImageFile(null);
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSavingProduct(true);

    try {
      const formData = new FormData();
      formData.append('name', prodName.trim());
      formData.append('category_id', prodCategory);
      formData.append('price', prodPrice);
      formData.append('stock', prodStock || '0');
      formData.append('description', prodDesc.trim());
      if (prodImageFile) {
        formData.append('image', prodImageFile);
      } else if (prodImageUrl.trim()) {
        formData.append('image_url', prodImageUrl.trim());
      }

      if (editingProductId) {
        await apiRequest(`/api/products/${editingProductId}`, {
          method: 'PUT',
          body: formData,
        });
        setSuccess('Product updated successfully.');
      } else {
        await apiRequest('/api/products', {
          method: 'POST',
          body: formData,
        });
        setSuccess('Product created successfully.');
      }

      resetProductForm();
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleEditProduct = (p: Product) => {
    setEditingProductId(p.id);
    setProdName(p.name);
    setProdCategory(String(p.category_id));
    setProdPrice(String(p.price));
    setProdStock(String(p.stock));
    setProdDesc(p.description || '');
    setProdImageUrl(p.image_url || '');
    setProdImageFile(null);
    setTab('products');
  };

  const handleDeleteProduct = async (id: number) => {
    if (!window.confirm('Delete this product?')) return;
    setError('');
    setSuccess('');
    try {
      await apiRequest(`/api/products/${id}`, { method: 'DELETE' });
      setSuccess('Product deleted.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete product.');
    }
  };

  const handleSaveCategory = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      if (editingCatId) {
        await apiRequest(`/api/categories/${editingCatId}`, {
          method: 'PUT',
          body: JSON.stringify({ name: catName, description: catDesc }),
        });
        setSuccess('Category updated.');
      } else {
        await apiRequest('/api/categories', {
          method: 'POST',
          body: JSON.stringify({ name: catName, description: catDesc }),
        });
        setSuccess('Category created.');
      }
      setEditingCatId(null);
      setCatName('');
      setCatDesc('');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save category.');
    }
  };

  const handleDeleteCategory = async (id: number) => {
    if (!window.confirm('Delete this category?')) return;
    setError('');
    setSuccess('');
    try {
      await apiRequest(`/api/categories/${id}`, { method: 'DELETE' });
      setSuccess('Category deleted.');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete category.');
    }
  };

  const handleOrderStatusChange = async (orderId: number, status: OrderStatus) => {
    setError('');
    setSuccess('');
    try {
      await apiRequest(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setSuccess(`Order #${orderId} updated to ${status}.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update order status.');
    }
  };

  return (
    <div className="page-container">
      <div className="admin-header">
        <div>
          <h1 className="page-title">Admin Dashboard</h1>
          <p className="muted-text">Manage products, categories, orders, and track store performance.</p>
        </div>
      </div>

      <div className="admin-tabs">
        <button type="button" className={`tab-btn ${tab === 'overview' ? 'active' : ''}`} onClick={() => setTab('overview')}>
          <BarChart3 size={16} /> Overview
        </button>
        <button type="button" className={`tab-btn ${tab === 'products' ? 'active' : ''}`} onClick={() => setTab('products')}>
          <Package size={16} /> Products ({products.length})
        </button>
        <button type="button" className={`tab-btn ${tab === 'categories' ? 'active' : ''}`} onClick={() => setTab('categories')}>
          <Layers size={16} /> Categories ({categories.length})
        </button>
        <button type="button" className={`tab-btn ${tab === 'orders' ? 'active' : ''}`} onClick={() => setTab('orders')}>
          <ClipboardList size={16} /> Orders ({orders.length})
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-success">{success}</div>}

      {loading ? (
        <div className="state-box">Loading dashboard data...</div>
      ) : (
        <>
          {tab === 'overview' && summary && (
            <div className="overview-section">
              <div className="stats-grid">
                <div className="stat-card">
                  <span className="stat-label">Total Revenue</span>
                  <strong className="stat-value">${Number(summary.total_revenue).toFixed(2)}</strong>
                </div>
                <div className="stat-card">
                  <span className="stat-label">Total Orders</span>
                  <strong className="stat-value">{summary.total_orders}</strong>
                </div>
                <div className="stat-card">
                  <span className="stat-label">Avg Order Value</span>
                  <strong className="stat-value">${Number(summary.average_order_value).toFixed(2)}</strong>
                </div>
                <div className="stat-card">
                  <span className="stat-label">Low Stock Products (&le; 5)</span>
                  <strong className="stat-value">{summary.low_stock_count}</strong>
                </div>
              </div>

              <div className="panel-card">
                <h2>Orders by Status</h2>
                <div className="status-breakdown">
                  {summary.orders_by_status.length === 0 ? (
                    <p className="muted-text">No orders recorded yet.</p>
                  ) : (
                    summary.orders_by_status.map((row) => (
                      <div key={row.status} className="status-chip-row">
                        <span className={`status-badge status-${row.status}`}>{row.status}</span>
                        <strong>{row.count}</strong>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'products' && (
            <div className="admin-split">
              <form onSubmit={handleSaveProduct} className="panel-card admin-form">
                <h2>{editingProductId ? `Edit Product #${editingProductId}` : 'Add New Product'}</h2>

                <div className="form-group">
                  <label htmlFor="prodName">Product Name</label>
                  <input id="prodName" value={prodName} onChange={(e) => setProdName(e.target.value)} required />
                </div>

                <div className="form-row-2">
                  <div className="form-group">
                    <label htmlFor="prodCategory">Category</label>
                    <select id="prodCategory" value={prodCategory} onChange={(e) => setProdCategory(e.target.value)} required>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label htmlFor="prodPrice">Price ($)</label>
                    <input id="prodPrice" type="number" step="0.01" min="0" value={prodPrice} onChange={(e) => setProdPrice(e.target.value)} required />
                  </div>
                </div>

                <div className="form-row-2">
                  <div className="form-group">
                    <label htmlFor="prodStock">Stock Quantity</label>
                    <input id="prodStock" type="number" min="0" value={prodStock} onChange={(e) => setProdStock(e.target.value)} required />
                  </div>
                  <div className="form-group">
                    <label htmlFor="prodImageFile">Upload Image</label>
                    <input id="prodImageFile" type="file" accept="image/*" onChange={(e) => setProdImageFile(e.target.files?.[0] || null)} />
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="prodImageUrl">Or Image URL</label>
                  <input id="prodImageUrl" type="url" placeholder="https://..." value={prodImageUrl} onChange={(e) => setProdImageUrl(e.target.value)} />
                </div>

                <div className="form-group">
                  <label htmlFor="prodDesc">Description</label>
                  <textarea id="prodDesc" rows={3} value={prodDesc} onChange={(e) => setProdDesc(e.target.value)} />
                </div>

                <div className="form-actions">
                  <button type="submit" className="btn btn-primary" disabled={savingProduct}>
                    <Plus size={16} />
                    {savingProduct ? 'Saving...' : editingProductId ? 'Update Product' : 'Create Product'}
                  </button>
                  {editingProductId && (
                    <button type="button" className="btn btn-ghost" onClick={resetProductForm}>
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              <div className="panel-card table-wrap">
                <h2>Product Catalogue</h2>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Category</th>
                      <th>Price</th>
                      <th>Stock</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((p) => (
                      <tr key={p.id}>
                        <td className="table-product-cell">
                          <img src={resolveImageUrl(p.image_url)} alt={p.name} className="table-thumb" />
                          <span>{p.name}</span>
                        </td>
                        <td>{p.category_name}</td>
                        <td>${Number(p.price).toFixed(2)}</td>
                        <td>{p.stock}</td>
                        <td className="table-actions">
                          <button type="button" className="btn-icon" onClick={() => handleEditProduct(p)} aria-label="Edit">
                            <Pencil size={15} />
                          </button>
                          <button type="button" className="btn-icon-danger" onClick={() => handleDeleteProduct(p.id)} aria-label="Delete">
                            <Trash2 size={15} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'categories' && (
            <div className="admin-split">
              <form onSubmit={handleSaveCategory} className="panel-card admin-form">
                <h2>{editingCatId ? `Edit Category #${editingCatId}` : 'Add Category'}</h2>
                <div className="form-group">
                  <label htmlFor="catName">Category Name</label>
                  <input id="catName" value={catName} onChange={(e) => setCatName(e.target.value)} required />
                </div>
                <div className="form-group">
                  <label htmlFor="catDesc">Description</label>
                  <textarea id="catDesc" rows={3} value={catDesc} onChange={(e) => setCatDesc(e.target.value)} />
                </div>
                <div className="form-actions">
                  <button type="submit" className="btn btn-primary">
                    {editingCatId ? 'Update Category' : 'Create Category'}
                  </button>
                  {editingCatId && (
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => {
                        setEditingCatId(null);
                        setCatName('');
                        setCatDesc('');
                      }}
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              <div className="panel-card table-wrap">
                <h2>Categories</h2>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Products</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categories.map((c) => (
                      <tr key={c.id}>
                        <td>
                          <strong>{c.name}</strong>
                          {c.description && <div className="muted-small">{c.description}</div>}
                        </td>
                        <td>{c.product_count ?? 0}</td>
                        <td className="table-actions">
                          <button
                            type="button"
                            className="btn-icon"
                            onClick={() => {
                              setEditingCatId(c.id);
                              setCatName(c.name);
                              setCatDesc(c.description || '');
                            }}
                            aria-label="Edit category"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            className="btn-icon-danger"
                            onClick={() => handleDeleteCategory(c.id)}
                            aria-label="Delete category"
                          >
                            <Trash2 size={15} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'orders' && (
            <div className="panel-card table-wrap">
              <h2>Customer Orders</h2>
              {orders.length === 0 ? (
                <p className="muted-text">No customer orders yet.</p>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Order #</th>
                      <th>Customer</th>
                      <th>Total</th>
                      <th>Shipping Address</th>
                      <th>Status</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((o) => (
                      <tr key={o.id}>
                        <td>#{o.id}</td>
                        <td>
                          <strong>{o.customer_name}</strong>
                          <div className="muted-small">{o.customer_email}</div>
                        </td>
                        <td>${Number(o.total_amount).toFixed(2)}</td>
                        <td>{o.shipping_address}</td>
                        <td>
                          <select
                            className="select-input select-sm"
                            value={o.status}
                            onChange={(e) => handleOrderStatusChange(o.id, e.target.value as OrderStatus)}
                          >
                            {ORDER_STATUSES.map((st) => (
                              <option key={st} value={st}>{st}</option>
                            ))}
                          </select>
                        </td>
                        <td>{new Date(o.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
