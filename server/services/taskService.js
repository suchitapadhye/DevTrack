import mongoose from 'mongoose';
import Comment from '../models/Comment.js';
import Project from '../models/Project.js';
import Task from '../models/Task.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

function assertId(id, label) {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, `Invalid ${label} ID`);
}

async function findAccessibleProject(projectId, userId) {
  assertId(projectId, 'project');
  const project = await Project.findOne({ _id: projectId, $or: [{ owner: userId }, { members: userId }] });
  if (!project) throw new ApiError(404, 'Project not found');
  return project;
}

async function findAccessibleTask(taskId, userId) {
  assertId(taskId, 'task');
  const task = await Task.findById(taskId);
  if (!task) throw new ApiError(404, 'Task not found');
  const project = await Project.findOne({ _id: task.project, $or: [{ owner: userId }, { members: userId }] });
  if (!project) throw new ApiError(404, 'Task not found');
  return { task, project };
}

async function validateAssignee(project, assignedTo) {
  if (!assignedTo) return null;
  assertId(assignedTo, 'user');
  const eligible = [project.owner, ...project.members].some((memberId) => memberId.equals(assignedTo));
  if (!eligible) throw new ApiError(400, 'Assignee must be the project owner or a project member');
  const userExists = await User.exists({ _id: assignedTo });
  if (!userExists) throw new ApiError(404, 'Assignee not found');
  return assignedTo;
}

function populateTask(query) {
  return query.populate('assignedTo', 'name email').populate('createdBy', 'name email');
}

export async function createTask(projectId, userId, input) {
  const project = await findAccessibleProject(projectId, userId);
  const assignedTo = await validateAssignee(project, input.assignedTo);
  const task = await Task.create({ ...input, assignedTo, project: project._id, createdBy: userId });
  return populateTask(Task.findById(task._id));
}

export async function listTasks(projectId, userId, query) {
  await findAccessibleProject(projectId, userId);
  const filter = { project: projectId };
  if (query.status) filter.status = query.status;
  if (query.priority) filter.priority = query.priority;
  if (query.assignedTo) filter.assignedTo = query.assignedTo;
  if (query.search) filter.title = { $regex: query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  const direction = query.order === 'desc' ? -1 : 1;
  const sort = { [query.sortBy]: direction, _id: 1 };
  const [tasks, total, statusCounts] = await Promise.all([
    populateTask(Task.find(filter).sort(sort).skip((query.page - 1) * query.limit).limit(query.limit)),
    Task.countDocuments(filter),
    Task.aggregate([{ $match: { project: new mongoose.Types.ObjectId(projectId) } }, { $group: { _id: '$status', count: { $sum: 1 } } }])
  ]);
  const summary = { total: 0, todo: 0, in_progress: 0, completed: 0 };
  for (const item of statusCounts) { summary[item._id] = item.count; summary.total += item.count; }
  return { tasks, summary, pagination: { page: query.page, limit: query.limit, total, pages: Math.ceil(total / query.limit) } };
}

export async function getTask(taskId, userId) {
  const { task } = await findAccessibleTask(taskId, userId);
  return populateTask(Task.findById(task._id));
}

export async function updateTask(taskId, userId, input) {
  const { task, project } = await findAccessibleTask(taskId, userId);
  const isOwner = project.owner.equals(userId);
  const isCreator = task.createdBy.equals(userId);
  if (!isOwner && !isCreator) throw new ApiError(403, 'Only the project owner or task creator can edit this task');
  if (Object.hasOwn(input, 'assignedTo')) input.assignedTo = await validateAssignee(project, input.assignedTo);
  Object.assign(task, input);
  await task.save();
  return populateTask(Task.findById(task._id));
}

export async function updateTaskStatus(taskId, userId, status) {
  const { task, project } = await findAccessibleTask(taskId, userId);
  const mayUpdate = project.owner.equals(userId) || task.createdBy.equals(userId) || task.assignedTo?.equals(userId);
  if (!mayUpdate) throw new ApiError(403, 'Only the project owner, task creator or assignee can update status');
  task.status = status;
  await task.save();
  return populateTask(Task.findById(task._id));
}

export async function deleteTask(taskId, userId) {
  const { task, project } = await findAccessibleTask(taskId, userId);
  if (!project.owner.equals(userId) && !task.createdBy.equals(userId)) {
    throw new ApiError(403, 'Only the project owner or task creator can delete this task');
  }
  await Comment.deleteMany({ task: task._id });
  await task.deleteOne();
}

export async function createComment(taskId, userId, content) {
  const { task } = await findAccessibleTask(taskId, userId);
  const comment = await Comment.create({ task: task._id, author: userId, content });
  return Comment.findById(comment._id).populate('author', 'name');
}

export async function listComments(taskId, userId) {
  const { task } = await findAccessibleTask(taskId, userId);
  return Comment.find({ task: task._id }).populate('author', 'name').sort({ createdAt: 1, _id: 1 });
}

export async function deleteComment(commentId, userId) {
  assertId(commentId, 'comment');
  const comment = await Comment.findById(commentId);
  if (!comment) throw new ApiError(404, 'Comment not found');
  const { project } = await findAccessibleTask(comment.task, userId);
  if (!comment.author.equals(userId) && !project.owner.equals(userId)) {
    throw new ApiError(403, 'Only the comment author or project owner can delete this comment');
  }
  await comment.deleteOne();
}
