import type { User } from '../types';

/**
 * Password hashing for the front-end-only login.
 * This is a gate, not real security: anyone with access to the browser can read or edit localStorage.
 * Real protection needs a server (see README).
 */
function cyrb(str: string, seed: number) {
  let h1 = 0xdeadbeef ^ seed;
  let h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
}

/** Hash of a password, salted with the (lower-case) username so equal passwords differ between users. */
export const hashPassword = (username: string, password: string) => {
  const s = `apex-erp|${username.trim().toLowerCase()}|${password}`;
  return `c1:${cyrb(s, 1)}${cyrb(s, 2)}`;
};

export const DEFAULT_ADMIN = { username: 'admin', password: 'admin123' };

export const defaultAdmin = (): User => ({
  id: 'u1',
  name: 'Admin',
  username: DEFAULT_ADMIN.username,
  passwordHash: hashPassword(DEFAULT_ADMIN.username, DEFAULT_ADMIN.password),
  role: 'admin',
  employeeId: '',
  active: true
});

/** True while the admin still has the default password (the login page then shows it, as a demo hint). */
export const usesDefaultPassword = (users: User[]) =>
  users.some((u) => u.username === DEFAULT_ADMIN.username && u.active && u.passwordHash === hashPassword(DEFAULT_ADMIN.username, DEFAULT_ADMIN.password));
