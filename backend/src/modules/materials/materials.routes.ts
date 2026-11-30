import { Router } from 'express';
import { prisma } from '../../config/prisma.js';
import { authenticate, requireRole } from '../../middlewares/auth.js';
import { requireCsrf } from '../../middlewares/csrf.js';
import { parseIdParam } from '../../middlewares/validate.js';
import { recordAuditLog } from '../../utils/audit.js';
import { NotFoundError } from '../../utils/errors.js';

export const materialsRouter = Router();

// Public educational summary (for public "Pengenalan Prokrastinasi" page — non-sensitive overview)
materialsRouter.get('/public', async (_req, res) => {
  const categories = await prisma.materialCategory.findMany({
    orderBy: { sortOrder: 'asc' },
    include: {
      materials: {
        where: { isPublished: true },
        orderBy: { sortOrder: 'asc' },
        select: {
          id: true,
          slug: true,
          title: true,
          stage: true,
          summary: true,
          estimatedMinutes: true,
        },
      },
    },
  });
  res.json({ success: true, data: categories });
});

// Authenticated student/counselor materials list with student completion progress
materialsRouter.get('/', authenticate, async (req, res) => {
  const stage = typeof req.query.stage === 'string' ? req.query.stage : undefined;
  const categoryId = req.query.categoryId ? Number(req.query.categoryId) : undefined;
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : undefined;

  const materials = await prisma.material.findMany({
    where: {
      isPublished: true,
      ...(stage ? { stage: stage as never } : {}),
      ...(categoryId ? { categoryId } : {}),
      ...(search ? { title: { contains: search } } : {}),
    },
    include: {
      category: { select: { id: true, name: true, slug: true } },
      progress: {
        where: { userId: req.authUser!.id },
        select: { isCompleted: true, completedAt: true },
      },
    },
    orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
  });

  const categories = await prisma.materialCategory.findMany({ orderBy: { sortOrder: 'asc' } });

  res.json({
    success: true,
    data: {
      categories,
      items: materials.map((m) => ({
        id: m.id,
        slug: m.slug,
        title: m.title,
        stage: m.stage,
        summary: m.summary,
        content: m.content,
        estimatedMinutes: m.estimatedMinutes,
        category: m.category,
        isCompleted: m.progress[0]?.isCompleted ?? false,
        completedAt: m.progress[0]?.completedAt ?? null,
      })),
    },
  });
});

materialsRouter.post('/:id/complete', authenticate, requireRole('student'), requireCsrf, async (req, res) => {
  const materialId = parseIdParam(req.params.id);
  const material = await prisma.material.findFirst({ where: { id: materialId, isPublished: true } });
  if (!material) throw new NotFoundError('Materi tidak ditemukan');

  const progress = await prisma.materialProgress.upsert({
    where: { userId_materialId: { userId: req.authUser!.id, materialId } },
    update: { isCompleted: true, completedAt: new Date() },
    create: {
      userId: req.authUser!.id,
      materialId,
      isCompleted: true,
      completedAt: new Date(),
    },
  });

  await recordAuditLog(prisma, {
    actorId: req.authUser!.id,
    action: 'MATERIAL_COMPLETED',
    entityType: 'material',
    entityId: materialId,
    req,
  });

  res.json({ success: true, data: progress });
});
