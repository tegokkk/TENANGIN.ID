import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, setClientCsrfToken } from '../api/client';

export type UserRole = 'admin' | 'student' | 'counselor';
export type AccountStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export interface AuthUserProfile {
  id: number;
  email: string;
  nisn?: string | null;
  nip?: string | null;
  fullName: string;
  phone?: string | null;
  role: UserRole;
  roleDisplayName: string;
  status: AccountStatus;
  unreadNotifications: number;
  csrfToken?: string;
  studentProfile?: {
    id: number;
    nisn?: string | null;
    schoolName: string;
    gradeLevel: number;
    className: string;
    guardianName?: string | null;
    allowCounselorSelfCheckView: boolean;
    bio?: string | null;
  } | null;
  counselorProfile?: {
    id: number;
    nip?: string | null;
    schoolName: string;
    specialization?: string | null;
    bio?: string | null;
  } | null;
}

interface AuthContextValue {
  user: AuthUserProfile | null;
  loading: boolean;
  refreshUser: () => Promise<void>;
  login: (email: string, password: string) => Promise<AuthUserProfile>;
  loginStudent: (nisn: string, password: string) => Promise<AuthUserProfile>;
  loginCounselor: (email: string, password: string) => Promise<AuthUserProfile>;
  loginSuperadmin: (email: string, password: string) => Promise<AuthUserProfile>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const me = await api.get<AuthUserProfile>('/auth/me');
      if (me.csrfToken) setClientCsrfToken(me.csrfToken);
      setUser(me);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const completeLogin = useCallback(async (csrfToken?: string) => {
    if (csrfToken) setClientCsrfToken(csrfToken);
    const me = await api.get<AuthUserProfile>('/auth/me');
    if (me.csrfToken) setClientCsrfToken(me.csrfToken);
    setUser(me);
    return me;
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await api.post<{ user: AuthUserProfile; csrfToken: string }>('/auth/login', {
        email,
        password,
      });
      return completeLogin(res.csrfToken);
    },
    [completeLogin]
  );

  const loginStudent = useCallback(
    async (nisn: string, password: string) => {
      const res = await api.post<{ user: AuthUserProfile; csrfToken: string }>('/auth/login/siswa', {
        nisn,
        password,
      });
      return completeLogin(res.csrfToken);
    },
    [completeLogin]
  );

  const loginCounselor = useCallback(
    async (email: string, password: string) => {
      const res = await api.post<{ user: AuthUserProfile; csrfToken: string }>('/auth/login/bk', {
        email,
        password,
      });
      return completeLogin(res.csrfToken);
    },
    [completeLogin]
  );

  const loginSuperadmin = useCallback(
    async (email: string, password: string) => {
      const res = await api.post<{ user: AuthUserProfile; csrfToken: string }>('/auth/login/superadmin', {
        email,
        password,
      });
      return completeLogin(res.csrfToken);
    },
    [completeLogin]
  );

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } finally {
      setClientCsrfToken(null);
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, loading, refreshUser, login, loginStudent, loginCounselor, loginSuperadmin, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus digunakan di dalam AuthProvider');
  return ctx;
}
