import mongoose from 'mongoose';
import { ZodError } from 'zod';
import { ApiError } from '../utils/ApiError.js';

export function notFound(req, res) {
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.originalUrl} not found` });
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  let statusCode = error.statusCode || 500;
  let message = error.message || 'An unexpected error occurred';
  let errors = error.errors;
  if (error instanceof mongoose.Error.CastError) { statusCode = 400; message = 'Invalid resource ID'; }
  if (error instanceof mongoose.Error.ValidationError) { statusCode = 400; message = 'Please check the submitted information'; errors = Object.fromEntries(Object.entries(error.errors).map(([key, value]) => [key, [value.message]])); }
  if (error?.code === 11000) { statusCode = 409; message = 'An account with this email already exists'; }
  if (error instanceof ZodError) { statusCode = 400; message = 'Please check the submitted information'; errors = error.flatten().fieldErrors; }
  if (statusCode >= 500) {
    if (process.env.NODE_ENV === 'production') {
      console.error('An internal API error occurred');
      message = 'An unexpected error occurred';
      errors = undefined;
    } else console.error(error);
  }
  const body = { success: false, message };
  if (errors) body.errors = errors;
  res.status(statusCode).json(body);
}
