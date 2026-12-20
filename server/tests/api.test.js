import test, { after, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import app from '../app.js';
import User from '../models/User.js';
import Project from '../models/Project.js';
import Task from '../models/Task.js';
import Comment from '../models/Comment.js';
import { registerSchema } from '../validators/authValidators.js';

const databaseUri = process.env.MONGODB_TEST_URI;

if (!databaseUri) {
  test('API integration suite requires MONGODB_TEST_URI (use a dedicated *_test database)', { skip: true }, () => {});
} else {
  const databaseName = new URL(databaseUri).pathname.slice(1).split('/')[0];
  if (!/(?:^|[-_])test$/i.test(databaseName)) {
    throw new Error('MONGODB_TEST_URI must point to a database whose name ends in _test or -test');
  }
  if (process.env.MONGODB_URI && new URL(process.env.MONGODB_URI).pathname === new URL(databaseUri).pathname) {
    throw new Error('MONGODB_TEST_URI must not equal MONGODB_URI');
  }

  let server;
  let baseUrl;
  before(async () => {
    process.env.JWT_SECRET ||= 'devtrack-test-secret-with-more-than-32-characters';
    await mongoose.connect(databaseUri);
    await Promise.all([User.init(), Project.init(), Task.init(), Comment.init()]);
    server = app.listen(0);
    await new Promise((resolve) => server.once('listening', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  after(async () => {
    if (server) await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
  });

  beforeEach(async () => {
    await Promise.all([Comment.deleteMany({}), Task.deleteMany({}), Project.deleteMany({}), User.deleteMany({})]);
  });

  async function request(path, { token, ...options } = {}) {
    const headers = { 'content-type': 'application/json', ...(options.headers || {}) };
    if (token) headers.authorization = `Bearer ${token}`;
    return fetch(`${baseUrl}${path}`, { ...options, headers });
  }

  async function register(name, email) {
    const response = await request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password: 'correct-horse-battery' })
    });
    return { response, body: await response.json() };
  }

  async function createProject(token, name = 'Launch plan') {
    const response = await request('/api/projects', { method: 'POST', token, body: JSON.stringify({ name }) });
    return (await response.json()).data.project;
  }

  async function createTask(projectId, token, input = { title: 'Prepare release notes' }) {
    return request(`/api/projects/${projectId}/tasks`, { method: 'POST', token, body: JSON.stringify(input) });
  }

  test('registration hashes passwords and never returns the hash', async () => {
    const { response, body } = await register('Avery Owner', 'avery@example.test');
    assert.equal(response.status, 201);
    assert.equal(body.success, true);
    assert.ok(body.data.token);
    assert.equal(body.data.user.email, 'avery@example.test');
    assert.equal('password' in body.data.user, false);
    const saved = await User.findOne({ email: 'avery@example.test' }).select('+password');
    assert.notEqual(saved.password, 'correct-horse-battery');
    assert.ok(await bcrypt.compare('correct-horse-battery', saved.password));
    assert.ok(jwt.verify(body.data.token, process.env.JWT_SECRET).exp);
  });

  test('duplicate registration returns 409, including a concurrent duplicate race', async () => {
    await register('Avery Owner', 'avery@example.test');
    const duplicate = await register('Avery Again', 'avery@example.test');
    assert.equal(duplicate.response.status, 409);
    const [first, second] = await Promise.all([
      register('Morgan Member', 'morgan@example.test'),
      register('Morgan Another', 'morgan@example.test')
    ]);
    assert.deepEqual([first.response.status, second.response.status].sort(), [201, 409]);
    assert.equal(await User.countDocuments({ email: 'avery@example.test' }), 1);
    assert.equal(await User.countDocuments({ email: 'morgan@example.test' }), 1);
  });

  test('login succeeds and invalid credentials return 401', async () => {
    await register('Avery Owner', 'avery@example.test');
    const success = await request('/api/auth/login', {
      method: 'POST', body: JSON.stringify({ email: 'AVERY@example.test', password: 'correct-horse-battery' })
    });
    const body = await success.json();
    assert.equal(success.status, 200);
    assert.ok(body.data.token);
    assert.equal('password' in body.data.user, false);
    const failure = await request('/api/auth/login', {
      method: 'POST', body: JSON.stringify({ email: 'avery@example.test', password: 'incorrect-password' })
    });
    assert.equal(failure.status, 401);
  });

  test('invalid registration input and unauthenticated project requests are rejected', async () => {
    const invalid = await request('/api/auth/register', {
      method: 'POST', body: JSON.stringify({ name: 'A', email: 'invalid', password: 'short' })
    });
    assert.equal(invalid.status, 400);
    assert.equal((await request('/api/projects')).status, 401);
    assert.equal((await request('/api/projects', { token: 'not-a-jwt' })).status, 401);
    assert.equal(registerSchema.safeParse({ name: 'Avery', email: 'a@example.test', password: 'long-enough-password' }).success, true);
  });

  test('owners, members and unrelated users have the correct project access', async () => {
    const owner = await register('Avery Owner', 'avery@example.test');
    const member = await register('Morgan Member', 'morgan@example.test');
    const outsider = await register('Jordan Outsider', 'jordan@example.test');
    const created = await request('/api/projects', {
      method: 'POST', token: owner.body.data.token,
      body: JSON.stringify({ name: 'Release plan', description: 'Plan the release' })
    });
    assert.equal(created.status, 201);
    const project = (await created.json()).data.project;
    assert.ok(project.members.some((entry) => entry._id === owner.body.data.user.id));

    assert.equal((await request(`/api/projects/${project._id}`, { token: outsider.body.data.token })).status, 404);
    assert.equal((await request('/api/projects', { token: outsider.body.data.token }).then((r) => r.json())).data.projects.length, 0);
    assert.equal((await request(`/api/projects/${project._id}`, { token: member.body.data.token })).status, 404);

    const added = await request(`/api/projects/${project._id}/members`, {
      method: 'POST', token: owner.body.data.token, body: JSON.stringify({ email: 'morgan@example.test' })
    });
    assert.equal(added.status, 200);
    assert.equal((await request(`/api/projects/${project._id}`, { token: member.body.data.token })).status, 200);
    assert.equal((await request('/api/projects', { token: member.body.data.token }).then((r) => r.json())).data.projects.length, 1);

    assert.equal((await request(`/api/projects/${project._id}`, {
      method: 'PUT', token: member.body.data.token, body: JSON.stringify({ name: 'IDOR attempt' })
    })).status, 404);
    assert.equal((await request(`/api/projects/${project._id}`, { method: 'DELETE', token: member.body.data.token })).status, 404);
    assert.equal((await request(`/api/projects/${project._id}/members`, {
      method: 'POST', token: member.body.data.token, body: JSON.stringify({ email: 'jordan@example.test' })
    })).status, 404);

    const assignedTaskResponse = await createTask(project._id, owner.body.data.token, { title: 'Assignment cleanup', assignedTo: member.body.data.user.id });
    const assignedTask = (await assignedTaskResponse.json()).data.task;
    assert.equal((await request(`/api/projects/${project._id}/members/${member.body.data.user.id}`, {
      method: 'DELETE', token: owner.body.data.token
    })).status, 200);
    assert.equal((await request(`/api/projects/${project._id}`, { token: member.body.data.token })).status, 404);
    const assignmentAfterRemoval = await request(`/api/tasks/${assignedTask._id}`, { token: owner.body.data.token });
    assert.equal((await assignmentAfterRemoval.json()).data.task.assignedTo, null);
    assert.equal((await request(`/api/projects/${project._id}/members/${owner.body.data.user.id.toUpperCase()}`, {
      method: 'DELETE', token: owner.body.data.token
    })).status, 400);

    assert.equal((await request(`/api/projects/${project._id}`, {
      method: 'PUT', token: owner.body.data.token, body: JSON.stringify({ name: 'Release v2' })
    })).status, 200);
  });

  test('owners can delete projects and invalid project data is rejected', async () => {
    const owner = await register('Avery Owner', 'avery@example.test');
    const created = await request('/api/projects', {
      method: 'POST', token: owner.body.data.token, body: JSON.stringify({ name: 'Launch' })
    });
    const projectId = (await created.json()).data.project._id;
    const invalid = await request(`/api/projects/${projectId}`, {
      method: 'PUT', token: owner.body.data.token, body: JSON.stringify({ name: 'x' })
    });
    assert.equal(invalid.status, 400);
    const removed = await request(`/api/projects/${projectId}`, { method: 'DELETE', token: owner.body.data.token });
    assert.equal(removed.status, 200);
    assert.equal((await request(`/api/projects/${projectId}`, { token: owner.body.data.token })).status, 404);
  });

  test('member additions are atomic, reject duplicate/nonexistent members and invalid IDs', async () => {
    const owner = await register('Avery Owner', 'avery@example.test');
    await register('Morgan Member', 'morgan@example.test');
    const created = await request('/api/projects', {
      method: 'POST', token: owner.body.data.token, body: JSON.stringify({ name: 'Launch' })
    });
    const projectId = (await created.json()).data.project._id;
    const add = () => request(`/api/projects/${projectId}/members`, {
      method: 'POST', token: owner.body.data.token, body: JSON.stringify({ email: 'morgan@example.test' })
    });
    const concurrent = await Promise.all([add(), add()]);
    assert.deepEqual(concurrent.map((response) => response.status).sort(), [200, 409]);
    assert.equal(await Project.countDocuments({ _id: projectId, members: { $in: [owner.body.data.user.id] } }), 1);
    assert.equal((await request(`/api/projects/${projectId}/members`, {
      method: 'POST', token: owner.body.data.token, body: JSON.stringify({ email: 'missing@example.test' })
    })).status, 404);
    assert.equal((await request('/api/projects/not-an-id', { token: owner.body.data.token })).status, 400);
    assert.equal((await request(`/api/projects/${projectId}/members/not-an-id`, {
      method: 'DELETE', token: owner.body.data.token
    })).status, 400);
  });

  test('tasks validate project and assignee references, then list with filtering, search, sorting and pagination', async () => {
    const owner = await register('Avery Owner', 'avery@example.test');
    const member = await register('Morgan Member', 'morgan@example.test');
    const outsider = await register('Jordan Outsider', 'jordan@example.test');
    const project = await createProject(owner.body.data.token);
    await request(`/api/projects/${project._id}/members`, { method: 'POST', token: owner.body.data.token, body: JSON.stringify({ email: 'morgan@example.test' }) });
    const badId = await createTask('not-a-project-id', owner.body.data.token);
    assert.equal(badId.status, 400);
    const missingProject = await createTask('507f1f77bcf86cd799439011', owner.body.data.token);
    assert.equal(missingProject.status, 404);
    const invalidTask = await createTask(project._id, owner.body.data.token, { title: 'x', status: 'blocked' });
    assert.equal(invalidTask.status, 400);
    const invalidAssignee = await createTask(project._id, owner.body.data.token, { title: 'Invalid assignment', assignedTo: outsider.body.data.user.id });
    assert.equal(invalidAssignee.status, 400);

    const first = await createTask(project._id, owner.body.data.token, { title: 'Write release notes', status: 'todo', priority: 'high', assignedTo: member.body.data.user.id, dueDate: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString() });
    const second = await createTask(project._id, owner.body.data.token, { title: 'Review launch checklist', status: 'in_progress', priority: 'low', dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() });
    assert.equal(first.status, 201); assert.equal(second.status, 201);
    const firstBody = (await first.json()).data.task;
    assert.equal(firstBody.status, 'todo');
    assert.equal(firstBody.priority, 'high');
    assert.equal((await request(`/api/projects/${project._id}/tasks?status=todo&priority=high&search=release&limit=1`, { token: member.body.data.token }).then((r) => r.json())).data.pagination.total, 1);
    assert.equal((await request(`/api/projects/${project._id}/tasks?assignedTo=${member.body.data.user.id}`, { token: owner.body.data.token }).then((r) => r.json())).data.tasks.length, 1);
    assert.equal((await request(`/api/projects/${project._id}/tasks?page=2&limit=1`, { token: owner.body.data.token }).then((r) => r.json())).data.tasks.length, 1);
    const sorted = await request(`/api/projects/${project._id}/tasks?sortBy=dueDate&order=asc`, { token: owner.body.data.token }).then((r) => r.json());
    assert.deepEqual(sorted.data.tasks.map((task) => task.title), ['Review launch checklist', 'Write release notes']);
    assert.equal((await request(`/api/projects/${project._id}/tasks`, { token: outsider.body.data.token })).status, 404);
    assert.equal((await request('/api/tasks/not-a-task', { token: owner.body.data.token })).status, 400);
  });

  test('task edit and status permissions protect unrelated users while allowing assignees to change status', async () => {
    const owner = await register('Avery Owner', 'avery@example.test');
    const member = await register('Morgan Member', 'morgan@example.test');
    const outsider = await register('Jordan Outsider', 'jordan@example.test');
    const project = await createProject(owner.body.data.token);
    await request(`/api/projects/${project._id}/members`, { method: 'POST', token: owner.body.data.token, body: JSON.stringify({ email: 'morgan@example.test' }) });
    const created = await createTask(project._id, owner.body.data.token, { title: 'Assigned work', assignedTo: member.body.data.user.id });
    const task = (await created.json()).data.task;
    assert.equal((await request(`/api/tasks/${task._id}`, { token: outsider.body.data.token })).status, 404);
    assert.equal((await request(`/api/tasks/${task._id}`, { method: 'PUT', token: member.body.data.token, body: JSON.stringify({ title: 'Forbidden edit' }) })).status, 403);
    const status = await request(`/api/tasks/${task._id}/status`, { method: 'PATCH', token: member.body.data.token, body: JSON.stringify({ status: 'in_progress' }) });
    assert.equal(status.status, 200);
    assert.equal((await status.json()).data.task.status, 'in_progress');
    assert.equal((await request(`/api/tasks/${task._id}`, { method: 'DELETE', token: member.body.data.token })).status, 403);
    assert.equal((await request(`/api/tasks/${task._id}`, { method: 'PUT', token: owner.body.data.token, body: JSON.stringify({ title: 'Owner edit' }) })).status, 200);
    assert.equal((await request(`/api/tasks/${task._id}/status`, { method: 'PATCH', token: outsider.body.data.token, body: JSON.stringify({ status: 'completed' }) })).status, 404);
  });

  test('comments are visible to project members and deletable only by author or project owner', async () => {
    const owner = await register('Avery Owner', 'avery@example.test');
    const member = await register('Morgan Member', 'morgan@example.test');
    const otherMember = await register('Taylor Member', 'taylor@example.test');
    const project = await createProject(owner.body.data.token);
    for (const email of ['morgan@example.test', 'taylor@example.test']) await request(`/api/projects/${project._id}/members`, { method: 'POST', token: owner.body.data.token, body: JSON.stringify({ email }) });
    const taskResponse = await createTask(project._id, owner.body.data.token);
    const task = (await taskResponse.json()).data.task;
    const commentResponse = await request(`/api/tasks/${task._id}/comments`, { method: 'POST', token: member.body.data.token, body: JSON.stringify({ content: 'I will take this.' }) });
    assert.equal(commentResponse.status, 201);
    const comment = (await commentResponse.json()).data.comment;
    assert.equal(comment.author.name, 'Morgan Member');
    assert.equal((await request(`/api/tasks/${task._id}/comments`, { token: otherMember.body.data.token }).then((r) => r.json())).data.comments.length, 1);
    assert.equal((await request(`/api/tasks/${task._id}/comments`, { method: 'POST', token: member.body.data.token, body: JSON.stringify({ content: ' ' }) })).status, 400);
    assert.equal((await request(`/api/comments/${comment._id}`, { method: 'DELETE', token: otherMember.body.data.token })).status, 403);
    assert.equal((await request(`/api/comments/${comment._id}`, { method: 'DELETE', token: owner.body.data.token })).status, 200);

    const secondComment = await request(`/api/tasks/${task._id}/comments`, { method: 'POST', token: member.body.data.token, body: JSON.stringify({ content: 'Another update' }) });
    const secondId = (await secondComment.json()).data.comment._id;
    assert.equal((await request(`/api/comments/${secondId}`, { method: 'DELETE', token: member.body.data.token })).status, 200);
  });

  test('task and project deletion cascade through associated comments', async () => {
    const owner = await register('Avery Owner', 'avery@example.test');
    const project = await createProject(owner.body.data.token);
    const taskResponse = await createTask(project._id, owner.body.data.token);
    const task = (await taskResponse.json()).data.task;
    await request(`/api/tasks/${task._id}/comments`, { method: 'POST', token: owner.body.data.token, body: JSON.stringify({ content: 'Task comment' }) });
    assert.equal((await request(`/api/tasks/${task._id}`, { method: 'DELETE', token: owner.body.data.token })).status, 200);
    assert.equal(await Comment.countDocuments({ task: task._id }), 0);

    const secondTaskResponse = await createTask(project._id, owner.body.data.token, { title: 'Second task' });
    const secondTask = (await secondTaskResponse.json()).data.task;
    await request(`/api/tasks/${secondTask._id}/comments`, { method: 'POST', token: owner.body.data.token, body: JSON.stringify({ content: 'Project comment' }) });
    assert.equal((await request(`/api/projects/${project._id}`, { method: 'DELETE', token: owner.body.data.token })).status, 200);
    assert.equal(await Task.countDocuments({ project: project._id }), 0);
    assert.equal(await Comment.countDocuments({ task: secondTask._id }), 0);
  });

  test('dashboard statistics and task lists include only accessible project data', async () => {
    const owner = await register('Avery Owner', 'avery@example.test');
    const member = await register('Morgan Member', 'morgan@example.test');
    const outsider = await register('Jordan Outsider', 'jordan@example.test');
    const project = await createProject(owner.body.data.token, 'Shared project');
    const privateProject = await createProject(outsider.body.data.token, 'Private project');
    await request(`/api/projects/${project._id}/members`, { method: 'POST', token: owner.body.data.token, body: JSON.stringify({ email: 'morgan@example.test' }) });
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    await createTask(project._id, owner.body.data.token, { title: 'Overdue task', dueDate: yesterday });
    await createTask(project._id, owner.body.data.token, { title: 'Upcoming task', status: 'in_progress', dueDate: tomorrow });
    await createTask(project._id, owner.body.data.token, { title: 'Completed task', status: 'completed', dueDate: yesterday });
    await createTask(privateProject._id, outsider.body.data.token, { title: 'Private task' });

    const response = await request('/api/dashboard/stats', { token: member.body.data.token });
    assert.equal(response.status, 200);
    const data = (await response.json()).data;
    assert.deepEqual(data.stats, { totalProjects: 1, totalTasks: 3, completed: 1, inProgress: 1, todo: 1, overdue: 1 });
    assert.equal(data.projects[0].taskCount, 3);
    assert.equal(data.projects[0].completedTaskCount, 1);
    assert.equal(data.projects[0].progress, 33);
    assert.equal(data.recentTasks.length, 3);
    assert.deepEqual(data.upcomingTasks.map((task) => task.title).sort(), ['Overdue task', 'Upcoming task']);
    assert.equal(data.upcomingTasks.find((task) => task.title === 'Overdue task').status, 'todo');
    assert.equal(data.upcomingTasks.find((task) => task.title === 'Upcoming task').priority, 'medium');
  });

  test('dashboard returns empty real-data results for users without projects', async () => {
    const user = await register('Avery New', 'avery@example.test');
    const response = await request('/api/dashboard/stats', { token: user.body.data.token });
    assert.equal(response.status, 200);
    assert.deepEqual((await response.json()).data, {
      stats: { totalProjects: 0, totalTasks: 0, completed: 0, inProgress: 0, todo: 0, overdue: 0 },
      projects: [], recentTasks: [], upcomingTasks: []
    });
  });
}
