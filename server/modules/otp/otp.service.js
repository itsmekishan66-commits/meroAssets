const crypto = require('crypto');
const config = require('../../config/env');
const { AppError } = require('../../shared/errors');

const generateEmailCode = () => crypto.randomInt(100000, 999999).toString();

// This is the code for Nodemailer (commented out because Render free tier blocks port 587).
/*
const nodemailer = require('nodemailer');
let transporter = null;
const getTransporter = () => {
  if (transporter) return transporter;
  const { smtp } = config;
  if (smtp.host) {
    transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.secure,
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
      auth: {
        user: smtp.user,
        pass: smtp.pass,
      },
    });
  }
  return transporter;
};
*/

// This is the code for Resend.
const sendWithResend = async (message) => {
  if (!config.resend.apiKey) throw new Error('RESEND_API_KEY is missing');
  if (!config.resend.from) throw new Error('RESEND_FROM is missing');
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.resend.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ ...message, from: config.resend.from }),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(`Resend returned HTTP ${response.status}${detail ? `: ${detail.slice(0, 300)}` : ''}`);
  }
  const result = await response.json();
  if (!result.id) throw new Error('Resend did not return a message ID');
};

const sendEmailCode = async (email, code) => {
  const message = {
    to: [email],
    subject: 'Your MeroAssets verification code',
    text: `Your MeroAssets verification code is: ${code}\n\nThis code expires in 5 minutes.`,
    html: `<p>Your MeroAssets verification code is:</p><h2 style="letter-spacing:4px;font-family:monospace">${code}</h2><p>This code expires in 5 minutes.</p>`,
  };

  try {
    // This is the code for Nodemailer (commented out).
    /*
    const transport = getTransporter();
    if (transport) {
      await transport.sendMail({ ...message, from: config.smtp.from });
      return;
    }
    */
    // This is the code for Resend.
    await sendWithResend(message);
  } catch (err) {
    console.error('Verification email delivery failed (Resend):', err.message);
    throw new AppError('Email delivery is unavailable. Request a new code from the sign-in page in a moment.', 503);
  }
};

module.exports = { generateEmailCode, sendEmailCode };
