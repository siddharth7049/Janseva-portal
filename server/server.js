import express from 'express';
import cors from 'cors';
import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(
  cors({
    origin: [
      'http://localhost:5173',
      'https://janseva-portal-eta.vercel.app',
    ],
    methods: ['GET', 'POST', 'OPTIONS'],
    credentials: true,
  })
);
app.use(express.json());

// In-memory OTP store (replaces MongoDB): email -> { otpHash, expiresAt, attempts }
const otpStore = new Map();
const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes

function hashOtp(email, otp) {
  return crypto
    .createHmac('sha256', process.env.BREVO_API_KEY || 'janseva-secret')
    .update(`${email.toLowerCase()}:${otp}`)
    .digest('hex');
}

async function sendBrevoEmail({ to, subject, html }) {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.SMTP_EMAIL || 'siddharth.jha.ps.2325@gmail.com';

  if (!apiKey) {
    throw new Error('BREVO_API_KEY is missing in Render environment variables.');
  }

  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'api-key': apiKey,
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      sender: { name: 'JanSeva Civic Portal', email: senderEmail },
      to: [{ email: to }],
      subject,
      htmlContent: html,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Brevo API error (${response.status}): ${errText}`);
  }
}

app.get('/', (req, res) => {
  res.json({ status: 'ok', service: 'JanSeva OTP Server' });
});

app.post('/api/auth/send-email-otp', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Valid email address is required.' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const otp = crypto.randomInt(100000, 999999).toString();
    const otpHash = hashOtp(normalizedEmail, otp);

    otpStore.set(normalizedEmail, {
      otpHash,
      expiresAt: Date.now() + OTP_TTL_MS,
      attempts: 0,
    });

    await sendBrevoEmail({
      to: normalizedEmail,
      subject: `${otp} is your JanSeva verification code`,
      html: `
        <div style="font-family: Inter, Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
          <p style="font-size: 11px; color: #06B6D4; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase;">JANSEVA // CIVIC VERIFICATION</p>
          <h2 style="color: #1A2238; margin: 8px 0 16px;">Verify Your Email Address</h2>
          <p style="color: #475569; font-size: 14px; line-height: 1.6;">Use the 6-digit One-Time Password below to verify your email on the JanSeva Grievance Platform. This code expires in <strong>5 minutes</strong>.</p>
          <div style="background: #F8FAFC; border: 1px solid #CBD5E1; border-radius: 8px; padding: 16px; text-align: center; margin: 20px 0;">
            <span style="font-family: monospace; font-size: 28px; font-weight: 800; letter-spacing: 0.25em; color: #1A2238;">${otp}</span>
          </div>
          <p style="color: #94A3B8; font-size: 12px;">If you did not request this code, you can safely ignore this email.</p>
        </div>
      `,
    });

    res.json({ success: true, message: 'OTP sent to email.' });
  } catch (err) {
    console.error('Error sending OTP:', err);
    res.status(500).json({ error: err.message || 'Failed to send OTP email.' });
  }
});

app.post('/api/auth/verify-email-otp', (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) {
      return res.status(400).json({ error: 'Email and OTP are required.' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const record = otpStore.get(normalizedEmail);

    if (!record || Date.now() > record.expiresAt) {
      otpStore.delete(normalizedEmail);
      return res.status(400).json({ error: 'OTP expired or not found. Please request a new code.' });
    }

    record.attempts += 1;
    if (record.attempts > 5) {
      otpStore.delete(normalizedEmail);
      return res.status(429).json({ error: 'Too many attempts. Please request a new code.' });
    }

    const incomingHash = hashOtp(normalizedEmail, otp.trim());
    if (record.otpHash !== incomingHash) {
      return res.status(400).json({ error: 'Invalid OTP code.' });
    }

    otpStore.delete(normalizedEmail);
    res.json({ success: true, verified: true });
  } catch (err) {
    console.error('Error verifying OTP:', err);
    res.status(500).json({ error: 'Verification failed.' });
  }
});

app.post('/api/grievances/notify-resolved', async (req, res) => {
  try {
    const { email, citizenName, trackingId, category, title, resolutionRemark, resolvedBy } = req.body;

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Valid citizen email is required.' });
    }

    await sendBrevoEmail({
      to: email.toLowerCase().trim(),
      subject: `Grievance Resolved [${trackingId || 'JanSeva'}]: ${title || category || 'Civic Complaint'}`,
      html: `
        <div style="font-family: Inter, Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
          <p style="font-size: 11px; color: #16A34A; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase;">JANSEVA // GRIEVANCE RESOLVED</p>
          <h2 style="color: #1A2238; margin: 8px 0 16px;">Your Civic Complaint Has Been Resolved</h2>
          <p style="color: #475569; font-size: 14px; line-height: 1.6;">Dear <strong>${citizenName || 'Citizen'}</strong>,</p>
          <p style="color: #475569; font-size: 14px; line-height: 1.6;">We are pleased to inform you that your reported grievance has been addressed and marked as <strong>Resolved</strong>.</p>
          <div style="background: #F8FAFC; border: 1px solid #CBD5E1; border-radius: 8px; padding: 16px; margin: 20px 0; font-size: 13px; color: #1E293B;">
            <p style="margin: 0 0 8px;"><strong>Tracking ID:</strong> ${trackingId || 'N/A'}</p>
            <p style="margin: 0 0 8px;"><strong>Category:</strong> ${category || 'General'}</p>
            <p style="margin: 0 0 8px;"><strong>Resolved By:</strong> ${resolvedBy || 'Municipal Officer'}</p>
            <p style="margin: 0;"><strong>Officer Remarks:</strong> ${resolutionRemark || 'Issue verified and resolved on site.'}</p>
          </div>
          <p style="color: #94A3B8; font-size: 12px;">You can view the full resolution audit log anytime on the JanSeva Portal.</p>
        </div>
      `,
    });

    res.json({ success: true, message: 'Resolution email sent to citizen.' });
  } catch (err) {
    console.error('Error sending resolution email:', err);
    res.status(500).json({ error: err.message || 'Failed to send resolution notification email.' });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`JanSeva OTP server running on port ${PORT}`));
