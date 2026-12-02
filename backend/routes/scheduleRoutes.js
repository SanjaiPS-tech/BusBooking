const express = require('express');
const router = express.Router();
const {
  searchSchedules,
  getScheduleById,
  getScheduleSeats,
  createSchedule,
  updateSchedule,
  deleteSchedule
} = require('../controllers/scheduleController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

router.get('/', searchSchedules);
router.get('/:id', getScheduleById);
router.get('/:id/seats', getScheduleSeats);
router.post('/', protect, authorizeRoles('admin'), createSchedule);
router.put('/:id', protect, authorizeRoles('admin'), updateSchedule);
router.delete('/:id', protect, authorizeRoles('admin'), deleteSchedule);

module.exports = router;

