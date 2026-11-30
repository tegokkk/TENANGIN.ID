import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma.js';
import { authenticate, requireRole } from '../../middlewares/auth.js';
import { requireCsrf } from '../../middlewares/csrf.js';
import { parseIdParam, validateBody } from '../../middlewares/validate.js';
import { recordAuditLog } from '../../utils/audit.js';
import { hashPassword } from '../../utils/crypto.js';
import { sanitizePlainText, slugify } from '../../utils/sanitize.js';
import { BadRequestError, ConflictError, NotFoundError } from '../../utils/errors.js';

export const adminRouter = Router();
adminRouter.use(authenticate, requireRole('admin'));

// ==================== 1. DASHBOARD STATS (AGGREGATE ONLY, NO PRIVATE REFLECTIONS) ====================
adminRouter.get('/stats', async (_req, res) => {
  const [
    totalUsers,
    pendingRegistrations,
    pendingStudentRegistrations,
    pendingCounselorRegistrations,
    approvedStudents,
    approvedCounselors,
    suspendedUsers,
    materialsCount,
    quizzesCount,
    actionPlansCount,
    recentAuditLogs,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.registrationRequest.count({ where: { status: 'pending' } }),
    prisma.registrationRequest.count({ where: { status: 'pending', requestedRole: 'student' } }),
    prisma.registrationRequest.count({ where: { status: 'pending', requestedRole: 'counselor' } }),
    prisma.user.count({ where: { role: { name: 'student' }, status: 'approved' } }),
    prisma.user.count({ where: { role: { name: 'counselor' }, status: 'approved' } }),
    prisma.user.count({ where: { status: 'suspended' } }),
    prisma.material.count(),
    prisma.quiz.count(),
    prisma.actionPlan.count(),
    prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 10,
      include: { actor: { select: { id: true, fullName: true, email: true } } },
    }),
  ]);

  res.json({
    success: true,
    data: {
      totalUsers,
      pendingRegistrations,
      pendingStudentRegistrations,
      pendingCounselorRegistrations,
      approvedStudents,
      approvedCounselors,
      suspendedUsers,
      materialsCount,
      quizzesCount,
      actionPlansCount,
      recentAuditLogs,
    },
  });
});

// ==================== 2 & 3. REGISTRATION MANAGEMENT & DETAIL ====================
adminRouter.get('/registrations', async (req, res) => {
  const status = typeof req.query.status === 'string' ? req.query.status : undefined;
  const role = typeof req.query.role === 'string' ? req.query.role : undefined;
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : undefined;

  const items = await prisma.registrationRequest.findMany({
    where: {
      ...(status && ['pending', 'approved', 'rejected'].includes(status) ? { status: status as never } : {}),
      ...(role && ['student', 'counselor'].includes(role) ? { requestedRole: role as never } : {}),
      ...(search
        ? {
            OR: [
              { trackingCode: { contains: search } },
              { nisnOrNip: { contains: search } },
              { schoolName: { contains: search } },
              { user: { fullName: { contains: search } } },
              { user: { email: { contains: search } } },
            ],
          }
        : {}),
    },
    include: {
      user: { select: { id: true, fullName: true, email: true, phone: true, status: true, createdAt: true } },
      reviewedBy: { select: { id: true, fullName: true } },
    },
    orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
  });

  res.json({ success: true, data: items });
});

adminRouter.get('/registrations/:id', async (req, res) => {
  const id = parseIdParam(req.params.id);
  const item = await prisma.registrationRequest.findUnique({
    where: { id },
    include: {
      user: {
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          status: true,
          createdAt: true,
          studentProfile: true,
          counselorProfile: true,
        },
      },
      reviewedBy: { select: { id: true, fullName: true, email: true } },
    },
  });

  if (!item) throw new NotFoundError('Permintaan pendaftaran tidak ditemukan');
  res.json({ success: true, data: item });
});

adminRouter.post('/registrations/:id/approve', requireCsrf, async (req, res) => {
  const id = parseIdParam(req.params.id);
  const existing = await prisma.registrationRequest.findUnique({
    where: { id },
    include: { user: true },
  });
  if (!existing) throw new NotFoundError('Permintaan pendaftaran tidak ditemukan');
  if (existing.status === 'approved') {
    throw new BadRequestError('Pendaftaran ini sudah disetujui sebelumnya.');
  }

  const updated = await prisma.$transaction(async (tx) => {
    const reg = await tx.registrationRequest.update({
      where: { id },
      data: {
        status: 'approved',
        rejectionReason: null,
        reviewedById: req.authUser!.id,
        reviewedAt: new Date(),
      },
    });

    await tx.user.update({
      where: { id: existing.userId },
      data: { status: 'approved' },
    });

    await tx.notification.create({
      data: {
        userId: existing.userId,
        type: 'registration_approved',
        title: 'Pendaftaran Disetujui',
        message:
          existing.requestedRole === 'student'
            ? 'Selamat! Akun TENANGIN.ID Anda telah disetujui Superadmin. Silakan masuk menggunakan NISN dan kata sandi Anda.'
            : 'Selamat! Akun Guru BK TENANGIN.ID Anda telah disetujui Superadmin. Anda sekarang dapat masuk ke Panel BK.',
        linkPath: existing.requestedRole === 'student' ? '/login' : '/login/bk',
      },
    });

    await recordAuditLog(tx, {
      actorId: req.authUser!.id,
      action: 'REGISTRATION_APPROVED',
      entityType: 'registration_request',
      entityId: id,
      req,
      metadata: { targetUserId: existing.userId, trackingCode: existing.trackingCode },
    });

    return reg;
  });

  res.json({ success: true, data: updated });
});

const rejectSchema = z.object({
  rejectionReason: z
    .string()
    .trim()
    .min(10, 'Alasan penolakan minimal 10 karakter agar jelas bagi pendaftar')
    .max(500),
});

adminRouter.post('/registrations/:id/reject', requireCsrf, validateBody(rejectSchema), async (req, res) => {
  const id = parseIdParam(req.params.id);
  const { rejectionReason } = req.body as z.infer<typeof rejectSchema>;

  const existing = await prisma.registrationRequest.findUnique({ where: { id } });
  if (!existing) throw new NotFoundError('Permintaan pendaftaran tidak ditemukan');

  const updated = await prisma.$transaction(async (tx) => {
    const reg = await tx.registrationRequest.update({
      where: { id },
      data: {
        status: 'rejected',
        rejectionReason: sanitizePlainText(rejectionReason),
        reviewedById: req.authUser!.id,
        reviewedAt: new Date(),
      },
    });

    await tx.user.update({
      where: { id: existing.userId },
      data: { status: 'rejected' },
    });

    await tx.session.deleteMany({ where: { userId: existing.userId } });

    await tx.notification.create({
      data: {
        userId: existing.userId,
        type: 'registration_rejected',
        title: 'Pendaftaran Ditolak',
        message: `Pendaftaran Anda ditolak dengan alasan: ${sanitizePlainText(rejectionReason)}`,
        linkPath: '/status-pendaftaran',
      },
    });

    await recordAuditLog(tx, {
      actorId: req.authUser!.id,
      action: 'REGISTRATION_REJECTED',
      entityType: 'registration_request',
      entityId: id,
      req,
      metadata: { targetUserId: existing.userId, rejectionReason },
    });

    return reg;
  });

  res.json({ success: true, data: updated });
});

// ==================== 4, 5, 6. USER, STUDENT & COUNSELOR MANAGEMENT ====================
adminRouter.get('/users', async (req, res) => {
  const role = typeof req.query.role === 'string' ? req.query.role : undefined;
  const status = typeof req.query.status === 'string' ? req.query.status : undefined;
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : undefined;

  const users = await prisma.user.findMany({
    where: {
      ...(role && ['admin', 'student', 'counselor'].includes(role) ? { role: { name: role as never } } : {}),
      ...(status && ['pending', 'approved', 'rejected', 'suspended'].includes(status)
        ? { status: status as never }
        : {}),
      ...(search ? { OR: [{ fullName: { contains: search } }, { email: { contains: search } }] } : {}),
    },
    select: {
      id: true,
      email: true,
      fullName: true,
      phone: true,
      status: true,
      lastLoginAt: true,
      createdAt: true,
      role: { select: { name: true, displayName: true } },
      studentProfile: true,
      counselorProfile: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  res.json({ success: true, data: users });
});

const updateUserStatusSchema = z.object({
  status: z.enum(['approved', 'suspended']),
  reason: z.string().trim().max(300).optional(),
});

adminRouter.patch('/users/:id/status', requireCsrf, validateBody(updateUserStatusSchema), async (req, res) => {
  const targetUserId = parseIdParam(req.params.id);
  const { status, reason } = req.body as z.infer<typeof updateUserStatusSchema>;

  if (targetUserId === req.authUser!.id) {
    throw new BadRequestError('Administrator tidak dapat menonaktifkan akunnya sendiri.');
  }

  const target = await prisma.user.findUnique({ where: { id: targetUserId } });
  if (!target) throw new NotFoundError('Pengguna tidak ditemukan');

  const updated = await prisma.$transaction(async (tx) => {
    const u = await tx.user.update({
      where: { id: targetUserId },
      data: { status },
      select: { id: true, email: true, fullName: true, status: true },
    });

    if (status === 'suspended') {
      await tx.session.deleteMany({ where: { userId: targetUserId } });
      await tx.notification.create({
        data: {
          userId: targetUserId,
          type: 'account_suspended',
          title: 'Akun Dinonaktifkan Sementara',
          message: reason
            ? `Akun Anda dinonaktifkan sementara: ${sanitizePlainText(reason)}`
            : 'Akun Anda dinonaktifkan sementara oleh administrator.',
        },
      });
    }

    await recordAuditLog(tx, {
      actorId: req.authUser!.id,
      action: status === 'suspended' ? 'USER_SUSPENDED' : 'USER_ACTIVATED',
      entityType: 'user',
      entityId: targetUserId,
      req,
      metadata: { reason: reason ?? null },
    });

    return u;
  });

  res.json({ success: true, data: updated });
});

adminRouter.get('/students', async (_req, res) => {
  const students = await prisma.studentProfile.findMany({
    include: {
      user: { select: { id: true, fullName: true, email: true, status: true, lastLoginAt: true } },
      counselorAssignments: {
        where: { isActive: true },
        include: {
          counselorProfile: {
            include: { user: { select: { id: true, fullName: true, email: true } } },
          },
        },
      },
    },
    orderBy: [{ gradeLevel: 'asc' }, { className: 'asc' }],
  });
  res.json({ success: true, data: students });
});

adminRouter.get('/counselors', async (_req, res) => {
  const counselors = await prisma.counselorProfile.findMany({
    include: {
      user: { select: { id: true, fullName: true, email: true, status: true, lastLoginAt: true } },
      _count: { select: { studentAssignments: { where: { isActive: true } } } },
    },
    orderBy: { id: 'asc' },
  });
  res.json({ success: true, data: counselors });
});

const createCounselorSchema = z.object({
  fullName: z.string().trim().min(3).max(150),
  email: z.string().trim().toLowerCase().email().max(191),
  password: z
    .string()
    .min(8, 'Kata sandi minimal 8 karakter')
    .max(100)
    .regex(/[A-Za-z]/, 'Kata sandi harus mengandung huruf')
    .regex(/[0-9]/, 'Kata sandi harus mengandung angka'),
  schoolName: z.string().trim().min(3).max(150),
  nip: z.string().trim().max(40).optional().nullable(),
  specialization: z.string().trim().max(150).optional().nullable(),
});

adminRouter.post('/counselors', requireCsrf, validateBody(createCounselorSchema), async (req, res) => {
  const input = req.body as z.infer<typeof createCounselorSchema>;
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) throw new ConflictError('Email sudah digunakan akun lain');

  const role = await prisma.role.findUnique({ where: { name: 'counselor' } });
  if (!role) throw new BadRequestError('Role counselor belum tersedia');

  const passwordHash = await hashPassword(input.password);
  const created = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email: input.email,
        passwordHash,
        fullName: sanitizePlainText(input.fullName),
        roleId: role.id,
        status: 'approved',
        counselorProfile: {
          create: {
            nip: input.nip ? sanitizePlainText(input.nip) : null,
            schoolName: sanitizePlainText(input.schoolName),
            specialization: input.specialization ? sanitizePlainText(input.specialization) : null,
          },
        },
      },
      include: { counselorProfile: true },
    });

    await recordAuditLog(tx, {
      actorId: req.authUser!.id,
      action: 'COUNSELOR_CREATED',
      entityType: 'user',
      entityId: user.id,
      req,
    });
    return user;
  });

  res.status(201).json({ success: true, data: { id: created.id, email: created.email, fullName: created.fullName } });
});

const assignmentSchema = z.object({
  studentProfileId: z.number().int().positive(),
  counselorProfileId: z.number().int().positive(),
  notes: z.string().trim().max(400).optional(),
});

adminRouter.post('/assignments', requireCsrf, validateBody(assignmentSchema), async (req, res) => {
  const { studentProfileId, counselorProfileId, notes } = req.body as z.infer<typeof assignmentSchema>;

  const [studentExists, counselorExists] = await Promise.all([
    prisma.studentProfile.findUnique({ where: { id: studentProfileId }, select: { id: true } }),
    prisma.counselorProfile.findUnique({ where: { id: counselorProfileId }, select: { id: true } }),
  ]);
  if (!studentExists || !counselorExists) {
    throw new NotFoundError('Profil peserta didik atau Guru BK tidak ditemukan');
  }

  const assignment = await prisma.$transaction(async (tx) => {
    const record = await tx.counselorAssignment.upsert({
      where: {
        studentProfileId_counselorProfileId: { studentProfileId, counselorProfileId },
      },
      update: { isActive: true, notes: notes ? sanitizePlainText(notes) : null, assignedById: req.authUser!.id },
      create: {
        studentProfileId,
        counselorProfileId,
        assignedById: req.authUser!.id,
        isActive: true,
        notes: notes ? sanitizePlainText(notes) : null,
      },
    });

    await recordAuditLog(tx, {
      actorId: req.authUser!.id,
      action: 'COUNSELOR_ASSIGNED',
      entityType: 'counselor_assignment',
      entityId: record.id,
      req,
      metadata: { studentProfileId, counselorProfileId },
    });
    return record;
  });

  res.status(201).json({ success: true, data: assignment });
});

adminRouter.patch('/assignments/:id/deactivate', requireCsrf, async (req, res) => {
  const id = parseIdParam(req.params.id);
  const updated = await prisma.counselorAssignment.update({
    where: { id },
    data: { isActive: false },
  });
  await recordAuditLog(prisma, {
    actorId: req.authUser!.id,
    action: 'COUNSELOR_UNASSIGNED',
    entityType: 'counselor_assignment',
    entityId: id,
    req,
  });
  res.json({ success: true, data: updated });
});

// ==================== 7. MATERIALS MANAGEMENT ====================
const materialSchema = z.object({
  categoryId: z.number().int().positive(),
  title: z.string().trim().min(3).max(200),
  stage: z.enum(['MENGENALI', 'URAIKAN', 'LAKUKAN', 'ATUR', 'ISTIQOMAH']),
  summary: z.string().trim().min(5).max(500),
  content: z.string().trim().min(20),
  estimatedMinutes: z.coerce.number().int().min(1).max(60).default(5),
  sortOrder: z.coerce.number().int().min(0).default(0),
  isPublished: z.boolean().default(true),
});

adminRouter.get('/materials', async (_req, res) => {
  const [categories, materials] = await Promise.all([
    prisma.materialCategory.findMany({ orderBy: { sortOrder: 'asc' } }),
    prisma.material.findMany({
      include: { category: { select: { id: true, name: true } } },
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
    }),
  ]);
  res.json({ success: true, data: { categories, materials } });
});

adminRouter.post('/materials', requireCsrf, validateBody(materialSchema), async (req, res) => {
  const input = req.body as z.infer<typeof materialSchema>;
  const slug = `${slugify(input.title)}-${Date.now().toString(36)}`;

  const created = await prisma.$transaction(async (tx) => {
    const m = await tx.material.create({
      data: {
        categoryId: input.categoryId,
        authorId: req.authUser!.id,
        slug,
        title: sanitizePlainText(input.title),
        stage: input.stage,
        summary: sanitizePlainText(input.summary),
        content: input.content.trim(),
        estimatedMinutes: input.estimatedMinutes,
        sortOrder: input.sortOrder,
        isPublished: input.isPublished,
      },
    });
    await recordAuditLog(tx, {
      actorId: req.authUser!.id,
      action: 'MATERIAL_CREATED',
      entityType: 'material',
      entityId: m.id,
      req,
    });
    return m;
  });

  res.status(201).json({ success: true, data: created });
});

adminRouter.patch('/materials/:id', requireCsrf, validateBody(materialSchema.partial()), async (req, res) => {
  const id = parseIdParam(req.params.id);
  const input = req.body as Partial<z.infer<typeof materialSchema>>;

  const updated = await prisma.material.update({
    where: { id },
    data: {
      ...(input.categoryId !== undefined ? { categoryId: input.categoryId } : {}),
      ...(input.title ? { title: sanitizePlainText(input.title) } : {}),
      ...(input.stage ? { stage: input.stage } : {}),
      ...(input.summary ? { summary: sanitizePlainText(input.summary) } : {}),
      ...(input.content ? { content: input.content.trim() } : {}),
      ...(input.estimatedMinutes !== undefined ? { estimatedMinutes: input.estimatedMinutes } : {}),
      ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
      ...(input.isPublished !== undefined ? { isPublished: input.isPublished } : {}),
    },
  });

  await recordAuditLog(prisma, {
    actorId: req.authUser!.id,
    action: 'MATERIAL_UPDATED',
    entityType: 'material',
    entityId: id,
    req,
  });

  res.json({ success: true, data: updated });
});

adminRouter.delete('/materials/:id', requireCsrf, async (req, res) => {
  const id = parseIdParam(req.params.id);
  await prisma.material.delete({ where: { id } });
  await recordAuditLog(prisma, {
    actorId: req.authUser!.id,
    action: 'MATERIAL_DELETED',
    entityType: 'material',
    entityId: id,
    req,
  });
  res.json({ success: true, data: { deletedId: id } });
});

// ==================== 8 & 9. QUIZZES & QUESTIONS MANAGEMENT ====================
const quizSchema = z.object({
  title: z.string().trim().min(3).max(180),
  description: z.string().trim().min(5).max(500),
  stage: z.enum(['MENGENALI', 'URAIKAN', 'LAKUKAN', 'ATUR', 'ISTIQOMAH']).optional().nullable(),
  passingScore: z.coerce.number().int().min(10).max(100).default(70),
  isPublished: z.boolean().default(true),
});

const questionSchema = z.object({
  prompt: z.string().trim().min(5).max(1000),
  explanation: z.string().trim().max(1000).optional().nullable(),
  sortOrder: z.coerce.number().int().min(0).default(0),
  options: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(255),
        isCorrect: z.boolean(),
      })
    )
    .min(2)
    .refine((opts) => opts.filter((o) => o.isCorrect).length === 1, {
      message: 'Harus terdapat tepat 1 pilihan jawaban yang benar',
    }),
});

adminRouter.get('/quizzes', async (_req, res) => {
  const quizzes = await prisma.quiz.findMany({
    include: {
      questions: {
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' },
        include: { options: { orderBy: { sortOrder: 'asc' } } },
      },
      _count: { select: { attempts: true } },
    },
    orderBy: { id: 'asc' },
  });
  res.json({ success: true, data: quizzes });
});

adminRouter.post('/quizzes', requireCsrf, validateBody(quizSchema), async (req, res) => {
  const input = req.body as z.infer<typeof quizSchema>;
  const quiz = await prisma.quiz.create({
    data: {
      slug: `${slugify(input.title)}-${Date.now().toString(36)}`,
      title: sanitizePlainText(input.title),
      description: sanitizePlainText(input.description),
      stage: input.stage ?? null,
      passingScore: input.passingScore,
      isPublished: input.isPublished,
      createdById: req.authUser!.id,
    },
  });
  await recordAuditLog(prisma, {
    actorId: req.authUser!.id,
    action: 'QUIZ_CREATED',
    entityType: 'quiz',
    entityId: quiz.id,
    req,
  });
  res.status(201).json({ success: true, data: quiz });
});

adminRouter.patch('/quizzes/:id', requireCsrf, validateBody(quizSchema.partial()), async (req, res) => {
  const id = parseIdParam(req.params.id);
  const input = req.body as Partial<z.infer<typeof quizSchema>>;
  const quiz = await prisma.quiz.update({
    where: { id },
    data: {
      ...(input.title ? { title: sanitizePlainText(input.title) } : {}),
      ...(input.description ? { description: sanitizePlainText(input.description) } : {}),
      ...(input.stage !== undefined ? { stage: input.stage } : {}),
      ...(input.passingScore !== undefined ? { passingScore: input.passingScore } : {}),
      ...(input.isPublished !== undefined ? { isPublished: input.isPublished } : {}),
    },
  });
  res.json({ success: true, data: quiz });
});

adminRouter.delete('/quizzes/:id', requireCsrf, async (req, res) => {
  const id = parseIdParam(req.params.id);
  const quiz = await prisma.quiz.findUnique({
    where: { id },
    include: { _count: { select: { attempts: true } } },
  });
  if (!quiz) throw new NotFoundError('Kuis tidak ditemukan');

  if (quiz._count.attempts > 0) {
    await prisma.quiz.update({ where: { id }, data: { isPublished: false } });
    await recordAuditLog(prisma, {
      actorId: req.authUser!.id,
      action: 'QUIZ_ARCHIVED',
      entityType: 'quiz',
      entityId: id,
      req,
    });
    res.json({
      success: true,
      data: {
        archived: true,
        id,
        message: 'Kuis diarsipkan (disembunyikan) karena sudah memiliki riwayat pengerjaan siswa.',
      },
    });
    return;
  }

  await prisma.quiz.delete({ where: { id } });
  await recordAuditLog(prisma, {
    actorId: req.authUser!.id,
    action: 'QUIZ_DELETED',
    entityType: 'quiz',
    entityId: id,
    req,
  });
  res.json({ success: true, data: { deletedId: id } });
});

adminRouter.post('/quizzes/:id/questions', requireCsrf, validateBody(questionSchema), async (req, res) => {
  const quizId = parseIdParam(req.params.id);
  const input = req.body as z.infer<typeof questionSchema>;
  const question = await prisma.question.create({
    data: {
      quizId,
      prompt: sanitizePlainText(input.prompt),
      explanation: input.explanation ? sanitizePlainText(input.explanation) : null,
      sortOrder: input.sortOrder,
      options: {
        create: input.options.map((o, idx) => ({
          label: sanitizePlainText(o.label),
          isCorrect: o.isCorrect,
          sortOrder: idx + 1,
        })),
      },
    },
    include: { options: true },
  });
  res.status(201).json({ success: true, data: question });
});

adminRouter.delete('/questions/:id', requireCsrf, async (req, res) => {
  const id = parseIdParam(req.params.id);
  const question = await prisma.question.findUnique({
    where: { id },
    include: { _count: { select: { answers: true } } },
  });
  if (!question) throw new NotFoundError('Pertanyaan tidak ditemukan');

  if (question._count.answers > 0) {
    await prisma.question.update({ where: { id }, data: { isActive: false } });
    res.json({ success: true, data: { deactivatedId: id } });
    return;
  }

  await prisma.question.delete({ where: { id } });
  res.json({ success: true, data: { deletedId: id } });
});

// ==================== CONFIGURABLE SELF-CHECK INSTRUMENT ====================
const updateSelfCheckConfigSchema = z.object({
  title: z.string().trim().min(3).max(180).optional(),
  description: z.string().trim().min(5).max(1000).optional(),
  disclaimer: z.string().trim().min(10).max(1000).optional(),
  isDraftDefault: z.boolean().optional(),
  thresholdsJson: z
    .array(
      z.object({
        key: z.string().min(1),
        label: z.string().min(2),
        minScore: z.number().int(),
        maxScore: z.number().int(),
        interpretation: z.string().min(5),
      })
    )
    .optional(),
});

const selfCheckQuestionSchema = z.object({
  prompt: z.string().trim().min(5).max(500),
  dimension: z.string().trim().min(2).max(80),
  sortOrder: z.coerce.number().int().min(0).default(0),
  options: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(150),
        scoreValue: z.coerce.number().int().min(0).max(10),
      })
    )
    .min(2),
});

adminRouter.get('/self-check/config', async (_req, res) => {
  const config = await prisma.selfCheckConfig.findFirst({
    where: { isActive: true },
    orderBy: { version: 'desc' },
    include: {
      questions: {
        orderBy: { sortOrder: 'asc' },
        include: { options: { orderBy: { sortOrder: 'asc' } } },
      },
    },
  });
  res.json({ success: true, data: config });
});

adminRouter.patch('/self-check/config/:id', requireCsrf, validateBody(updateSelfCheckConfigSchema), async (req, res) => {
  const id = parseIdParam(req.params.id);
  const input = req.body as z.infer<typeof updateSelfCheckConfigSchema>;
  const updated = await prisma.selfCheckConfig.update({
    where: { id },
    data: {
      ...(input.title ? { title: sanitizePlainText(input.title) } : {}),
      ...(input.description ? { description: sanitizePlainText(input.description) } : {}),
      ...(input.disclaimer ? { disclaimer: sanitizePlainText(input.disclaimer) } : {}),
      ...(input.isDraftDefault !== undefined ? { isDraftDefault: input.isDraftDefault } : {}),
      ...(input.thresholdsJson ? { thresholdsJson: input.thresholdsJson } : {}),
      updatedById: req.authUser!.id,
    },
  });
  await recordAuditLog(prisma, {
    actorId: req.authUser!.id,
    action: 'SELF_CHECK_CONFIG_UPDATED',
    entityType: 'self_check_config',
    entityId: id,
    req,
  });
  res.json({ success: true, data: updated });
});

adminRouter.post(
  '/self-check/config/:id/questions',
  requireCsrf,
  validateBody(selfCheckQuestionSchema),
  async (req, res) => {
    const configId = parseIdParam(req.params.id);
    const input = req.body as z.infer<typeof selfCheckQuestionSchema>;
    const q = await prisma.selfCheckQuestion.create({
      data: {
        configId,
        prompt: sanitizePlainText(input.prompt),
        dimension: sanitizePlainText(input.dimension),
        sortOrder: input.sortOrder,
        options: {
          create: input.options.map((o, idx) => ({
            label: sanitizePlainText(o.label),
            scoreValue: o.scoreValue,
            sortOrder: idx + 1,
          })),
        },
      },
      include: { options: true },
    });
    res.status(201).json({ success: true, data: q });
  }
);

adminRouter.delete('/self-check/questions/:id', requireCsrf, async (req, res) => {
  const id = parseIdParam(req.params.id);
  await prisma.selfCheckQuestion.update({
    where: { id },
    data: { isActive: false },
  });
  res.json({ success: true, data: { deactivatedId: id } });
});

// ==================== 11. AUDIT LOGS ====================
adminRouter.get('/audit-logs', async (req, res) => {
  const action = typeof req.query.action === 'string' && req.query.action ? req.query.action : undefined;
  const logs = await prisma.auditLog.findMany({
    where: action ? { action: { contains: action } } : undefined,
    orderBy: { createdAt: 'desc' },
    include: {
      actor: { select: { id: true, fullName: true, email: true, role: { select: { name: true } } } },
    },
    take: 100,
  });
  res.json({ success: true, data: logs });
});

// ==================== 12. SYSTEM SETTINGS ====================
const updateSettingsSchema = z.object({
  settings: z.array(
    z.object({
      key: z.string().min(1).max(120),
      value: z.string().max(1000),
    })
  ),
});

adminRouter.get('/settings', async (_req, res) => {
  const settings = await prisma.systemSetting.findMany({ orderBy: { key: 'asc' } });
  res.json({ success: true, data: settings });
});

adminRouter.put('/settings', requireCsrf, validateBody(updateSettingsSchema), async (req, res) => {
  const { settings } = req.body as z.infer<typeof updateSettingsSchema>;

  await prisma.$transaction(async (tx) => {
    for (const s of settings) {
      await tx.systemSetting.upsert({
        where: { key: s.key },
        update: { value: sanitizePlainText(s.value), updatedById: req.authUser!.id },
        create: { key: s.key, value: sanitizePlainText(s.value), updatedById: req.authUser!.id },
      });
    }
    await recordAuditLog(tx, {
      actorId: req.authUser!.id,
      action: 'SYSTEM_SETTINGS_UPDATED',
      entityType: 'system_setting',
      req,
      metadata: { keys: settings.map((s) => s.key) },
    });
  });

  const updated = await prisma.systemSetting.findMany({ orderBy: { key: 'asc' } });
  res.json({ success: true, data: updated });
});
