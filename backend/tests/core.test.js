const test = require('node:test');
const assert = require('node:assert/strict');
const calculateCharge = require('../utils/calculateCharge');
const generateTrackingId = require('../utils/generateTrackingId');
const validateParcel = require('../middleware/validateParcel');
const errorHandler = require('../middleware/errorHandler');
const requestLogger = require('../middleware/requestLogger');
const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');

test('calculates standard and express charges with nearest-rupee rounding', () => {
  assert.equal(calculateCharge(2, 'standard'), 90);
  assert.equal(calculateCharge(2, 'express'), 135);
  assert.equal(calculateCharge(1.15, 'express'), 110);
});

test('generates tracking IDs with the SwiftParcel prefix, timestamp, and random digits', () => {
  assert.match(generateTrackingId(), /^SP\d{13}\d{4}$/);
});

test('models target the exact Set A collection names', () => {
  assert.equal(Customer.collection.collectionName, 'Customer');
  assert.equal(Hub.collection.collectionName, 'Hub');
  assert.equal(Parcel.collection.collectionName, 'Parcel');
});

function validate(body) {
  const req = { body: { ...body } };
  const result = { status: null, payload: null, continued: false };
  const res = {
    status(code) {
      result.status = code;
      return this;
    },
    json(payload) {
      result.payload = payload;
      return this;
    }
  };
  validateParcel(req, res, () => { result.continued = true; });
  return { req, result };
}

test('validates parcel fields before continuing and normalizes numeric weight', () => {
  const { req, result } = validate({
    destinationCity: 'Surat',
    weightKg: '2.5',
    serviceType: 'standard',
    originHubId: '507f1f77bcf86cd799439011'
  });

  assert.equal(result.continued, true);
  assert.equal(req.body.weightKg, 2.5);
});

test('rejects invalid parcel fields with a structured 400 response', () => {
  const { result } = validate({
    destinationCity: ' ',
    weightKg: 31,
    serviceType: 'overnight',
    originHubId: 'invalid'
  });

  assert.equal(result.continued, false);
  assert.equal(result.status, 400);
  assert.equal(result.payload.success, false);
  assert.equal(result.payload.errors.length, 4);
});

test('rejects a missing parcel body with a structured 400 response', () => {
  const { result } = validate(undefined);

  assert.equal(result.continued, false);
  assert.equal(result.status, 400);
  assert.equal(result.payload.success, false);
});

test('returns Mongoose validation messages in a structured 400 response', () => {
  const result = { status: null, payload: null };
  const res = {
    headersSent: false,
    status(code) {
      result.status = code;
      return this;
    },
    json(payload) {
      result.payload = payload;
      return this;
    }
  };

  errorHandler(
    {
      name: 'ValidationError',
      errors: {
        weightKg: { message: 'Weight is below the minimum' },
        pincode: { message: 'Pincode must have six digits' }
      }
    },
    {},
    res,
    assert.fail
  );

  assert.equal(result.status, 400);
  assert.deepEqual(result.payload.errors, [
    'Weight is below the minimum',
    'Pincode must have six digits'
  ]);
});

test('request logger records the full original URL and final response status', () => {
  const listeners = {};
  const result = { line: '' };
  const previousLog = console.log;
  console.log = (line) => { result.line = line; };

  try {
    requestLogger(
      { method: 'GET', path: '/hubs', originalUrl: '/api/v1/hubs?active=true' },
      {
        statusCode: 200,
        on(event, listener) { listeners[event] = listener; }
      },
      () => {}
    );
    listeners.finish();
  } finally {
    console.log = previousLog;
  }

  assert.match(result.line, /^\[GET\] \/api\/v1\/hubs 200 \d+\.\d{2}ms$/);
});
