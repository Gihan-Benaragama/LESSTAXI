import { Router } from 'express';
import Attendance from '../models/Attendance.js';
import { requireAuth, requireRole, requirePasswordChanged } from '../middleware/auth.js';
import { monthSchema } from '../validation.js';
import { colomboDate, monthReport } from '../attendance.js';

const router = Router();
router.use(requireAuth, requirePasswordChanged, requireRole('employee'));

// The employee always comes from the token, never from the request
router.post('/check-in', async (req, res) => {
  const now = new Date();
  try {
    const session = await Attendance.create({ employee: req.user._id, checkIn: now, workDate: colomboDate(now) });
    res.status(201).json({ session });
  } catch (err) {
    if (err.code !== 11000) throw err;
    res.status(409).json({ message: 'You are already checked in' });
  }
});

router.post('/check-out', async (req, res) => {
  const session = await Attendance.findOneAndUpdate(
    { employee: req.user._id, checkOut: null },
    { checkOut: new Date() },
    { returnDocument: 'after' },
  );
  if (!session) return res.status(409).json({ message: 'You are not checked in' });
  res.json({ session });
});

router.get('/today', async (req, res) => {
  const sessions = await Attendance.find({
    employee: req.user._id,
    $or: [{ workDate: colomboDate() }, { checkOut: null }],
  }).sort({ checkIn: 1 });
  res.json({ sessions, checkedIn: sessions.some((s) => !s.checkOut) });
});

router.get('/history', async (req, res) => {
  const month = monthSchema.parse(req.query.month ?? colomboDate().slice(0, 7));
  res.json(await monthReport(req.user._id, month));
});

export default router;
