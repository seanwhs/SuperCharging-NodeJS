import bcrypt from 'bcryptjs';
import { Router } from 'express';
import type { AeroDeskModels } from '../models/index.js';
import { ApiError } from '../lib/errors.js';
import { signToken } from '../lib/tokens.js';
import { validate, getValidated } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';
import { registerSchema, loginSchema } from '../schemas/auth.js';

export function createAuthRouter(models: AeroDeskModels): Router {
  const router = Router();

  router.post('/register', validate({ body: registerSchema }), async (req, res) => {
    const body = getValidated<{ email: string; password: string; firstName: string; lastName: string }>(req, 'body');

    const existing = await models.User.findOne({ where: { email: body.email } });
    if (existing) {
      throw ApiError.conflict('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(body.password, 10);
    const user = await models.User.create({
      email: body.email,
      passwordHash,
      firstName: body.firstName,
      lastName: body.lastName,
    });

    const token = signToken({ id: user.id, role: user.role, email: user.email });
    res.status(201).json({ user: user.toPublicJSON(), token });
  });

  router.post('/login', validate({ body: loginSchema }), async (req, res) => {
    const body = getValidated<{ email: string; password: string }>(req, 'body');

    const user = await models.User.findOne({ where: { email: body.email } });
    // Same message for "no such user" and "wrong password" — do not leak
    // which emails have accounts.
    if (!user) {
      throw ApiError.unauthorized('Invalid email or password');
    }
    const passwordMatches = await bcrypt.compare(body.password, user.passwordHash);
    if (!passwordMatches) {
      throw ApiError.unauthorized('Invalid email or password');
    }

    const token = signToken({ id: user.id, role: user.role, email: user.email });
    res.json({ user: user.toPublicJSON(), token });
  });

  router.get('/me', requireAuth, async (req, res) => {
    const user = await models.User.findByPk(req.user!.id);
    if (!user) {
      throw ApiError.notFound('User not found');
    }
    res.json({ user: user.toPublicJSON() });
  });

  return router;
}
