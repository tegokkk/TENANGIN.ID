import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma.js';
import { authenticate, requireRole } from '../../middlewares/auth.js';
import { requireCsrf } from '../../middlewares/csrf.js';
import { parseIdParam, validateBody } from '../../middlewares/validate.js';
import { recordAuditLog } from '../../utils/audit.js';
import { sanitizePlainText } from '../../utils/sanitize.js';
import { BadRequestError, NotFoundError } from '../../utils/errors.js';

export const studentRouter = Router();
studentRouter.use(authenticate, requireRole('student'));

// ==================== HELPERS ====================
function getLocalYmd(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function computePomodoroState(session: {
  durationSeconds: number;
  accumulatedPausedSeconds: number;
  startedAt: Date;
  pausedAt: Date | null;
  status: string;
}) {
  const now = Date.now();
  let elapsedSeconds = 0;

  if (session.status === 'running') {
    const rawElapsed = Math.floor((now - session.startedAt.getTime()) / 1000);
    elapsedSeconds = Math.max(0, rawElapsed - session.accumulatedPausedSeconds);
  } else if (session.status === 'paused' && session.pausedAt) {
    const rawElapsed = Math.floor((session.pausedAt.getTime() - session.startedAt.getTime()) / 1000);
    elapsedSeconds = Math.max(0, rawElapsed - session.accumulatedPausedSeconds);
  } else if (session.status === 'completed') {
    elapsedSeconds = session.durationSeconds;
  }

  const remainingSeconds = Math.max(0, session.durationSeconds - elapsedSeconds);
  return {
    serverNow: new Date(now).toISOString(),
    elapsedSeconds,
    remainingSeconds,
  };
}

// ==================== DASHBOARD & HISTORY ====================
studentRouter.get('/dashboard', async (req, res) => {
  const userId = req.authUser!.id;

  const [
    materialsTotal,
    materialsDone,
    latestSelfCheck,
    pomodoroCompleted,
    twoMinuteCount,
    actionPlans,
    todayBlocks,
    quizAttempts,
    reflectionsCount,
    sharedNotes,
  ] = await Promise.all([
    prisma.material.count({ where: { isPublished: true } }),
    prisma.materialProgress.count({ where: { userId, isCompleted: true } }),
    prisma.selfCheck.findFirst({ where: { userId }, orderBy: { createdAt: 'desc' } }),
    prisma.pomodoroSession.count({ where: { userId, status: 'completed', mode: 'focus' } }),
    prisma.twoMinuteLog.count({ where: { userId } }),
    prisma.actionPlan.findMany({
      where: { userId },
      orderBy: { weekStartDate: 'desc' },
      include: { tasks: true },
      take: 3,
    }),
    prisma.timeBlock.findMany({
      where: {
        userId,
        blockDate: new Date(getLocalYmd()),
      },
      orderBy: { startTime: 'asc' },
    }),
    prisma.quizAttempt.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: { quiz: { select: { title: true } } },
      take: 5,
    }),
    prisma.reflection.count({ where: { userId } }),
    prisma.counselingNote.findMany({
      where: {
        isSharedWithStudent: true,
        assignment: {
          isActive: true,
          studentProfile: { userId },
        },
      },
      orderBy: { createdAt: 'desc' },
      include: {
        author: { select: { fullName: true } },
      },
      take: 5,
    }),
  ]);

  const activePlan = actionPlans[0] ?? null;
  const planTasksTotal = activePlan?.tasks.length ?? 0;
  const planTasksDone = activePlan?.tasks.filter((t) => t.status === 'done').length ?? 0;

  res.json({
    success: true,
    data: {
      summary: {
        materialsCompleted: materialsDone,
        materialsTotal,
        pomodoroFocusCompleted: pomodoroCompleted,
        twoMinuteCompleted: twoMinuteCount,
        reflectionsCount,
        activePlanProgress: planTasksTotal > 0 ? Math.round((planTasksDone / planTasksTotal) * 100) : 0,
        activePlanTasksDone: planTasksDone,
        activePlanTasksTotal: planTasksTotal,
      },
      latestSelfCheck,
      activePlan,
      todayBlocks,
      recentQuizzes: quizAttempts,
      sharedCounselorNotes: sharedNotes,
    },
  });
});

studentRouter.get('/history', async (req, res) => {
  const userId = req.authUser!.id;
  const [selfChecks, twoMinutes, pomodoros, quizzes, caseStudies, plans] = await Promise.all([
    prisma.selfCheck.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 15 }),
    prisma.twoMinuteLog.findMany({ where: { userId }, orderBy: { completedAt: 'desc' }, take: 15 }),
    prisma.pomodoroSession.findMany({ where: { userId }, orderBy: { startedAt: 'desc' }, take: 20 }),
    prisma.quizAttempt.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: { quiz: { select: { title: true } } },
      take: 15,
    }),
    prisma.caseStudyAttempt.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: { caseStudy: { select: { title: true } } },
      take: 15,
    }),
    prisma.actionPlan.findMany({
      where: { userId },
      orderBy: { weekStartDate: 'desc' },
      include: { tasks: true },
      take: 10,
    }),
  ]);

  res.json({
    success: true,
    data: {
      selfChecks,
      twoMinutes,
      pomodoros,
      quizzes,
      caseStudies,
      plans,
    },
  });
});

// ==================== TWO-MINUTE RULE ====================
const twoMinuteSchema = z.object({
  taskTitle: z.string().trim().min(2, 'Nama tugas minimal 2 karakter').max(180),
  firstTinyStep: z.string().trim().min(2, 'Langkah awal 2 menit wajib diisi').max(255),
  checklist: z.array(z.string().trim().min(1).max(160)).max(10).optional(),
  durationSeconds: z.coerce.number().int().min(10).max(600).default(120),
  reflectionNote: z.string().trim().max(500).optional(),
});

studentRouter.get('/two-minute', async (req, res) => {
  const logs = await prisma.twoMinuteLog.findMany({
    where: { userId: req.authUser!.id },
    orderBy: { completedAt: 'desc' },
    take: 30,
  });
  res.json({ success: true, data: logs });
});

studentRouter.post('/two-minute', requireCsrf, validateBody(twoMinuteSchema), async (req, res) => {
  const input = req.body as z.infer<typeof twoMinuteSchema>;
  const created = await prisma.twoMinuteLog.create({
    data: {
      userId: req.authUser!.id,
      taskTitle: sanitizePlainText(input.taskTitle),
      firstTinyStep: sanitizePlainText(input.firstTinyStep),
      checklistJson: input.checklist ? input.checklist.map(sanitizePlainText) : undefined,
      durationSeconds: input.durationSeconds,
      completed: true,
      reflectionNote: input.reflectionNote ? sanitizePlainText(input.reflectionNote) : null,
    },
  });
  res.status(201).json({ success: true, data: created });
});

// ==================== POMODORO (TIMESTAMP-ANCHORED) ====================
const startPomodoroSchema = z.object({
  label: z.string().trim().min(2, 'Nama aktivitas fokus wajib diisi').max(180),
  mode: z.enum(['focus', 'short_break']).default('focus'),
});

studentRouter.get('/pomodoro/active', async (req, res) => {
  const session = await prisma.pomodoroSession.findFirst({
    where: { userId: req.authUser!.id, status: { in: ['running', 'paused'] } },
    orderBy: { startedAt: 'desc' },
  });

  if (!session) {
    res.json({ success: true, data: null });
    return;
  }

  const timing = computePomodoroState(session);
  res.json({ success: true, data: { ...session, ...timing } });
});

studentRouter.get('/pomodoro/history', async (req, res) => {
  const sessions = await prisma.pomodoroSession.findMany({
    where: { userId: req.authUser!.id },
    orderBy: { startedAt: 'desc' },
    take: 30,
  });
  res.json({ success: true, data: sessions });
});

studentRouter.post('/pomodoro/start', requireCsrf, validateBody(startPomodoroSchema), async (req, res) => {
  const { label, mode } = req.body as z.infer<typeof startPomodoroSchema>;
  const durationSeconds = mode === 'focus' ? 25 * 60 : 5 * 60;

  const created = await prisma.$transaction(async (tx) => {
    await tx.pomodoroSession.updateMany({
      where: { userId: req.authUser!.id, status: { in: ['running', 'paused'] } },
      data: { status: 'cancelled' },
    });

    return tx.pomodoroSession.create({
      data: {
        userId: req.authUser!.id,
        label: sanitizePlainText(label),
        mode,
        status: 'running',
        durationSeconds,
        accumulatedPausedSeconds: 0,
        startedAt: new Date(),
      },
    });
  });

  res.status(201).json({ success: true, data: { ...created, ...computePomodoroState(created) } });
});

studentRouter.post('/pomodoro/:id/pause', requireCsrf, async (req, res) => {
  const id = parseIdParam(req.params.id);
  const session = await prisma.pomodoroSession.findFirst({
    where: { id, userId: req.authUser!.id },
  });
  if (!session) throw new NotFoundError('Sesi Pomodoro tidak ditemukan');
  if (session.status !== 'running') {
    throw new BadRequestError('Hanya sesi yang sedang berjalan yang dapat dijeda');
  }

  const updated = await prisma.pomodoroSession.update({
    where: { id },
    data: { status: 'paused', pausedAt: new Date() },
  });
  res.json({ success: true, data: { ...updated, ...computePomodoroState(updated) } });
});

studentRouter.post('/pomodoro/:id/resume', requireCsrf, async (req, res) => {
  const id = parseIdParam(req.params.id);
  const session = await prisma.pomodoroSession.findFirst({
    where: { id, userId: req.authUser!.id },
  });
  if (!session) throw new NotFoundError('Sesi Pomodoro tidak ditemukan');
  if (session.status !== 'paused' || !session.pausedAt) {
    throw new BadRequestError('Sesi Pomodoro tidak dalam kondisi jeda');
  }

  const pausedDuration = Math.max(0, Math.floor((Date.now() - session.pausedAt.getTime()) / 1000));
  const updated = await prisma.pomodoroSession.update({
    where: { id },
    data: {
      status: 'running',
      pausedAt: null,
      accumulatedPausedSeconds: session.accumulatedPausedSeconds + pausedDuration,
    },
  });
  res.json({ success: true, data: { ...updated, ...computePomodoroState(updated) } });
});

studentRouter.post('/pomodoro/:id/complete', requireCsrf, async (req, res) => {
  const id = parseIdParam(req.params.id);
  const session = await prisma.pomodoroSession.findFirst({
    where: { id, userId: req.authUser!.id },
  });
  if (!session) throw new NotFoundError('Sesi Pomodoro tidak ditemukan');
  if (session.status === 'cancelled') {
    throw new BadRequestError('Sesi yang sudah dibatalkan tidak dapat diselesaikan');
  }
  if (session.status === 'completed') {
    res.json({ success: true, data: { ...session, ...computePomodoroState(session) } });
    return;
  }

  const updated = await prisma.pomodoroSession.update({
    where: { id },
    data: { status: 'completed', completedAt: new Date(), pausedAt: null },
  });
  res.json({ success: true, data: { ...updated, ...computePomodoroState(updated) } });
});

studentRouter.post('/pomodoro/:id/cancel', requireCsrf, async (req, res) => {
  const id = parseIdParam(req.params.id);
  const session = await prisma.pomodoroSession.findFirst({
    where: { id, userId: req.authUser!.id },
  });
  if (!session) throw new NotFoundError('Sesi Pomodoro tidak ditemukan');

  const updated = await prisma.pomodoroSession.update({
    where: { id },
    data: { status: 'cancelled', pausedAt: null },
  });
  res.json({ success: true, data: updated });
});

// ==================== TIME BLOCKING ====================
const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

const timeBlockSchema = z
  .object({
    activityName: z.string().trim().min(2, 'Nama aktivitas wajib diisi').max(180),
    category: z.string().trim().min(2).max(80).default('Belajar'),
    blockDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal harus YYYY-MM-DD'),
    startTime: z.string().regex(timeRegex, 'Format jam mulai harus HH:MM'),
    endTime: z.string().regex(timeRegex, 'Format jam selesai harus HH:MM'),
    notes: z.string().trim().max(400).optional().nullable(),
  })
  .refine((d) => d.startTime < d.endTime, {
    message: 'Waktu selesai harus lebih akhir daripada waktu mulai',
    path: ['endTime'],
  });

const updateTimeBlockSchema = z.object({
  activityName: z.string().trim().min(2).max(180).optional(),
  category: z.string().trim().min(2).max(80).optional(),
  blockDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  startTime: z.string().regex(timeRegex).optional(),
  endTime: z.string().regex(timeRegex).optional(),
  notes: z.string().trim().max(400).optional().nullable(),
  status: z.enum(['planned', 'in_progress', 'completed', 'skipped']).optional(),
});

studentRouter.get('/time-blocks', async (req, res) => {
  const dateStr = typeof req.query.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date)
    ? req.query.date
    : undefined;

  const blocks = await prisma.timeBlock.findMany({
    where: {
      userId: req.authUser!.id,
      ...(dateStr ? { blockDate: new Date(dateStr) } : {}),
    },
    orderBy: [{ blockDate: 'asc' }, { startTime: 'asc' }],
    take: 100,
  });
  res.json({ success: true, data: blocks });
});

studentRouter.post('/time-blocks', requireCsrf, validateBody(timeBlockSchema), async (req, res) => {
  const input = req.body as z.infer<typeof timeBlockSchema>;
  const created = await prisma.timeBlock.create({
    data: {
      userId: req.authUser!.id,
      activityName: sanitizePlainText(input.activityName),
      category: sanitizePlainText(input.category),
      blockDate: new Date(input.blockDate),
      startTime: input.startTime,
      endTime: input.endTime,
      notes: input.notes ? sanitizePlainText(input.notes) : null,
      status: 'planned',
    },
  });
  res.status(201).json({ success: true, data: created });
});

studentRouter.patch('/time-blocks/:id', requireCsrf, validateBody(updateTimeBlockSchema), async (req, res) => {
  const id = parseIdParam(req.params.id);
  const existing = await prisma.timeBlock.findFirst({
    where: { id, userId: req.authUser!.id },
  });
  if (!existing) throw new NotFoundError('Jadwal Time Blocking tidak ditemukan');

  const input = req.body as z.infer<typeof updateTimeBlockSchema>;
  const nextStart = input.startTime ?? existing.startTime;
  const nextEnd = input.endTime ?? existing.endTime;
  if (nextStart >= nextEnd) {
    throw new BadRequestError('Waktu selesai harus lebih akhir daripada waktu mulai');
  }

  const updated = await prisma.timeBlock.update({
    where: { id },
    data: {
      ...(input.activityName ? { activityName: sanitizePlainText(input.activityName) } : {}),
      ...(input.category ? { category: sanitizePlainText(input.category) } : {}),
      ...(input.blockDate ? { blockDate: new Date(input.blockDate) } : {}),
      ...(input.startTime ? { startTime: input.startTime } : {}),
      ...(input.endTime ? { endTime: input.endTime } : {}),
      ...(input.notes !== undefined ? { notes: input.notes ? sanitizePlainText(input.notes) : null } : {}),
      ...(input.status ? { status: input.status, completedAt: input.status === 'completed' ? new Date() : null } : {}),
    },
  });
  res.json({ success: true, data: updated });
});

studentRouter.delete('/time-blocks/:id', requireCsrf, async (req, res) => {
  const id = parseIdParam(req.params.id);
  const existing = await prisma.timeBlock.findFirst({ where: { id, userId: req.authUser!.id } });
  if (!existing) throw new NotFoundError('Jadwal Time Blocking tidak ditemukan');

  await prisma.timeBlock.delete({ where: { id } });
  res.json({ success: true, data: { deletedId: id } });
});

// ==================== ACTION PLANS & SELF-REWARD ====================
const createActionPlanSchema = z.object({
  title: z.string().trim().min(3, 'Judul Action Plan minimal 3 karakter').max(180),
  weekStartDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  weekEndDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  targetTask: z.string().trim().min(3).max(255),
  strategy: z.string().trim().min(2).max(180),
  firstConcreteStep: z.string().trim().min(2).max(255),
  selfReward: z.string().trim().min(2).max(180),
  reflectionNote: z.string().trim().max(1000).optional(),
  tasks: z
    .array(
      z.object({
        title: z.string().trim().min(2).max(180),
        concreteStep: z.string().trim().min(2).max(255),
        scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      })
    )
    .optional(),
});

const updateActionPlanSchema = z.object({
  title: z.string().trim().min(3).max(180).optional(),
  targetTask: z.string().trim().min(3).max(255).optional(),
  strategy: z.string().trim().min(2).max(180).optional(),
  firstConcreteStep: z.string().trim().min(2).max(255).optional(),
  selfReward: z.string().trim().min(2).max(180).optional(),
  rewardClaimed: z.boolean().optional(),
  reflectionNote: z.string().trim().max(1000).optional().nullable(),
});

const createTaskSchema = z.object({
  title: z.string().trim().min(2).max(180),
  concreteStep: z.string().trim().min(2).max(255),
  scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

const updateTaskSchema = z.object({
  title: z.string().trim().min(2).max(180).optional(),
  concreteStep: z.string().trim().min(2).max(255).optional(),
  scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  status: z.enum(['todo', 'in_progress', 'done']).optional(),
});

studentRouter.get('/action-plans', async (req, res) => {
  const plans = await prisma.actionPlan.findMany({
    where: { userId: req.authUser!.id },
    orderBy: { weekStartDate: 'desc' },
    include: {
      tasks: { orderBy: [{ scheduledDate: 'asc' }, { id: 'asc' }] },
    },
  });
  res.json({ success: true, data: plans });
});

studentRouter.post('/action-plans', requireCsrf, validateBody(createActionPlanSchema), async (req, res) => {
  const input = req.body as z.infer<typeof createActionPlanSchema>;
  if (input.weekEndDate < input.weekStartDate) {
    throw new BadRequestError('Tanggal akhir minggu harus setelah tanggal mulai');
  }

  const created = await prisma.$transaction(async (tx) => {
    const plan = await tx.actionPlan.create({
      data: {
        userId: req.authUser!.id,
        title: sanitizePlainText(input.title),
        weekStartDate: new Date(input.weekStartDate),
        weekEndDate: new Date(input.weekEndDate),
        targetTask: sanitizePlainText(input.targetTask),
        strategy: sanitizePlainText(input.strategy),
        firstConcreteStep: sanitizePlainText(input.firstConcreteStep),
        selfReward: sanitizePlainText(input.selfReward),
        reflectionNote: input.reflectionNote ? sanitizePlainText(input.reflectionNote) : null,
        tasks: input.tasks?.length
          ? {
              create: input.tasks.map((t) => ({
                title: sanitizePlainText(t.title),
                concreteStep: sanitizePlainText(t.concreteStep),
                scheduledDate: new Date(t.scheduledDate),
              })),
            }
          : undefined,
      },
      include: { tasks: true },
    });

    await recordAuditLog(tx, {
      actorId: req.authUser!.id,
      action: 'ACTION_PLAN_CREATED',
      entityType: 'action_plan',
      entityId: plan.id,
      req,
    });

    return plan;
  });

  res.status(201).json({ success: true, data: created });
});

studentRouter.patch('/action-plans/:id', requireCsrf, validateBody(updateActionPlanSchema), async (req, res) => {
  const id = parseIdParam(req.params.id);
  const existing = await prisma.actionPlan.findFirst({
    where: { id, userId: req.authUser!.id },
    include: { tasks: true },
  });
  if (!existing) throw new NotFoundError('Action Plan tidak ditemukan');

  const input = req.body as z.infer<typeof updateActionPlanSchema>;

  if (input.rewardClaimed === true && existing.tasks.length > 0) {
    const allDone = existing.tasks.every((t) => t.status === 'done');
    if (!allDone) {
      throw new BadRequestError('Selesaikan seluruh target langkah pada Action Plan sebelum mengklaim Self-Reward.');
    }
  }

  const updated = await prisma.actionPlan.update({
    where: { id },
    data: {
      ...(input.title ? { title: sanitizePlainText(input.title) } : {}),
      ...(input.targetTask ? { targetTask: sanitizePlainText(input.targetTask) } : {}),
      ...(input.strategy ? { strategy: sanitizePlainText(input.strategy) } : {}),
      ...(input.firstConcreteStep ? { firstConcreteStep: sanitizePlainText(input.firstConcreteStep) } : {}),
      ...(input.selfReward ? { selfReward: sanitizePlainText(input.selfReward) } : {}),
      ...(input.rewardClaimed !== undefined ? { rewardClaimed: input.rewardClaimed } : {}),
      ...(input.reflectionNote !== undefined
        ? { reflectionNote: input.reflectionNote ? sanitizePlainText(input.reflectionNote) : null }
        : {}),
    },
    include: { tasks: { orderBy: [{ scheduledDate: 'asc' }, { id: 'asc' }] } },
  });

  res.json({ success: true, data: updated });
});

studentRouter.delete('/action-plans/:id', requireCsrf, async (req, res) => {
  const id = parseIdParam(req.params.id);
  const existing = await prisma.actionPlan.findFirst({ where: { id, userId: req.authUser!.id } });
  if (!existing) throw new NotFoundError('Action Plan tidak ditemukan');

  await prisma.actionPlan.delete({ where: { id } });
  res.json({ success: true, data: { deletedId: id } });
});

studentRouter.post('/action-plans/:id/tasks', requireCsrf, validateBody(createTaskSchema), async (req, res) => {
  const actionPlanId = parseIdParam(req.params.id);
  const plan = await prisma.actionPlan.findFirst({ where: { id: actionPlanId, userId: req.authUser!.id } });
  if (!plan) throw new NotFoundError('Action Plan tidak ditemukan');

  const input = req.body as z.infer<typeof createTaskSchema>;
  const task = await prisma.actionPlanTask.create({
    data: {
      actionPlanId,
      title: sanitizePlainText(input.title),
      concreteStep: sanitizePlainText(input.concreteStep),
      scheduledDate: new Date(input.scheduledDate),
    },
  });
  res.status(201).json({ success: true, data: task });
});

studentRouter.patch('/action-plan-tasks/:taskId', requireCsrf, validateBody(updateTaskSchema), async (req, res) => {
  const taskId = parseIdParam(req.params.taskId);
  const task = await prisma.actionPlanTask.findFirst({
    where: { id: taskId, actionPlan: { userId: req.authUser!.id } },
  });
  if (!task) throw new NotFoundError('Tugas Action Plan tidak ditemukan');

  const input = req.body as z.infer<typeof updateTaskSchema>;
  const updated = await prisma.actionPlanTask.update({
    where: { id: taskId },
    data: {
      ...(input.title ? { title: sanitizePlainText(input.title) } : {}),
      ...(input.concreteStep ? { concreteStep: sanitizePlainText(input.concreteStep) } : {}),
      ...(input.scheduledDate ? { scheduledDate: new Date(input.scheduledDate) } : {}),
      ...(input.status
        ? { status: input.status, completedAt: input.status === 'done' ? new Date() : null }
        : {}),
    },
  });
  res.json({ success: true, data: updated });
});

studentRouter.delete('/action-plan-tasks/:taskId', requireCsrf, async (req, res) => {
  const taskId = parseIdParam(req.params.taskId);
  const task = await prisma.actionPlanTask.findFirst({
    where: { id: taskId, actionPlan: { userId: req.authUser!.id } },
  });
  if (!task) throw new NotFoundError('Tugas Action Plan tidak ditemukan');

  await prisma.actionPlanTask.delete({ where: { id: taskId } });
  res.json({ success: true, data: { deletedId: taskId } });
});

// ==================== REFLECTIONS (STRICTLY PRIVATE TO STUDENT) ====================
const reflectionSchema = z.object({
  title: z.string().trim().min(2, 'Judul refleksi wajib diisi').max(180),
  moodTag: z.string().trim().max(60).optional().nullable(),
  triggerTag: z.string().trim().max(80).optional().nullable(),
  content: z.string().trim().min(5, 'Isi refleksi minimal 5 karakter').max(3000),
  gratitude: z.string().trim().max(1000).optional().nullable(),
});

studentRouter.get('/reflections', async (req, res) => {
  const items = await prisma.reflection.findMany({
    where: { userId: req.authUser!.id },
    orderBy: { createdAt: 'desc' },
  });
  res.json({ success: true, data: items });
});

studentRouter.post('/reflections', requireCsrf, validateBody(reflectionSchema), async (req, res) => {
  const input = req.body as z.infer<typeof reflectionSchema>;
  const created = await prisma.reflection.create({
    data: {
      userId: req.authUser!.id,
      title: sanitizePlainText(input.title),
      moodTag: input.moodTag ? sanitizePlainText(input.moodTag) : null,
      triggerTag: input.triggerTag ? sanitizePlainText(input.triggerTag) : null,
      content: sanitizePlainText(input.content),
      gratitude: input.gratitude ? sanitizePlainText(input.gratitude) : null,
    },
  });
  res.status(201).json({ success: true, data: created });
});

studentRouter.delete('/reflections/:id', requireCsrf, async (req, res) => {
  const id = parseIdParam(req.params.id);
  const existing = await prisma.reflection.findFirst({ where: { id, userId: req.authUser!.id } });
  if (!existing) throw new NotFoundError('Refleksi tidak ditemukan');

  await prisma.reflection.delete({ where: { id } });
  res.json({ success: true, data: { deletedId: id } });
});

// ==================== QUIZZES ====================
const submitQuizSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.number().int().positive(),
        selectedOptionId: z.number().int().positive(),
      })
    )
    .min(1),
});

studentRouter.get('/quizzes', async (req, res) => {
  const quizzes = await prisma.quiz.findMany({
    where: { isPublished: true },
    orderBy: { id: 'asc' },
    include: {
      _count: { select: { questions: { where: { isActive: true } } } },
      attempts: {
        where: { userId: req.authUser!.id },
        orderBy: { createdAt: 'desc' },
        take: 1,
      },
    },
  });
  res.json({ success: true, data: quizzes });
});

studentRouter.get('/quizzes/attempts/history', async (req, res) => {
  const attempts = await prisma.quizAttempt.findMany({
    where: { userId: req.authUser!.id },
    orderBy: { createdAt: 'desc' },
    include: { quiz: { select: { title: true, passingScore: true } } },
  });
  res.json({ success: true, data: attempts });
});

studentRouter.get('/quizzes/:id', async (req, res) => {
  const id = parseIdParam(req.params.id);
  const quiz = await prisma.quiz.findFirst({
    where: { id, isPublished: true },
    include: {
      questions: {
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' },
        select: {
          id: true,
          prompt: true,
          sortOrder: true,
          options: {
            orderBy: { sortOrder: 'asc' },
            select: { id: true, label: true, sortOrder: true }, // NEVER expose isCorrect before submit
          },
        },
      },
    },
  });
  if (!quiz) throw new NotFoundError('Kuis tidak ditemukan');
  res.json({ success: true, data: quiz });
});

studentRouter.post('/quizzes/:id/submit', requireCsrf, validateBody(submitQuizSchema), async (req, res) => {
  const quizId = parseIdParam(req.params.id);
  const { answers } = req.body as z.infer<typeof submitQuizSchema>;

  const quiz = await prisma.quiz.findFirst({
    where: { id: quizId, isPublished: true },
    include: {
      questions: {
        where: { isActive: true },
        include: { options: true },
      },
    },
  });
  if (!quiz) throw new NotFoundError('Kuis tidak ditemukan');
  if (quiz.questions.length === 0) throw new BadRequestError('Kuis belum memiliki pertanyaan aktif');
  if (answers.length !== quiz.questions.length) {
    throw new BadRequestError('Semua pertanyaan kuis harus dijawab sebelum mengirim.');
  }

  const qMap = new Map(quiz.questions.map((q) => [q.id, q]));
  const seen = new Set<number>();
  let correctCount = 0;

  const answerRows: Array<{ questionId: number; selectedOptionId: number; isCorrect: boolean }> = [];
  const feedbackItems: Array<{
    questionId: number;
    prompt: string;
    selectedOptionId: number;
    isCorrect: boolean;
    correctOptionLabel: string | null;
    explanation: string | null;
  }> = [];

  for (const a of answers) {
    if (seen.has(a.questionId)) throw new BadRequestError('Terdapat jawaban ganda untuk satu pertanyaan.');
    const q = qMap.get(a.questionId);
    if (!q) throw new BadRequestError('Pertanyaan tidak sesuai dengan kuis ini.');
    const opt = q.options.find((o) => o.id === a.selectedOptionId);
    if (!opt) throw new BadRequestError('Pilihan jawaban tidak valid.');

    seen.add(a.questionId);
    if (opt.isCorrect) correctCount++;

    answerRows.push({
      questionId: q.id,
      selectedOptionId: opt.id,
      isCorrect: opt.isCorrect,
    });

    const correctOpt = q.options.find((o) => o.isCorrect);
    feedbackItems.push({
      questionId: q.id,
      prompt: q.prompt,
      selectedOptionId: opt.id,
      isCorrect: opt.isCorrect,
      correctOptionLabel: correctOpt?.label ?? null,
      explanation: q.explanation,
    });
  }

  const totalCount = quiz.questions.length;
  const scorePercent = Math.round((correctCount / totalCount) * 100);
  const passed = scorePercent >= quiz.passingScore;

  const attempt = await prisma.quizAttempt.create({
    data: {
      userId: req.authUser!.id,
      quizId,
      scorePercent,
      correctCount,
      totalCount,
      passed,
      answers: { create: answerRows },
    },
  });

  res.status(201).json({
    success: true,
    data: {
      attempt,
      feedback: feedbackItems,
    },
  });
});

// ==================== CASE STUDIES ====================
const caseStudySubmitSchema = z.object({
  selectedChoiceId: z.string().trim().min(1),
  reflectionNote: z.string().trim().max(800).optional(),
});

studentRouter.get('/case-studies', async (req, res) => {
  const [studies, attempts] = await Promise.all([
    prisma.caseStudy.findMany({ where: { isPublished: true }, orderBy: { id: 'asc' } }),
    prisma.caseStudyAttempt.findMany({
      where: { userId: req.authUser!.id },
      orderBy: { createdAt: 'desc' },
    }),
  ]);
  res.json({ success: true, data: { studies, attempts } });
});

studentRouter.post('/case-studies/:id/submit', requireCsrf, validateBody(caseStudySubmitSchema), async (req, res) => {
  const caseStudyId = parseIdParam(req.params.id);
  const { selectedChoiceId, reflectionNote } = req.body as z.infer<typeof caseStudySubmitSchema>;

  const study = await prisma.caseStudy.findFirst({ where: { id: caseStudyId, isPublished: true } });
  if (!study) throw new NotFoundError('Studi kasus tidak ditemukan');

  const choices = (Array.isArray(study.choicesJson) ? study.choicesJson : []) as Array<{
    id: string;
    label: string;
    isOptimal: boolean;
    feedback: string;
  }>;
  const matched = choices.find((c) => c.id === selectedChoiceId);
  if (!matched) throw new BadRequestError('Pilihan studi kasus tidak valid');

  const attempt = await prisma.caseStudyAttempt.create({
    data: {
      userId: req.authUser!.id,
      caseStudyId,
      selectedChoiceId,
      isOptimalChoice: Boolean(matched.isOptimal),
      reflectionNote: reflectionNote ? sanitizePlainText(reflectionNote) : null,
    },
  });

  res.status(201).json({
    success: true,
    data: {
      attempt,
      feedback: matched.feedback,
      isOptimal: matched.isOptimal,
    },
  });
});
