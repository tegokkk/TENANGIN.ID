import type { Request } from 'express';
import { prisma } from '../../config/prisma.js';
import { env } from '../../config/env.js';
import {
  generateRandomToken,
  generateTrackingCode,
  hashPassword,
  hashToken,
  verifyPassword,
} from '../../utils/crypto.js';
import { recordAuditLog } from '../../utils/audit.js';
import { sanitizePlainText } from '../../utils/sanitize.js';
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from '../../utils/errors.js';
import type { z } from 'zod';
import type {
  changeEmailSchema,
  changePasswordSchema,
  loginSchema,
  reapplySchema,
  registerSchema,
  statusCheckSchema,
  updateProfileSchema,
} from './auth.schema.js';

export async function registerUser(input: z.infer<typeof registerSchema>, req: Request) {
  const cleanNisnOrNip = input.nisnOrNip?.trim() || null;
  const resolvedEmail =
    input.email && input.email.trim().length > 0
      ? input.email.trim().toLowerCase()
      : `${cleanNisnOrNip}@siswa.tenangin.id`;

  const existingEmail = await prisma.user.findUnique({ where: { email: resolvedEmail } });
  if (existingEmail) {
    throw new ConflictError('Email atau NISN tersebut sudah terdaftar. Silakan periksa status pendaftaran Anda.');
  }

  if (cleanNisnOrNip) {
    if (input.requestedRole === 'student') {
      const dupStudent = await prisma.studentProfile.findUnique({ where: { nisn: cleanNisnOrNip } });
      if (dupStudent) {
        throw new ConflictError('NISN tersebut sudah terdaftar pada akun lain.');
      }
    } else {
      const dupCounselor = await prisma.counselorProfile.findUnique({ where: { nip: cleanNisnOrNip } });
      if (dupCounselor) {
        throw new ConflictError('NIP tersebut sudah terdaftar pada akun lain.');
      }
    }
  }

  const role = await prisma.role.findUnique({ where: { name: input.requestedRole } });
  if (!role) {
    throw new BadRequestError('Konfigurasi peran sistem belum tersedia.');
  }

  const passwordHash = await hashPassword(input.password);
  const trackingCode = generateTrackingCode();
  const consentNow = new Date();

  const result = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email: resolvedEmail,
        passwordHash,
        fullName: sanitizePlainText(input.fullName),
        phone: input.phone ? sanitizePlainText(input.phone) : null,
        roleId: role.id,
        status: 'pending',
      },
    });

    if (input.requestedRole === 'student') {
      await tx.studentProfile.create({
        data: {
          userId: user.id,
          nisn: cleanNisnOrNip,
          schoolName: sanitizePlainText(input.schoolName),
          gradeLevel: input.gradeLevel ?? 7,
          className: sanitizePlainText(input.className || '-'),
          guardianName: input.guardianName ? sanitizePlainText(input.guardianName) : null,
          parentalConsentAccepted: input.parentalConsentAccepted,
          consentRecordedAt: consentNow,
        },
      });
    } else {
      await tx.counselorProfile.create({
        data: {
          userId: user.id,
          nip: cleanNisnOrNip,
          schoolName: sanitizePlainText(input.schoolName),
        },
      });
    }

    const registration = await tx.registrationRequest.create({
      data: {
        userId: user.id,
        trackingCode,
        requestedRole: input.requestedRole,
        status: 'pending',
        schoolName: sanitizePlainText(input.schoolName),
        gradeLevel: input.requestedRole === 'student' ? (input.gradeLevel ?? 7) : null,
        className: input.requestedRole === 'student' && input.className ? sanitizePlainText(input.className) : null,
        nisnOrNip: cleanNisnOrNip,
        guardianName: input.guardianName ? sanitizePlainText(input.guardianName) : null,
        parentalConsentAccepted: input.parentalConsentAccepted,
        privacyPolicyAccepted: input.privacyPolicyAccepted,
        consentRecordedAt: consentNow,
        applicantNote: input.applicantNote ? sanitizePlainText(input.applicantNote) : null,
      },
    });

    const admins = await tx.user.findMany({
      where: { role: { name: 'admin' }, status: 'approved' },
      select: { id: true },
    });

    if (admins.length > 0) {
      const targetMenu =
        input.requestedRole === 'student'
          ? `/superadmin/persetujuan-siswa/${registration.id}`
          : `/superadmin/persetujuan-bk/${registration.id}`;
      await tx.notification.createMany({
        data: admins.map((a) => ({
          userId: a.id,
          type: 'registration_new',
          title:
            input.requestedRole === 'student'
              ? 'Pendaftaran Siswa Baru'
              : 'Pendaftaran Guru BK Baru',
          message: `${user.fullName} (${role.displayName}) mengajukan pendaftaran TENANGIN.ID dan menunggu persetujuan.`,
          linkPath: targetMenu,
        })),
      });
    }

    await recordAuditLog(tx, {
      actorId: user.id,
      action: 'USER_REGISTERED_PENDING',
      entityType: 'registration_request',
      entityId: registration.id,
      req,
      metadata: {
        requestedRole: input.requestedRole,
        trackingCode,
      },
    });

    return { user, registration };
  });

  return {
    trackingCode: result.registration.trackingCode,
    status: result.user.status,
    requestedRole: result.registration.requestedRole,
    message:
      'Pendaftaran berhasil dikirim dan sedang menunggu persetujuan administrator. Simpan kode pendaftaran Anda untuk memantau status.',
  };
}

export async function checkRegistrationStatus(input: z.infer<typeof statusCheckSchema>) {
  const identifier = input.email.trim();
  const reqRecord = await prisma.registrationRequest.findFirst({
    where: {
      trackingCode: input.trackingCode.toUpperCase(),
      OR: [
        { user: { email: identifier.toLowerCase() } },
        { nisnOrNip: identifier },
        { user: { studentProfile: { nisn: identifier } } },
      ],
    },
    include: {
      user: {
        select: {
          fullName: true,
          email: true,
          status: true,
        },
      },
    },
  });

  if (!reqRecord) {
    throw new NotFoundError('Data pendaftaran tidak ditemukan. Pastikan Email/NISN dan kode pendaftaran sesuai.');
  }

  return {
    trackingCode: reqRecord.trackingCode,
    fullName: reqRecord.user.fullName,
    email: reqRecord.user.email,
    requestedRole: reqRecord.requestedRole,
    accountStatus: reqRecord.user.status,
    decisionStatus: reqRecord.status,
    rejectionReason: reqRecord.rejectionReason,
    resubmissionCount: reqRecord.resubmissionCount,
    canReapply: reqRecord.user.status === 'rejected',
    createdAt: reqRecord.createdAt,
    reviewedAt: reqRecord.reviewedAt,
  };
}

export async function reapplyRegistration(input: z.infer<typeof reapplySchema>, req: Request) {
  const allowReapplySetting = await prisma.systemSetting.findUnique({
    where: { key: 'allow_reapplication' },
  });
  if (allowReapplySetting && allowReapplySetting.value === 'false') {
    throw new ForbiddenError('Pendaftaran ulang saat ini dinonaktifkan oleh kebijakan sekolah.');
  }

  const user = await prisma.user.findUnique({
    where: { email: input.email },
    include: {
      role: true,
      submittedRegistrations: { orderBy: { createdAt: 'desc' }, take: 1 },
    },
  });

  if (!user || !(await verifyPassword(user.passwordHash, input.password))) {
    throw new UnauthorizedError('Email atau kata sandi tidak sesuai');
  }

  if (user.status !== 'rejected') {
    throw new BadRequestError('Pendaftaran ulang hanya tersedia untuk akun berstatus ditolak.');
  }

  const latestReg = user.submittedRegistrations[0];
  if (!latestReg) {
    throw new NotFoundError('Riwayat pengajuan pendaftaran tidak ditemukan.');
  }

  const updated = await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: { status: 'pending' },
    });

    if (user.role.name === 'student' && (input.schoolName || input.gradeLevel || input.className || input.guardianName)) {
      await tx.studentProfile.updateMany({
        where: { userId: user.id },
        data: {
          ...(input.schoolName ? { schoolName: sanitizePlainText(input.schoolName) } : {}),
          ...(input.gradeLevel ? { gradeLevel: input.gradeLevel } : {}),
          ...(input.className ? { className: sanitizePlainText(input.className) } : {}),
          ...(input.guardianName ? { guardianName: sanitizePlainText(input.guardianName) } : {}),
        },
      });
    }

    const reg = await tx.registrationRequest.update({
      where: { id: latestReg.id },
      data: {
        status: 'pending',
        rejectionReason: null,
        reviewedById: null,
        reviewedAt: null,
        resubmissionCount: { increment: 1 },
        ...(input.schoolName ? { schoolName: sanitizePlainText(input.schoolName) } : {}),
        ...(input.gradeLevel ? { gradeLevel: input.gradeLevel } : {}),
        ...(input.className ? { className: sanitizePlainText(input.className) } : {}),
        ...(input.guardianName ? { guardianName: sanitizePlainText(input.guardianName) } : {}),
        ...(input.applicantNote ? { applicantNote: sanitizePlainText(input.applicantNote) } : {}),
      },
    });

    const admins = await tx.user.findMany({
      where: { role: { name: 'admin' }, status: 'approved' },
      select: { id: true },
    });

    if (admins.length > 0) {
      await tx.notification.createMany({
        data: admins.map((a) => ({
          userId: a.id,
          type: 'registration_new',
          title: 'Pengajuan Ulang Pendaftaran',
          message: `${user.fullName} mengajukan peninjauan ulang pendaftaran.`,
          linkPath: `/admin/registrations/${reg.id}`,
        })),
      });
    }

    await recordAuditLog(tx, {
      actorId: user.id,
      action: 'USER_REAPPLIED',
      entityType: 'registration_request',
      entityId: reg.id,
      req,
      metadata: { resubmissionCount: reg.resubmissionCount },
    });

    return reg;
  });

  return {
    trackingCode: updated.trackingCode,
    status: 'pending',
    resubmissionCount: updated.resubmissionCount,
    message: 'Pengajuan ulang berhasil dikirim dan menunggu peninjauan administrator.',
  };
}

export async function loginUser(input: z.infer<typeof loginSchema>, req: Request) {
  let user = null;

  if (input.nisn) {
    const profile = await prisma.studentProfile.findUnique({
      where: { nisn: input.nisn.trim() },
      include: {
        user: {
          include: {
            role: true,
            studentProfile: true,
            counselorProfile: true,
            submittedRegistrations: { orderBy: { createdAt: 'desc' }, take: 1 },
          },
        },
      },
    });
    user = profile?.user ?? null;
  } else if (input.email) {
    user = await prisma.user.findUnique({
      where: { email: input.email.trim().toLowerCase() },
      include: {
        role: true,
        studentProfile: true,
        counselorProfile: true,
        submittedRegistrations: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
    });
  }

  if (!user || !(await verifyPassword(user.passwordHash, input.password))) {
    await recordAuditLog(prisma, {
      actorId: user?.id ?? null,
      action: 'LOGIN_FAILED',
      entityType: 'user',
      entityId: user?.id ?? null,
      req,
      metadata: { identifier: input.nisn ?? input.email },
    });
    throw new UnauthorizedError(
      input.nisn ? 'NISN atau kata sandi salah' : 'Email atau kata sandi salah',
      'INVALID_CREDENTIALS'
    );
  }

  // Siswa hanya boleh masuk melalui login NISN (jika portal mengharuskan)
  if (input.expectedRole && user.role.name !== input.expectedRole) {
    const portalHint =
      user.role.name === 'student'
        ? 'Akun Siswa hanya dapat masuk melalui halaman Login Siswa menggunakan NISN dan kata sandi.'
        : user.role.name === 'counselor'
        ? 'Akun Guru BK hanya dapat masuk melalui halaman Login Guru BK.'
        : 'Akun Superadmin hanya dapat masuk melalui Portal Login Superadmin.';
    throw new ForbiddenError(portalHint, 'WRONG_LOGIN_PORTAL');
  }

  if (user.role.name === 'student' && !input.nisn) {
    throw new ForbiddenError(
      'Login Siswa wajib menggunakan NISN dan kata sandi melalui halaman Login Siswa.',
      'STUDENT_NISN_REQUIRED'
    );
  }

  if (user.status !== 'approved') {
    const latestReg = user.submittedRegistrations[0];
    await recordAuditLog(prisma, {
      actorId: user.id,
      action: 'LOGIN_BLOCKED_STATUS',
      entityType: 'user',
      entityId: user.id,
      req,
      metadata: { status: user.status },
    });

    if (user.status === 'pending') {
      throw new ForbiddenError(
        'Akun Anda masih menunggu persetujuan administrator. Anda belum dapat masuk ke dashboard.',
        'ACCOUNT_PENDING',
        { trackingCode: latestReg?.trackingCode }
      );
    }
    if (user.status === 'rejected') {
      throw new ForbiddenError(
        'Pendaftaran Anda ditolak oleh administrator. Silakan cek status pendaftaran untuk melihat alasan dan opsi pengajuan ulang.',
        'ACCOUNT_REJECTED',
        {
          trackingCode: latestReg?.trackingCode,
          rejectionReason: latestReg?.rejectionReason ?? null,
        }
      );
    }
    throw new ForbiddenError(
      'Akun Anda saat ini dinonaktifkan sementara (suspended). Hubungi administrator sekolah.',
      'ACCOUNT_SUSPENDED'
    );
  }

  const rawSessionToken = generateRandomToken(32);
  const tokenHash = hashToken(rawSessionToken);
  const csrfToken = generateRandomToken(24);
  const expiresAt = new Date(Date.now() + env.SESSION_TTL_HOURS * 60 * 60 * 1000);

  await prisma.$transaction(async (tx) => {
    await tx.session.create({
      data: {
        userId: user.id,
        tokenHash,
        csrfToken,
        ipAddress: req.ip ?? null,
        userAgent: req.get('user-agent')?.slice(0, 250) ?? null,
        expiresAt,
      },
    });

    await tx.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    await recordAuditLog(tx, {
      actorId: user.id,
      action: 'LOGIN_SUCCESS',
      entityType: 'user',
      entityId: user.id,
      req,
      metadata: { role: user.role.name },
    });
  });

  return {
    rawSessionToken,
    csrfToken,
    expiresAt,
    user: {
      id: user.id,
      email: user.email,
      nisn: user.studentProfile?.nisn ?? null,
      nip: user.counselorProfile?.nip ?? null,
      fullName: user.fullName,
      role: user.role.name,
      roleDisplayName: user.role.displayName,
      status: user.status,
    },
  };
}

export async function logoutUser(sessionId: string, userId: number, req: Request) {
  await prisma.$transaction(async (tx) => {
    await tx.session.deleteMany({ where: { id: sessionId } });
    await recordAuditLog(tx, {
      actorId: userId,
      action: 'LOGOUT',
      entityType: 'session',
      entityId: sessionId,
      req,
    });
  });
}

export async function getCurrentUserProfile(userId: number) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      fullName: true,
      phone: true,
      status: true,
      lastLoginAt: true,
      createdAt: true,
      role: {
        select: { name: true, displayName: true },
      },
      studentProfile: true,
      counselorProfile: true,
    },
  });

  if (!user) {
    throw new NotFoundError('Pengguna tidak ditemukan');
  }

  const unreadNotifications = await prisma.notification.count({
    where: { userId, isRead: false },
  });

  return {
    id: user.id,
    email: user.email,
    nisn: user.studentProfile?.nisn ?? null,
    nip: user.counselorProfile?.nip ?? null,
    fullName: user.fullName,
    phone: user.phone,
    status: user.status,
    role: user.role.name,
    roleDisplayName: user.role.displayName,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
    studentProfile: user.studentProfile,
    counselorProfile: user.counselorProfile,
    unreadNotifications,
  };
}

export async function updateOwnProfile(
  userId: number,
  role: string,
  input: z.infer<typeof updateProfileSchema>,
  req: Request
) {
  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: userId },
      data: {
        ...(input.fullName ? { fullName: sanitizePlainText(input.fullName) } : {}),
        ...(input.phone !== undefined ? { phone: input.phone ? sanitizePlainText(input.phone) : null } : {}),
      },
    });

    if (role === 'student') {
      await tx.studentProfile.updateMany({
        where: { userId },
        data: {
          ...(input.bio !== undefined ? { bio: input.bio ? sanitizePlainText(input.bio) : null } : {}),
          ...(input.allowCounselorSelfCheckView !== undefined
            ? { allowCounselorSelfCheckView: input.allowCounselorSelfCheckView }
            : {}),
        },
      });
    } else if (role === 'counselor') {
      await tx.counselorProfile.updateMany({
        where: { userId },
        data: {
          ...(input.bio !== undefined ? { bio: input.bio ? sanitizePlainText(input.bio) : null } : {}),
          ...(input.specialization !== undefined
            ? { specialization: input.specialization ? sanitizePlainText(input.specialization) : null }
            : {}),
        },
      });
    }

    await recordAuditLog(tx, {
      actorId: userId,
      action: 'PROFILE_UPDATED',
      entityType: 'user',
      entityId: userId,
      req,
    });
  });

  return getCurrentUserProfile(userId);
}

export async function changeOwnPassword(
  userId: number,
  currentSessionId: string,
  input: z.infer<typeof changePasswordSchema>,
  req: Request
) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new NotFoundError('Pengguna tidak ditemukan');

  const valid = await verifyPassword(user.passwordHash, input.currentPassword);
  if (!valid) {
    throw new BadRequestError('Kata sandi saat ini tidak cocok');
  }

  const newHash = await hashPassword(input.newPassword);
  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: userId },
      data: { passwordHash: newHash },
    });
    // Revoke other active sessions for security
    await tx.session.deleteMany({
      where: { userId, id: { not: currentSessionId } },
    });
    await recordAuditLog(tx, {
      actorId: userId,
      action: 'PASSWORD_CHANGED',
      entityType: 'user',
      entityId: userId,
      req,
    });
  });
}

export async function changeAdminEmail(
  userId: number,
  currentSessionId: string,
  input: z.infer<typeof changeEmailSchema>,
  req: Request
) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { role: true },
  });
  if (!user) throw new NotFoundError('Pengguna tidak ditemukan');
  if (user.role.name !== 'admin') {
    throw new ForbiddenError('Hanya administrator yang dapat mengubah email login akun.');
  }

  const valid = await verifyPassword(user.passwordHash, input.currentPassword);
  if (!valid) {
    throw new BadRequestError('Kata sandi saat ini tidak cocok');
  }

  if (input.newEmail === user.email) {
    throw new BadRequestError('Email baru sama dengan email saat ini');
  }

  const existing = await prisma.user.findUnique({ where: { email: input.newEmail } });
  if (existing) {
    throw new ConflictError('Email tersebut sudah digunakan oleh akun lain');
  }

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: userId },
      data: { email: input.newEmail },
    });
    await tx.session.deleteMany({
      where: { userId, id: { not: currentSessionId } },
    });
    await recordAuditLog(tx, {
      actorId: userId,
      action: 'ADMIN_EMAIL_CHANGED',
      entityType: 'user',
      entityId: userId,
      req,
      metadata: { oldEmail: user.email, newEmail: input.newEmail },
    });
  });

  return getCurrentUserProfile(userId);
}
