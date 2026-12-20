import { Router } from 'express';
import { stats } from '../controllers/dashboardController.js';
import { authenticate } from '../middleware/authenticate.js';

const router = Router();
router.use(authenticate);
router.get('/stats', stats);
export default router;
