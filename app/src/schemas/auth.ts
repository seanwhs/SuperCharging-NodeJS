import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email('must be a valid email address').max(254),
  password: z
    .string()
    .min(10, 'password must be at least 10 characters')
    .max(128)
    .regex(/[A-Za-z]/, 'password must contain a letter')
    .regex(/\d/, 'password must contain a digit'),
  firstName: z.string().trim().min(1).max(80),
  lastName: z.string().trim().min(1).max(80),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('must be a valid email address'),
  password: z.string().min(1, 'password is required'),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
