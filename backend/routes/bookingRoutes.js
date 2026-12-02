const express = require('express');
const router = express.Router();
const {
  createBooking,
  getMyBookings,
  getBookingById,
  cancelBooking,
  getAllBookings,
  updateBookingStatus
} = require('../controllers/bookingController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

router.post('/', protect, authorizeRoles('passenger', 'admin'), createBooking);
router.get('/my', protect, authorizeRoles('passenger', 'admin'), getMyBookings);
router.get('/', protect, authorizeRoles('admin'), getAllBookings);
router.get('/:id', protect, getBookingById);
router.put('/:id/cancel', protect, authorizeRoles('passenger', 'admin'), cancelBooking);
router.put('/:id/status', protect, authorizeRoles('admin'), updateBookingStatus);

module.exports = router;

