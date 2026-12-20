import mongoose from 'mongoose';
import Project from '../models/Project.js';
import Comment from '../models/Comment.js';
import Task from '../models/Task.js';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

const projectFields = 'name description owner members createdAt updatedAt';

async function findVisibleProject(id, userId) {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, 'Invalid project ID');
  const project = await Project.findOne({ _id: id, $or: [{ owner: userId }, { members: userId }] })
    .select(projectFields).populate('owner', 'name email').populate('members', 'name email');
  if (!project) throw new ApiError(404, 'Project not found');
  return project;
}

async function findOwnedProject(id, userId) {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, 'Invalid project ID');
  const project = await Project.findOne({ _id: id, owner: userId });
  if (!project) throw new ApiError(404, 'Project not found');
  return project;
}

export async function createProject(userId, input) {
  const project = await Project.create({ ...input, owner: userId, members: [userId] });
  return findVisibleProject(project.id, userId);
}

export function listProjects(userId) {
  return Project.find({ $or: [{ owner: userId }, { members: userId }] }).select(projectFields)
    .populate('owner', 'name email').populate('members', 'name email').sort({ updatedAt: -1 });
}

export function getProject(id, userId) { return findVisibleProject(id, userId); }

export async function updateProject(id, userId, input) {
  const project = await findOwnedProject(id, userId);
  Object.assign(project, input);
  await project.save();
  return findVisibleProject(id, userId);
}

export async function deleteProject(id, userId) {
  const project = await findOwnedProject(id, userId);
  const tasks = await Task.find({ project: project._id }).select('_id');
  const taskIds = tasks.map((task) => task._id);
  if (taskIds.length) {
    await Comment.deleteMany({ task: { $in: taskIds } });
    await Task.deleteMany({ _id: { $in: taskIds } });
  }
  await project.deleteOne();
}

export async function addMember(id, userId, email) {
  const project = await findOwnedProject(id, userId);
  const member = await User.findOne({ email }).select('_id name email');
  if (!member) throw new ApiError(404, 'No user account exists for that email');
  const result = await Project.updateOne(
    { _id: project._id, owner: userId },
    { $addToSet: { members: member._id } }
  );
  if (result.modifiedCount === 0) throw new ApiError(409, 'This user is already a project member');
  return findVisibleProject(id, userId);
}

export async function removeMember(id, userId, memberId) {
  const project = await findOwnedProject(id, userId);
  if (!mongoose.isValidObjectId(memberId)) throw new ApiError(400, 'Invalid user ID');
  const targetId = new mongoose.Types.ObjectId(memberId);
  if (project.owner.equals(targetId)) throw new ApiError(400, 'The project owner cannot be removed');
  if (!project.members.some((entry) => entry.equals(targetId))) throw new ApiError(404, 'Project member not found');
  await Task.updateMany({ project: project._id, assignedTo: targetId }, { $set: { assignedTo: null } });
  const result = await Project.updateOne(
    { _id: project._id, owner: userId, members: targetId },
    { $pull: { members: targetId } }
  );
  if (result.modifiedCount === 0) throw new ApiError(404, 'Project member not found');
  return findVisibleProject(id, userId);
}
