import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma.js';
import { authenticate, requireRole } from '../../middlewares/auth.js';
import { requireCsrf } from '../../middlewares/csrf.js';
import { validateBody } from '../../middlewares/validate.js';
import { recordAuditLog } from '../../utils/audit.js';
import { BadRequestError, NotFoundError } from '../../utils/errors.js';

interface ThresholdRule {
  key: string;
  label: string;
  minScore: number;
  maxScore: number;
  interpretation: string;
}

const submitSelfCheckSchema = z.object({
  configId: z.number().int().positive(),
  answers: z
    .array(
      z.object({
        questionId: z.number().int().positive(),
        optionId: z.number().int().positive(),
      })
    )
    .min(1, 'Jawaban wajib diisi'),
});

export const selfCheckRouter = Router();

selfCheckRouter.use(authenticate, requireRole('student'));

selfCheckRouter.get('/config', async (_req, res) => {
  const config = await prisma.selfCheckConfig.findFirst({
    where: { isActive: true },
    orderBy: { version: 'desc' },
    include: {
      questions: {
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' },
        include: {
          options: { orderBy: { sortOrder: 'asc' } },
        },
      },
    },
  });

  if (!config) {
    throw new NotFoundError('Instrumen Self-Check belum tersedia saat ini.');
  }

  res.json({ success: true, data: config });
});

selfCheckRouter.post('/submit', requireCsrf, validateBody(submitSelfCheckSchema), async (req, res) => {
  const { configId, answers } = req.body as z.infer<typeof submitSelfCheckSchema>;

  const config = await prisma.selfCheckConfig.findFirst({
    where: { id: configId, isActive: true },
    include: {
      questions: {
        where: { isActive: true },
        include: { options: true },
      },
    },
  });

  if (!config) {
    throw new NotFoundError('Konfigurasi instrumen Self-Check tidak ditemukan');
  }

  if (answers.length !== config.questions.length) {
    throw new BadRequestError('Semua pertanyaan Self-Check wajib dijawab sebelum mengirim.');
  }

  const questionMap = new Map(config.questions.map((q) => [q.id, q]));
  const seenQuestions = new Set<number>();
  let totalScore = 0;
  let maxPossibleScore = 0;

  for (const q of config.questions) {
    const maxOpt = q.options.reduce((acc, o) => Math.max(acc, o.scoreValue), 0);
    maxPossibleScore += maxOpt;
  }

  const normalizedAnswers: Array<{ questionId: number; optionId: number; scoreValue: number }> = [];

  for (const ans of answers) {
    if (seenQuestions.has(ans.questionId)) {
      throw new BadRequestError('Terdapat jawaban ganda untuk pertanyaan yang sama.');
    }
    const question = questionMap.get(ans.questionId);
    if (!question) {
      throw new BadRequestError('Pertanyaan tidak valid untuk instrumen ini.');
    }
    const option = question.options.find((o) => o.id === ans.optionId);
    if (!option) {
      throw new BadRequestError('Pilihan jawaban tidak sesuai dengan pertanyaan.');
    }
    seenQuestions.add(ans.questionId);
    totalScore += option.scoreValue;
    normalizedAnswers.push({
      questionId: question.id,
      optionId: option.id,
      scoreValue: option.scoreValue,
    });
  }

  const thresholds = (Array.isArray(config.thresholdsJson) ? config.thresholdsJson : []) as unknown as ThresholdRule[];
  const matched =
    thresholds.find((t) => totalScore >= t.minScore && totalScore <= t.maxScore) ??
    thresholds[thresholds.length - 1] ?? {
      key: 'custom',
      label: 'Hasil Self-Check Tersimpan',
      interpretation:
        'Hasil refleksi kebiasaan belajar Anda telah tersimpan. Gunakan strategi MULAI sesuai kebutuhan belajarmu.',
    };

  const created = await prisma.$transaction(async (tx) => {
    const sc = await tx.selfCheck.create({
      data: {
        userId: req.authUser!.id,
        configId: config.id,
        totalScore,
        maxPossibleScore,
        categoryKey: matched.key,
        categoryLabel: matched.label,
        interpretationText: matched.interpretation,
        answers: {
          create: normalizedAnswers,
        },
      },
      include: {
        answers: {
          include: {
            question: { select: { prompt: true, dimension: true } },
            option: { select: { label: true, scoreValue: true } },
          },
        },
      },
    });

    await recordAuditLog(tx, {
      actorId: req.authUser!.id,
      action: 'SELF_CHECK_SUBMITTED',
      entityType: 'self_check',
      entityId: sc.id,
      req,
      metadata: { categoryKey: matched.key },
    });

    return sc;
  });

  res.status(201).json({ success: true, data: created });
});

selfCheckRouter.get('/history', async (req, res) => {
  const history = await prisma.selfCheck.findMany({
    where: { userId: req.authUser!.id },
    orderBy: { createdAt: 'desc' },
    include: {
      config: { select: { title: true, version: true, isDraftDefault: true, disclaimer: true } },
    },
    take: 30,
  });

  res.json({ success: true, data: history });
});
