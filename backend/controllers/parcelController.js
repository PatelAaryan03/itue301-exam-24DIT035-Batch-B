const mongoose = require('mongoose');
const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
const parcelEvents = require('../events/parcelEvents');
const calculateCharge = require('../utils/calculateCharge');
const generateTrackingId = require('../utils/generateTrackingId');

const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

async function bookParcel(req, res) {
  const hub = await Hub.findById(req.body.originHubId);
  if (!hub) {
    return res.status(400).json({ success: false, message: 'Origin hub does not exist' });
  }
  if (!hub.isOperational) {
    return res.status(400).json({ success: false, message: 'Origin hub is not operational' });
  }

  const customer = await Customer.findById(req.user.id).select('email');
  if (!customer) {
    return res.status(401).json({ success: false, message: 'Customer account no longer exists' });
  }

  let trackingId;
  let attempts = 0;
  do {
    trackingId = generateTrackingId();
    attempts += 1;
    if (attempts > 5) {
      throw new Error('Unable to generate a unique tracking ID');
    }
  } while (await Parcel.exists({ trackingId }));

  const parcel = await Parcel.create({
    trackingId,
    customerId: req.user.id,
    originHubId: hub.id,
    destinationCity: req.body.destinationCity.trim(),
    weightKg: req.body.weightKg,
    serviceType: req.body.serviceType,
    charge: calculateCharge(req.body.weightKg, req.body.serviceType)
  });

  parcelEvents.emit('parcel-booked', {
    trackingId: parcel.trackingId,
    destinationCity: parcel.destinationCity,
    email: customer.email
  });
  return res.status(201).json({
    success: true,
    message: 'Parcel booked successfully',
    data: { parcel }
  });
}

async function listMyParcels(req, res) {
  const parcels = await Parcel.find({ customerId: req.user.id })
    .populate('originHubId', 'name city')
    .sort({ createdAt: -1 });
  return res.json({ success: true, message: 'Parcels retrieved', data: { parcels } });
}

async function listAllParcels(req, res) {
  const parcels = await Parcel.find()
    .populate('originHubId', 'name city')
    .sort({ createdAt: -1 });
  return res.json({ success: true, message: 'Parcels retrieved', data: { parcels } });
}

async function cancelParcel(req, res) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ success: false, message: 'The supplied identifier is invalid' });
  }
  const parcel = await Parcel.findById(req.params.id);
  if (!parcel) {
    return res.status(404).json({ success: false, message: 'Parcel not found' });
  }
  if (parcel.customerId.toString() !== req.user.id) {
    return res.status(403).json({ success: false, message: 'You do not own this parcel' });
  }
  if (parcel.status !== 'booked') {
    return res.status(400).json({ success: false, message: 'Only booked parcels can be cancelled' });
  }

  parcel.status = 'cancelled';
  await parcel.save();
  return res.json({ success: true, message: 'Parcel cancelled', data: { parcel } });
}

async function updateParcelStatus(req, res) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ success: false, message: 'The supplied identifier is invalid' });
  }
  const { status } = req.body || {};
  if (!FLOW.includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid parcel status' });
  }

  const parcel = await Parcel.findById(req.params.id);
  if (!parcel) {
    return res.status(404).json({ success: false, message: 'Parcel not found' });
  }
  const currentIndex = FLOW.indexOf(parcel.status);
  if (currentIndex < 0 || FLOW[currentIndex + 1] !== status) {
    return res.status(400).json({
      success: false,
      message: 'Parcel status must advance to the next delivery stage'
    });
  }

  parcel.status = status;
  await parcel.save();
  return res.json({ success: true, message: 'Parcel status updated', data: { parcel } });
}

module.exports = {
  bookParcel,
  listMyParcels,
  listAllParcels,
  cancelParcel,
  updateParcelStatus
};
