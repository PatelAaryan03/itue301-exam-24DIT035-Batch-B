const express = require('express');
const asyncHandler = require('../middleware/asyncHandler');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const { listHubs, toggleHub } = require('../controllers/hubController');

const router = express.Router();
router.get('/', asyncHandler(listHubs));
router.patch('/:id', authGuard, authorize('agent'), asyncHandler(toggleHub));

module.exports = router;
