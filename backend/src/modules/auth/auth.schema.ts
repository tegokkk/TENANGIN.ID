import { z } from 'zod';

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(3, 'Nama lengkap minimal 3 karakter').max(150),
    email: z.string().trim().toLowerCase().email('Format email tidak valid').max(191).optional().or(z.literal('')),
    password: z
      .string()
      .min(8, 'Kata sandi minimal 8 karakter')
      .max(100)
      .regex(/[A-Za-z]/, 'Kata sandi harus mengandung huruf')
      .regex(/[0-9]/, 'Kata sandi harus mengandung angka'),
    phone: z.string().trim().max(30).optional().or(z.literal('')),
    requestedRole: z.enum(['student', 'counselor'], {
      errorMap: () => ({ message: 'Peran pendaftaran hanya Siswa atau Guru BK' }),
    }),
    schoolName: z.string().trim().min(3, 'Nama sekolah wajib diisi').max(150),
    gradeLevel: z.coerce.number().int().min(7).max(12).optional(),
    className: z.string().trim().max(40).optional().or(z.literal('')),
    nisnOrNip: z.string().trim().max(40).optional().or(z.literal('')),
    guardianName: z.string().trim().max(150).optional().or(z.literal('')),
    parentalConsentAccepted: z.boolean().default(false),
    privacyPolicyAccepted: z.boolean().refine((v) => v === true, {
      message: 'Anda harus menyetujui kebijakan privasi dan ketentuan penggunaan TENANGIN.ID',
    }),
    applicantNote: z.string().trim().max(500).optional().or(z.literal('')),
  })
  .superRefine((data, ctx) => {
    if (data.requestedRole === 'student') {
      const nisn = data.nisnOrNip?.trim() ?? '';
      if (!/^\d{5,20}$/.test(nisn)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['nisnOrNip'],
          message: 'NISN wajib diisi (5–20 digit angka) karena digunakan untuk masuk akun siswa',
        });
      }
      if (!data.gradeLevel || data.gradeLevel < 7 || data.gradeLevel > 12) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['gradeLevel'],
          message: 'Siswa wajib memilih tingkat kelas (X, XI, atau XII)',
        });
      }
      if (!data.className || data.className.trim().length < 1) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['className'],
          message: 'Nama kelas wajib diisi (contoh: VIII-A)',
        });
      }
      if (!data.parentalConsentAccepted) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['parentalConsentAccepted'],
          message: 'Persetujuan orang tua/wali dan kebijakan sekolah wajib dikonfirmasi untuk siswa',
        });
      }
    } else if (!data.email || data.email.trim().length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['email'],
        message: 'Email wajib diisi untuk pendaftaran Guru BK',
      });
    }
  });

export const loginSchema = z
  .object({
    email: z.string().trim().toLowerCase().email('Format email tidak valid').optional(),
    nisn: z.string().trim().min(5, 'NISN minimal 5 digit').max(30).optional(),
    password: z.string().min(1, 'Kata sandi wajib diisi'),
    expectedRole: z.enum(['student', 'counselor', 'admin']).optional(),
  })
  .refine((data) => Boolean(data.email || data.nisn), {
    message: 'Email atau NISN wajib diisi',
    path: ['email'],
  });

export const studentLoginSchema = z.object({
  nisn: z
    .string()
    .trim()
    .regex(/^\d{5,20}$/, 'NISN harus berupa 5–20 digit angka'),
  password: z.string().min(1, 'Kata sandi wajib diisi'),
});

export const emailLoginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Format email tidak valid'),
  password: z.string().min(1, 'Kata sandi wajib diisi'),
});

export const statusCheckSchema = z.object({
  email: z.string().trim().min(3, 'Email atau NISN wajib diisi').max(191),
  trackingCode: z.string().trim().min(5, 'Kode pendaftaran wajib diisi').max(40),
});

export const reapplySchema = z.object({
  email: z.string().trim().toLowerCase().email('Format email tidak valid'),
  password: z.string().min(1, 'Kata sandi wajib diisi untuk verifikasi identitas'),
  schoolName: z.string().trim().min(3).max(150).optional(),
  gradeLevel: z.coerce.number().int().min(7).max(9).optional(),
  className: z.string().trim().min(1).max(40).optional(),
  guardianName: z.string().trim().max(150).optional(),
  applicantNote: z.string().trim().max(500).optional(),
});

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(3).max(150).optional(),
  phone: z.string().trim().max(30).optional().nullable(),
  bio: z.string().trim().max(500).optional().nullable(),
  allowCounselorSelfCheckView: z.boolean().optional(),
  specialization: z.string().trim().max(150).optional().nullable(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Kata sandi saat ini wajib diisi'),
  newPassword: z
    .string()
    .min(8, 'Kata sandi baru minimal 8 karakter')
    .max(100)
    .regex(/[A-Za-z]/, 'Kata sandi baru harus mengandung huruf')
    .regex(/[0-9]/, 'Kata sandi baru harus mengandung angka'),
});

export const changeEmailSchema = z.object({
  newEmail: z.string().trim().toLowerCase().email('Format email tidak valid').max(191),
  currentPassword: z.string().min(1, 'Kata sandi saat ini wajib diisi untuk verifikasi'),
});
