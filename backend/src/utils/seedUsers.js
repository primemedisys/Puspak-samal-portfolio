import User from '../models/User.js';
import { env } from '../config/env.js';
import { normalizePhone } from './phone.js';

/**
 * Creates the admin and receptionist accounts defined in .env (ADMIN_* and RECEPTIONIST_*)
 * if they don't exist yet. Both are created as active (pre-approved).
 *
 * Existing accounts are left untouched unless `resetPasswords` is true, so editing .env
 * never silently changes a password on a normal restart. Use `npm run seed -- --reset`.
 */
export async function seedUsers({ resetPasswords = false } = {}) {
  for (const account of env.seedAccounts) {
    const label = account.role === 'admin' ? 'ADMIN' : 'RECEPTIONIST';
    const { name, email, password } = account;
    const phone = normalizePhone(account.phone);

    if (!email && !password) continue; // not configured
    if (!name || !email || !phone || !password) {
      console.warn(`Seed: ${label}_NAME, ${label}_EMAIL, ${label}_PHONE (valid mobile) and ${label}_PASSWORD are all required – skipped.`);
      continue;
    }
    if (password.length < 8) {
      console.warn(`Seed: ${label}_PASSWORD must be at least 8 characters – skipped.`);
      continue;
    }

    const existing = await User.findOne({ $or: [{ email }, { phone }] }).select('+password');
    if (!existing) {
      try {
        await User.create({ name, email, phone, password, role: account.role, status: 'active', approvedAt: new Date() });
        console.log(`Seed: created ${account.role} account (${email}).`);
      } catch (err) {
        // Another server instance created it at the same moment – that's fine.
        if (err.code !== 11000) throw err;
      }
      continue;
    }

    if (existing.role !== account.role) {
      console.warn(`Seed: ${email} / ${phone} already belongs to a ${existing.role} account – ${label} not created.`);
      continue;
    }

    if (resetPasswords) {
      existing.set({ name, email, phone, password, status: 'active' });
      existing.tokenVersion += 1;
      await existing.save();
      console.log(`Seed: updated ${account.role} account from .env (${email}).`);
    }
  }
}
