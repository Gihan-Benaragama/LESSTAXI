import { Router } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { rateLimit } from 'express-rate-limit';
import User from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import { loginSchema, passwordSchema } from '../validation.js';

const router = Router();
const isProd = process.env.NODE_ENV === 'production';
const cookieOptions = () => ({ httpOnly: true, sameSite: isProd ? 'none' : 'lax', secure: isProd });
const publicUser = (u) => ({ id: u.id, fullName: u.fullName, email: u.email, role: u.role, mustChangePassword: u.mustChangePassword });

function sendToken(res, user) {
  const token = jwt.sign({ id: user.id, pv: user.passwordChangedAt?.getTime() ?? 0 }, process.env.JWT_SECRET, { expiresIn: '8h' });
  res.cookie('token', token, { ...cookieOptions(), maxAge: 8 * 60 * 60 * 1000 });
  res.json({ user: publicUser(user) });
}

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, skipSuccessfulRequests: true, message: { message: 'Too many attempts. Try again later.' } });

router.post('/login', limiter, async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user?.isActive || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }
  sendToken(res, user);
});

router.post('/logout', (req, res) => res.clearCookie('token', cookieOptions()).json({ message: 'Logged out' }));

router.get('/me', requireAuth, (req, res) => res.json({ user: publicUser(req.user) }));

router.get('/session', async (req, res) => {
  try {
    const { id, pv } = jwt.verify(req.cookies.token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    const user = await User.findById(id);
    if (!user?.isActive || pv !== (user.passwordChangedAt?.getTime() ?? 0)) {
      return res.json({ user: null });
    }
    return res.json({ user: publicUser(user) });
  } catch {
    return res.json({ user: null });
  }
});

router.post('/change-password', requireAuth, async (req, res) => {
  const { currentPassword, newPassword } = passwordSchema.parse(req.body);
  const user = await User.findById(req.user.id).select('+passwordHash');
  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
    return res.status(400).json({ message: 'Current password is wrong' });
  }
  if (currentPassword === newPassword) return res.status(400).json({ message: 'Choose a different password' });
  user.passwordHash = await bcrypt.hash(newPassword, 12);
  user.mustChangePassword = false;
  user.passwordChangedAt = new Date();
  await user.save();
  sendToken(res, user);
});

export default router;
