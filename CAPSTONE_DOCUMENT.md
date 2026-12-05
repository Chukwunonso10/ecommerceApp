# TECH4YOUTH Full-Stack Web Development Capstone Project Document

## Project 1: Mini E-commerce Management System

---

## 1. Project Overview
The **Mini E-commerce Management System** is a full-stack web application built to meet all competencies of the TECH4YOUTH Full-Stack Web Development Capstone Handbook. Customers can browse products, search and filter by category, view product details, manage a persistent shopping cart, place orders, and track their order history. Administrators/sellers can manage categories, create/edit/delete products (including image uploads), manage customer orders, update order statuses, and view a sales & order summary dashboard.

### Technology Stack
| Layer | Technology | Role |
|---|---|---|
| **Frontend** | HTML5, CSS3, TypeScript/JavaScript, React.js, React Router | Responsive UI, reusable components, client-side routing, state & API integration |
| **Backend** | Node.js, Express.js | REST API server, routing, middleware, validation, file uploads (`multer`) |
| **Database** | MySQL (`mysql2`) | Relational data storage with parameterized SQL queries (`INNER JOIN`, `LEFT JOIN`, aggregates) |
| **Auth & Security** | `jsonwebtoken` (JWT), `bcryptjs`, `dotenv`, `cors` | Password hashing, token-based authentication, role-based authorization (`customer`, `admin`) |
| **Testing & VCS** | Postman, Git & GitHub | API testing, version control, source-code submission |

---

## 2. User Roles & Functional Requirements

### 2.1 Customer
- Register a new account and log in with email & password.
- Browse the product catalogue with search (`LIKE`), category filtering, and sorting (`ORDER BY`).
- View individual product details (image, description, price, stock, category).
- Add products to cart, update item quantities, remove items, and see live subtotals/totals.
- Place an order (checkout with shipping address) — deducts product stock and clears cart atomically.
- View personal order history and order item details.

### 2.2 Administrator / Seller (`admin`)
- Access a protected Admin Dashboard.
- View sales & order summary metrics (`COUNT`, `SUM`, `AVG` revenue, low-stock alerts, orders by status).
- Create, edit, and delete product categories.
- Create, edit, and delete products, including uploading product images.
- View all customer orders and update order status (`pending`, `processing`, `shipped`, `delivered`, `cancelled`).

---

## 3. Database Design (MySQL)

### 3.1 Entity-Relationship Summary
- **roles** (`1`) ──< **users** (`N`): Each user has a role (`customer` or `admin`).
- **categories** (`1`) ──< **products** (`N`): Each product belongs to a category.
- **users** (`1`) ──< **cart_items** (`N`) >── (`1`) **products**: Many-to-many relationship between users and products in their cart.
- **users** (`1`) ──< **orders** (`N`): Each order belongs to a user.
- **orders** (`1`) ──< **order_items** (`N`) >── (`1`) **products**: Many-to-many relationship between orders and products, storing `quantity` and `unit_price` at purchase time.

### 3.2 Tables
1. `roles` (`id`, `name`)
2. `users` (`id`, `name`, `email`, `password_hash`, `role_id`, `created_at`)
3. `categories` (`id`, `name`, `description`, `created_at`)
4. `products` (`id`, `category_id`, `name`, `description`, `price`, `stock`, `image_url`, `created_at`, `updated_at`)
5. `cart_items` (`id`, `user_id`, `product_id`, `quantity`, `created_at`)
6. `orders` (`id`, `user_id`, `total_amount`, `status`, `shipping_address`, `created_at`, `updated_at`)
7. `order_items` (`id`, `order_id`, `product_id`, `quantity`, `unit_price`)

---

## 4. REST API Specification

Base URL: `http://localhost:5000/api`

### 4.1 Authentication (`/api/auth`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register a new customer account |
| `POST` | `/api/auth/login` | Public | Authenticate user and return JWT |
| `GET` | `/api/auth/me` | Authenticated | Get current user profile |

### 4.2 Categories (`/api/categories`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/categories` | Public | List all categories with product counts |
| `POST` | `/api/categories` | Admin | Create a new category |
| `PUT` | `/api/categories/:id` | Admin | Update a category |
| `DELETE` | `/api/categories/:id` | Admin | Delete a category |

### 4.3 Products (`/api/products`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/products` | Public | List products (supports `?search=`, `?category=`, `?sort=`, `?limit=`, `?page=`) |
| `GET` | `/api/products/:id` | Public | Get single product details |
| `POST` | `/api/products` | Admin | Create product (supports `multipart/form-data` image upload) |
| `PUT` | `/api/products/:id` | Admin | Update product (supports image upload) |
| `DELETE` | `/api/products/:id` | Admin | Delete product |

### 4.4 Cart (`/api/cart`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/cart` | Authenticated | Get user's cart items and total |
| `POST` | `/api/cart` | Authenticated | Add product to cart (or increment quantity) |
| `PUT` | `/api/cart/:itemId` | Authenticated | Update cart item quantity |
| `DELETE` | `/api/cart/:itemId` | Authenticated | Remove item from cart |
| `DELETE` | `/api/cart` | Authenticated | Clear entire cart |

### 4.5 Orders (`/api/orders`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/orders` | Authenticated | Place order from current cart |
| `GET` | `/api/orders/my` | Authenticated | Get logged-in user's order history |
| `GET` | `/api/orders/:id` | Owner or Admin | Get single order with items |
| `GET` | `/api/orders` | Admin | Get all orders |
| `PATCH` | `/api/orders/:id/status` | Admin | Update order status |
| `GET` | `/api/orders/summary/stats` | Admin | Get sales & order summary (`COUNT`, `SUM`, `AVG`) |

---

## 5. Frontend Pages & Routes

| Route | Page | Access | Description |
|---|---|---|---|
| `/` | `HomePage` | Public | Hero banner, featured categories, product catalogue with search, filter & sort |
| `/products/:id` | `ProductDetailPage` | Public | Full product view, stock status, quantity selector, Add to Cart |
| `/cart` | `CartPage` | Authenticated | Cart item list, quantity controls, subtotal, checkout form |
| `/orders` | `OrdersPage` | Authenticated | Customer order history and status badges |
| `/login` | `LoginPage` | Public | User login form |
| `/register` | `RegisterPage` | Public | Customer registration form |
| `/admin` | `AdminDashboardPage` | Admin | Sales summary cards, product CRUD + image upload, category CRUD, order status management |
