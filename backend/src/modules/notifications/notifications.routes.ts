import { Router } from 'express';
import { prisma } from '../../config/prisma.js';
import { authenticate } from '../../middlewares/auth.js';
import { requireCsrf } from '../../middlewares/csrf.js';
import { parseIdParam } from '../../middlewares/validate.js';
import { NotFoundError } from '../../utils/errors.js';

export const notificationsRouter = Router();

notificationsRouter.use(authenticate);

notificationsRouter.get('/', async (req, res) => {
  const items = await prisma.notification.findMany({
    where: { userId: req.authUser!.id },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  const unreadCount = items.filter((n) => !n.isRead).length;
  res.json({ success: true, data: { items, unreadCount } });
});

notificationsRouter.patch('/:id/read', requireCsrf, async (req, res) => {
  const id = parseIdParam(req.params.id);
  const existing = await prisma.notification.findFirst({
    where: { id, userId: req.authUser!.id },
  });
  if (!existing) throw new NotFoundError('Notifikasi tidak ditemukan');

  const updated = await prisma.notification.update({
    where: { id },
    data: { isRead: true },
  });
  res.json({ success: true, data: updated });
});

notificationsRouter.post('/read-all', requireCsrf, async (req, res) => {
  await prisma.notification.updateMany({
    where: { userId: req.authUser!.id, isRead: false },
    data: { isRead: true },
  });
  res.json({ success: true, data: { message: 'Semua notifikasi ditandai telah dibaca.' } });
});
