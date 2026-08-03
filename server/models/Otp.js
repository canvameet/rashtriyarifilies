import mongoose from 'mongoose';

const otpSchema = new mongoose.Schema({
  email: { type: String, required: true, lowercase: true, trim: true },
  code: { type: String, required: true },
  purpose: { type: String, enum: ['signup', 'login'], required: true },
  createdAt: { type: Date, default: Date.now, expires: 300 } // auto-delete after 5 minutes
});

export default mongoose.model('Otp', otpSchema);
