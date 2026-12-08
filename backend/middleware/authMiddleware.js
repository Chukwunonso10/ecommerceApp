const jwt = require('jsonwebtoken');
const pool = require('../config/db');

/**
 * Verifies the Bearer JWT, looks up the user in MySQL, and attaches req.user.
 */
async function protect(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized: token not found.',
      });
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized: token not found.',
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const [rows] = await pool.execute(
      `SELECT u.id, u.name, u.email, r.name AS role
       FROM users u
       INNER JOIN roles r ON u.role_id = r.id
       WHERE u.id = ?`,
      [decoded.id]
    );

    if (rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Account not found or no longer active.',
      });
    }

    req.user = rows[0];
    return next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized: invalid or expired token.',
      });
    }
    return next(err);
  }
}

/**
 * Restricts route access to users matching one of the allowed roles.
 */
function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: requires role ${roles.join(' or ')}.`,
      });
    }
    return next();
  };
}

module.exports = { protect, authorize };




// const jwt = require('jsonwebtoken');

// /**
//  * Verifies the Bearer JWT from the Authorization header and attaches req.user.
//  */
// function authenticateToken(req, res, next) {
//   const authHeader = req.headers.authorization;
//   const token = authHeader && authHeader.startsWith('Bearer ')
//     ? authHeader.slice(7)
//     : null;

//   if (!token) {
//     return res.status(401).json({ message: 'Authentication required. Please log in.' });
//   }

//   try {
//     const decoded = jwt.verify(token, process.env.JWT_SECRET);
//     req.user = decoded; // { id, email, name, role }
//     return next();
//   } catch (err) {
//     return res.status(401).json({ message: 'Invalid or expired token.' });
//   }
// }

// /**
//  * Authorizes only users with the 'admin' role.
//  */
// function requireAdmin(req, res, next) {
//   if (!req.user || req.user.role !== 'admin') {
//     return res.status(403).json({ message: 'Admin access required.' });
//   }
//   return next();
// }

// module.exports = { authenticateToken, requireAdmin };
