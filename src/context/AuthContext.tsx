import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

const ADMIN_TOKEN_STORAGE_KEY = 'oficio_termico_admin_token';

export interface AdminSessionUser {
  username: string;
  isAdmin: boolean;
  isDefaultPassword: boolean;
}

interface AuthContextValue {
  user: AdminSessionUser | null;
  loading: boolean;
  authError: string | null;
  loginWithPassword: (username: string, password: string) => Promise<boolean>;
  applySessionToken: (token: string, sessionUser: AdminSessionUser) => void;
  logout: () => void;
  getToken: () => string | null;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AdminSessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const validateStoredSession = useCallback(async () => {
    const token =
      typeof window !== 'undefined' ? window.localStorage.getItem(ADMIN_TOKEN_STORAGE_KEY) : null;
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const response = await fetch('/api/admin/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!response.ok) {
        window.localStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
        setUser(null);
      } else {
        const data = await response.json();
        setUser(data.user ?? null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    validateStoredSession();
  }, [validateStoredSession]);

  const loginWithPassword = async (username: string, password: string): Promise<boolean> => {
    setAuthError(null);
    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await response.json();
      if (!response.ok || !data.token) {
        setAuthError(data.error || 'Login ou senha inválidos.');
        return false;
      }

      window.localStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, data.token);
      setUser(data.user);
      return true;
    } catch {
      setAuthError('Não foi possível conectar ao servidor de autenticação.');
      return false;
    }
  };

  const applySessionToken = (token: string, sessionUser: AdminSessionUser) => {
    window.localStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, token);
    setUser(sessionUser);
    setAuthError(null);
  };

  const logout = () => {
    setAuthError(null);
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
    }
    setUser(null);
  };

  const getToken = (): string | null => {
    if (typeof window === 'undefined') return null;
    return window.localStorage.getItem(ADMIN_TOKEN_STORAGE_KEY);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        authError,
        loginWithPassword,
        applySessionToken,
        logout,
        getToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
