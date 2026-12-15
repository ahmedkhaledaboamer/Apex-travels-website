import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { setLogActor, useStore } from '../store';
import type { User } from '../types';
import { hashPassword } from './password';

/**
 * Sign-in for the front-end-only ERP. The session is the signed-in user's id:
 * kept in localStorage with "keep me signed in", otherwise in sessionStorage (ends with the tab).
 */
const KEY = 'apex-erp:session';

/** Pages staff cannot open: expenses, treasury, reports, HR and settings. */
export const ADMIN_ONLY = new Set([
  'expenses', 'treasury', 'reports', 'sales-analysis', 'aging', 'vat',
  'employees', 'payroll', 'leaves', 'settings', 'backup', 'activity', 'users'
]);

export const canOpen = (user: User | null, page: string) => !!user && (user.role === 'admin' || !ADMIN_ONLY.has(page));

type AuthValue = {
  user: User | null;
  signIn: (username: string, password: string, remember: boolean) => boolean;
  signOut: () => void;
  changePassword: (current: string, next: string) => boolean;
};

const Ctx = createContext<AuthValue | null>(null);

const readSession = () => localStorage.getItem(KEY) || sessionStorage.getItem(KEY) || '';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { db, save } = useStore();
  const [userId, setUserId] = useState(readSession);
  // A user who was deleted or deactivated is signed out.
  const user = useMemo(() => db.users.find((u) => u.id === userId && u.active) || null, [db.users, userId]);

  useEffect(() => setLogActor(user?.name || ''), [user]);

  // Signing out in another tab signs out here too.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) setUserId(readSession());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const signIn = useCallback<AuthValue['signIn']>(
    (username, password, remember) => {
      const name = username.trim().toLowerCase();
      const found = db.users.find((u) => u.active && u.username.toLowerCase() === name);
      if (!found || found.passwordHash !== hashPassword(found.username, password)) return false;
      localStorage.removeItem(KEY);
      sessionStorage.removeItem(KEY);
      (remember ? localStorage : sessionStorage).setItem(KEY, found.id);
      setUserId(found.id);
      return true;
    },
    [db.users]
  );

  const signOut = useCallback(() => {
    localStorage.removeItem(KEY);
    sessionStorage.removeItem(KEY);
    setUserId('');
    window.location.hash = '';
  }, []);

  const changePassword = useCallback<AuthValue['changePassword']>(
    (current, next) => {
      if (!user || user.passwordHash !== hashPassword(user.username, current)) return false;
      save('users', { id: user.id, passwordHash: hashPassword(user.username, next) });
      return true;
    },
    [user, save]
  );

  const value = useMemo(() => ({ user, signIn, signOut, changePassword }), [user, signIn, signOut, changePassword]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth outside AuthProvider');
  return v;
}
