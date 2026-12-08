const crypto = require('crypto');

module.exports = () =>
  `SP${Date.now()}${crypto.randomInt(1000, 10000)}`;
