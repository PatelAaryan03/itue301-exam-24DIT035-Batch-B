const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Customer = require('../models/Customer');

async function register(req, res) {
  const { name, email, password, phone } = req.body || {};
  if (
    typeof name !== 'string' ||
    !name.trim() ||
    typeof email !== 'string' ||
    !email.trim() ||
    typeof password !== 'string' ||
    password.length < 8
  ) {
    return res.status(400).json({
      success: false,
      message: 'Name, valid email, and password (at least 8 characters) are required'
    });
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (await Customer.exists({ email: normalizedEmail })) {
    return res.status(409).json({ success: false, message: 'Email is already registered' });
  }

  const customer = await Customer.create({
    name: name.trim(),
    email: normalizedEmail,
    password: await bcrypt.hash(password, 12),
    phone,
    role: 'customer'
  });

  return res.status(201).json({
    success: true,
    message: 'Customer registered successfully',
    data: {
      customer: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone,
        role: customer.role
      }
    }
  });
}

async function login(req, res) {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ success: false, message: 'Email and password are required' });
  }

  const customer = await Customer.findOne({ email: email.trim().toLowerCase() }).select('+password');
  if (!customer || !(await bcrypt.compare(password, customer.password))) {
    return res.status(401).json({ success: false, message: 'Email or password is incorrect' });
  }

  const token = jwt.sign(
    { id: customer.id, role: customer.role },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );
  return res.json({
    success: true,
    message: 'Login successful',
    data: {
      token,
      customer: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        role: customer.role
      }
    }
  });
}

module.exports = { register, login };
