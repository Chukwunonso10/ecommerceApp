export type UserRole = 'customer' | 'admin';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at?: string;
}

export interface Category {
  id: number;
  name: string;
  description: string | null;
  product_count?: number;
}

export interface Product {
  id: number;
  category_id: number;
  category_name: string;
  name: string;
  description: string | null;
  price: number | string;
  stock: number;
  image_url: string | null;
  created_at?: string;
}

export interface CartItem {
  id: number;
  product_id: number;
  quantity: number;
  name: string;
  price: number | string;
  stock: number;
  image_url: string | null;
  subtotal: number | string;
}

export type OrderStatus = 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';

export interface OrderItem {
  id?: number;
  order_id?: number;
  product_id: number;
  quantity: number;
  unit_price: number | string;
  name: string;
  image_url: string | null;
}

export interface Order {
  id: number;
  user_id: number;
  customer_name?: string;
  customer_email?: string;
  total_amount: number | string;
  status: OrderStatus;
  shipping_address: string;
  created_at: string;
  item_count?: number;
  items?: OrderItem[];
}

export interface OrderSummary {
  total_orders: number;
  total_revenue: number | string;
  average_order_value: number | string;
  min_order: number | string;
  max_order: number | string;
  total_products: number;
  low_stock_count: number;
  orders_by_status: { status: OrderStatus; count: number }[];
}
