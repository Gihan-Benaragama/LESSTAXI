import 'dotenv/config';
import dns from 'node:dns';
import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { ZodError } from 'zod';
import { connectDB } from './config/db.js';
import authRoutes from './routes/auth.js';
import employeeRoutes from './routes/employees.js';
import attendanceRoutes from './routes/attendance.js';

dns.setServers(['8.8.8.8', '1.1.1.1']);
if (!process.env.JWT_SECRET || !process.env.MONGO_URI) throw new Error('Missing environment variables');

const app = express();
app.set('trust proxy', 1);
app.use(helmet());
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());

// CORS + CSRF protection: allow configured client origin(s) with credentials
app.use((req, res, next) => {
  const origin = req.get('origin');
  const allowedList = (process.env.CLIENT_URL || 'http://localhost:3000')
    .split(',')
    .map((u) => u.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  const isAllowed = Boolean(origin && allowedList.includes(origin));

  if (isAllowed) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }
  if (req.method === 'OPTIONS') {
    return isAllowed ? res.sendStatus(204) : res.status(403).json({ message: 'Origin not allowed' });
  }
  if (req.method !== 'GET' && origin && !isAllowed) {
    return res.status(403).json({ message: 'Origin not allowed' });
  }
  next();
});

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use((req, res) => res.status(404).json({ message: 'Not found' }));

app.use((err, req, res, next) => {
  if (err instanceof ZodError) {
    return res.status(400).json({ message: err.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(', ') });
  }
  if (err.code === 11000) return res.status(409).json({ message: 'Employee ID or email already exists' });
  if (err.status < 500) return res.status(err.status).json({ message: 'Bad request' });
  console.error(err);
  res.status(500).json({ message: 'Something went wrong' });
});

const port = process.env.PORT || 5000;
connectDB()
  .then(() => app.listen(port, () => console.log(`Server on port ${port}`)))
  .catch((err) => {
    console.error('Database connection failed:', err.message);
    process.exit(1);
  });
