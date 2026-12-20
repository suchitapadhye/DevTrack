import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import jwt from 'jsonwebtoken';
import app from '../app.js';
import { errorHandler } from '../middleware/errorHandler.js';
import { commentCreateSchema, taskCreateSchema, taskQuerySchema, taskStatusSchema } from '../validators/taskValidators.js';

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
});

test('health endpoint returns the standard success envelope', async () => {
  const response = await fetch(`${baseUrl}/api/health`);
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.success, true);
  assert.equal(body.data.status, 'ok');
});

test('task and comment validators reject invalid data and normalize list queries', () => {
  assert.equal(taskCreateSchema.safeParse({ title: 'x', status: 'blocked' }).success, false);
  assert.equal(commentCreateSchema.safeParse({ content: '   ' }).success, false);
  assert.equal(taskStatusSchema.safeParse({ status: 'completed' }).success, true);
  const query = taskQuerySchema.safeParse({ status: 'todo', limit: '5', page: '2', search: 'release' });
  assert.equal(query.success, true);
  assert.equal(query.data.limit, 5);
  assert.equal(query.data.page, 2);
});

test('request validation and authentication reject invalid input without database access', async () => {
  const invalid = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name: 'A', email: 'invalid', password: 'short' })
  });
  assert.equal(invalid.status, 400);
  assert.equal((await invalid.json()).success, false);
  assert.equal((await fetch(`${baseUrl}/api/projects`)).status, 401);
  assert.equal((await fetch(`${baseUrl}/api/dashboard/stats`)).status, 401);
  assert.equal((await fetch(`${baseUrl}/api/projects/not-a-project/tasks`)).status, 401);
  assert.equal((await fetch(`${baseUrl}/api/tasks/not-a-task/comments`)).status, 401);
  assert.equal((await fetch(`${baseUrl}/api/comments/not-a-comment`, { method: 'DELETE' })).status, 401);
  const invalidToken = await fetch(`${baseUrl}/api/projects`, { headers: { authorization: 'Bearer not-a-jwt' } });
  assert.equal(invalidToken.status, 401);
  process.env.JWT_SECRET ||= 'devtrack-test-secret-with-more-than-32-characters';
  const expiredToken = jwt.sign({ sub: '507f1f77bcf86cd799439011' }, process.env.JWT_SECRET, { expiresIn: -1 });
  const expired = await fetch(`${baseUrl}/api/projects`, { headers: { authorization: `Bearer ${expiredToken}` } });
  assert.equal(expired.status, 401);
});

test('production error responses hide raw internal messages', async () => {
  const previousEnvironment = process.env.NODE_ENV;
  const previousConsoleError = console.error;
  let loggedText = '';
  process.env.NODE_ENV = 'production';
  console.error = (...values) => { loggedText = values.map(String).join(' '); };
  const productionApp = express();
  productionApp.get('/internal-error', () => { throw new Error('mongodb://user:secret@private-host'); });
  productionApp.use(errorHandler);
  const testServer = productionApp.listen(0);
  await new Promise((resolve) => testServer.once('listening', resolve));
  try {
    const response = await fetch(`http://127.0.0.1:${testServer.address().port}/internal-error`);
    const body = await response.text();
    assert.equal(response.status, 500);
    assert.equal(body.includes('private-host'), false);
    assert.equal(body.includes('secret'), false);
    assert.equal(body.includes('stack'), false);
    assert.equal(loggedText.includes('private-host'), false);
    assert.equal(loggedText.includes('secret'), false);
  } finally {
    await new Promise((resolve) => testServer.close(resolve));
    console.error = previousConsoleError;
    if (previousEnvironment === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previousEnvironment;
  }
});
