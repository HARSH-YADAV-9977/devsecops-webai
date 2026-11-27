import { Router } from 'express';
import { authenticate } from '../auth/middleware.js';
import { AuthError, loginUser, registerUser } from '../auth/service.js';
import { loginSchema, registerSchema, validateBody } from './validation.js';

export function createAuthRouter(db) {
  const router = Router();

  router.post('/register', validateBody(registerSchema), async (req, res, next) => {
    try {
      const result = await registerUser(db, req.validatedBody);
      return res.status(201).json(result);
    } catch (err) {
      if (err instanceof AuthError) {
        return res.status(err.statusCode).json({ error: err.message });
      }
      return next(err);
    }
  });

  router.post('/login', validateBody(loginSchema), async (req, res, next) => {
    try {
      const result = await loginUser(db, req.validatedBody);
      return res.status(200).json(result);
    } catch (err) {
      if (err instanceof AuthError) {
        return res.status(err.statusCode).json({ error: err.message });
      }
      return next(err);
    }
  });

  router.get('/me', authenticate, async (req, res) => {
    return res.status(200).json({ user: req.user });
  });

  return router;
}
