import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getConfig } from '../config/env.js';
import { extractInsertedId } from '../db/helpers.js';

export class AuthError extends Error {
  constructor(message, statusCode = 401) {
    super(message);
    this.statusCode = statusCode;
  }
}

function sanitizeUser(row) {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    created_at: row.created_at,
  };
}

export function signToken(user) {
  const cfg = getConfig();
  return jwt.sign(
    { sub: user.id, email: user.email, name: user.name, role: user.role },
    cfg.jwtSecret,
    { expiresIn: cfg.jwtExpiresIn }
  );
}

export function verifyToken(token) {
  const cfg = getConfig();
  return jwt.verify(token, cfg.jwtSecret);
}

/**
 * Registers a new customer account. Self-registration always forces role = 'customer'.
 */
export async function registerUser(db, { name, email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const existing = await db('users').where({ email: normalizedEmail }).first();
  if (existing) {
    throw new AuthError('An account with this email already exists.', 409);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const inserted = await db('users')
    .insert({
      name: name.trim(),
      email: normalizedEmail,
      password_hash: passwordHash,
      role: 'customer',
    })
    .returning('id');
  const userId = extractInsertedId(inserted);
  const user = await db('users').where({ id: userId }).first();
  const safeUser = sanitizeUser(user);
  return { token: signToken(safeUser), user: safeUser };
}

/**
 * Authenticates an existing user (customer or support_agent) and returns a signed JWT.
 */
export async function loginUser(db, { email, password }) {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await db('users').where({ email: normalizedEmail }).first();
  if (!user) {
    throw new AuthError('Invalid email or password.', 401);
  }

  const matches = await bcrypt.compare(password, user.password_hash);
  if (!matches) {
    throw new AuthError('Invalid email or password.', 401);
  }

  const safeUser = sanitizeUser(user);
  return { token: signToken(safeUser), user: safeUser };
}
