const mongoose = require('mongoose');

module.exports = (req, res, next) => {
  req.body = req.body || {};
  const { destinationCity, weightKg, serviceType, originHubId } = req.body;
  const numericWeight = Number(weightKg);
  const errors = [];

  if (typeof destinationCity !== 'string' || !destinationCity.trim()) {
    errors.push('destinationCity must be a non-empty string');
  }
  if (weightKg === '' || weightKg === undefined || !Number.isFinite(numericWeight)) {
    errors.push('weightKg must be numeric');
  } else if (numericWeight < 0.1 || numericWeight > 30) {
    errors.push('weightKg must be between 0.1 and 30');
  }
  if (!['standard', 'express'].includes(serviceType)) {
    errors.push('serviceType must be standard or express');
  }
  if (!mongoose.Types.ObjectId.isValid(originHubId)) {
    errors.push('originHubId must be a valid hub id');
  }

  if (errors.length) {
    return res.status(400).json({
      success: false,
      message: 'Parcel validation failed',
      errors
    });
  }
  req.body.weightKg = numericWeight;
  return next();
};
