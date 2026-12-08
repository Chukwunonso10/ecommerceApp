const pool = require('../config/db');
const { uploadBufferToCloudinary } = require('../config/cloudinary');

exports.getProducts = async (req, res, next) => {
  try {
    const { search, category, sort, limit = 50, page = 1 } = req.query;
    const conditions = [];
    const params = [];

    if (search && search.trim()) {
      conditions.push('(p.name LIKE ? OR p.description LIKE ?)');
      const pattern = `%${search.trim()}%`;
      params.push(pattern, pattern);
    }

    if (category && category !== 'all') {
      conditions.push('p.category_id = ?');
      params.push(Number(category));
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    let orderBy = 'p.created_at DESC';
    if (sort === 'price_asc') orderBy = 'p.price ASC';
    else if (sort === 'price_desc') orderBy = 'p.price DESC';
    else if (sort === 'name_asc') orderBy = 'p.name ASC';

    const pageSize = Math.min(Math.max(Number(limit) || 50, 1), 100);
    const offset = (Math.max(Number(page) || 1, 1) - 1) * pageSize;

    const sql = `
      SELECT p.id, p.category_id, c.name AS category_name, p.name, p.description,
             p.price, p.stock, p.image_url, p.created_at, p.updated_at
      FROM products p
      INNER JOIN categories c ON p.category_id = c.id
      ${whereClause}
      ORDER BY ${orderBy}
      LIMIT ? OFFSET ?
    `;

    // pool.query handles LIMIT/OFFSET integer binding reliably in mysql2
    const [products] = await pool.query(sql, [...params, pageSize, offset]);

    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total FROM products p ${whereClause}`,
      params
    );

    return res.json({
      products,
      total: countRows[0].total,
      page: Number(page) || 1,
      limit: pageSize,
    });
  } catch (err) {
    return next(err);
  }
};

exports.getProductById = async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT p.id, p.category_id, c.name AS category_name, p.name, p.description,
              p.price, p.stock, p.image_url, p.created_at, p.updated_at
       FROM products p
       INNER JOIN categories c ON p.category_id = c.id
       WHERE p.id = ?`,
      [req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Product not found.' });
    }
    return res.json({ product: rows[0] });
  } catch (err) {
    return next(err);
  }
};

exports.createProduct = async (req, res, next) => {
  try {
    const { category_id, name, description, price, stock, image_url } = req.body;

    if (!category_id || !name || !name.trim() || price === undefined || price === '') {
      return res.status(400).json({ message: 'Category, product name, and price are required.' });
    }

    const numericPrice = Number(price);
    const numericStock = stock !== undefined && stock !== '' ? Number(stock) : 0;
    if (Number.isNaN(numericPrice) || numericPrice < 0) {
      return res.status(400).json({ message: 'Price must be a valid non-negative number.' });
    }
    if (Number.isNaN(numericStock) || numericStock < 0) {
      return res.status(400).json({ message: 'Stock must be a valid non-negative integer.' });
    }

    let resolvedImageUrl = (image_url && image_url.trim()) || null;
    if (req.file) {
      const uploaded = await uploadBufferToCloudinary(req.file.buffer);
      resolvedImageUrl = uploaded.secure_url;
    }

    const [result] = await pool.execute(
      `INSERT INTO products (category_id, name, description, price, stock, image_url)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        Number(category_id),
        name.trim(),
        description ? description.trim() : null,
        numericPrice,
        Math.floor(numericStock),
        resolvedImageUrl,
      ]
    );

    const [rows] = await pool.execute(
      `SELECT p.*, c.name AS category_name
       FROM products p
       INNER JOIN categories c ON p.category_id = c.id
       WHERE p.id = ?`,
      [result.insertId]
    );

    return res.status(201).json({ product: rows[0] });
  } catch (err) {
    return next(err);
  }
};

exports.updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { category_id, name, description, price, stock, image_url } = req.body;

    const [existing] = await pool.execute('SELECT * FROM products WHERE id = ?', [id]);
    if (existing.length === 0) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    const current = existing[0];
    let resolvedImageUrl = image_url !== undefined
      ? (image_url ? image_url.trim() : null)
      : current.image_url;

    if (req.file) {
      const uploaded = await uploadBufferToCloudinary(req.file.buffer);
      resolvedImageUrl = uploaded.secure_url;
    }

    const updatedCategoryId = category_id !== undefined ? Number(category_id) : current.category_id;
    const updatedName = name !== undefined && name.trim() ? name.trim() : current.name;
    const updatedDescription = description !== undefined ? (description ? description.trim() : null) : current.description;
    const updatedPrice = price !== undefined && price !== '' ? Number(price) : Number(current.price);
    const updatedStock = stock !== undefined && stock !== '' ? Math.floor(Number(stock)) : current.stock;

    if (Number.isNaN(updatedPrice) || updatedPrice < 0) {
      return res.status(400).json({ message: 'Price must be a valid non-negative number.' });
    }
    if (Number.isNaN(updatedStock) || updatedStock < 0) {
      return res.status(400).json({ message: 'Stock must be a valid non-negative integer.' });
    }

    await pool.execute(
      `UPDATE products
       SET category_id = ?, name = ?, description = ?, price = ?, stock = ?, image_url = ?
       WHERE id = ?`,
      [updatedCategoryId, updatedName, updatedDescription, updatedPrice, updatedStock, resolvedImageUrl, id]
    );

    const [rows] = await pool.execute(
      `SELECT p.*, c.name AS category_name
       FROM products p
       INNER JOIN categories c ON p.category_id = c.id
       WHERE p.id = ?`,
      [id]
    );

    return res.json({ product: rows[0] });
  } catch (err) {
    return next(err);
  }
};

exports.deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const [ordered] = await pool.execute(
      'SELECT COUNT(*) AS count FROM order_items WHERE product_id = ?',
      [id]
    );
    if (ordered[0].count > 0) {
      return res.status(400).json({
        message: 'Cannot delete a product that appears in existing orders. Set stock to 0 instead.',
      });
    }

    const [result] = await pool.execute('DELETE FROM products WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    return res.json({ message: 'Product deleted successfully.' });
  } catch (err) {
    return next(err);
  }
};
