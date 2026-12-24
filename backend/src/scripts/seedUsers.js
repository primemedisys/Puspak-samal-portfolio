// npm run seed              → create missing .env accounts
// npm run seed -- --reset   → also overwrite existing .env accounts' name, phone and password
import { connectDB, disconnectDB } from '../config/db.js';
import { seedUsers } from '../utils/seedUsers.js';

const resetPasswords = process.argv.includes('--reset');

try {
  await connectDB();
  await seedUsers({ resetPasswords });
  console.log('Seed complete.');
} catch (err) {
  console.error('Seed failed:', err.message);
  process.exitCode = 1;
} finally {
  await disconnectDB();
}
