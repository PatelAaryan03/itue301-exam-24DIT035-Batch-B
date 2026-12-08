require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Customer = require('../models/Customer');

async function createAgent() {
  const [name, email, password] = process.argv.slice(2);
  if (!name || !email || !password || password.length < 8) {
    throw new Error('Usage: npm run create:agent -- "Agent name" agent@example.com "password8+"');
  }

  try {
    await connectDB();
    const normalizedEmail = email.toLowerCase();
    const hash = await bcrypt.hash(password, 12);
    await Customer.updateOne(
      { email: normalizedEmail },
      {
        $set: { name, password: hash, role: 'agent' },
        $setOnInsert: { email: normalizedEmail }
      },
      { upsert: true, runValidators: true }
    );
    console.log(`Agent account ready for ${normalizedEmail}`);
  } finally {
    await mongoose.disconnect();
  }
}

createAgent().catch((error) => {
  console.error('Agent creation failed:', error.message);
  process.exitCode = 1;
});
