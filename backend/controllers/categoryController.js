const pool = require('../config/db');

exports.getCategories = async (_req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT c.id, c.name, c.description, c.created_at,
              COUNT(p.id) AS product_count
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id
       GROUP BY c.id
       ORDER BY c.name ASC`
    );
    return res.json({ categories: rows });
  } catch (err) {
    return next(err);
  }
};

exports.createCategory = async (req, res, next) => {
  try {
    const { name, description } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Category name is required.' });
    }

    const [existing] = await pool.execute('SELECT id FROM categories WHERE name = ?', [name.trim()]);
    if (existing.length > 0) {
      return res.status(409).json({ message: 'Category already exists.' });
    }

    const [result] = await pool.execute(
      'INSERT INTO categories (name, description) VALUES (?, ?)',
      [name.trim(), description ? description.trim() : null]
    );

    const [rows] = await pool.execute('SELECT * FROM categories WHERE id = ?', [result.insertId]);
    return res.status(201).json({ category: rows[0] });
  } catch (err) {
    return next(err);
  }
};

exports.updateCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, description } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Category name is required.' });
    }

    const [result] = await pool.execute(
      'UPDATE categories SET name = ?, description = ? WHERE id = ?',
      [name.trim(), description ? description.trim() : null, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Category not found.' });
    }

    const [rows] = await pool.execute('SELECT * FROM categories WHERE id = ?', [id]);
    return res.json({ category: rows[0] });
  } catch (err) {
    return next(err);
  }
};

exports.deleteCategory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const [products] = await pool.execute('SELECT COUNT(*) AS count FROM products WHERE category_id = ?', [id]);
    if (products[0].count > 0) {
      return res.status(400).json({ message: 'Cannot delete a category that has products.' });
    }

    const [result] = await pool.execute('DELETE FROM categories WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Category not found.' });
    }

    return res.json({ message: 'Category deleted successfully.' });
  } catch (err) {
    return next(err);
  }
};
