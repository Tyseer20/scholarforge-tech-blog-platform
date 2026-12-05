'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { AuthorProfile } from '@/lib/types';

interface AuthCtx {
  user: AuthorProfile | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  register: (payload: Record<string, unknown>) => Promise<{ ok: boolean; error?: string }>;
  demoSwitch: (handle: string) => Promise<void>;
  logout: () => void;
  apiFetch: (path: string, init?: RequestInit) => Promise<Response>;
}

const AuthContext = createContext<AuthCtx | null>(null);
const TOKEN_KEY = 'scholarforge_token';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthorProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const apiFetch = useCallback(
    async (path: string, init?: RequestInit) => {
      const headers = new Headers(init?.headers || {});
      const active = token || (typeof window !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null);
      if (active && !headers.has('Authorization')) headers.set('Authorization', `Bearer ${active}`);
      if (init?.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
      const clean = path.startsWith('/api') ? path : `/api${path.startsWith('/') ? path : `/${path}`}`;
      return fetch(clean, { ...init, headers });
    },
    [token]
  );

  useEffect(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null;
    if (!saved) {
      setLoading(false);
      return;
    }
    fetch('/api/auth/me', { headers: { Authorization: `Bearer ${saved}` } })
      .then(async (res) => {
        if (res.ok) {
          const d = await res.json();
          setToken(saved);
          setUser(d.user);
        } else {
          localStorage.removeItem(TOKEN_KEY);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const login = async (email: string, password: string) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const d = await res.json();
    if (!res.ok) return { ok: false, error: d.error || 'Login failed' };
    localStorage.setItem(TOKEN_KEY, d.token);
    setToken(d.token);
    setUser(d.user);
    return { ok: true };
  };

  const register = async (payload: Record<string, unknown>) => {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const d = await res.json();
    if (!res.ok) return { ok: false, error: d.error || 'Registration failed' };
    localStorage.setItem(TOKEN_KEY, d.token);
    setToken(d.token);
    setUser(d.user);
    return { ok: true };
  };

  const demoSwitch = async (handle: string) => {
    const res = await fetch('/api/auth/demo-switch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ handle }),
    });
    if (res.ok) {
      const d = await res.json();
      localStorage.setItem(TOKEN_KEY, d.token);
      setToken(d.token);
      setUser(d.user);
    }
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, demoSwitch, logout, apiFetch }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be inside AuthProvider');
  return ctx;
}
