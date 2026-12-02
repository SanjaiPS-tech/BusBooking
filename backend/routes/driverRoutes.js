const express = require('express');
const router = express.Router();
const { getDriverBuses, updateDriverBusDetails } = require('../controllers/busController');
const {
  getDriverSchedules,
  updateDriverTripStatus,
  getSchedulePassengers
} = require('../controllers/scheduleController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

router.use(protect, authorizeRoles('driver'));

router.get('/buses', getDriverBuses);
router.put('/buses/:id', updateDriverBusDetails);
router.get('/schedules', getDriverSchedules);
router.put('/schedules/:id/status', updateDriverTripStatus);
router.get('/schedules/:id/passengers', getSchedulePassengers);

module.exports = router;

