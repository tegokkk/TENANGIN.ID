import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LoadingState } from './components/ui/States';
import { AuthProvider, useAuth, type UserRole } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';

// Public Pages
import { HomePage } from './pages/public/HomePage';
import { AboutMulaiPage } from './pages/public/AboutMulaiPage';
import { GuidePage } from './pages/public/GuidePage';
import { ProcrastinationIntroPage } from './pages/public/ProcrastinationIntroPage';
import { LoginPage } from './pages/public/LoginPage';
import { RegisterPage } from './pages/public/RegisterPage';
import { RegistrationStatusPage } from './pages/public/RegistrationStatusPage';

// Shared Content
import { NotificationsContent } from './pages/shared/NotificationsContent';
import { ProfileSettingsContent } from './pages/shared/ProfileSettingsContent';

// Student Pages (Panel Siswa)
import { StudentLayout } from './pages/student/StudentLayout';
import { StudentDashboardPage } from './pages/student/StudentDashboardPage';
import { SelfCheckPage } from './pages/student/SelfCheckPage';
import { MaterialsPage } from './pages/student/MaterialsPage';
import { StrategiesPage } from './pages/student/StrategiesPage';
import { TwoMinuteRulePage } from './pages/student/TwoMinuteRulePage';
import { PomodoroPage } from './pages/student/PomodoroPage';
import { TimeBlockingPage } from './pages/student/TimeBlockingPage';
import { CaseStudiesPage } from './pages/student/CaseStudiesPage';
import { QuizzesPage } from './pages/student/QuizzesPage';
import { ReflectionsPage } from './pages/student/ReflectionsPage';
import { ActionPlanPage } from './pages/student/ActionPlanPage';
import { SelfRewardPage } from './pages/student/SelfRewardPage';
import { StudentHistoryPage } from './pages/student/StudentHistoryPage';
import { CalmExercisesPage } from './pages/student/CalmExercisesPage';
import { TriggerJournalPage } from './pages/student/TriggerJournalPage';

// Superadmin Pages (Panel Superadmin)
import { AdminLayout } from './pages/admin/AdminLayout';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminRegistrationsPage } from './pages/admin/AdminRegistrationsPage';
import { AdminRegistrationDetailPage } from './pages/admin/AdminRegistrationDetailPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AdminStudentsPage } from './pages/admin/AdminStudentsPage';
import { AdminCounselorsPage } from './pages/admin/AdminCounselorsPage';
import { AdminMaterialsPage } from './pages/admin/AdminMaterialsPage';
import { AdminQuizzesPage } from './pages/admin/AdminQuizzesPage';
import { AdminAuditLogsPage } from './pages/admin/AdminAuditLogsPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';

// Guru BK Pages (Panel BK)
import { CounselorLayout } from './pages/counselor/CounselorLayout';
import { CounselorDashboardPage } from './pages/counselor/CounselorDashboardPage';
import { CounselorStudentsPage } from './pages/counselor/CounselorStudentsPage';
import { CounselorStudentDetailPage } from './pages/counselor/CounselorStudentDetailPage';
import { CounselorNotesPage } from './pages/counselor/CounselorNotesPage';

function RequireRole({ role, children }: { role: UserRole; children: React.ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="mx-auto max-w-md p-10">
        <LoadingState label="Memverifikasi sesi Anda..." />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== role) {
    const home =
      user.role === 'admin' ? '/superadmin' : user.role === 'counselor' ? '/bk' : '/siswa';
    return <Navigate to={home} replace />;
  }

  return <>{children}</>;
}

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Website */}
            <Route path="/" element={<HomePage />} />
            <Route path="/tentang-mulai" element={<AboutMulaiPage />} />
            <Route path="/panduan-penggunaan" element={<GuidePage />} />
            <Route path="/pengenalan-prokrastinasi" element={<ProcrastinationIntroPage />} />

            {/* Portal Login Terpisah Per Role */}
            <Route path="/login" element={<LoginPage mode="student" />} />
            <Route path="/login/siswa" element={<LoginPage mode="student" />} />
            <Route path="/login/bk" element={<LoginPage mode="counselor" />} />
            <Route path="/superadmin/login" element={<LoginPage mode="superadmin" />} />

            <Route path="/register" element={<RegisterPage />} />
            <Route path="/status-pendaftaran" element={<RegistrationStatusPage />} />

            {/* ==================== PANEL SISWA (/siswa/* & alias /student/*) ==================== */}
            <Route path="/siswa" element={<RequireRole role="student"><StudentDashboardPage /></RequireRole>} />
            <Route path="/siswa/dashboard" element={<Navigate to="/siswa" replace />} />
            <Route path="/siswa/tenang" element={<RequireRole role="student"><CalmExercisesPage /></RequireRole>} />
            <Route path="/siswa/catat" element={<RequireRole role="student"><TriggerJournalPage /></RequireRole>} />
            <Route path="/siswa/refleksi" element={<RequireRole role="student"><ReflectionsPage /></RequireRole>} />
            <Route path="/siswa/self-check" element={<RequireRole role="student"><SelfCheckPage /></RequireRole>} />
            <Route path="/siswa/materials" element={<RequireRole role="student"><MaterialsPage /></RequireRole>} />
            <Route path="/siswa/strategies" element={<RequireRole role="student"><StrategiesPage /></RequireRole>} />
            <Route path="/siswa/two-minute" element={<RequireRole role="student"><TwoMinuteRulePage /></RequireRole>} />
            <Route path="/siswa/pomodoro" element={<RequireRole role="student"><PomodoroPage /></RequireRole>} />
            <Route path="/siswa/time-blocking" element={<RequireRole role="student"><TimeBlockingPage /></RequireRole>} />
            <Route path="/siswa/case-studies" element={<RequireRole role="student"><CaseStudiesPage /></RequireRole>} />
            <Route path="/siswa/quizzes" element={<RequireRole role="student"><QuizzesPage /></RequireRole>} />
            <Route path="/siswa/reflections" element={<RequireRole role="student"><ReflectionsPage /></RequireRole>} />
            <Route path="/siswa/action-plan" element={<RequireRole role="student"><ActionPlanPage /></RequireRole>} />
            <Route path="/siswa/self-reward" element={<RequireRole role="student"><SelfRewardPage /></RequireRole>} />
            <Route path="/siswa/history" element={<RequireRole role="student"><StudentHistoryPage /></RequireRole>} />
            <Route
              path="/siswa/notifications"
              element={
                <RequireRole role="student">
                  <StudentLayout title="Notifikasi" subtitle="Pemberitahuan akun dan pendampingan BK">
                    <NotificationsContent />
                  </StudentLayout>
                </RequireRole>
              }
            />
            <Route
              path="/siswa/profile"
              element={
                <RequireRole role="student">
                  <StudentLayout title="Profil & Pengaturan Akun" subtitle="Kelola data diri, privasi Self-Check, dan kata sandi">
                    <ProfileSettingsContent />
                  </StudentLayout>
                </RequireRole>
              }
            />

            {/* Alias lama /student/* tetap kompatibel */}
            <Route path="/student" element={<RequireRole role="student"><StudentDashboardPage /></RequireRole>} />
            <Route path="/student/dashboard" element={<Navigate to="/siswa" replace />} />
            <Route path="/student/self-check" element={<RequireRole role="student"><SelfCheckPage /></RequireRole>} />
            <Route path="/student/materials" element={<RequireRole role="student"><MaterialsPage /></RequireRole>} />
            <Route path="/student/strategies" element={<RequireRole role="student"><StrategiesPage /></RequireRole>} />
            <Route path="/student/two-minute" element={<RequireRole role="student"><TwoMinuteRulePage /></RequireRole>} />
            <Route path="/student/pomodoro" element={<RequireRole role="student"><PomodoroPage /></RequireRole>} />
            <Route path="/student/time-blocking" element={<RequireRole role="student"><TimeBlockingPage /></RequireRole>} />
            <Route path="/student/case-studies" element={<RequireRole role="student"><CaseStudiesPage /></RequireRole>} />
            <Route path="/student/quizzes" element={<RequireRole role="student"><QuizzesPage /></RequireRole>} />
            <Route path="/student/reflections" element={<RequireRole role="student"><ReflectionsPage /></RequireRole>} />
            <Route path="/student/action-plan" element={<RequireRole role="student"><ActionPlanPage /></RequireRole>} />
            <Route path="/student/self-reward" element={<RequireRole role="student"><SelfRewardPage /></RequireRole>} />
            <Route path="/student/history" element={<RequireRole role="student"><StudentHistoryPage /></RequireRole>} />
            <Route
              path="/student/notifications"
              element={
                <RequireRole role="student">
                  <StudentLayout title="Notifikasi" subtitle="Pemberitahuan akun dan pendampingan BK">
                    <NotificationsContent />
                  </StudentLayout>
                </RequireRole>
              }
            />
            <Route
              path="/student/profile"
              element={
                <RequireRole role="student">
                  <StudentLayout title="Profil & Pengaturan Akun" subtitle="Kelola data diri, privasi Self-Check, dan kata sandi">
                    <ProfileSettingsContent />
                  </StudentLayout>
                </RequireRole>
              }
            />

            {/* ==================== PANEL SUPERADMIN (/superadmin/* & alias /admin/*) ==================== */}
            <Route path="/superadmin" element={<RequireRole role="admin"><AdminDashboardPage /></RequireRole>} />
            <Route
              path="/superadmin/persetujuan-siswa"
              element={
                <RequireRole role="admin">
                  <AdminRegistrationsPage roleFilter="student" />
                </RequireRole>
              }
            />
            <Route
              path="/superadmin/persetujuan-siswa/:id"
              element={
                <RequireRole role="admin">
                  <AdminRegistrationDetailPage />
                </RequireRole>
              }
            />
            <Route
              path="/superadmin/persetujuan-bk"
              element={
                <RequireRole role="admin">
                  <AdminRegistrationsPage roleFilter="counselor" />
                </RequireRole>
              }
            />
            <Route
              path="/superadmin/persetujuan-bk/:id"
              element={
                <RequireRole role="admin">
                  <AdminRegistrationDetailPage />
                </RequireRole>
              }
            />
            <Route path="/superadmin/registrations" element={<Navigate to="/superadmin/persetujuan-siswa" replace />} />
            <Route path="/superadmin/registrations/:id" element={<RequireRole role="admin"><AdminRegistrationDetailPage /></RequireRole>} />
            <Route path="/superadmin/users" element={<RequireRole role="admin"><AdminUsersPage /></RequireRole>} />
            <Route path="/superadmin/students" element={<RequireRole role="admin"><AdminStudentsPage /></RequireRole>} />
            <Route path="/superadmin/counselors" element={<RequireRole role="admin"><AdminCounselorsPage /></RequireRole>} />
            <Route path="/superadmin/materials" element={<RequireRole role="admin"><AdminMaterialsPage /></RequireRole>} />
            <Route path="/superadmin/quizzes" element={<RequireRole role="admin"><AdminQuizzesPage /></RequireRole>} />
            <Route path="/superadmin/audit-logs" element={<RequireRole role="admin"><AdminAuditLogsPage /></RequireRole>} />
            <Route path="/superadmin/settings" element={<RequireRole role="admin"><AdminSettingsPage /></RequireRole>} />
            <Route
              path="/superadmin/notifications"
              element={
                <RequireRole role="admin">
                  <AdminLayout title="Notifikasi Superadmin" subtitle="Pemberitahuan pendaftaran Siswa, Guru BK, dan sistem">
                    <NotificationsContent />
                  </AdminLayout>
                </RequireRole>
              }
            />
            <Route
              path="/superadmin/profile"
              element={
                <RequireRole role="admin">
                  <AdminLayout title="Profil Superadmin" subtitle="Kelola profil dan kata sandi akun Superadmin">
                    <ProfileSettingsContent />
                  </AdminLayout>
                </RequireRole>
              }
            />

            {/* Alias lama /admin/* */}
            <Route path="/admin" element={<Navigate to="/superadmin" replace />} />
            <Route path="/admin/registrations" element={<Navigate to="/superadmin/persetujuan-siswa" replace />} />
            <Route path="/admin/registrations/:id" element={<RequireRole role="admin"><AdminRegistrationDetailPage /></RequireRole>} />
            <Route path="/admin/users" element={<RequireRole role="admin"><AdminUsersPage /></RequireRole>} />
            <Route path="/admin/students" element={<RequireRole role="admin"><AdminStudentsPage /></RequireRole>} />
            <Route path="/admin/counselors" element={<RequireRole role="admin"><AdminCounselorsPage /></RequireRole>} />
            <Route path="/admin/materials" element={<RequireRole role="admin"><AdminMaterialsPage /></RequireRole>} />
            <Route path="/admin/quizzes" element={<RequireRole role="admin"><AdminQuizzesPage /></RequireRole>} />
            <Route path="/admin/audit-logs" element={<RequireRole role="admin"><AdminAuditLogsPage /></RequireRole>} />
            <Route path="/admin/settings" element={<RequireRole role="admin"><AdminSettingsPage /></RequireRole>} />
            <Route
              path="/admin/notifications"
              element={
                <RequireRole role="admin">
                  <AdminLayout title="Notifikasi Superadmin" subtitle="Pemberitahuan pendaftaran baru dan sistem">
                    <NotificationsContent />
                  </AdminLayout>
                </RequireRole>
              }
            />
            <Route
              path="/admin/profile"
              element={
                <RequireRole role="admin">
                  <AdminLayout title="Profil Superadmin" subtitle="Kelola profil dan kata sandi akun Superadmin">
                    <ProfileSettingsContent />
                  </AdminLayout>
                </RequireRole>
              }
            />

            {/* ==================== PANEL GURU BK (/bk/* & alias /counselor/*) ==================== */}
            <Route path="/bk" element={<RequireRole role="counselor"><CounselorDashboardPage /></RequireRole>} />
            <Route path="/bk/students" element={<RequireRole role="counselor"><CounselorStudentsPage /></RequireRole>} />
            <Route path="/bk/students/:studentProfileId" element={<RequireRole role="counselor"><CounselorStudentDetailPage /></RequireRole>} />
            <Route path="/bk/notes" element={<RequireRole role="counselor"><CounselorNotesPage /></RequireRole>} />
            <Route
              path="/bk/notifications"
              element={
                <RequireRole role="counselor">
                  <CounselorLayout title="Notifikasi Guru BK" subtitle="Pemberitahuan sistem dan siswa binaan">
                    <NotificationsContent />
                  </CounselorLayout>
                </RequireRole>
              }
            />
            <Route
              path="/bk/profile"
              element={
                <RequireRole role="counselor">
                  <CounselorLayout title="Profil Guru BK" subtitle="Kelola informasi pendamping dan kata sandi">
                    <ProfileSettingsContent />
                  </CounselorLayout>
                </RequireRole>
              }
            />

            {/* Alias lama /counselor/* */}
            <Route path="/counselor" element={<Navigate to="/bk" replace />} />
            <Route path="/counselor/students" element={<RequireRole role="counselor"><CounselorStudentsPage /></RequireRole>} />
            <Route path="/counselor/students/:studentProfileId" element={<RequireRole role="counselor"><CounselorStudentDetailPage /></RequireRole>} />
            <Route path="/counselor/notes" element={<RequireRole role="counselor"><CounselorNotesPage /></RequireRole>} />
            <Route
              path="/counselor/notifications"
              element={
                <RequireRole role="counselor">
                  <CounselorLayout title="Notifikasi Guru BK" subtitle="Pemberitahuan sistem dan binaan">
                    <NotificationsContent />
                  </CounselorLayout>
                </RequireRole>
              }
            />
            <Route
              path="/counselor/profile"
              element={
                <RequireRole role="counselor">
                  <CounselorLayout title="Profil Guru BK" subtitle="Kelola informasi pendamping dan kata sandi">
                    <ProfileSettingsContent />
                  </CounselorLayout>
                </RequireRole>
              }
            />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
