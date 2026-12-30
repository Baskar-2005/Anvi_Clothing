import type { Request, Response, NextFunction } from 'express';
import { eq } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';
import { isAdminRole, roleCan } from '../utils/commerce.ts';

export interface AppUser {
  id: number;
  uid: string;
  email: string;
  name: string;
  phone: string;
  role: string;
}

export interface AuthRequest extends Request {
  appUser?: AppUser;
}

export async function syncUserFromToken(token: string): Promise<AppUser> {
  const decoded = await adminAuth.verifyIdToken(token);
  const uid = decoded.uid;
  const email = (decoded.email ?? '').toLowerCase();
  const displayName = decoded.name ?? '';

  if (!email) {
    throw new Error('Verified account is missing an email address.');
  }

  // Bootstrap logic: if no SUPER_ADMIN exists yet OR email matches INITIAL_ADMIN_EMAIL env var, grant SUPER_ADMIN.
  const existingAdmins = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.role, 'SUPER_ADMIN'))
    .limit(1);

  const configuredAdminEmail = (process.env['INITIAL_ADMIN_EMAIL'] || '').trim().toLowerCase();
  const existingUser = await db.select().from(users).where(eq(users.uid, uid)).limit(1);

  if (existingUser.length > 0) {
    const current = existingUser[0];
    const shouldPromote =
      configuredAdminEmail && email === configuredAdminEmail && current.role !== 'SUPER_ADMIN';
    if (shouldPromote || (displayName && !current.name)) {
      const updated = await db
        .update(users)
        .set({
          role: shouldPromote ? 'SUPER_ADMIN' : current.role,
          name: current.name || displayName,
          email,
          updatedAt: new Date(),
        })
        .where(eq(users.id, current.id))
        .returning();
      return updated[0];
    }
    return current;
  }

  // Also check if an existing account was pre-invited by email
  const byEmail = await db.select().from(users).where(eq(users.email, email)).limit(1);
  if (byEmail.length > 0) {
    const updated = await db
      .update(users)
      .set({ uid, name: byEmail[0].name || displayName, updatedAt: new Date() })
      .where(eq(users.id, byEmail[0].id))
      .returning();
    return updated[0];
  }

  const initialRole =
    (configuredAdminEmail && email === configuredAdminEmail) || existingAdmins.length === 0
      ? 'SUPER_ADMIN'
      : 'CUSTOMER';

  const inserted = await db
    .insert(users)
    .values({
      uid,
      email,
      name: displayName,
      role: initialRole,
    })
    .onConflictDoUpdate({
      target: users.uid,
      set: { email, updatedAt: new Date() },
    })
    .returning();

  return inserted[0];
}

export const optionalAuth = async (req: AuthRequest, _res: Response, next: NextFunction): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next();
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    next();
    return;
  }
  try {
    req.appUser = await syncUserFromToken(token);
  } catch {
    // Proceed unauthenticated for optional routes
  }
  next();
};

export const requireAuth = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Missing authentication token.' });
    return;
  }
  try {
    req.appUser = await syncUserFromToken(token);
    next();
  } catch (error) {
    console.error('Auth verification failed:', error);
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
  }
};

export const requireAdmin =
  (area?: 'products' | 'inventory' | 'orders' | 'customers' | 'content' | 'coupons' | 'settings' | 'users') =>
  async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    await requireAuth(req, res, () => {
      const user = req.appUser;
      if (!user || !isAdminRole(user.role)) {
        res.status(403).json({ error: 'Admin access required.' });
        return;
      }
      if (area && !roleCan(user.role, area)) {
        res.status(403).json({ error: `Your role (${user.role}) does not have permission for ${area}.` });
        return;
      }
      next();
    });
  };
