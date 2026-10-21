import test from 'node:test';
import assert from 'node:assert/strict';
import { validateEnvironment } from '../config/env.js';
import {
  validateConditionReport,
  validateCredentials,
  validateMaintenanceTask,
  validateRegistration,
  validateTaskCompletion,
  validateTreeIdentifier,
  validateTreeInput,
} from '../utils/validation.js';
import { getImageExtension } from '../utils/imageValidation.js';
import { parseTreeQrValue } from '../../frontend/src/utils/treeQr.js';

test('environment validation requires database and strong JWT configuration', () => {
  assert.throws(() => validateEnvironment({}), /MONGO_URI, JWT_SECRET/);
  assert.throws(
    () => validateEnvironment({ MONGO_URI: 'mongodb://localhost/db', JWT_SECRET: 'short' }),
    /at least 32 characters/
  );
  assert.equal(validateEnvironment({
    MONGO_URI: 'mongodb://localhost/db',
    JWT_SECRET: 'x'.repeat(32),
    PORT: '5001',
  }).port, 5001);
});

test('registration rejects privilege-bearing roles and invalid coordinates', () => {
  const valid = { name: 'Sample User', email: 'user@example.com', password: 'password123' };
  assert.equal(validateRegistration(valid), null);
  assert.match(validateRegistration({ ...valid, role: 'officer' }), /assigned by an administrator/);
  assert.match(validateRegistration({ ...valid, latitude: 91, longitude: 0 }), /valid range/);
  assert.match(validateRegistration({ ...valid, latitude: 10 }), /required together/);
});

test('credentials are normalized and validated', () => {
  assert.equal(validateCredentials({ email: ' user@example.com ', password: 'password' }), null);
  assert.match(validateCredentials({ email: 'invalid', password: 'password' }), /valid email/);
});

test('tree and report inputs reject invalid values', () => {
  const tree = {
    species: 'Neem',
    plantationDate: '2025-01-01',
    latitude: 17.4,
    longitude: 78.5,
    locationType: 'roadside',
    photoUrl: '/uploads/tree-id.jpg',
  };
  assert.equal(validateTreeInput(tree), null);
  assert.match(validateTreeInput({ ...tree, longitude: 181 }), /valid range/);
  assert.match(validateConditionReport({ status: 'Unknown' }), /valid tree condition/);
  assert.equal(validateConditionReport({
    status: 'Damaged',
    comment: 'Broken branch',
    photoUrl: '/uploads/report-id.webp',
  }), null);
  assert.equal(validateConditionReport({ status: 'Healthy', photoUrl: '/uploads/image-id.jpg' }), null);
});

test('image upload accepts only recognized JPEG, PNG, and WebP signatures', () => {
  assert.equal(getImageExtension(Buffer.from([0xff, 0xd8, 0xff, 0x00])), 'jpg');
  assert.equal(getImageExtension(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])), 'png');
  assert.equal(getImageExtension(Buffer.from('RIFFxxxxWEBP')), 'webp');
  assert.equal(getImageExtension(Buffer.from('<svg/>')), null);
});

test('tree identifiers and QR values are strictly validated', () => {
  assert.equal(validateTreeIdentifier('a1b2c3d4e5'), null);
  assert.equal(validateTreeIdentifier('507f1f77bcf86cd799439011'), null);
  assert.match(validateTreeIdentifier('../bad'), /valid QR code ID/);
  assert.equal(parseTreeQrValue('a1b2c3d4e5'), 'a1b2c3d4e5');
  assert.equal(parseTreeQrValue('https://treeorbit.example/tree/a1b2c3d4e5'), 'a1b2c3d4e5');
  assert.equal(parseTreeQrValue('https://treeorbit.example/report?id=507f1f77bcf86cd799439011'), '507f1f77bcf86cd799439011');
  assert.equal(parseTreeQrValue('https://treeorbit.example/tree/not-a-tree'), null);
  assert.equal(parseTreeQrValue('javascript:alert(1)'), null);
});

test('maintenance requests require complete, valid task and completion data', () => {
  const task = {
    qrCodeId: 'a1b2c3d4e5',
    title: 'Water sapling',
    description: 'Water the newly planted tree.',
    taskType: 'watering',
    priority: 'normal',
  };
  assert.equal(validateMaintenanceTask(task), null);
  assert.match(validateMaintenanceTask({ ...task, qrCodeId: 'not-valid' }), /valid tree QR code/);
  assert.match(validateMaintenanceTask({ ...task, priority: 'urgent-ish' }), /valid task priority/);
  assert.equal(validateTaskCompletion({ completionDetails: 'Watered the tree and checked the soil.' }), null);
  assert.match(validateTaskCompletion({ completionDetails: 'Done' }), /between 5 and 2000/);
});
