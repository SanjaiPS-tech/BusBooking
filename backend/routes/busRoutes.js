const express = require('express');
const router = express.Router();
const {
  getAllBuses,
  getBusById,
  createBus,
  updateBus,
  deleteBus
} = require('../controllers/busController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

router.get('/', getAllBuses);
router.get('/:id', getBusById);
router.post('/', protect, authorizeRoles('admin'), createBus);
router.put('/:id', protect, authorizeRoles('admin'), updateBus);
router.delete('/:id', protect, authorizeRoles('admin'), deleteBus);

module.exports = router;

