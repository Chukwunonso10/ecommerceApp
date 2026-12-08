const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.use(protect);

router.post('/', orderController.placeOrder);
router.get('/my', orderController.getMyOrders);
router.get('/summary/stats', authorize('admin'), orderController.getOrderSummary);
router.get('/', authorize('admin'), orderController.getAllOrders);
router.get('/:id', orderController.getOrderById);
router.patch('/:id/status', authorize('admin'), orderController.updateOrderStatus);

module.exports = router;
