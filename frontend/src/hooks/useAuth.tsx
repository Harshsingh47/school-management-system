'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  apiRequest,
  clearStoredTokens,
  getStoredTokens,
  setStoredTokens,
} from '@/services/api';
import { AuthUser, SchoolSummary } from '@/types/erp';

interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
  school: SchoolSummary | null;
}

interface MeResponse {
  user: AuthUser;
  school: SchoolSummary | null;
}

interface AuthContextValue {
  user: AuthUser | null;
  school: SchoolSummary | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<LoginResponse>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
  hasPermission: (permission: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [school, setSchool] = useState<SchoolSummary | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshMe = useCallback(async () => {
    const { accessToken } = getStoredTokens();
    if (!accessToken) {
      setUser(null);
      setSchool(null);
      setLoading(false);
      return;
    }

    try {
      const data = await apiRequest<MeResponse>('/auth/me');
      setUser(data.user);
      setSchool(data.school);
    } catch {
      clearStoredTokens();
      setUser(null);
      setSchool(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshMe();
  }, [refreshMe]);

  const login = useCallback(async (email: string, password: string) => {
    const data = await apiRequest<LoginResponse>('/auth/login', {
      method: 'POST',
      auth: false,
      body: JSON.stringify({ email, password }),
    });
    setStoredTokens(data.accessToken, data.refreshToken);
    setUser(data.user);
    setSchool(data.school);
    return data;
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors on logout and clear local session
    } finally {
      clearStoredTokens();
      setUser(null);
      setSchool(null);
    }
  }, []);

  const hasPermission = useCallback(
    (permission: string) => {
      return Boolean(user?.permissions.includes(permission));
    },
    [user],
  );

  const value = useMemo(
    () => ({ user, school, loading, login, logout, refreshMe, hasPermission }),
    [user, school, loading, login, logout, refreshMe, hasPermission],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
