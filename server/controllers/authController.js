import * as authService from '../services/authService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { respond } from '../utils/respond.js';

export const register = asyncHandler(async (req, res) => respond(res, 201, 'Account created', await authService.register(req.body)));
export const login = asyncHandler(async (req, res) => respond(res, 200, 'Signed in successfully', await authService.login(req.body)));
export const me = asyncHandler(async (req, res) => respond(res, 200, 'Account loaded', { user: authService.currentUser(req.user) }));
