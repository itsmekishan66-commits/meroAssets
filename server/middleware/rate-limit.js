const rateLimit = require('express-rate-limit');
const { isIP } = require('net');
const { onRender } = require('../config/env');

// Render's public ingress sets CF-Connecting-IP. Direct connections use the socket.
const renderClientIp = (req) => {
  const clientIp = req.get('CF-Connecting-IP');
  return isIP(clientIp) ? clientIp : req.socket.remoteAddress;
};

// Rate limiting for OTP request/verify endpoints.
const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  ...(onRender && process.env.RENDER_SERVICE_TYPE === 'web' && { keyGenerator: renderClientIp }),
  message: { error: 'Too many OTP attempts. Try again later.' },
});

module.exports = { otpLimiter };
