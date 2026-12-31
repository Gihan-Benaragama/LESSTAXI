import 'dotenv/config';
import dns from 'node:dns';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import { connectDB } from './config/db.js';
import User from './models/User.js';

dns.setServers(['8.8.8.8', '1.1.1.1']);
const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (!ADMIN_EMAIL || !ADMIN_PASSWORD) throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD');

await connectDB();
if (await User.exists({ email: ADMIN_EMAIL.toLowerCase() })) {
  console.log('Admin already exists');
} else {
  await User.create({
    employeeId: 'ADM001', fullName: 'System Admin', email: ADMIN_EMAIL,
    passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 12), role: 'admin', mustChangePassword: false,
  });
  console.log('Admin created');
}
await mongoose.disconnect();
