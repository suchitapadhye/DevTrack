import { Router } from 'express';
import * as controller from '../controllers/projectController.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import { memberSchema, projectCreateSchema, projectUpdateSchema } from '../validators/projectValidators.js';

const router = Router();
router.use(authenticate);
router.route('/').post(validate(projectCreateSchema), controller.create).get(controller.list);
router.route('/:id').get(controller.get).put(validate(projectUpdateSchema), controller.update).delete(controller.remove);
router.post('/:id/members', validate(memberSchema), controller.addMember);
router.delete('/:id/members/:userId', controller.removeMember);
export default router;
