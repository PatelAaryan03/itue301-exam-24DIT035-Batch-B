require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Customer = require('../models/Customer');

async function createAdmin() {
  const [name, email, password] = process.argv.slice(2);
  if (!name || !email || !password || password.length < 8) {
    throw new Error('Usage: npm run create:admin -- "Admin name" admin@example.com "password8+"');
  }

  try {
    await connectDB();
    const normalizedEmail = email.toLowerCase();
    const hash = await bcrypt.hash(password, 12);
    await Customer.updateOne(
      { email: normalizedEmail },
      {
        $set: { name, password: hash, role: 'admin' },
        $setOnInsert: { email: normalizedEmail }
      },
      { upsert: true, runValidators: true }
    );
    console.log(`Admin account ready for ${normalizedEmail}`);
  } finally {
    await mongoose.disconnect();
  }
}

createAdmin().catch((error) => {
  console.error('Admin creation failed:', error.message);
  process.exitCode = 1;
});
