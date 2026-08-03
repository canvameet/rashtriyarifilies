import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import User from '../models/User.js';
import Otp from '../models/Otp.js';
import { sendOtpEmail } from '../utils/mailer.js';

const router = express.Router();
const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

function generateCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function signToken(user) {
  return jwt.sign({ id: user._id, email: user.email }, process.env.JWT_SECRET, {
    expiresIn: '7d'
  });
}

// POST /api/auth/signup - create unverified user, send OTP
router.post('/signup', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email and password are required' });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing && existing.isVerified) {
      return res.status(409).json({ message: 'Email already registered' });
    }

    const hashed = await bcrypt.hash(password, 10);
    let user;
    if (existing) {
      existing.name = name;
      existing.password = hashed;
      user = await existing.save();
    } else {
      user = await User.create({ name, email: email.toLowerCase(), password: hashed });
    }

    const code = generateCode();
    await Otp.deleteMany({ email: user.email, purpose: 'signup' });
    await Otp.create({ email: user.email, code, purpose: 'signup' });
    await sendOtpEmail(user.email, code);

    res.status(201).json({ message: 'OTP sent to email', email: user.email });
  } catch (err) {
    res.status(500).json({ message: 'Signup failed', error: err.message });
  }
});

// POST /api/auth/verify-otp - verify signup OTP and issue token
router.post('/verify-otp', async (req, res) => {
  try {
    const { email, code } = req.body;
    if (!email || !code) {
      return res.status(400).json({ message: 'Email and code are required' });
    }

    const otpDoc = await Otp.findOne({ email: email.toLowerCase(), code, purpose: 'signup' });
    if (!otpDoc) {
      return res.status(400).json({ message: 'Invalid or expired OTP' });
    }

    const user = await User.findOneAndUpdate(
      { email: email.toLowerCase() },
      { isVerified: true },
      { new: true }
    );
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    await Otp.deleteMany({ email: user.email, purpose: 'signup' });

    const token = signToken(user);
    res.json({
      message: 'Email verified',
      token,
      user: { id: user._id, name: user.name, email: user.email }
    });
  } catch (err) {
    res.status(500).json({ message: 'Verification failed', error: err.message });
  }
});

// POST /api/auth/resend-otp
router.post('/resend-otp', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ message: 'Email is required' });

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(404).json({ message: 'User not found' });

    const code = generateCode();
    await Otp.deleteMany({ email: user.email, purpose: 'signup' });
    await Otp.create({ email: user.email, code, purpose: 'signup' });
    await sendOtpEmail(user.email, code);

    res.json({ message: 'OTP resent' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to resend OTP', error: err.message });
  }
});

// POST /api/auth/login - password login (must be verified)
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (!user.password) {
      return res.status(401).json({ message: 'This account uses Google Sign-In. Please continue with Google.' });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (!user.isVerified) {
      const code = generateCode();
      await Otp.deleteMany({ email: user.email, purpose: 'signup' });
      await Otp.create({ email: user.email, code, purpose: 'signup' });
      await sendOtpEmail(user.email, code);
      return res.status(403).json({
        message: 'Email not verified. A new OTP has been sent.',
        requiresVerification: true,
        email: user.email
      });
    }

    const token = signToken(user);
    res.json({
      message: 'Login successful',
      token,
      user: { id: user._id, name: user.name, email: user.email }
    });
  } catch (err) {
    res.status(500).json({ message: 'Login failed', error: err.message });
  }
});

// POST /api/auth/google - verify Google ID token, create/link account, issue JWT
router.post('/google', async (req, res) => {
  try {
    const { idToken } = req.body;
    if (!idToken) {
      return res.status(400).json({ message: 'idToken is required' });
    }

    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID
    });
    const payload = ticket.getPayload();
    const { sub: googleId, email, name, email_verified: emailVerified } = payload;

    if (!emailVerified) {
      return res.status(401).json({ message: 'Google email is not verified' });
    }

    let user = await User.findOne({ $or: [{ googleId }, { email: email.toLowerCase() }] });

    if (!user) {
      user = await User.create({
        name,
        email: email.toLowerCase(),
        googleId,
        isVerified: true
      });
    } else if (!user.googleId) {
      user.googleId = googleId;
      user.isVerified = true;
      await user.save();
    }

    const token = signToken(user);
    res.json({
      message: 'Google sign-in successful',
      token,
      user: { id: user._id, name: user.name, email: user.email }
    });
  } catch (err) {
    res.status(401).json({ message: 'Google sign-in failed', error: err.message });
  }
});

export default router;
