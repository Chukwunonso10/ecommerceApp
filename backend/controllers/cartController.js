const pool = require('../config/db');

async function fetchUserCart(userId) {
  const [items] = await pool.execute(
    `SELECT ci.id, ci.product_id, ci.quantity,
            p.name, p.price, p.stock, p.image_url,
            (ci.quantity * p.price) AS subtotal
     FROM cart_items ci
     INNER JOIN products p ON ci.product_id = p.id
     WHERE ci.user_id = ?
     ORDER BY ci.created_at DESC`,
    [userId]
  );

  const total = items.reduce((sum, item) => sum + Number(item.subtotal), 0);
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return { items, total: Number(total.toFixed(2)), itemCount };
}

exports.getCart = async (req, res, next) => {
  try {
    const cart = await fetchUserCart(req.user.id);
    return res.json(cart);
  } catch (err) {
    return next(err);
  }
};

exports.addToCart = async (req, res, next) => {
  try {
    const { product_id, quantity = 1 } = req.body;
    const qty = Math.floor(Number(quantity));

    if (!product_id || Number.isNaN(qty) || qty < 1) {
      return res.status(400).json({ message: 'Valid product_id and quantity >= 1 are required.' });
    }

    const [products] = await pool.execute('SELECT id, stock FROM products WHERE id = ?', [product_id]);
    if (products.length === 0) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    const [existing] = await pool.execute(
      'SELECT id, quantity FROM cart_items WHERE user_id = ? AND product_id = ?',
      [req.user.id, product_id]
    );

    const nextQuantity = existing.length > 0 ? existing[0].quantity + qty : qty;
    if (nextQuantity > products[0].stock) {
      return res.status(400).json({ message: `Only ${products[0].stock} units available in stock.` });
    }

    if (existing.length > 0) {
      await pool.execute('UPDATE cart_items SET quantity = ? WHERE id = ?', [nextQuantity, existing[0].id]);
    } else {
      await pool.execute(
        'INSERT INTO cart_items (user_id, product_id, quantity) VALUES (?, ?, ?)',
        [req.user.id, product_id, qty]
      );
    }

    const cart = await fetchUserCart(req.user.id);
    return res.status(201).json(cart);
  } catch (err) {
    return next(err);
  }
};

exports.updateCartItem = async (req, res, next) => {
  try {
    const { itemId } = req.params;
    const qty = Math.floor(Number(req.body.quantity));

    if (Number.isNaN(qty) || qty < 1) {
      return res.status(400).json({ message: 'Quantity must be at least 1.' });
    }

    const [rows] = await pool.execute(
      `SELECT ci.id, p.stock
       FROM cart_items ci
       INNER JOIN products p ON ci.product_id = p.id
       WHERE ci.id = ? AND ci.user_id = ?`,
      [itemId, req.user.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Cart item not found.' });
    }
    if (qty > rows[0].stock) {
      return res.status(400).json({ message: `Only ${rows[0].stock} units available in stock.` });
    }

    await pool.execute('UPDATE cart_items SET quantity = ? WHERE id = ?', [qty, itemId]);
    const cart = await fetchUserCart(req.user.id);
    return res.json(cart);
  } catch (err) {
    return next(err);
  }
};

exports.removeCartItem = async (req, res, next) => {
  try {
    const { itemId } = req.params;
    const [result] = await pool.execute(
      'DELETE FROM cart_items WHERE id = ? AND user_id = ?',
      [itemId, req.user.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Cart item not found.' });
    }

    const cart = await fetchUserCart(req.user.id);
    return res.json(cart);
  } catch (err) {
    return next(err);
  }
};

exports.clearCart = async (req, res, next) => {
  try {
    await pool.execute('DELETE FROM cart_items WHERE user_id = ?', [req.user.id]);
    return res.json({ items: [], total: 0, itemCount: 0 });
  } catch (err) {
    return next(err);
  }
};
