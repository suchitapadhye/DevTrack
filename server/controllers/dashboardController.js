import { asyncHandler } from '../utils/asyncHandler.js';
import { respond } from '../utils/respond.js';
import { getDashboard } from '../services/dashboardService.js';

export const stats = asyncHandler(async (req, res) => respond(res, 200, 'Dashboard loaded', await getDashboard(req.user.id)));
