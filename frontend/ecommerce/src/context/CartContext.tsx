import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../api/client';
import type { CartItem } from '../types';
import { useAuth } from './AuthContext';

interface CartResponse {
  items: CartItem[];
  total: number;
  itemCount: number;
}

interface CartContextValue {
  items: CartItem[];
  total: number;
  itemCount: number;
  loading: boolean;
  refreshCart: () => Promise<void>;
  addToCart: (productId: number, quantity?: number) => Promise<void>;
  updateQuantity: (itemId: number, quantity: number) => Promise<void>;
  removeItem: (itemId: number) => Promise<void>;
  clearCart: () => Promise<void>;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  const [total, setTotal] = useState(0);
  const [itemCount, setItemCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((current) => (current === msg ? null : current));
    }, 2600);
  };

  const applyCart = (data: CartResponse) => {
    setItems(data.items);
    setTotal(data.total);
    setItemCount(data.itemCount);
  };

  const refreshCart = useCallback(async () => {
    if (!user) {
      setItems([]);
      setTotal(0);
      setItemCount(0);
      return;
    }
    setLoading(true);
    try {
      const data = await apiRequest<CartResponse>('/api/cart');
      applyCart(data);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refreshCart().catch(() => {});
  }, [refreshCart]);

  const addToCart = async (productId: number, quantity = 1) => {
    const data = await apiRequest<CartResponse>('/api/cart', {
      method: 'POST',
      body: JSON.stringify({ product_id: productId, quantity }),
    });
    applyCart(data);
    showToast('Product added to cart');
  };

  const updateQuantity = async (itemId: number, quantity: number) => {
    const data = await apiRequest<CartResponse>(`/api/cart/${itemId}`, {
      method: 'PUT',
      body: JSON.stringify({ quantity }),
    });
    applyCart(data);
  };

  const removeItem = async (itemId: number) => {
    const data = await apiRequest<CartResponse>(`/api/cart/${itemId}`, {
      method: 'DELETE',
    });
    applyCart(data);
  };

  const clearCart = async () => {
    const data = await apiRequest<CartResponse>('/api/cart', {
      method: 'DELETE',
    });
    applyCart(data);
  };

  return (
    <CartContext.Provider
      value={{
        items,
        total,
        itemCount,
        loading,
        refreshCart,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
      {toast && (
        <div className="toast-banner" role="status" aria-live="polite">
          <CheckCircle2 size={18} className="toast-icon" />
          <span>{toast}</span>
        </div>
      )}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
