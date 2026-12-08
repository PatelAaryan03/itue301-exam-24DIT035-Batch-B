const express = require('express');
const asyncHandler = require('../middleware/asyncHandler');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateParcel = require('../middleware/validateParcel');
const {
  bookParcel,
  listMyParcels,
  listAllParcels,
  cancelParcel,
  updateParcelStatus
} = require('../controllers/parcelController');

const router = express.Router();
router.post('/', authGuard, authorize('customer'), validateParcel, asyncHandler(bookParcel));
router.get('/my', authGuard, authorize('customer'), asyncHandler(listMyParcels));
router.get('/', authGuard, authorize('agent'), asyncHandler(listAllParcels));
router.patch('/:id/cancel', authGuard, authorize('customer'), asyncHandler(cancelParcel));
router.patch('/:id/status', authGuard, authorize('agent'), asyncHandler(updateParcelStatus));

module.exports = router;
