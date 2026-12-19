process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_key_for_automated_fixmate_tests_12345';
process.env.MONGODB_URI =
  process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27099/fixmate_test';

// Clear Cloudinary vars so upload-without-config returns clear 503
delete process.env.CLOUDINARY_CLOUD_NAME;
delete process.env.CLOUDINARY_API_KEY;
delete process.env.CLOUDINARY_API_SECRET;

const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../app');
const { connectDB, disconnectDB } = require('../config/db');
const { validateEnv } = require('../config/env');
const { getCookieOptions } = require('../utils/token');
const User = require('../models/User');
const Complaint = require('../models/Complaint');
const Activity = require('../models/Activity');
const Counter = require('../models/Counter');

describe('FixMate API End-to-End Integration Suite', () => {
  let adminToken;
  let tech1Token;
  let tech2Token;
  let tech1Id;
  let tech2Id;
  let user1Token;
  let user2Token;
  let createdComplaintId;

  beforeAll(async () => {
    await connectDB(process.env.MONGODB_URI);
    await Promise.all([
      User.deleteMany({}),
      Complaint.deleteMany({}),
      Activity.deleteMany({}),
      Counter.deleteMany({}),
    ]);

    // Seed an Admin directly (since public signup blocks admin creation)
    await User.create({
      name: 'Test Admin',
      email: 'admin@test.local',
      password: 'Password123',
      role: 'admin',
      isActive: true,
    });

    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@test.local', password: 'Password123' });
    adminToken = adminLogin.body.data.token;
  });

  afterAll(async () => {
    await Promise.all([
      User.deleteMany({}),
      Complaint.deleteMany({}),
      Activity.deleteMany({}),
      Counter.deleteMany({}),
    ]);
    await disconnectDB();
  });

  describe('1. Health & Auth', () => {
    test('Production JWT validation rejects placeholders but accepts strong secrets', () => {
      const originalNodeEnv = process.env.NODE_ENV;
      const originalJwtSecret = process.env.JWT_SECRET;
      try {
        process.env.NODE_ENV = 'production';
        process.env.JWT_SECRET = 'replace_with_a_strong_random_secret_at_least_32_chars';
        expect(() => validateEnv()).toThrow(/placeholder or repetitive/i);

        process.env.JWT_SECRET = 'R4nd0m!Production-Signing-Key_7xQ9pL2mV8cN';
        expect(() => validateEnv()).not.toThrow();
      } finally {
        process.env.NODE_ENV = originalNodeEnv;
        process.env.JWT_SECRET = originalJwtSecret;
      }
    });

    test('Production auth cookies default to SameSite=Lax and remain secure', () => {
      const originalNodeEnv = process.env.NODE_ENV;
      const originalSameSite = process.env.COOKIE_SAME_SITE;
      try {
        process.env.NODE_ENV = 'production';
        delete process.env.COOKIE_SAME_SITE;

        expect(getCookieOptions()).toMatchObject({
          httpOnly: true,
          secure: true,
          sameSite: 'lax',
        });
      } finally {
        process.env.NODE_ENV = originalNodeEnv;
        if (originalSameSite === undefined) {
          delete process.env.COOKIE_SAME_SITE;
        } else {
          process.env.COOKIE_SAME_SITE = originalSameSite;
        }
      }
    });

    test('Cookie-authenticated unsafe requests require an allowed origin or referer', async () => {
      const missingOrigin = await request(app)
        .post('/api/auth/logout')
        .set('Cookie', 'fixmate_token=present');
      expect(missingOrigin.status).toBe(403);

      const foreignReferer = await request(app)
        .post('/api/auth/logout')
        .set('Cookie', 'fixmate_token=present')
        .set('Referer', 'https://attacker.example/form');
      expect(foreignReferer.status).toBe(403);

      const allowedOrigin = await request(app)
        .post('/api/auth/logout')
        .set('Cookie', 'fixmate_token=present')
        .set('Origin', 'http://localhost:5173');
      expect(allowedOrigin.status).toBe(200);
    });

    test('GET /api/health returns healthy database status', async () => {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.database).toBe('connected');
    });

    test('Public registration creates a resident and blocks role injection', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Aarav Resident',
        email: 'aarav@test.local',
        password: 'Password123',
        confirmPassword: 'Password123',
        role: 'admin', // Attempt privilege escalation
      });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.role).toBe('user');
      expect(res.body.data.user.password).toBeUndefined();
      expect(res.headers['set-cookie']).toBeDefined();
      user1Token = res.body.data.token;
    });

    test('Duplicate email registration is rejected with 409', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Duplicate User',
        email: 'aarav@test.local',
        password: 'Password123',
        confirmPassword: 'Password123',
      });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
    });

    test('Second resident registers cleanly', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Priya Resident',
        email: 'priya@test.local',
        password: 'Password123',
        confirmPassword: 'Password123',
      });
      expect(res.status).toBe(201);
      user2Token = res.body.data.token;
    });

    test('Valid login succeeds and never returns password hash', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'aarav@test.local', password: 'Password123' });

      expect(res.status).toBe(200);
      expect(res.body.data.token).toBeTruthy();
      expect(res.body.data.user.password).toBeUndefined();
    });

    test('Invalid login is rejected with 401', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'aarav@test.local', password: 'WrongPassword1' });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    test('Invalid registration inputs are rejected with 400', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'A',
        email: 'not-an-email',
        password: 'weak',
        confirmPassword: 'mismatch',
      });
      expect(res.status).toBe(400);
      expect(res.body.errors).toBeDefined();
    });

    test('Protected routes block unauthenticated requests (401)', async () => {
      const res = await request(app).get('/api/complaints');
      expect(res.status).toBe(401);
    });

    test('GET /api/auth/me returns current authenticated user', async () => {
      const res = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${user1Token}`);
      expect(res.status).toBe(200);
      expect(res.body.data.user.email).toBe('aarav@test.local');
    });
  });

  describe('2. Admin Technician Creation & RBAC', () => {
    test('Resident cannot access admin endpoints (403)', async () => {
      const res = await request(app)
        .get('/api/admin/dashboard')
        .set('Authorization', `Bearer ${user1Token}`);
      expect(res.status).toBe(403);
    });

    test('Admin creates two technician accounts', async () => {
      const t1 = await request(app)
        .post('/api/admin/technicians')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Vikram Tech',
          email: 'vikram@test.local',
          password: 'Password123',
          specialization: 'Electrical',
        });
      expect(t1.status).toBe(201);
      tech1Id = t1.body.data.technician._id;

      const t2 = await request(app)
        .post('/api/admin/technicians')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Suresh Tech',
          email: 'suresh@test.local',
          password: 'Password123',
          specialization: 'Plumbing',
        });
      expect(t2.status).toBe(201);
      tech2Id = t2.body.data.technician._id;

      const login1 = await request(app)
        .post('/api/auth/login')
        .send({ email: 'vikram@test.local', password: 'Password123' });
      tech1Token = login1.body.data.token;

      const login2 = await request(app)
        .post('/api/auth/login')
        .send({ email: 'suresh@test.local', password: 'Password123' });
      tech2Token = login2.body.data.token;
    });
  });

  describe('3. Complaints Creation, Atomic Ticket ID & Ownership', () => {
    test('User creates complaint with unique generated ticket ID', async () => {
      const res = await request(app)
        .post('/api/complaints')
        .set('Authorization', `Bearer ${user1Token}`)
        .send({
          title: 'Fan sparking near study desk',
          description: 'The ceiling fan regulator sparks every time speed 3 is used.',
          category: 'Electrical',
          location: 'Block A - Room 204',
          priority: 'High',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.complaint.ticketId).toMatch(/^FM-\d{4}-\d{4}$/);
      expect(res.body.data.complaint.status).toBe('Pending');
      createdComplaintId = res.body.data.complaint._id;
    });

    test('Concurrent complaint submissions generate distinct ticket IDs', async () => {
      const payloads = Array.from({ length: 5 }, (_, idx) => ({
        title: `Concurrent pipe issue ${idx + 1}`,
        description: 'Testing atomic counter generation under concurrent load.',
        category: 'Plumbing',
        location: `Block B - Room 10${idx}`,
        priority: 'Medium',
      }));

      const responses = await Promise.all(
        payloads.map((p) =>
          request(app)
            .post('/api/complaints')
            .set('Authorization', `Bearer ${user2Token}`)
            .send(p)
        )
      );

      responses.forEach((r) => expect(r.status).toBe(201));
      const ids = responses.map((r) => r.body.data.complaint.ticketId);
      expect(new Set(ids).size).toBe(5);
    });

    test('Invalid complaint data is rejected (400)', async () => {
      const res = await request(app)
        .post('/api/complaints')
        .set('Authorization', `Bearer ${user1Token}`)
        .send({
          title: 'Bad',
          description: 'Short',
          category: 'InvalidCategory',
          location: 'A',
        });
      expect(res.status).toBe(400);
    });

    test('Uploading image without Cloudinary configured returns clear 503 error', async () => {
      const pngBuffer = Buffer.from([
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
        0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
      ]);

      const res = await request(app)
        .post('/api/complaints')
        .set('Authorization', `Bearer ${user1Token}`)
        .field('title', 'Test image upload error')
        .field('description', 'Should return clear 503 when Cloudinary env vars are missing.')
        .field('category', 'Other')
        .field('location', 'Block A')
        .attach('image', pngBuffer, { filename: 'sample.png', contentType: 'image/png' });

      expect(res.status).toBe(503);
      expect(res.body.message).toMatch(/not configured/i);
    });

    test('Unsafe file type upload is rejected with 400', async () => {
      const res = await request(app)
        .post('/api/complaints')
        .set('Authorization', `Bearer ${user1Token}`)
        .field('title', 'Bad file type upload')
        .field('description', 'Attempting to upload a non-image file must be blocked.')
        .field('category', 'Other')
        .field('location', 'Block A')
        .attach('image', Buffer.from('not an image'), {
          filename: 'script.exe',
          contentType: 'application/octet-stream',
        });

      expect(res.status).toBe(400);
    });

    test('Invalid ObjectId returns 400', async () => {
      const res = await request(app)
        .get('/api/complaints/not-a-valid-object-id')
        .set('Authorization', `Bearer ${user1Token}`);
      expect(res.status).toBe(400);
    });

    test('Non-existent complaint returns 404', async () => {
      const fakeId = new mongoose.Types.ObjectId().toString();
      const res = await request(app)
        .get(`/api/complaints/${fakeId}`)
        .set('Authorization', `Bearer ${user1Token}`);
      expect(res.status).toBe(404);
    });

    test('User can only view their own complaints (403 on another user ticket)', async () => {
      const ownList = await request(app)
        .get('/api/complaints')
        .set('Authorization', `Bearer ${user1Token}`);
      expect(ownList.status).toBe(200);
      expect(ownList.body.data.complaints.length).toBe(1);

      const denied = await request(app)
        .get(`/api/complaints/${createdComplaintId}`)
        .set('Authorization', `Bearer ${user2Token}`);
      expect(denied.status).toBe(403);
    });

    test('Admin can view all complaints across all users', async () => {
      const res = await request(app)
        .get('/api/admin/complaints')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data.pagination.total).toBe(6);
    });
  });

  describe('4. Assignment, Workflow Transitions, Technician Isolation & Feedback', () => {
    test('Feedback before resolution is rejected (400)', async () => {
      const res = await request(app)
        .post(`/api/complaints/${createdComplaintId}/feedback`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ rating: 5, comment: 'Too early!' });
      expect(res.status).toBe(400);
    });

    test('Admin assigns technician and status transitions Pending -> Assigned', async () => {
      const res = await request(app)
        .patch(`/api/admin/complaints/${createdComplaintId}/assign`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ technicianId: tech1Id, note: 'Priority inspection' });

      expect(res.status).toBe(200);
      expect(res.body.data.complaint.status).toBe('Assigned');
      expect(res.body.data.complaint.assignedTo._id).toBe(tech1Id);
    });

    test('Assigned technician can see assigned complaint', async () => {
      const res = await request(app)
        .get('/api/technician/complaints')
        .set('Authorization', `Bearer ${tech1Token}`);
      expect(res.status).toBe(200);
      expect(res.body.data.complaints.length).toBe(1);
    });

    test('Other technician CANNOT update or add notes to unassigned complaint (403)', async () => {
      const statusRes = await request(app)
        .patch(`/api/technician/complaints/${createdComplaintId}/status`)
        .set('Authorization', `Bearer ${tech2Token}`)
        .send({ status: 'In Progress' });
      expect(statusRes.status).toBe(403);

      const noteRes = await request(app)
        .post(`/api/technician/complaints/${createdComplaintId}/notes`)
        .set('Authorization', `Bearer ${tech2Token}`)
        .send({ note: 'Unauthorized attempt' });
      expect(noteRes.status).toBe(403);
    });

    test('Invalid status transition (Assigned -> Resolved directly) is blocked (400)', async () => {
      const res = await request(app)
        .patch(`/api/technician/complaints/${createdComplaintId}/status`)
        .set('Authorization', `Bearer ${tech1Token}`)
        .send({ status: 'Resolved', resolutionNotes: 'Trying to skip In Progress' });
      expect(res.status).toBe(400);
    });

    test('Technician starts work (Assigned -> In Progress) and adds note', async () => {
      const startRes = await request(app)
        .patch(`/api/technician/complaints/${createdComplaintId}/status`)
        .set('Authorization', `Bearer ${tech1Token}`)
        .send({ status: 'In Progress' });
      expect(startRes.status).toBe(200);
      expect(startRes.body.data.complaint.status).toBe('In Progress');

      const noteRes = await request(app)
        .post(`/api/technician/complaints/${createdComplaintId}/notes`)
        .set('Authorization', `Bearer ${tech1Token}`)
        .send({ note: 'Replaced capacitor and inspecting regulator module.' });
      expect(noteRes.status).toBe(201);
    });

    test('Resolving without resolution notes is rejected (400)', async () => {
      const res = await request(app)
        .patch(`/api/technician/complaints/${createdComplaintId}/status`)
        .set('Authorization', `Bearer ${tech1Token}`)
        .send({ status: 'Resolved', resolutionNotes: '' });
      expect(res.status).toBe(400);
    });

    test('Technician resolves complaint with resolution notes', async () => {
      const res = await request(app)
        .patch(`/api/technician/complaints/${createdComplaintId}/status`)
        .set('Authorization', `Bearer ${tech1Token}`)
        .send({
          status: 'Resolved',
          resolutionNotes: 'Installed new fan regulator and verified safe operation.',
        });
      expect(res.status).toBe(200);
      expect(res.body.data.complaint.status).toBe('Resolved');
      expect(res.body.data.complaint.resolvedAt).toBeTruthy();
    });

    test('Activity history recorded all workflow transitions', async () => {
      const res = await request(app)
        .get(`/api/complaints/${createdComplaintId}/history`)
        .set('Authorization', `Bearer ${user1Token}`);
      expect(res.status).toBe(200);
      const actions = res.body.data.history.map((h) => h.action);
      expect(actions).toContain('COMPLAINT_CREATED');
      expect(actions).toContain('TECHNICIAN_ASSIGNED');
      expect(actions).toContain('WORK_NOTE_ADDED');
      expect(actions).toContain('STATUS_UPDATED');
    });

    test('Resident submits feedback after resolution and duplicate is blocked (409)', async () => {
      const first = await request(app)
        .post(`/api/complaints/${createdComplaintId}/feedback`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ rating: 5, comment: 'Fast and safe fix!' });
      expect(first.status).toBe(200);
      expect(first.body.data.complaint.feedbackRating).toBe(5);

      const second = await request(app)
        .post(`/api/complaints/${createdComplaintId}/feedback`)
        .set('Authorization', `Bearer ${user1Token}`)
        .send({ rating: 4, comment: 'Duplicate' });
      expect(second.status).toBe(409);
    });
  });

  describe('5. Dashboards, Reports & CSV Export', () => {
    test('Admin dashboard reflects real database counts', async () => {
      const res = await request(app)
        .get('/api/admin/dashboard')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(res.body.data.summary.total).toBe(6);
      expect(res.body.data.summary.resolved).toBe(1);
      expect(res.body.data.summary.pending).toBe(5);
      expect(res.body.data.summary.totalTechnicians).toBe(2);
      expect(res.body.data.summary.totalUsers).toBe(2);
      expect(res.body.data.charts.monthlyTrends.length).toBe(6);
    });

    test('User dashboard returns resident-scoped counts only', async () => {
      const res = await request(app)
        .get('/api/complaints/dashboard')
        .set('Authorization', `Bearer ${user1Token}`);
      expect(res.status).toBe(200);
      expect(res.body.data.summary.total).toBe(1);
      expect(res.body.data.summary.resolved).toBe(1);
    });

    test('Technician dashboard returns personal workload & average rating', async () => {
      const res = await request(app)
        .get('/api/technician/dashboard')
        .set('Authorization', `Bearer ${tech1Token}`);
      expect(res.status).toBe(200);
      expect(res.body.data.summary.resolved).toBe(1);
      expect(res.body.data.summary.avgRating).toBe(5);
    });

    test('Admin reports filter analytics and technician performance by category', async () => {
      const res = await request(app)
        .get('/api/admin/reports?category=Electrical')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.summary).toMatchObject({
        total: 1,
        resolved: 1,
        pending: 0,
        avgRating: 5,
        feedbackCount: 1,
      });
      expect(res.body.data.charts.categoryBreakdown).toContainEqual({
        name: 'Electrical',
        count: 1,
      });
      expect(res.body.data.technicianPerformance).toEqual([
        expect.objectContaining({
          name: 'Vikram Tech',
          totalAssigned: 1,
          resolved: 1,
          avgRating: 5,
        }),
      ]);
    });

    test('CSV export streams real complaint rows', async () => {
      const res = await request(app)
        .get('/api/admin/reports/export')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toMatch(/text\/csv/);
      expect(res.text).toContain('Ticket ID');
      expect(res.text).toContain('Fan sparking near study desk');
    });
  });
});
