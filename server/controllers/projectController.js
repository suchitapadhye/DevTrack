import * as projectService from '../services/projectService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { respond } from '../utils/respond.js';

export const create = asyncHandler(async (req, res) => respond(res, 201, 'Project created', { project: await projectService.createProject(req.user.id, req.body) }));
export const list = asyncHandler(async (req, res) => respond(res, 200, 'Projects loaded', { projects: await projectService.listProjects(req.user.id) }));
export const get = asyncHandler(async (req, res) => respond(res, 200, 'Project loaded', { project: await projectService.getProject(req.params.id, req.user.id) }));
export const update = asyncHandler(async (req, res) => respond(res, 200, 'Project updated', { project: await projectService.updateProject(req.params.id, req.user.id, req.body) }));
export const remove = asyncHandler(async (req, res) => { await projectService.deleteProject(req.params.id, req.user.id); respond(res, 200, 'Project deleted', null); });
export const addMember = asyncHandler(async (req, res) => respond(res, 200, 'Member added', { project: await projectService.addMember(req.params.id, req.user.id, req.body.email) }));
export const removeMember = asyncHandler(async (req, res) => respond(res, 200, 'Member removed', { project: await projectService.removeMember(req.params.id, req.user.id, req.params.userId) }));
