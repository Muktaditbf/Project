import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db/pool.js';
import { asyncHandler, badRequest, conflict, unauthorized } from '../lib/errors.js';
import { requireAuth, signToken, type Role } from '../middleware/auth.js';

interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  full_name: string;
  role: Role;
}

const registerSchema = z.object({
  email: z.email(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  fullName: z.string().min(1).max(120),
  role: z.enum(['student', 'teacher']),
});

const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});

export const authRouter = Router();

authRouter.post(
  '/register',
  asyncHandler(async (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) throw badRequest(z.prettifyError(parsed.error));
    const { email, password, fullName, role } = parsed.data;

    const existing = await query('SELECT 1 FROM users WHERE lower(email) = lower($1)', [email]);
    if (existing.rowCount) throw conflict('An account with that email already exists');

    const passwordHash = await bcrypt.hash(password, 12);
    const { rows } = await query<UserRow>(
      `INSERT INTO users (email, password_hash, full_name, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, email, password_hash, full_name, role`,
      [email, passwordHash, fullName, role],
    );

    const user = rows[0]!;
    res.status(201).json({
      token: signToken({ id: user.id, email: user.email, role: user.role }),
      user: { id: user.id, email: user.email, fullName: user.full_name, role: user.role },
    });
  }),
);

authRouter.post(
  '/login',
  asyncHandler(async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) throw badRequest(z.prettifyError(parsed.error));
    const { email, password } = parsed.data;

    const { rows } = await query<UserRow>(
      'SELECT id, email, password_hash, full_name, role FROM users WHERE lower(email) = lower($1)',
      [email],
    );
    const user = rows[0];

    // Same message and comparable timing whether the email or the password is wrong,
    // so the response cannot be used to enumerate registered accounts.
    const ok = user
      ? await bcrypt.compare(password, user.password_hash)
      : await bcrypt.compare(password, '$2b$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinv');
    if (!user || !ok) throw unauthorized('Incorrect email or password');

    res.json({
      token: signToken({ id: user.id, email: user.email, role: user.role }),
      user: { id: user.id, email: user.email, fullName: user.full_name, role: user.role },
    });
  }),
);

authRouter.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { rows } = await query<Omit<UserRow, 'password_hash'>>(
      'SELECT id, email, full_name, role FROM users WHERE id = $1',
      [req.user!.id],
    );
    const user = rows[0];
    if (!user) throw unauthorized('Account no longer exists');
    res.json({
      user: { id: user.id, email: user.email, fullName: user.full_name, role: user.role },
    });
  }),
);
