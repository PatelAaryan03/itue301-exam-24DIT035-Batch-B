require('dotenv').config();
const connectDB = require('../config/db');
const Hub = require('../models/Hub');
const mongoose = require('mongoose');

const hubs = [
  { name: 'Central Hub', city: 'Ahmedabad', pincode: '380001', isOperational: true },
  { name: 'South Hub', city: 'Surat', pincode: '395003', isOperational: true },
  { name: 'West Hub', city: 'Mumbai', pincode: '400001', isOperational: false }
];

async function seed() {
  try {
    await connectDB();
    for (const hub of hubs) {
      await Hub.updateOne({ name: hub.name, city: hub.city }, { $set: hub }, { upsert: true });
    }
    console.log('Hub seed completed');
  } finally {
    await mongoose.disconnect();
  }
}

seed().catch((error) => {
  console.error('Hub seed failed:', error.message);
  process.exitCode = 1;
});
