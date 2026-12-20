import * as taskService from '../services/taskService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { respond } from '../utils/respond.js';

export const create = asyncHandler(async (req, res) => respond(res, 201, 'Task created', { task: await taskService.createTask(req.params.projectId, req.user.id, req.body) }));
export const list = asyncHandler(async (req, res) => {
  const result = await taskService.listTasks(req.params.projectId, req.user.id, req.validatedQuery);
  respond(res, 200, 'Tasks loaded', result);
});
export const get = asyncHandler(async (req, res) => respond(res, 200, 'Task loaded', { task: await taskService.getTask(req.params.id, req.user.id) }));
export const update = asyncHandler(async (req, res) => respond(res, 200, 'Task updated', { task: await taskService.updateTask(req.params.id, req.user.id, req.body) }));
export const updateStatus = asyncHandler(async (req, res) => respond(res, 200, 'Task status updated', { task: await taskService.updateTaskStatus(req.params.id, req.user.id, req.body.status) }));
export const remove = asyncHandler(async (req, res) => { await taskService.deleteTask(req.params.id, req.user.id); respond(res, 200, 'Task deleted', null); });
export const createComment = asyncHandler(async (req, res) => respond(res, 201, 'Comment added', { comment: await taskService.createComment(req.params.id, req.user.id, req.body.content) }));
export const listComments = asyncHandler(async (req, res) => respond(res, 200, 'Comments loaded', { comments: await taskService.listComments(req.params.id, req.user.id) }));
export const removeComment = asyncHandler(async (req, res) => { await taskService.deleteComment(req.params.id, req.user.id); respond(res, 200, 'Comment deleted', null); });
