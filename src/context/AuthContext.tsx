import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { AbstractItem, Payment, User } from '../types';

interface AuthContextValue {
  token: string | null;
  user: User | null;
  abstracts: AbstractItem[];
  payment: Payment | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: Record<string, string>) => Promise<User>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('conf_token'));
  const [user, setUser] = useState<User | null>(null);
  const [abstracts, setAbstracts] = useState<AbstractItem[]>([]);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [loading, setLoading] = useState<boolean>(!!localStorage.getItem('conf_token'));

  const refreshProfile = useCallback(async (activeToken?: string | null) => {
    const tk = activeToken ?? token;
    if (!tk) {
      setUser(null);
      setAbstracts([]);
      setPayment(null);
      setLoading(false);
      return;
    }
    try {
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${tk}` },
      });
      if (!res.ok) {
        throw new Error('Session expired');
      }
      const data = await res.json();
      setUser(data.user);
      setAbstracts(data.abstracts || []);
      setPayment(data.payment || null);
    } catch {
      localStorage.removeItem('conf_token');
      setToken(null);
      setUser(null);
      setAbstracts([]);
      setPayment(null);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (token) {
      refreshProfile(token);
    } else {
      setLoading(false);
    }
  }, [token, refreshProfile]);

  const login = async (email: string, password: string) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Login failed');
    localStorage.setItem('conf_token', data.token);
    setToken(data.token);
    await refreshProfile(data.token);
    return data.user as User;
  };

  const register = async (payload: Record<string, string>) => {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Registration failed');
    localStorage.setItem('conf_token', data.token);
    setToken(data.token);
    await refreshProfile(data.token);
    return data.user as User;
  };

  const logout = () => {
    localStorage.removeItem('conf_token');
    setToken(null);
    setUser(null);
    setAbstracts([]);
    setPayment(null);
  };

  return (
    <AuthContext.Provider
      value={{ token, user, abstracts, payment, loading, login, register, logout, refreshProfile }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
