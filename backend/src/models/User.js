import mongoose from 'mongoose';
import bcrypt from 'bcrypt';

const SALT_ROUNDS = 12;

export const ROLES = ['admin', 'receptionist'];
// pending  – registered, waiting for the doctor's approval (cannot log in)
// active   – approved, can log in
// rejected – registration declined by the doctor (cannot log in)
// disabled – access removed later by the doctor (cannot log in)
export const STATUSES = ['pending', 'active', 'rejected', 'disabled'];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 120 },
    phone: { type: String, required: true, unique: true, trim: true }, // E.164, e.g. +919876543210
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, required: true },
    status: { type: String, enum: STATUSES, default: 'pending', index: true },
    statusReason: { type: String, trim: true, maxlength: 300 },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    approvedAt: Date,
    lastLoginAt: Date,
    // Bumped whenever access is revoked, so existing login tokens stop working immediately.
    tokenVersion: { type: Number, default: 0 },
    // Password reset: only the SHA-256 hash of the emailed token is stored.
    resetTokenHash: { type: String, select: false, index: true, sparse: true },
    resetTokenExpires: { type: Date, select: false },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.password;
        delete ret.tokenVersion;
        delete ret.resetTokenHash;
        delete ret.resetTokenExpires;
        delete ret.__v;
        return ret;
      },
    },
  }
);

userSchema.pre('save', async function hashPassword() {
  if (this.isModified('password')) {
    this.password = await bcrypt.hash(this.password, SALT_ROUNDS);
  }
});

userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

export default mongoose.model('User', userSchema);
