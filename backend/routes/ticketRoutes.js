const express = require('express');
const router = express.Router();
const {
  getMyTickets,
  getTicketById,
  getTicketByBooking,
  getAllTickets,
  updateTicketStatus
} = require('../controllers/ticketController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

router.get('/my', protect, authorizeRoles('passenger', 'admin'), getMyTickets);
router.get('/', protect, authorizeRoles('admin'), getAllTickets);
router.get('/booking/:bookingId', protect, getTicketByBooking);
router.get('/:id', protect, getTicketById);
router.put('/:id/status', protect, authorizeRoles('admin', 'driver'), updateTicketStatus);

module.exports = router;

