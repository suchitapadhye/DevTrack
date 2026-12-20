import { Router } from 'express';
import * as controller from '../controllers/taskController.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import { commentCreateSchema, commentIdParamsSchema, taskCreateSchema, taskIdParamsSchema, taskProjectParamsSchema, taskQuerySchema, taskStatusSchema, taskUpdateSchema } from '../validators/taskValidators.js';

export const projectTaskRouter = Router({ mergeParams: true });
projectTaskRouter.use(authenticate);
projectTaskRouter.use(validate(taskProjectParamsSchema, 'params'));
projectTaskRouter.route('/').post(validate(taskCreateSchema), controller.create).get(validate(taskQuerySchema, 'query'), controller.list);

export const taskRouter = Router();
taskRouter.use(authenticate);
taskRouter.route('/:id').get(validate(taskIdParamsSchema, 'params'), controller.get)
  .put(validate(taskIdParamsSchema, 'params'), validate(taskUpdateSchema), controller.update)
  .delete(validate(taskIdParamsSchema, 'params'), controller.remove);
taskRouter.patch('/:id/status', validate(taskIdParamsSchema, 'params'), validate(taskStatusSchema), controller.updateStatus);
taskRouter.route('/:id/comments').post(validate(taskIdParamsSchema, 'params'), validate(commentCreateSchema), controller.createComment)
  .get(validate(taskIdParamsSchema, 'params'), controller.listComments);

export const commentRouter = Router();
commentRouter.use(authenticate);
commentRouter.delete('/:id', validate(commentIdParamsSchema, 'params'), controller.removeComment);
