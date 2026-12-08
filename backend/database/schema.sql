
CREATE DATABASE IF NOT EXISTS ecommerce
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE ecommerce;

-- Roles table
CREATE TABLE IF NOT EXISTS roles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE
);

-- Users table (1:N with roles)
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_role
    FOREIGN KEY (role_id) REFERENCES roles(id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
);

-- Categories table
CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Products table (1:N with categories)
CREATE TABLE IF NOT EXISTS products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  category_id INT NOT NULL,
  name VARCHAR(150) NOT NULL,
  description TEXT,
  price DECIMAL(10, 2) NOT NULL,
  stock INT NOT NULL DEFAULT 0,
  image_url VARCHAR(500),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_products_category
    FOREIGN KEY (category_id) REFERENCES categories(id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
);

-- 5. Cart Items table (M:N between users and products)
CREATE TABLE IF NOT EXISTS cart_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  product_id INT NOT NULL,
  quantity INT NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_user_product (user_id, product_id),
  CONSTRAINT fk_cart_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON UPDATE CASCADE
    ON DELETE CASCADE,
  CONSTRAINT fk_cart_product
    FOREIGN KEY (product_id) REFERENCES products(id)
    ON UPDATE CASCADE
    ON DELETE CASCADE
);

-- Orders table (1:N with users)
CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  total_amount DECIMAL(10, 2) NOT NULL,
  status ENUM('pending', 'processing', 'shipped', 'delivered', 'cancelled') NOT NULL DEFAULT 'pending',
  shipping_address VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_orders_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
);

-- 7. Order Items table (M:N between orders and products)
CREATE TABLE IF NOT EXISTS order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  product_id INT NOT NULL,
  quantity INT NOT NULL,
  unit_price DECIMAL(10, 2) NOT NULL,
  CONSTRAINT fk_order_items_order
    FOREIGN KEY (order_id) REFERENCES orders(id)
    ON UPDATE CASCADE
    ON DELETE CASCADE,
  CONSTRAINT fk_order_items_product
    FOREIGN KEY (product_id) REFERENCES products(id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
);

-- Seed default roles
INSERT IGNORE INTO roles (id, name) VALUES (1, 'customer'), (2, 'admin');

-- Seed sample categories
INSERT IGNORE INTO categories (id, name, description) VALUES
  (1, 'Electronics', 'Gadgets, accessories, and smart devices'),
  (2, 'Fashion', 'Apparel, footwear, and everyday wear'),
  (3, 'Home & Living', 'Kitchen, decor, and home essentials'),
  (4, 'Books & Stationery', 'Learning materials, notebooks, and office supplies');

-- Seed sample products
INSERT IGNORE INTO products (id, category_id, name, description, price, stock, image_url) VALUES
  (1, 1, 'Wireless Noise-Canceling Headphones', 'Over-ear Bluetooth 5.3 headphones with 30-hour battery life and crisp studio sound.', 79.99, 25, 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&q=80'),
  (2, 1, 'Mechanical Gaming Keyboard', 'Compact 75% tactile mechanical keyboard with customizable RGB backlight.', 64.50, 18, 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600&q=80'),
  (3, 2, 'Classic Cotton Hoodie', 'Heavyweight 100% organic cotton fleece hoodie for everyday comfort.', 42.00, 40, 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=600&q=80'),
  (4, 2, 'Minimalist Running Sneakers', 'Lightweight breathable mesh running shoes with cushioned sole.', 58.00, 15, 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&q=80'),
  (5, 3, 'Ceramic Pour-Over Coffee Set', 'Handcrafted matte ceramic dripper and matching carafe for smooth morning brews.', 34.99, 20, 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=600&q=80'),
  (6, 4, 'Developer Hardcover Notebook', 'A5 dotted grid 192-page fountain-pen friendly notebook.', 16.50, 60, 'https://images.unsplash.com/photo-1531346878377-a5be20888e57?w=600&q=80');
