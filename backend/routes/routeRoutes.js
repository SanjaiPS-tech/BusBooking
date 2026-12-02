const express = require('express');
const router = express.Router();
const {
  getAllRoutes,
  getCities,
  createRoute,
  updateRoute,
  deleteRoute
} = require('../controllers/routeController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

router.get('/', getAllRoutes);
router.get('/cities', getCities);
router.post('/', protect, authorizeRoles('admin'), createRoute);
router.put('/:id', protect, authorizeRoles('admin'), updateRoute);
router.delete('/:id', protect, authorizeRoles('admin'), deleteRoute);

module.exports = router;

