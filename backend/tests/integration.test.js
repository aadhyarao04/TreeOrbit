import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { randomUUID } from 'node:crypto';
import { unlink } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import test, { after, before, describe } from 'node:test';
import app from '../server.js';
import Adoption from '../models/Adoption.js';
import ConditionReport from '../models/ConditionReport.js';
import MaintenanceTask from '../models/MaintenanceTask.js';
import Notification from '../models/Notification.js';
import Tree from '../models/Tree.js';
import User from '../models/User.js';
import generateToken from '../utils/generateToken.js';

const testUri = process.env.TREEORBIT_TEST_MONGO_URI;
const uploadsDirectory = fileURLToPath(new URL('../uploads/', import.meta.url));

if (!testUri) {
  test('MongoDB integration suite requires TREEORBIT_TEST_MONGO_URI', { skip: true }, () => {});
} else {
  describe('isolated MongoDB API integration', () => {
    let server;
    let baseUrl;
    let databaseName;
    let ownsDatabase = false;
    let citizen;
    let registeredTreeId;
    let volunteer;
    let secondVolunteer;
    let officer;
    let tokens;
    const uploadedFiles = [];

    const request = async (method, route, { token, body, headers = {} } = {}) => {
      const response = await fetch(`${baseUrl}/api${route}`, {
        method,
        headers: {
          ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...headers,
        },
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      });
      const responseBody = response.status === 204 ? null : await response.json();
      return { response, data: responseBody };
    };

    const register = async (email, role = 'citizen') => {
      const { response, data } = await request('POST', '/users', {
        body: { name: 'Integration Test User', email, password: 'integration-password-1', role },
      });
      assert.equal(response.status, 201);
      return data;
    };

    const createTree = async (token, species) => {
      const { response, data } = await request('POST', '/trees', {
        token,
        body: {
          species,
          plantationDate: '2025-02-01',
          latitude: 17.385,
          longitude: 78.4867,
          locationType: 'roadside',
          photoUrl: 'https://example.test/tree.jpg',
        },
      });
      assert.equal(response.status, 201);
      return data;
    };

    before(async () => {
      const parsedUri = new URL(testUri);
      databaseName = decodeURIComponent(parsedUri.pathname.slice(1));
      assert.match(databaseName, /^treeorbit_test_[a-f0-9]{32}$/, 'test database must use a unique disposable name');
      assert.ok(['localhost', '127.0.0.1', '[::1]', '::1'].includes(parsedUri.hostname), 'integration tests only connect to local MongoDB');
      assert.ok(process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 32, 'JWT_SECRET must be configured');

      const client = new mongoose.mongo.MongoClient(testUri, { serverSelectionTimeoutMS: 5000 });
      await client.connect();
      const existingCollections = await client.db(databaseName).listCollections().toArray();
      await client.close();
      assert.equal(existingCollections.length, 0, 'refusing to use a non-empty integration database');
      ownsDatabase = true;
      await mongoose.connect(testUri, { serverSelectionTimeoutMS: 5000 });
      await Promise.all([
        User.init(),
        Tree.init(),
        ConditionReport.init(),
        Adoption.init(),
        MaintenanceTask.init(),
        Notification.init(),
      ]);

      server = createServer(app);
      await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', resolve);
      });
      baseUrl = `http://127.0.0.1:${server.address().port}`;
      tokens = {};
    });

    after(async () => {
      if (server) {
        await new Promise((resolve, reject) => {
          server.close((error) => (error ? reject(error) : resolve()));
        });
      }
      for (const filename of uploadedFiles) {
        await unlink(path.join(uploadsDirectory, filename));
      }
      if (ownsDatabase && mongoose.connection.readyState === 1) {
        assert.match(databaseName, /^treeorbit_test_[a-f0-9]{32}$/);
        await mongoose.connection.dropDatabase();
      }
      await mongoose.disconnect();
    });

    test('registration, login, password hashing, and token expiry are enforced', async () => {
      const email = `citizen-${randomUUID()}@example.test`;
      const registered = await register(email);
      assert.equal(registered.role, 'citizen');
      assert.ok(registered.token);
      assert.equal(Object.hasOwn(registered, 'password'), false);
      citizen = await User.findById(registered._id);
      assert.ok(citizen.password !== 'integration-password-1');
      assert.equal(await bcrypt.compare('integration-password-1', citizen.password), true);
      tokens = { citizen: registered.token };

      const blockedPromotion = await request('POST', '/users', {
        body: { name: 'Role Escalation', email: `role-${randomUUID()}@example.test`, password: 'integration-password-1', role: 'officer' },
      });
      assert.equal(blockedPromotion.response.status, 400);

      const duplicate = await request('POST', '/users', {
        body: { name: 'Duplicate User', email: email.toUpperCase(), password: 'integration-password-1' },
      });
      assert.equal(duplicate.response.status, 409);

      const successfulLogin = await request('POST', '/users/login', {
        body: { email, password: 'integration-password-1' },
      });
      assert.equal(successfulLogin.response.status, 200);
      const failedLogin = await request('POST', '/users/login', {
        body: { email, password: 'incorrect-password' },
      });
      assert.equal(failedLogin.response.status, 401);

      const second = await register(`second-${randomUUID()}@example.test`);
      const promoted = await User.findByIdAndUpdate(second._id, { role: 'volunteer' }, { returnDocument: 'after' });
      volunteer = promoted;
      const secondVolunteerAccount = await register(`second-volunteer-${randomUUID()}@example.test`);
      secondVolunteer = await User.findByIdAndUpdate(
        secondVolunteerAccount._id,
        { role: 'volunteer' },
        { returnDocument: 'after' }
      );
      const officerAccount = await register(`officer-${randomUUID()}@example.test`);
      officer = await User.findByIdAndUpdate(officerAccount._id, { role: 'officer' }, { returnDocument: 'after' });
      tokens.volunteer = generateToken(volunteer._id, volunteer.role);
      tokens.secondVolunteer = generateToken(secondVolunteer._id, secondVolunteer.role);
      tokens.officer = generateToken(officer._id, officer.role);

      const expiredToken = jwt.sign({ id: citizen._id }, process.env.JWT_SECRET, { expiresIn: '1ms' });
      await new Promise((resolve) => setTimeout(resolve, 10));
      const expiredRequest = await request('GET', '/users/profile', { token: expiredToken });
      assert.equal(expiredRequest.response.status, 401);
      const invalidRequest = await request('GET', '/users/profile', { token: `${registered.token}invalid` });
      assert.equal(invalidRequest.response.status, 401);
    });

    test('tree registration permissions, listing, filtering, detail, and profile are consistent', async () => {
      const forbiddenCreate = await request('POST', '/trees', {
        token: tokens.citizen,
        body: { species: 'Neem', plantationDate: '2025-02-01', latitude: 17, longitude: 78, locationType: 'roadside', photoUrl: 'https://example.test/tree.jpg' },
      });
      assert.equal(forbiddenCreate.response.status, 403);

      const invalidCoordinates = await request('POST', '/trees', {
        token: tokens.volunteer,
        body: { species: 'Neem', plantationDate: '2025-02-01', latitude: 91, longitude: 78, locationType: 'roadside', photoUrl: 'https://example.test/tree.jpg' },
      });
      assert.equal(invalidCoordinates.response.status, 400);

      const tree = await createTree(tokens.volunteer, 'Integration Neem');
      registeredTreeId = tree.qrCodeId;
      const list = await request('GET', '/trees?page=1&limit=1&search=Integration%20Neem');
      assert.equal(list.response.status, 200);
      assert.equal(list.data.trees.length, 1);
      assert.equal(list.data.pagination.total, 1);
      const filtered = await request('GET', '/trees?status=Dead');
      assert.equal(filtered.response.status, 200);
      assert.equal(filtered.data.trees.some((item) => item.qrCodeId === tree.qrCodeId), false);
      const details = await request('GET', `/trees/${encodeURIComponent(tree.qrCodeId)}`);
      assert.equal(details.response.status, 200);
      assert.equal(details.data.species, 'Integration Neem');
      const unknownTree = await request('GET', '/trees/ffffffffaa');
      assert.equal(unknownTree.response.status, 404);
      const malformedTree = await request('GET', '/trees/not-a-tree-id');
      assert.equal(malformedTree.response.status, 400);

      const citizenProfile = await request('GET', '/users/profile', { token: tokens.citizen });
      assert.equal(citizenProfile.response.status, 200);
      assert.equal(Object.hasOwn(citizenProfile.data, 'password'), false);
      const officerStatsBlocked = await request('GET', '/trees/stats', { token: tokens.citizen });
      assert.equal(officerStatsBlocked.response.status, 403);
      const officerStats = await request('GET', '/trees/stats', { token: tokens.officer });
      assert.equal(officerStats.response.status, 200);
      assert.ok(officerStats.data.total >= 1);
    });

    test('report review is permission-checked, updates tree state, and notifies users', async () => {
      const tree = await Tree.findOne({ qrCodeId: registeredTreeId });
      const submit = await request('POST', `/trees/${tree._id}/reports`, {
        token: tokens.citizen,
        body: { status: 'Needs Water', comment: 'Integration report', photoUrl: 'https://example.test/report.jpg' },
      });
      assert.equal(submit.response.status, 201);
      assert.equal(submit.data.reviewStatus, 'pending');
      assert.equal((await Tree.findById(tree._id)).status, 'Healthy');
      const qrSubmission = await request('POST', `/trees/${tree.qrCodeId}/reports`, {
        token: tokens.volunteer,
        body: { status: 'Damaged', comment: 'QR report path', photoUrl: 'https://example.test/qr-report.jpg' },
      });
      assert.equal(qrSubmission.response.status, 201);

      const mine = await request('GET', '/trees/reports/mine', { token: tokens.citizen });
      assert.equal(mine.response.status, 200);
      assert.ok(mine.data.some((report) => report._id === submit.data._id));
      const privateReports = await request('GET', '/trees/reports/mine', { token: tokens.volunteer });
      assert.equal(privateReports.data.some((report) => report._id === submit.data._id), false);
      const officerQueue = await request('GET', '/trees/reports', { token: tokens.officer });
      assert.ok(officerQueue.data.some((report) => report._id === submit.data._id));
      const citizenQueue = await request('GET', '/trees/reports', { token: tokens.citizen });
      assert.equal(citizenQueue.response.status, 403);

      const notification = await Notification.findOne({ user: officer._id, report: submit.data._id });
      assert.ok(notification);
      const unauthorizedRead = await request('PATCH', `/notifications/${notification._id}/read`, { token: tokens.citizen });
      assert.equal(unauthorizedRead.response.status, 404);

      const forbiddenReview = await request('PATCH', `/trees/reports/${submit.data._id}/review`, {
        token: tokens.citizen,
        body: { decision: 'verified' },
      });
      assert.equal(forbiddenReview.response.status, 403);
      const review = await request('PATCH', `/trees/reports/${submit.data._id}/review`, {
        token: tokens.officer,
        body: { decision: 'verified' },
      });
      assert.equal(review.response.status, 200);
      assert.equal((await Tree.findById(tree._id)).status, 'Needs Water');
      const duplicateReview = await request('PATCH', `/trees/reports/${submit.data._id}/review`, {
        token: tokens.officer,
        body: { decision: 'rejected' },
      });
      assert.equal(duplicateReview.response.status, 409);
      const submitterNotification = await Notification.findOne({ user: citizen._id, report: submit.data._id });
      assert.ok(submitterNotification);

      const orphanReport = await ConditionReport.create({
        tree: new mongoose.Types.ObjectId(),
        submittedBy: citizen._id,
        status: 'Damaged',
        photoUrl: 'https://example.test/orphan.jpg',
      });
      const orphanReview = await request('PATCH', `/trees/reports/${orphanReport._id}/review`, {
        token: tokens.officer,
        body: { decision: 'verified' },
      });
      assert.equal(orphanReview.response.status, 404);
      assert.equal((await ConditionReport.findById(orphanReport._id)).reviewStatus, 'pending');
    });

    test('adoption ownership and concurrent single-adopter constraint are enforced', async () => {
      const tree = await createTree(tokens.volunteer, 'Integration Adoption Tree');
      const invalidPagination = await request('GET', '/adoptions/available?page=0', {
        token: tokens.citizen,
      });
      assert.equal(invalidPagination.response.status, 400);
      const availableBefore = await request(
        'GET',
        `/adoptions/available?page=1&limit=1&search=${tree.qrCodeId}`,
        {
        token: tokens.citizen,
        }
      );
      assert.equal(availableBefore.response.status, 200);
      assert.equal(availableBefore.data.pagination.total, 1);
      assert.equal(availableBefore.data.trees[0].qrCodeId, tree.qrCodeId);
      const [first, second] = await Promise.all([
        request('POST', `/adoptions/${tree._id}`, { token: tokens.citizen }),
        request('POST', `/adoptions/${tree._id}`, { token: tokens.volunteer }),
      ]);
      assert.deepEqual([first.response.status, second.response.status].sort(), [201, 409]);
      const availableDuring = await request(
        'GET',
        `/adoptions/available?search=${tree.qrCodeId}`,
        { token: tokens.citizen }
      );
      assert.equal(availableDuring.data.pagination.total, 0);
      const created = first.response.status === 201 ? first : second;
      const ownerToken = first.response.status === 201 ? tokens.citizen : tokens.volunteer;
      const otherToken = first.response.status === 201 ? tokens.volunteer : tokens.citizen;

      const mine = await request('GET', '/adoptions/mine', { token: ownerToken });
      assert.ok(mine.data.some((adoption) => adoption.tree.qrCodeId === tree.qrCodeId));
      const unauthorizedEnd = await request('DELETE', `/adoptions/${created.data._id}`, { token: otherToken });
      assert.equal(unauthorizedEnd.response.status, 403);
      const concurrentEndings = await Promise.all([
        request('DELETE', `/adoptions/${created.data._id}`, { token: ownerToken }),
        request('DELETE', `/adoptions/${created.data._id}`, { token: ownerToken }),
      ]);
      assert.deepEqual(concurrentEndings.map(({ response }) => response.status).sort(), [200, 409]);
      assert.equal(concurrentEndings.find(({ response }) => response.status === 200).data.status, 'ended');
      const availableAfter = await request(
        'GET',
        `/adoptions/available?search=${tree.qrCodeId}`,
        { token: tokens.citizen }
      );
      assert.equal(availableAfter.data.pagination.total, 1);
    });

    test('maintenance tasks enforce officer assignment, volunteer ownership, transitions, and review', async () => {
      const tree = await createTree(tokens.volunteer, 'Integration Maintenance Tree');
      const taskInput = {
        qrCodeId: tree.qrCodeId,
        title: 'Water young tree',
        description: 'Water the tree and check the soil moisture.',
        taskType: 'watering',
        priority: 'high',
      };
      const forbiddenCreate = await request('POST', '/maintenance', {
        token: tokens.citizen,
        body: taskInput,
      });
      assert.equal(forbiddenCreate.response.status, 403);
      const invalidTree = await request('POST', '/maintenance', {
        token: tokens.officer,
        body: { ...taskInput, qrCodeId: 'bad-id' },
      });
      assert.equal(invalidTree.response.status, 400);

      const created = await request('POST', '/maintenance', {
        token: tokens.officer,
        body: taskInput,
      });
      assert.equal(created.response.status, 201);
      assert.equal(created.data.status, 'pending');
      const citizenList = await request('GET', '/maintenance', { token: tokens.citizen });
      assert.equal(citizenList.response.status, 403);
      const officerList = await request('GET', '/maintenance?page=1&limit=10', { token: tokens.officer });
      assert.ok(officerList.data.tasks.some(({ _id }) => _id === created.data._id));
      assert.deepEqual(officerList.data.summary, { open: 1, awaitingReview: 0, verified: 0 });
      const volunteerSearch = await request(
        'GET',
        `/maintenance/volunteers?search=${encodeURIComponent(volunteer.email)}`,
        { token: tokens.officer }
      );
      assert.equal(volunteerSearch.data.pagination.total, 1);
      assert.equal(volunteerSearch.data.volunteers[0]._id, volunteer._id.toString());
      const volunteerListBeforeAssignment = await request('GET', '/maintenance', { token: tokens.volunteer });
      assert.equal(volunteerListBeforeAssignment.data.pagination.total, 0);

      const ineligibleAssignment = await request('PATCH', `/maintenance/${created.data._id}/assign`, {
        token: tokens.officer,
        body: { assignedTo: citizen._id.toString() },
      });
      assert.equal(ineligibleAssignment.response.status, 400);
      const assignment = await request('PATCH', `/maintenance/${created.data._id}/assign`, {
        token: tokens.officer,
        body: { assignedTo: volunteer._id.toString() },
      });
      assert.equal(assignment.response.status, 200);
      assert.equal(assignment.data.status, 'assigned');
      assert.ok(await Notification.findOne({
        user: volunteer._id,
        maintenanceTask: created.data._id,
      }));

      const assignedTasks = await request('GET', '/maintenance', { token: tokens.volunteer });
      assert.equal(assignedTasks.data.pagination.total, 1);
      const otherVolunteerTasks = await request('GET', '/maintenance', { token: tokens.secondVolunteer });
      assert.equal(otherVolunteerTasks.data.pagination.total, 0);
      const unauthorizedStart = await request('PATCH', `/maintenance/${created.data._id}/start`, {
        token: tokens.secondVolunteer,
      });
      assert.equal(unauthorizedStart.response.status, 404);

      const start = await request('PATCH', `/maintenance/${created.data._id}/start`, {
        token: tokens.volunteer,
      });
      assert.equal(start.response.status, 200);
      assert.equal(start.data.status, 'in_progress');
      const duplicateStart = await request('PATCH', `/maintenance/${created.data._id}/start`, {
        token: tokens.volunteer,
      });
      assert.equal(duplicateStart.response.status, 409);
      const invalidCompletion = await request('PATCH', `/maintenance/${created.data._id}/complete`, {
        token: tokens.volunteer,
        body: { completionDetails: 'done' },
      });
      assert.equal(invalidCompletion.response.status, 400);

      const completion = await request('PATCH', `/maintenance/${created.data._id}/complete`, {
        token: tokens.volunteer,
        body: { completionDetails: 'Watered the tree and checked the soil.' },
      });
      assert.equal(completion.response.status, 200);
      assert.equal(completion.data.status, 'completed');
      assert.ok(await Notification.findOne({
        user: officer._id,
        maintenanceTask: created.data._id,
        title: 'Maintenance work completed',
      }));

      const unauthorizedReview = await request('PATCH', `/maintenance/${created.data._id}/review`, {
        token: tokens.citizen,
        body: { decision: 'verified' },
      });
      assert.equal(unauthorizedReview.response.status, 403);
      const rejectionWithoutComment = await request('PATCH', `/maintenance/${created.data._id}/review`, {
        token: tokens.officer,
        body: { decision: 'rejected' },
      });
      assert.equal(rejectionWithoutComment.response.status, 400);
      const rejection = await request('PATCH', `/maintenance/${created.data._id}/review`, {
        token: tokens.officer,
        body: { decision: 'rejected', reviewComment: 'Please check the soil again.' },
      });
      assert.equal(rejection.response.status, 200);
      assert.equal(rejection.data.status, 'rejected');
      const resume = await request('PATCH', `/maintenance/${created.data._id}/start`, {
        token: tokens.volunteer,
      });
      assert.equal(resume.response.status, 200);
      assert.equal(resume.data.status, 'in_progress');
      const revisedCompletion = await request('PATCH', `/maintenance/${created.data._id}/complete`, {
        token: tokens.volunteer,
        body: { completionDetails: 'Watered again and verified the soil moisture.' },
      });
      assert.equal(revisedCompletion.response.status, 200);
      const review = await request('PATCH', `/maintenance/${created.data._id}/review`, {
        token: tokens.officer,
        body: { decision: 'verified' },
      });
      assert.equal(review.response.status, 200);
      assert.equal(review.data.status, 'verified');
      const finalSummary = await request('GET', '/maintenance', { token: tokens.officer });
      assert.deepEqual(finalSummary.data.summary, { open: 0, awaitingReview: 0, verified: 1 });
      const duplicateReview = await request('PATCH', `/maintenance/${created.data._id}/review`, {
        token: tokens.officer,
        body: { decision: 'rejected', reviewComment: 'Try again' },
      });
      assert.equal(duplicateReview.response.status, 409);
      const treeHistory = await Tree.findById(tree._id).select('maintenanceHistory').lean();
      assert.ok(treeHistory.maintenanceHistory.some(({ action }) => action === 'Verified maintenance: Water young tree'));
      assert.ok(await Notification.findOne({
        user: volunteer._id,
        maintenanceTask: created.data._id,
        title: 'Maintenance work verified',
      }));
    });

    test('authenticated upload validates signature and stores only generated names', async () => {
      const formData = new FormData();
      formData.append('image', new Blob([new Uint8Array([0xff, 0xd8, 0xff, 0x00])], { type: 'image/jpeg' }), 'ignored-name.jpg');
      const upload = await fetch(`${baseUrl}/api/uploads`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokens.citizen}` },
        body: formData,
      });
      assert.equal(upload.status, 201);
      const data = await upload.json();
      const match = data.url.match(/^\/uploads\/([a-f0-9-]+\.jpg)$/);
      assert.ok(match);
      uploadedFiles.push(match[1]);

      const invalidData = new FormData();
      invalidData.append('image', new Blob(['<svg/>'], { type: 'image/jpeg' }), 'ignored.svg');
      const invalidUpload = await fetch(`${baseUrl}/api/uploads`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokens.citizen}` },
        body: invalidData,
      });
      assert.equal(invalidUpload.status, 400);
    });
  });
}
