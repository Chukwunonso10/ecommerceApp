const pool = require('../config/db');

const VALID_STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];

exports.placeOrder = async (req, res, next) => {
  const connection = await pool.getConnection();
  try {
    const { shipping_address } = req.body;
    if (!shipping_address || !shipping_address.trim()) {
      connection.release();
      return res.status(400).json({ message: 'Shipping address is required.' });
    }

    await connection.beginTransaction();

    const [cartItems] = await connection.execute(
      `SELECT ci.product_id, ci.quantity, p.name, p.price, p.stock
       FROM cart_items ci
       INNER JOIN products p ON ci.product_id = p.id
       WHERE ci.user_id = ?
       FOR UPDATE`,
      [req.user.id]
    );

    if (cartItems.length === 0) {
      await connection.rollback();
      connection.release();
      return res.status(400).json({ message: 'Your cart is empty.' });
    }

    let totalAmount = 0;
    for (const item of cartItems) {
      if (item.quantity > item.stock) {
        await connection.rollback();
        connection.release();
        return res.status(400).json({
          message: `Insufficient stock for "${item.name}". Available: ${item.stock}.`,
        });
      }
      totalAmount += Number(item.price) * item.quantity;
    }

    const [orderResult] = await connection.execute(
      'INSERT INTO orders (user_id, total_amount, status, shipping_address) VALUES (?, ?, ?, ?)',
      [req.user.id, Number(totalAmount.toFixed(2)), 'pending', shipping_address.trim()]
    );
    const orderId = orderResult.insertId;

    for (const item of cartItems) {
      await connection.execute(
        'INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)',
        [orderId, item.product_id, item.quantity, item.price]
      );
      await connection.execute(
        'UPDATE products SET stock = stock - ? WHERE id = ?',
        [item.quantity, item.product_id]
      );
    }

    await connection.execute('DELETE FROM cart_items WHERE user_id = ?', [req.user.id]);
    await connection.commit();
    connection.release();

    const [orders] = await pool.execute('SELECT * FROM orders WHERE id = ?', [orderId]);
    return res.status(201).json({ order: orders[0] });
  } catch (err) {
    await connection.rollback();
    connection.release();
    return next(err);
  }
};

exports.getMyOrders = async (req, res, next) => {
  try {
    const [orders] = await pool.execute(
      `SELECT o.id, o.total_amount, o.status, o.shipping_address, o.created_at, o.updated_at,
              COUNT(oi.id) AS item_count
       FROM orders o
       LEFT JOIN order_items oi ON o.id = oi.order_id
       WHERE o.user_id = ?
       GROUP BY o.id
       ORDER BY o.created_at DESC`,
      [req.user.id]
    );

    if (orders.length > 0) {
      const orderIds = orders.map((o) => o.id);
      const [items] = await pool.query(
        `SELECT oi.order_id, oi.product_id, oi.quantity, oi.unit_price, p.name, p.image_url
         FROM order_items oi
         INNER JOIN products p ON oi.product_id = p.id
         WHERE oi.order_id IN (?)`,
        [orderIds]
      );

      const itemsByOrder = {};
      for (const item of items) {
        if (!itemsByOrder[item.order_id]) itemsByOrder[item.order_id] = [];
        itemsByOrder[item.order_id].push(item);
      }
      for (const order of orders) {
        order.items = itemsByOrder[order.id] || [];
      }
    }

    return res.json({ orders });
  } catch (err) {
    return next(err);
  }
};

exports.getAllOrders = async (_req, res, next) => {
  try {
    const [orders] = await pool.execute(
      `SELECT o.id, o.user_id, u.name AS customer_name, u.email AS customer_email,
              o.total_amount, o.status, o.shipping_address, o.created_at, o.updated_at,
              COUNT(oi.id) AS item_count
       FROM orders o
       INNER JOIN users u ON o.user_id = u.id
       LEFT JOIN order_items oi ON o.id = oi.order_id
       GROUP BY o.id
       ORDER BY o.created_at DESC`
    );
    return res.json({ orders });
  } catch (err) {
    return next(err);
  }
};

exports.getOrderById = async (req, res, next) => {
  try {
    const [orders] = await pool.execute(
      `SELECT o.*, u.name AS customer_name, u.email AS customer_email
       FROM orders o
       INNER JOIN users u ON o.user_id = u.id
       WHERE o.id = ?`,
      [req.params.id]
    );

    if (orders.length === 0) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    const order = orders[0];
    if (req.user.role !== 'admin' && order.user_id !== req.user.id) {
      return res.status(403).json({ message: 'You are not authorized to view this order.' });
    }

    const [items] = await pool.execute(
      `SELECT oi.id, oi.product_id, oi.quantity, oi.unit_price, p.name, p.image_url
       FROM order_items oi
       INNER JOIN products p ON oi.product_id = p.id
       WHERE oi.order_id = ?`,
      [order.id]
    );

    return res.json({ order: { ...order, items } });
  } catch (err) {
    return next(err);
  }
};

exports.updateOrderStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({
        message: `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}`,
      });
    }

    const [result] = await pool.execute(
      'UPDATE orders SET status = ? WHERE id = ?',
      [status, req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    const [rows] = await pool.execute('SELECT * FROM orders WHERE id = ?', [req.params.id]);
    return res.json({ order: rows[0] });
  } catch (err) {
    return next(err);
  }
};

exports.getOrderSummary = async (_req, res, next) => {
  try {
    const [totals] = await pool.execute(
      `SELECT
         COUNT(*) AS total_orders,
         COALESCE(SUM(CASE WHEN status != 'cancelled' THEN total_amount ELSE 0 END), 0) AS total_revenue,
         COALESCE(AVG(CASE WHEN status != 'cancelled' THEN total_amount ELSE NULL END), 0) AS average_order_value,
         COALESCE(MIN(total_amount), 0) AS min_order,
         COALESCE(MAX(total_amount), 0) AS max_order
       FROM orders`
    );

    const [byStatus] = await pool.execute(
      'SELECT status, COUNT(*) AS count FROM orders GROUP BY status'
    );

    const [productStats] = await pool.execute(
      `SELECT COUNT(*) AS total_products,
              SUM(CASE WHEN stock <= 5 THEN 1 ELSE 0 END) AS low_stock_count
       FROM products`
    );

    return res.json({
      summary: {
        ...totals[0],
        ...productStats[0],
        orders_by_status: byStatus,
      },
    });
  } catch (err) {
    return next(err);
  }
};
