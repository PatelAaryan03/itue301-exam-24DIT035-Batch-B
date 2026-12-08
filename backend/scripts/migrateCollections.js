require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');

const COLLECTIONS = [
  ['customers', 'Customer'],
  ['hubs', 'Hub'],
  ['parcels', 'Parcel']
];

async function migrateCollections() {
  try {
    await connectDB();
    const database = mongoose.connection.db;
    const existing = new Set(
      (await database.listCollections({}, { nameOnly: true }).toArray())
        .map((collection) => collection.name)
    );

    for (const [source, target] of COLLECTIONS) {
      if (existing.has(source) && existing.has(target)) {
        throw new Error(`Both ${source} and ${target} exist; resolve the duplicate collections before migrating`);
      }
      if (existing.has(source)) {
        await database.collection(source).rename(target);
        existing.delete(source);
        existing.add(target);
        console.log(`Renamed collection ${source} to ${target}`);
      }
    }

    console.log('Collection migration complete');
  } finally {
    await mongoose.disconnect();
  }
}

migrateCollections().catch((error) => {
  console.error('Collection migration failed:', error.message);
  process.exitCode = 1;
});
