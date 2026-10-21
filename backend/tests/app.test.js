import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import app from '../server.js';

let server;
let baseUrl;

before(async () => {
  server = createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

test('health reports unavailable until the database is connected', async () => {
  const response = await fetch(`${baseUrl}/api/health`);
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), {
    status: 'unavailable',
    database: 'disconnected',
  });
});

test('unknown API paths return a safe JSON 404', async () => {
  const response = await fetch(`${baseUrl}/api/does-not-exist`);
  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { message: 'Route not found' });
});

test('malformed JSON returns a client error instead of an internal error', async () => {
  const response = await fetch(`${baseUrl}/api/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{',
  });
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { message: 'Request body contains invalid JSON' });
});

test('null authentication request bodies return validation errors', async () => {
  for (const path of ['/api/users', '/api/users/login']) {
    const response = await fetch(`${baseUrl}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: 'null',
    });
    assert.equal(response.status, 400, `${path} should reject a null JSON body`);
    assert.deepEqual(await response.json(), { message: 'Request body must be a JSON object' });
  }
});

test('protected workflows reject requests without a bearer token', async () => {
  const requests = [
    ['GET', '/api/users/profile'],
    ['GET', '/api/trees/reports/mine'],
    ['GET', '/api/adoptions/mine'],
    ['GET', '/api/notifications'],
    ['POST', '/api/uploads'],
  ];

  for (const [method, path] of requests) {
    const response = await fetch(`${baseUrl}${path}`, { method });
    assert.equal(response.status, 401, `${method} ${path} must require authentication`);
  }
});
