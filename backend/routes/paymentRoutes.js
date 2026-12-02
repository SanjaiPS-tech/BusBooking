const express = require('express');
const router = express.Router();
const {
  processSandboxPayment,
  getMyPayments,
  getAllPayments,
  refundPayment
} = require('../controllers/paymentController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

router.post('/sandbox', protect, authorizeRoles('passenger', 'admin'), processSandboxPayment);
router.get('/my', protect, authorizeRoles('passenger', 'admin'), getMyPayments);
router.get('/', protect, authorizeRoles('admin'), getAllPayments);
router.put('/:id/refund', protect, authorizeRoles('admin'), refundPayment);

module.exports = router;

