# TECH4YOUTH Capstone — Mini E-commerce Management System

Full-stack e-commerce web application built with **React + React Router**, **Node.js + Express.js**, **MySQL (`mysql2`)**, **JWT**, and **bcrypt**.

See [CAPSTONE_DOCUMENT.md](./CAPSTONE_DOCUMENT.md) for the full architecture, database ERD, REST API specification, and frontend route map.

## Quick Start

### 1. Configure & Initialize MySQL
1. Ensure MySQL Server is running on `localhost:3306` (e.g., MySQL Workbench, XAMPP, or MySQL80).
2. Update `backend/.env` with your MySQL credentials (`DB_USER`, `DB_PASSWORD`).
3. Run the database initialization script (creates `tech4youth_ecommerce`, all tables, sample products/categories, and demo accounts):
   ```bash
   cd backend
   npm run db:init
   ```
   Or import `backend/database/schema.sql` directly in MySQL Workbench / phpMyAdmin.

### 2. Run the Backend
```bash
cd backend
npm run dev
```
The API server runs at `http://localhost:5000` (health check: `GET http://localhost:5000/api/health`).

### 3. Run the Frontend
```bash
cd frontend/ecommerce
npm run dev
```
The React app runs at `http://localhost:5173` and proxies `/api` and `/uploads` requests to `http://localhost:5000`.

## Demo Accounts (after `npm run db:init`)
- **Admin**: `admin@tech4youth.dev` / `Admin123!`
- **Customer**: `customer@tech4youth.dev` / `Customer123!`
