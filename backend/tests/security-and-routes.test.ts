import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';

// Set non-secret test environment variables before importing app
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = 'mysql://test_user:test_pass@localhost:3306/mulai_test';
process.env.SESSION_SECRET = 'test-session-secret-min-16-chars';
process.env.CSRF_SECRET = 'test-csrf-secret-min-16-chars';
process.env.APP_ORIGIN = 'http://localhost:5173';

const mockDb = {
  user: {
    findUnique: vi.fn(),
    findFirst: vi.fn(),
    findMany: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    count: vi.fn(),
  },
  role: {
    findUnique: vi.fn(),
  },
  session: {
    findUnique: vi.fn(),
    create: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
  },
  studentProfile: {
    findUnique: vi.fn(),
    create: vi.fn(),
    updateMany: vi.fn(),
  },
  counselorProfile: {
    findUnique: vi.fn(),
    create: vi.fn(),
  },
  counselorAssignment: {
    findFirst: vi.fn(),
  },
  registrationRequest: {
    findFirst: vi.fn(),
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
  notification: {
    create: vi.fn(),
    createMany: vi.fn(),
    count: vi.fn(),
  },
  auditLog: {
    create: vi.fn(),
  },
  systemSetting: {
    findUnique: vi.fn(),
  },
  $transaction: vi.fn(async (cb: (tx: typeof mockDb) => Promise<unknown>) => cb(mockDb)),
};

vi.mock('../src/config/prisma.js', () => ({
  prisma: mockDb,
}));

const { createApp } = await import('../src/app.js');
const { hashPassword, hashToken } = await import('../src/utils/crypto.js');

describe('MULAI Backend Security, Auth & RBAC Tests', () => {
  const app = createApp();
  let csrfCookie = '';
  let csrfToken = '';

  beforeAll(async () => {
    const res = await request(app).get('/api/auth/csrf');
    expect(res.status).toBe(200);
    csrfToken = res.body.data.csrfToken;
    csrfCookie = res.headers['set-cookie'][0];
  });

  beforeEach(() => {
    vi.clearAllMocks();
    mockDb.$transaction.mockImplementation(async (cb: (tx: typeof mockDb) => Promise<unknown>) => cb(mockDb));
  });

  it('rejects mutating requests without CSRF token', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'student@example.com',
      password: 'Password123',
    });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('CSRF_MISSING');
  });

  it('rejects public registration attempting to claim admin role', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .set('Cookie', csrfCookie)
      .set('X-CSRF-Token', csrfToken)
      .send({
        fullName: 'Percobaan Admin',
        email: 'tryadmin@example.com',
        password: 'Password123',
        requestedRole: 'admin',
        schoolName: 'SMP Test',
        privacyPolicyAccepted: true,
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('requires parental consent for SMP student registration', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .set('Cookie', csrfCookie)
      .set('X-CSRF-Token', csrfToken)
      .send({
        fullName: 'Siswa Dummy',
        email: 'siswa1@example.com',
        password: 'Password123',
        requestedRole: 'student',
        schoolName: 'SMP Mitra',
        gradeLevel: 8,
        className: 'VIII-A',
        parentalConsentAccepted: false,
        privacyPolicyAccepted: true,
      });

    expect(res.status).toBe(400);
    expect(res.body.error.details.parentalConsentAccepted).toBeDefined();
  });

  it('creates pending student registration and notifies admin', async () => {
    mockDb.user.findUnique.mockResolvedValue(null);
    mockDb.role.findUnique.mockResolvedValue({ id: 2, name: 'student', displayName: 'Peserta Didik' });
    mockDb.user.create.mockResolvedValue({ id: 10, fullName: 'Siswa Dummy', status: 'pending' });
    mockDb.registrationRequest.create.mockResolvedValue({
      id: 99,
      trackingCode: 'MULAI-TEST1234',
      requestedRole: 'student',
    });
    mockDb.user.findMany.mockResolvedValue([{ id: 1 }]);

    const res = await request(app)
      .post('/api/auth/register')
      .set('Cookie', csrfCookie)
      .set('X-CSRF-Token', csrfToken)
      .send({
        fullName: 'Siswa Dummy',
        email: 'siswa.baru@example.com',
        password: 'Password123',
        requestedRole: 'student',
        schoolName: 'SMP Mitra',
        gradeLevel: 8,
        className: 'VIII-A',
        parentalConsentAccepted: true,
        privacyPolicyAccepted: true,
      });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('pending');
    expect(res.body.data.trackingCode).toBe('MULAI-TEST1234');
    expect(mockDb.auditLog.create).toHaveBeenCalledTimes(1);
    expect(mockDb.notification.createMany).toHaveBeenCalledTimes(1);
  });

  it('blocks duplicate email registration with 409 Conflict', async () => {
    mockDb.user.findUnique.mockResolvedValue({ id: 5, email: 'dup@example.com' });

    const res = await request(app)
      .post('/api/auth/register')
      .set('Cookie', csrfCookie)
      .set('X-CSRF-Token', csrfToken)
      .send({
        fullName: 'Siswa Duplikat',
        email: 'dup@example.com',
        password: 'Password123',
        requestedRole: 'student',
        schoolName: 'SMP Mitra',
        gradeLevel: 7,
        className: 'VII-B',
        parentalConsentAccepted: true,
        privacyPolicyAccepted: true,
      });

    expect(res.status).toBe(409);
  });

  it.each(['pending', 'rejected', 'suspended'] as const)(
    'denies login for user with status %s',
    async (blockedStatus) => {
      const hash = await hashPassword('Password123');
      mockDb.user.findUnique.mockResolvedValue({
        id: 22,
        email: 'user@example.com',
        passwordHash: hash,
        status: blockedStatus,
        role: { name: 'student', displayName: 'Peserta Didik' },
        submittedRegistrations: [{ trackingCode: 'MULAI-1111', rejectionReason: 'Data belum lengkap' }],
      });

      const res = await request(app)
        .post('/api/auth/login')
        .set('Cookie', csrfCookie)
        .set('X-CSRF-Token', csrfToken)
        .send({ email: 'user@example.com', password: 'Password123' });

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe(`ACCOUNT_${blockedStatus.toUpperCase()}`);
    }
  );

  it('forbids student from accessing admin approval endpoints', async () => {
    const rawSession = 'student-session-token';
    mockDb.session.findUnique.mockResolvedValue({
      id: 'sess-1',
      userId: 10,
      tokenHash: hashToken(rawSession),
      csrfToken: 'student-csrf',
      expiresAt: new Date(Date.now() + 3600_000),
      user: {
        id: 10,
        email: 'student@example.com',
        fullName: 'Siswa Aktif',
        status: 'approved',
        role: { name: 'student' },
      },
    });

    const res = await request(app)
      .post('/api/admin/registrations/1/approve')
      .set('Cookie', `mulai_sid=${rawSession}`)
      .set('X-CSRF-Token', 'student-csrf');

    expect(res.status).toBe(403);
  });

  it('forbids counselor from viewing unassigned student details', async () => {
    const rawSession = 'counselor-session-token';
    mockDb.session.findUnique.mockResolvedValue({
      id: 'sess-2',
      userId: 30,
      tokenHash: hashToken(rawSession),
      csrfToken: 'counselor-csrf',
      expiresAt: new Date(Date.now() + 3600_000),
      user: {
        id: 30,
        email: 'bk@example.com',
        fullName: 'Guru BK',
        status: 'approved',
        role: { name: 'counselor' },
      },
    });
    mockDb.counselorProfile.findUnique.mockResolvedValue({ id: 5, userId: 30 });
    mockDb.counselorAssignment.findFirst.mockResolvedValue(null);

    const res = await request(app)
      .get('/api/counselor/students/999')
      .set('Cookie', `mulai_sid=${rawSession}`);

    expect(res.status).toBe(403);
  });

  it('rejects expired sessions with 401 SESSION_EXPIRED', async () => {
    const rawSession = 'expired-session-token';
    mockDb.session.findUnique.mockResolvedValue({
      id: 'sess-exp',
      userId: 10,
      tokenHash: hashToken(rawSession),
      csrfToken: 'csrf-exp',
      expiresAt: new Date(Date.now() - 10_000),
      user: {
        id: 10,
        email: 'student@example.com',
        fullName: 'Siswa',
        status: 'approved',
        role: { name: 'student' },
      },
    });
    mockDb.session.delete.mockResolvedValue({});

    const res = await request(app)
      .get('/api/auth/me')
      .set('Cookie', `mulai_sid=${rawSession}`);

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('SESSION_EXPIRED');
  });

  it('forbids non-admin from changing account email via PATCH /api/auth/email', async () => {
    const rawSession = 'student-email-test';
    mockDb.session.findUnique.mockResolvedValue({
      id: 'sess-stu-email',
      userId: 10,
      tokenHash: hashToken(rawSession),
      csrfToken: 'stu-csrf',
      expiresAt: new Date(Date.now() + 3600_000),
      user: {
        id: 10,
        email: 'student@example.com',
        fullName: 'Siswa',
        status: 'approved',
        role: { name: 'student' },
      },
    });

    const res = await request(app)
      .patch('/api/auth/email')
      .set('Cookie', `mulai_sid=${rawSession}`)
      .set('X-CSRF-Token', 'stu-csrf')
      .send({ newEmail: 'new@example.com', currentPassword: 'Password123' });

    expect(res.status).toBe(403);
  });

  it('allows admin to update email with valid currentPassword and records audit log', async () => {
    const rawSession = 'admin-email-test';
    const adminHash = await hashPassword('AdminPass123');
    mockDb.session.findUnique.mockResolvedValue({
      id: 'sess-adm-email',
      userId: 1,
      tokenHash: hashToken(rawSession),
      csrfToken: 'adm-csrf',
      expiresAt: new Date(Date.now() + 3600_000),
      user: {
        id: 1,
        email: 'admin@mulai.local',
        fullName: 'Administrator MULAI',
        status: 'approved',
        role: { name: 'admin' },
      },
    });
    mockDb.user.findUnique
      .mockResolvedValueOnce({
        id: 1,
        email: 'admin@mulai.local',
        passwordHash: adminHash,
        role: { name: 'admin' },
      })
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({
        id: 1,
        email: 'super@sekolah.sch.id',
        fullName: 'Administrator MULAI',
        phone: null,
        status: 'approved',
        lastLoginAt: null,
        createdAt: new Date(),
        role: { name: 'admin', displayName: 'Administrator' },
        studentProfile: null,
        counselorProfile: null,
      });
    mockDb.notification.count.mockResolvedValue(0);

    const res = await request(app)
      .patch('/api/auth/email')
      .set('Cookie', `mulai_sid=${rawSession}`)
      .set('X-CSRF-Token', 'adm-csrf')
      .send({ newEmail: 'super@sekolah.sch.id', currentPassword: 'AdminPass123' });

    expect(res.status).toBe(200);
    expect(res.body.data.email).toBe('super@sekolah.sch.id');
    expect(mockDb.user.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { email: 'super@sekolah.sch.id' },
    });
    expect(mockDb.auditLog.create).toHaveBeenCalledTimes(1);
  });
});
