# Chukwunonso's Collection

Full-stack e-commerce web application built with React, Node.js/Express, and MySQL.

## Setup

### 1. Database
Make sure MySQL is running on `localhost:3306`, update `backend/.env` with your credentials, and initialize the schema:

```bash
cd backend
npm install
npm run db:init
```

### 2. Backend
```bash
cd backend
npm run dev
```
Runs on `http://localhost:5000`.

### 3. Frontend
```bash
cd frontend/ecommerce
npm install
npm run dev
```
Runs on `http://localhost:5173` (or next available port) and proxies `/api` requests to `http://localhost:5000`.
