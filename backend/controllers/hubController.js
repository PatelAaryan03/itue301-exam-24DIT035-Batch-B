const mongoose = require('mongoose');
const Hub = require('../models/Hub');
const cache = require('../utils/hubCache');

async function listHubs(req, res) {
  const cachedHubs = cache.get('hubs:all');
  if (cachedHubs) {
    res.set('X-Cache', 'HIT');
    return res.json({
      success: true,
      message: 'Hubs retrieved from cache',
      data: { hubs: cachedHubs }
    });
  }

  const hubs = await Hub.find().sort({ name: 1 }).lean();
  cache.set('hubs:all', hubs);
  res.set('X-Cache', 'MISS');
  return res.json({ success: true, message: 'Hubs retrieved', data: { hubs } });
}

async function toggleHub(req, res) {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    return res.status(400).json({ success: false, message: 'The supplied identifier is invalid' });
  }
  const hub = await Hub.findById(req.params.id);
  if (!hub) {
    return res.status(404).json({ success: false, message: 'Hub not found' });
  }

  hub.isOperational = !hub.isOperational;
  await hub.save();
  cache.del('hubs:all');
  return res.json({
    success: true,
    message: 'Hub operational status updated',
    data: { hub }
  });
}

module.exports = { listHubs, toggleHub };
