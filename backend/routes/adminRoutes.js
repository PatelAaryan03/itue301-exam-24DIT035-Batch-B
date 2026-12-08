const express = require('express');
const asyncHandler = require('../middleware/asyncHandler');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const { listHubs, toggleHub } = require('../controllers/hubController');
const {
  listAllParcels,
  updateParcelStatus
} = require('../controllers/parcelController');

const router = express.Router();
router.use(authGuard, authorize('admin'));
router.get('/hubs', asyncHandler(listHubs));
router.patch('/hubs/:id', asyncHandler(toggleHub));
router.get('/parcels', asyncHandler(listAllParcels));
router.patch('/parcels/:id/status', asyncHandler(updateParcelStatus));

module.exports = router;
