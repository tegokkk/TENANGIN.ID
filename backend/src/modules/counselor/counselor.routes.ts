import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma.js';
import { authenticate, requireRole } from '../../middlewares/auth.js';
import { requireCsrf } from '../../middlewares/csrf.js';
import { parseIdParam, validateBody } from '../../middlewares/validate.js';
import { recordAuditLog } from '../../utils/audit.js';
import { sanitizePlainText } from '../../utils/sanitize.js';
import { ForbiddenError, NotFoundError } from '../../utils/errors.js';

export const counselorRouter = Router();
counselorRouter.use(authenticate, requireRole('counselor'));

async function getCounselorProfileOrThrow(userId: number) {
  const profile = await prisma.counselorProfile.findUnique({ where: { userId } });
  if (!profile) throw new NotFoundError('Profil Guru BK tidak ditemukan');
  return profile;
}

async function assertAssignedStudent(counselorProfileId: number, studentProfileId: number) {
  const assignment = await prisma.counselorAssignment.findFirst({
    where: {
      counselorProfileId,
      studentProfileId,
      isActive: true,
      studentProfile: {
        user: { status: 'approved' },
      },
    },
    include: {
      studentProfile: {
        include: {
          user: {
            select: { id: true, fullName: true, email: true, status: true, lastLoginAt: true },
          },
        },
      },
    },
  });

  if (!assignment) {
    throw new ForbiddenError('Anda tidak memiliki kewenangan mengakses data peserta didik ini.');
  }
  return assignment;
}

counselorRouter.get('/dashboard', async (req, res) => {
  const counselor = await getCounselorProfileOrThrow(req.authUser!.id);
  const assignments = await prisma.counselorAssignment.findMany({
    where: { counselorProfileId: counselor.id, isActive: true },
    include: {
      studentProfile: {
        include: {
          user: {
            select: {
              id: true,
              fullName: true,
              actionPlans: { include: { tasks: true } },
              pomodoroSessions: { where: { status: 'completed', mode: 'focus' } },
              materialProgress: { where: { isCompleted: true } },
            },
          },
        },
      },
      counselingNotes: { orderBy: { createdAt: 'desc' }, take: 3 },
    },
  });

  const totalStudents = assignments.length;
  let totalActionPlans = 0;
  let totalCompletedTasks = 0;
  let totalTasks = 0;
  let totalNotes = 0;

  for (const a of assignments) {
    totalNotes += a.counselingNotes.length;
    for (const p of a.studentProfile.user.actionPlans) {
      totalActionPlans++;
      totalTasks += p.tasks.length;
      totalCompletedTasks += p.tasks.filter((t) => t.status === 'done').length;
    }
  }

  const recentNotes = await prisma.counselingNote.findMany({
    where: { assignment: { counselorProfileId: counselor.id, isActive: true } },
    orderBy: { createdAt: 'desc' },
    take: 5,
    include: {
      assignment: {
        include: {
          studentProfile: {
            include: { user: { select: { fullName: true } } },
          },
        },
      },
    },
  });

  res.json({
    success: true,
    data: {
      counselor,
      summary: {
        totalStudents,
        totalActionPlans,
        taskCompletionRate: totalTasks > 0 ? Math.round((totalCompletedTasks / totalTasks) * 100) : 0,
        recentNotesCount: totalNotes,
      },
      recentNotes,
    },
  });
});

counselorRouter.get('/students', async (req, res) => {
  const counselor = await getCounselorProfileOrThrow(req.authUser!.id);
  const allowGlobalSelfCheck = await prisma.systemSetting.findUnique({
    where: { key: 'allow_counselor_self_check_view' },
  });
  const globalSelfCheckAllowed = allowGlobalSelfCheck?.value !== 'false';

  const assignments = await prisma.counselorAssignment.findMany({
    where: {
      counselorProfileId: counselor.id,
      isActive: true,
    },
    include: {
      studentProfile: {
        include: {
          user: {
            select: {
              id: true,
              fullName: true,
              email: true,
              status: true,
              lastLoginAt: true,
              selfChecks: { orderBy: { createdAt: 'desc' }, take: 1 },
              actionPlans: { include: { tasks: true }, orderBy: { weekStartDate: 'desc' }, take: 1 },
              materialProgress: { where: { isCompleted: true } },
              pomodoroSessions: { where: { status: 'completed', mode: 'focus' } },
            },
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  const data = assignments.map((a) => {
    const sp = a.studentProfile;
    const latestPlan = sp.user.actionPlans[0];
    const planTotal = latestPlan?.tasks.length ?? 0;
    const planDone = latestPlan?.tasks.filter((t) => t.status === 'done').length ?? 0;
    const canViewSelfCheck = globalSelfCheckAllowed && sp.allowCounselorSelfCheckView;

    return {
      assignmentId: a.id,
      studentProfileId: sp.id,
      fullName: sp.user.fullName,
      email: sp.user.email,
      schoolName: sp.schoolName,
      gradeLevel: sp.gradeLevel,
      className: sp.className,
      lastLoginAt: sp.user.lastLoginAt,
      materialsCompleted: sp.user.materialProgress.length,
      pomodoroCompleted: sp.user.pomodoroSessions.length,
      latestActionPlanProgress: planTotal > 0 ? Math.round((planDone / planTotal) * 100) : 0,
      latestSelfCheck: canViewSelfCheck ? sp.user.selfChecks[0] ?? null : null,
      selfCheckRestricted: !canViewSelfCheck,
    };
  });

  res.json({ success: true, data });
});

counselorRouter.get('/students/:studentProfileId', async (req, res) => {
  const counselor = await getCounselorProfileOrThrow(req.authUser!.id);
  const studentProfileId = parseIdParam(req.params.studentProfileId);
  const assignment = await assertAssignedStudent(counselor.id, studentProfileId);

  const allowGlobalSelfCheck = await prisma.systemSetting.findUnique({
    where: { key: 'allow_counselor_self_check_view' },
  });
  const canViewSelfCheck =
    allowGlobalSelfCheck?.value !== 'false' && assignment.studentProfile.allowCounselorSelfCheckView;

  const studentUserId = assignment.studentProfile.userId;

  const [actionPlans, materialCount, totalMaterials, pomodoroCount, twoMinuteCount, selfChecks, notes] =
    await Promise.all([
      prisma.actionPlan.findMany({
        where: { userId: studentUserId },
        orderBy: { weekStartDate: 'desc' },
        include: { tasks: { orderBy: { scheduledDate: 'asc' } } },
      }),
      prisma.materialProgress.count({ where: { userId: studentUserId, isCompleted: true } }),
      prisma.material.count({ where: { isPublished: true } }),
      prisma.pomodoroSession.count({ where: { userId: studentUserId, status: 'completed', mode: 'focus' } }),
      prisma.twoMinuteLog.count({ where: { userId: studentUserId } }),
      canViewSelfCheck
        ? prisma.selfCheck.findMany({
            where: { userId: studentUserId },
            orderBy: { createdAt: 'desc' },
            take: 10,
          })
        : Promise.resolve([]),
      prisma.counselingNote.findMany({
        where: { assignmentId: assignment.id },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

  // Note: Private student `reflections` are intentionally excluded for student confidentiality.
  res.json({
    success: true,
    data: {
      assignment: {
        id: assignment.id,
        notes: assignment.notes,
        createdAt: assignment.createdAt,
      },
      student: {
        studentProfileId: assignment.studentProfile.id,
        fullName: assignment.studentProfile.user.fullName,
        email: assignment.studentProfile.user.email,
        schoolName: assignment.studentProfile.schoolName,
        gradeLevel: assignment.studentProfile.gradeLevel,
        className: assignment.studentProfile.className,
        nisn: assignment.studentProfile.nisn,
        allowCounselorSelfCheckView: assignment.studentProfile.allowCounselorSelfCheckView,
      },
      progress: {
        materialsCompleted: materialCount,
        totalMaterials,
        pomodoroCount,
        twoMinuteCount,
      },
      actionPlans,
      selfChecks: canViewSelfCheck ? selfChecks : null,
      selfCheckRestricted: !canViewSelfCheck,
      counselingNotes: notes,
    },
  });
});

const noteSchema = z.object({
  title: z.string().trim().min(3, 'Judul catatan minimal 3 karakter').max(180),
  summary: z.string().trim().min(5, 'Isi catatan pendampingan wajib diisi').max(3000),
  followUpPlan: z.string().trim().max(1500).optional().nullable(),
  isSharedWithStudent: z.boolean().default(false),
});

counselorRouter.post(
  '/students/:studentProfileId/notes',
  requireCsrf,
  validateBody(noteSchema),
  async (req, res) => {
    const counselor = await getCounselorProfileOrThrow(req.authUser!.id);
    const studentProfileId = parseIdParam(req.params.studentProfileId);
    const assignment = await assertAssignedStudent(counselor.id, studentProfileId);
    const input = req.body as z.infer<typeof noteSchema>;

    const created = await prisma.$transaction(async (tx) => {
      const note = await tx.counselingNote.create({
        data: {
          assignmentId: assignment.id,
          authorId: req.authUser!.id,
          title: sanitizePlainText(input.title),
          summary: sanitizePlainText(input.summary),
          followUpPlan: input.followUpPlan ? sanitizePlainText(input.followUpPlan) : null,
          isSharedWithStudent: input.isSharedWithStudent,
        },
      });

      if (input.isSharedWithStudent) {
        await tx.notification.create({
          data: {
            userId: assignment.studentProfile.userId,
            type: 'counseling_note',
            title: 'Catatan Pendampingan dari Guru BK',
            message: `Guru BK menambahkan catatan pendampingan: "${note.title}"`,
            linkPath: '/student/dashboard',
          },
        });
      }

      await recordAuditLog(tx, {
        actorId: req.authUser!.id,
        action: 'COUNSELING_NOTE_CREATED',
        entityType: 'counseling_note',
        entityId: note.id,
        req,
        metadata: { studentProfileId, isSharedWithStudent: input.isSharedWithStudent },
      });

      return note;
    });

    res.status(201).json({ success: true, data: created });
  }
);

counselorRouter.get('/notes', async (req, res) => {
  const counselor = await getCounselorProfileOrThrow(req.authUser!.id);
  const notes = await prisma.counselingNote.findMany({
    where: { assignment: { counselorProfileId: counselor.id } },
    orderBy: { createdAt: 'desc' },
    include: {
      assignment: {
        include: {
          studentProfile: {
            include: { user: { select: { fullName: true } } },
          },
        },
      },
    },
  });
  res.json({ success: true, data: notes });
});
