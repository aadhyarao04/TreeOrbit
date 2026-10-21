import dotenv from 'dotenv';
import mongoose from 'mongoose';
import User from '../models/User.js';
import { validateEnvironment } from '../config/env.js';
import { connectDB } from '../config/db.js';
import { normalizeEmail } from '../utils/validation.js';

dotenv.config();

const [emailArgument, roleArgument] = process.argv.slice(2);
const allowedRoles = new Set(['citizen', 'volunteer', 'officer']);

if (!emailArgument || !allowedRoles.has(roleArgument)) {
  console.error('Usage: node scripts/setUserRole.js <email> <citizen|volunteer|officer>');
  process.exitCode = 1;
} else {
  try {
    const { mongoUri } = validateEnvironment();
    await connectDB(mongoUri);
    const user = await User.findOneAndUpdate(
      { email: normalizeEmail(emailArgument) },
      { role: roleArgument },
      { returnDocument: 'after', runValidators: true }
    ).select('email role');

    if (!user) {
      throw new Error('No account exists for that email address');
    }

    console.log(`Updated account role to ${user.role}`);
  } catch (error) {
    console.error(`Role update failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
