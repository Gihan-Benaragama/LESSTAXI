import { z } from 'zod';

const text = z.string().trim().min(1).max(100);

export const loginSchema = z.strictObject({ email: z.string().trim().toLowerCase().max(100), password: z.string().min(1).max(72) });

export const passwordSchema = z.strictObject({
  currentPassword: z.string().min(1).max(72),
  newPassword: z.string().min(8).max(72)
    .regex(/[A-Za-z]/, 'Include a letter').regex(/\d/, 'Include a number'),
});

export const employeeSchema = z.strictObject({
  employeeId: text,
  fullName: text,
  email: z.string().trim().toLowerCase().pipe(z.email()),
  phone: z.string().trim().regex(/^\+?[0-9 ]{9,15}$/, 'Invalid phone number'),
  department: text,
  designation: text,
  hourlyRate: z.coerce.number().min(0).max(1000000).optional(),
});

export const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Use YYYY-MM');
