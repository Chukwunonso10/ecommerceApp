# VeloMarket — Comprehensive Sequential Codebase Guide

This document explains **how your entire full-stack application works from start to finish**, in the exact sequence a request travels through the codebase, along with every piece of jargon, JavaScript/TypeScript/SQL syntax, and code style used.

---

## Part 1: Big-Picture Architecture (How Everything Connects)

```text
[React Frontend (Vite :5173)]
        │  fetch('/api/...')
        ▼
[Vite Dev Proxy (vite.config.ts)] ──forwards /api & /uploads──▶ [Express Server (:5000)]
                                                                        │
                                                ┌───────────────────────┼───────────────────────┐
                                                ▼                       ▼                       ▼
                                        [Middleware]            [Controllers]           [Error Handler]
                                   (protect, authorize,       (SQL queries via         (404 / 500 JSON)
                                    multer memoryStorage)      mysql2 pool)
                                                                        │
                                                        ┌───────────────┴───────────────┐
                                                        ▼                               ▼
                                                [MySQL Database]                [Cloudinary CDN]
                                                 (`ecommerce`)                  (Product Images)
```

---

## Part 2: Jargon, Syntax & Code Style Glossary

### 1. Module Systems: CommonJS (Backend) vs. ES Modules (Frontend)
- **CommonJS (`backend/`):** Uses `require('./file')` to import and `module.exports = ...` or `exports.fn = ...` to export. Standard in Node.js (`"type": "commonjs"` in `backend/package.json`).
- **ES Modules (`frontend/ecommerce/`):** Uses `import X from './file'` and `export default ...` / `export function ...`. Standard in modern React/Vite/TypeScript (`"type": "module"` in `frontend/ecommerce/package.json`).

### 2. JavaScript & TypeScript Syntax Used
- **`async` / `await`:** Syntactic sugar over **Promises** (values that resolve in the future, like a database query or `fetch` call). `async` marks a function as asynchronous; `await` pauses that function until the Promise settles without blocking the server.
- **Destructuring (`{ a, b }` and `[first]`):**
  - Object destructuring: `const { email, password } = req.body;` pulls `email` and `password` properties out of `req.body`.
  - Array destructuring: `const [rows] = await pool.execute(...)` — `mysql2/promise` returns `[rows, fieldMetadata]`, so `[rows]` grabs only the first element (the array of rows).
- **Rest Parameters (`...roles`):** In `function authorize(...roles)`, `...` collects any number of arguments into an array (e.g. `authorize('admin', 'seller')` → `roles = ['admin', 'seller']`).
- **Spread Operator (`...options`):** Copies properties from an object/array into another (e.g. `{ ...order, items }` combines all `order` fields with `items`).
- **Arrow Functions (`(req, res) => { ... }`):** Shorter function syntax; also inherits `this` from surrounding scope.
- **Template Literals (`` `Hello ${name}` ``):** Backticks allow multi-line strings and `${...}` variable interpolation.
- **Optional Chaining (`?.`):** `e.target.files?.[0]` safely returns `undefined` instead of crashing if `files` is null/undefined.
- **TypeScript Generics (`apiRequest<T>`):** `<T>` is a type placeholder. Calling `apiRequest<{ products: Product[] }>('/api/products')` tells TypeScript the exact shape of the returned JSON.

### 3. Web, Auth & Database Jargon
- **REST API:** A convention using HTTP methods (**verbs**) on resource URLs:
  - `GET` = Read data
  - `POST` = Create data
  - `PUT` = Replace/update full record
  - `PATCH` = Partially update a record (e.g. order `status`)
  - `DELETE` = Remove data
- **HTTP Status Codes:**
  - `200 OK` — Success
  - `201 Created` — New resource created (register, create product, place order)
  - `400 Bad Request` — Validation error (missing fields, insufficient stock)
  - `401 Unauthorized` — Missing, invalid, or expired JWT
  - `403 Forbidden` — Logged in, but role lacks permission (e.g. customer hitting `/api/admin`)
  - `404 Not Found` — Record or route does not exist
  - `409 Conflict` — Duplicate unique value (e.g. email already registered)
  - `500 Internal Server Error` — Unexpected server/DB failure
- **JWT (JSON Web Token):** A signed string (`header.payload.signature`) issued at login. The client sends it in the `Authorization: Bearer <token>` header. Because it is signed with `JWT_SECRET`, the server can verify it wasn't tampered with.
- **bcrypt (`bcryptjs`):** One-way password hashing algorithm with a salt (`bcrypt.hash(password, 10)`). Plaintext passwords are never stored in MySQL.
- **Connection Pool (`mysql.createPool`):** Keeps a pool of reusable MySQL connections open so concurrent requests don't waste time opening/closing TCP connections on every query.
- **Parameterized Query (`?` placeholders):** Passing values separately (`pool.execute('SELECT * FROM users WHERE email = ?', [email])`) prevents **SQL Injection** because MySQL treats `?` strictly as data, never executable SQL.
- **Database Transaction:** Grouping multiple SQL statements (`beginTransaction` → `commit` / `rollback`) so they succeed or fail together as one atomic unit.
- **Middleware:** A function `(req, res, next)` that runs *before* the route controller. It can inspect/modify `req`, end the request early (e.g. `401`), or call `next()` to pass control to the next function.

---

## Part 3: Sequential Backend Walkthrough (`backend/`)

### Step 1: Environment & Configuration
1. **`backend/.env`**: Stores secrets and config (`PORT`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME=ecommerce`, `JWT_SECRET`, `CLIENT_URL`, `CLOUDINARY_*`).
2. **`backend/config/db.js`**: Creates and exports the `mysql2/promise` connection pool reading from `process.env`.
3. **`backend/config/cloudinary.js`**: Configures `cloudinary.v2` and exports `uploadBufferToCloudinary(buffer)`, which wraps Cloudinary's callback-based `upload_stream` in a `Promise` so controllers can `await` it.

### Step 2: Database Schema & Seeding
1. **`backend/database/schema.sql`**:
   - Creates database `ecommerce` (`utf8mb4`).
   - Creates 7 relational tables with `PRIMARY KEY` and `FOREIGN KEY` constraints:
     - `roles` (`customer`, `admin`)
     - `users` (`role_id` → `roles.id`)
     - `categories`
     - `products` (`category_id` → `categories.id`)
     - `cart_items` (`user_id` → `users.id`, `product_id` → `products.id`, `UNIQUE(user_id, product_id)`)
     - `orders` (`user_id` → `users.id`, `status ENUM(...)`)
     - `order_items` (`order_id` → `orders.id`, `product_id` → `products.id`)
   - Seeds default roles, 4 categories, and 6 sample products using `INSERT IGNORE`.
2. **`backend/database/initDb.js`** (`npm run db:init`):
   - Connects to MySQL with `multipleStatements: true`, runs `schema.sql`, hashes demo passwords with `bcryptjs`, and inserts `admin@velomarket.dev` and `customer@velomarket.dev`.

### Step 3: Server Boot (`backend/server.js`)
Executed in top-to-bottom order when you run `npm run dev`:
1. `require('dotenv').config()` loads `.env`.
2. `app.use(cors(...))` allows cross-origin requests from `CLIENT_URL`.
3. `app.use(express.json())` and `app.use(express.urlencoded({ extended: true }))` parse request bodies.
4. `app.use('/uploads', express.static(...))` serves static files if any exist.
5. `GET /api/health` returns `{ status: 'ok', message: 'VeloMarket E-commerce API is running' }`.
6. Mounts routers: `/api/auth`, `/api/categories`, `/api/products`, `/api/cart`, `/api/orders`.
7. 404 catch-all middleware runs if no route matched.
8. Global error handler `(err, _req, res, _next)` catches `next(err)` errors (including `multer` file size/type errors).

### Step 4: Middleware (`backend/middleware/`)
1. **`authMiddleware.js`**:
   - `protect(req, res, next)`: Extracts `Bearer <token>`, verifies with `jwt.verify`, queries MySQL `users INNER JOIN roles` by `decoded.id` to confirm the user exists and get their current role, attaches `req.user`, and calls `next()`. Catches `JsonWebTokenError` / `TokenExpiredError` as `401`, and passes DB errors to `next(err)`.
   - `authorize(...roles)`: Returns a middleware checking `roles.includes(req.user.role)`; otherwise returns `403`.
2. **`uploadMiddleware.js`**:
   - Configures `multer({ storage: multer.memoryStorage(), fileFilter, limits: { fileSize: 5MB } })`. Uploaded files stay in RAM (`req.file.buffer`) instead of writing to local disk, ready to stream to Cloudinary.

### Step 5: Routes (`backend/routes/`)
Routes chain middleware left-to-right before calling a controller:
- `authRoutes.js`: `/register`, `/login`, `/me` (`protect`).
- `categoryRoutes.js`: `GET /` (public), `POST/PUT/DELETE` (`protect`, `authorize('admin')`).
- `productRoutes.js`: `GET /` & `GET /:id` (public), `POST/PUT` (`protect`, `authorize('admin')`, `upload.single('image')`), `DELETE` (`protect`, `authorize('admin')`).
- `cartRoutes.js`: `router.use(protect)` protects all cart routes (`GET`, `POST`, `PUT /:itemId`, `DELETE /:itemId`, `DELETE /`).
- `orderRoutes.js`: `router.use(protect)` protects all order routes; `/summary/stats`, `GET /`, and `PATCH /:id/status` also require `authorize('admin')`.

### Step 6: Controllers (`backend/controllers/`)
- **`authController.js`**: `register` (hashes password, assigns `customer` role, returns JWT), `login` (`bcrypt.compare`, returns JWT), `getMe` (returns current user profile).
- **`categoryController.js`**: `getCategories` uses `LEFT JOIN products` + `COUNT(p.id)` + `GROUP BY c.id` to include product counts even for empty categories; `createCategory`, `updateCategory`, `deleteCategory` (blocks deleting categories that still have products).
- **`productController.js`**: `getProducts` builds dynamic `WHERE` conditions (`LIKE` search, `category_id` filter), `ORDER BY` sorting, and `LIMIT ? OFFSET ?` pagination using `pool.query`; `createProduct` and `updateProduct` stream `req.file.buffer` to Cloudinary if an image file was uploaded.
- **`cartController.js`**: `fetchUserCart` joins `cart_items` with `products` and computes `(ci.quantity * p.price) AS subtotal` and overall `total`; `addToCart` checks stock and either inserts or increments quantity; `updateCartItem`, `removeCartItem`, `clearCart` scope every query with `WHERE user_id = ?` so users can only modify their own cart.
- **`orderController.js`**:
  - `placeOrder`: Uses a MySQL transaction (`getConnection`, `beginTransaction`, `FOR UPDATE` row lock on cart/products, inserts `orders`, inserts `order_items`, decrements `products.stock`, clears `cart_items`, `commit`, `release()`).
  - `getMyOrders`: Fetches user's orders + attaches each order's `order_items`.
  - `getAllOrders`, `updateOrderStatus`, and `getOrderSummary` (SQL aggregates: `COUNT`, `SUM`, `AVG`, `MIN`, `MAX`, and `GROUP BY status`).

---

## Part 4: Sequential Frontend Walkthrough (`frontend/ecommerce/`)

### Step 1: HTML & Build Tool (`index.html`, `vite.config.ts`)
- `index.html` loads Google Fonts (`Plus Jakarta Sans` + `Inter`), provides `<div id="root"></div>`, and loads `/src/main.tsx`.
- `vite.config.ts` proxies `/api` and `/uploads` requests from port `5173` to `http://localhost:5000` during development so the frontend can call `/api/products` without CORS issues.

### Step 2: Boot & Routing (`src/main.tsx`, `src/App.tsx`, `src/components/ProtectedRoute.tsx`)
- `main.tsx` mounts `<App />` into `#root`.
- `App.tsx` wraps the app in `<BrowserRouter>` → `<AuthProvider>` → `<CartProvider>` so every component can access auth and cart state.
- `<Routes>` maps URLs (`/`, `/products/:id`, `/login`, `/register`, `/cart`, `/orders`, `/admin`) to page components.
- `<ProtectedRoute>` checks `loading`, redirects unauthenticated users to `/login`, and blocks non-admins from `requireAdmin` routes.

### Step 3: Types & API Client (`src/types/index.ts`, `src/api/client.ts`)
- `types/index.ts` defines TypeScript interfaces (`User`, `Category`, `Product`, `CartItem`, `Order`, `OrderSummary`).
- `apiRequest<T>(path, options)` in `client.ts`:
  - Reads `localStorage.getItem('t4y_token')` and sets `Authorization: Bearer <token>`.
  - Automatically sets `Content-Type: application/json` unless `options.body` is `FormData` (used for file uploads so the browser sets the multipart boundary).
  - Parses JSON and throws `new Error(data.message)` if `!response.ok`.

### Step 4: Global State (`src/context/AuthContext.tsx`, `src/context/CartContext.tsx`)
- **`AuthContext`**: Holds `user`, `token`, `loading`, `isAdmin`. On mount (if a token exists in `localStorage`), calls `GET /api/auth/me` to restore the session. Exposes `login`, `register`, `logout`.
- **`CartContext`**: Watches `user` via `useEffect` + `useCallback(refreshCart)`. Whenever `user` logs in, fetches `GET /api/cart`; when `user` logs out, resets cart state to empty. Exposes `addToCart`, `updateQuantity`, `removeItem`, `clearCart`.

### Step 5: Shared Components (`src/components/`)
- **`Navbar.tsx`**: Two-tier YouTube-colored marketplace header. Top bar has the brand, integrated department + search form (updates URL `?search=...&category=...`), account/orders/admin links, and live Cart badge. Second bar renders quick category chip buttons.
- **`ProductCard.tsx`**: Renders product image, low-stock/out-of-stock tag, category label, title, superscript `$XX.XX` price, `FREE Delivery`, and **Add to Cart** button (redirects to `/login` if not signed in).
- **`Footer.tsx`**: Auth-aware 4-column footer. Hides `Sign In` / `Create Account` when `user` is logged in and shows `Signed in as <Name>`, `Admin Dashboard` (if admin), `Order History`, and `Sign Out`.

### Step 6: Pages (`src/pages/`)
- **`HomePage.tsx`**: Reads `search` and `category` from URL `useSearchParams`, fetches `/api/products`, applies client-side price range & in-stock filters via `useMemo`, shows shimmer skeleton cards while loading, and renders the 2-column sidebar + product grid.
- **`ProductDetailPage.tsx`**: Fetches `/api/products/:id` and renders the 3-column detail + Buy Box view with quantity controls.
- **`CartPage.tsx`**: Lists `CartContext` items with `+/-` quantity controls, remove button, subtotal/total, and shipping address checkout form (`POST /api/orders`).
- **`OrdersPage.tsx`**: Fetches `/api/orders/my` and displays each order with status badge and purchased items.
- **`LoginPage.tsx` & `RegisterPage.tsx`**: Redirect away immediately if `user` is already logged in; otherwise handle form submission via `AuthContext` and display server errors.
- **`AdminDashboardPage.tsx`**: Tabbed dashboard (`Overview`, `Products`, `Categories`, `Orders`) using `FormData` for product creation/editing with image file upload, category CRUD, and order status updates.

### Step 7: Styling & Animations (`src/index.css`)
- Uses CSS Custom Properties (`--bg`, `--surface`, `--primary: #ff0000`, `--accent: #065fd4`, `--ease-out`).
- Uses `@keyframes fadeSlideUp`, `badgePop`, `floatGlow`, and `shimmer` for smooth, hardware-accelerated UI transitions, plus `@media (prefers-reduced-motion: reduce)` for accessibility.

---

## Part 5: Three End-to-End Request Flows (Step-by-Step)

### Flow A: Logging In
1. User submits email + password on `LoginPage.tsx`.
2. `AuthContext.login()` calls `apiRequest('/api/auth/login', { method: 'POST', ... })`.
3. Express routes `POST /api/auth/login` → `authController.login`.
4. `authController.login` queries MySQL (`SELECT ... FROM users INNER JOIN roles ... WHERE email = ?`) and verifies password with `bcrypt.compare`.
5. Server signs a JWT (`jwt.sign`) and returns `{ token, user }`.
6. Frontend saves `token` to `localStorage`, sets `user` state, `CartContext` detects `user` changed and fetches `/api/cart`, and React Router navigates to `/` (or `/admin`).

### Flow B: Admin Uploading a Product Image
1. Admin selects a file and submits the product form on `AdminDashboardPage.tsx`, which builds a `FormData` object.
2. `apiRequest` sends `POST /api/products` with `Authorization: Bearer <token>` and `FormData` body.
3. Express runs `protect` (verifies JWT + checks user in MySQL) → `authorize('admin')` (checks `role === 'admin'`) → `upload.single('image')` (stores file bytes in `req.file.buffer`).
4. `productController.createProduct` calls `uploadBufferToCloudinary(req.file.buffer)` to stream the image to Cloudinary and gets back `uploaded.secure_url`.
5. Controller runs `INSERT INTO products (...) VALUES (...)` with that Cloudinary URL and returns `201 Created`.

### Flow C: Placing an Order
1. Customer enters shipping address on `CartPage.tsx` and clicks **Place Order**.
2. `POST /api/orders` passes `protect` → `orderController.placeOrder`.
3. Controller opens a MySQL transaction (`beginTransaction`), locks the user's cart rows (`FOR UPDATE`), verifies stock for every item, inserts into `orders`, inserts into `order_items`, decrements `products.stock`, deletes `cart_items`, and calls `commit()`.
4. Frontend calls `refreshCart()` (now `0` items) and redirects to `/orders` with a success banner.
