import { Router } from 'express';
import { randomBytes } from 'node:crypto';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import User from '../models/User.js';
import { requireAuth, requireRole, requirePasswordChanged } from '../middleware/auth.js';
import { employeeSchema, monthSchema } from '../validation.js';
import { monthReport } from '../attendance.js';
import { sendCredentialsEmail } from '../mailer.js';

const router = Router();
router.use(requireAuth, requirePasswordChanged, requireRole('admin'));

router.param('id', async (req, res, next, id) => {
  req.employee = mongoose.isValidObjectId(id) ? await User.findOne({ _id: id, role: 'employee' }) : null;
  if (!req.employee) return res.status(404).json({ message: 'Employee not found' });
  next();
});

router.get('/', async (req, res) => {
  const search = String(req.query.search ?? '').slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const employees = await User.find({ role: 'employee', fullName: { $regex: search, $options: 'i' } }).sort({ fullName: 1 });
  res.json({ employees });
});

router.post('/', async (req, res) => {
  const data = employeeSchema.parse(req.body);
  const temporaryPassword = randomBytes(9).toString('base64url');
  const employee = await User.create({ ...data, passwordHash: await bcrypt.hash(temporaryPassword, 12) });
  const { passwordHash, ...safe } = employee.toObject();
  const emailResult = await sendCredentialsEmail({
    to: safe.email,
    fullName: safe.fullName,
    temporaryPassword,
  });
  res.status(201).json({ employee: safe, temporaryPassword, emailSent: emailResult.sent }); // shown only once
});

router.get('/:id', (req, res) => res.json({ employee: req.employee }));

router.put('/:id', async (req, res) => {
  req.employee.set(employeeSchema.parse(req.body));
  await req.employee.save();
  res.json({ employee: req.employee });
});

router.patch('/:id/deactivate', async (req, res) => {
  req.employee.isActive = false;
  await req.employee.save();
  res.json({ employee: req.employee });
});

router.get('/:id/report', async (req, res) => {
  const report = await monthReport(req.employee._id, monthSchema.parse(req.query.month));
  const hourlyRate = req.employee.hourlyRate ?? 0;
  const estimatedSalary = Math.round(report.totalHours * hourlyRate * 100) / 100;
  res.json({ ...report, hourlyRate, estimatedSalary });
});

export default router;
