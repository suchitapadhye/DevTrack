import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

function issueToken(user) {
  return jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
}

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt, updatedAt: user.updatedAt };
}

export async function register({ name, email, password }) {
  if (await User.exists({ email })) throw new ApiError(409, 'An account with this email already exists');
  const hash = await bcrypt.hash(password, 12);
  const user = await User.create({ name, email, password: hash });
  return { user: publicUser(user), token: issueToken(user) };
}

export async function login({ email, password }) {
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await bcrypt.compare(password, user.password))) throw new ApiError(401, 'Email or password is incorrect');
  return { user: publicUser(user), token: issueToken(user) };
}

export function currentUser(user) { return publicUser(user); }
