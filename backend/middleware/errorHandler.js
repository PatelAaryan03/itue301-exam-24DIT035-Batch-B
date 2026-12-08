module.exports = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      message: 'The submitted data is invalid',
      errors: Object.values(err.errors || {}).map((validationError) => validationError.message)
    });
  }
  if (err.code === 11000) {
    return res.status(409).json({
      success: false,
      message: 'A record with that value already exists'
    });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: 'The supplied identifier is invalid'
    });
  }

  console.error(err);
  return res.status(500).json({
    success: false,
    message: 'An unexpected server error occurred'
  });
};
