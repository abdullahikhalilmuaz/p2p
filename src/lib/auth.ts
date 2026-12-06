import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
export const COOKIE_NAME = 'peerlink_token';
export interface AuthPayload { userId: string; email: string; name: string; }
export function signToken(payload: AuthPayload) {
  const secret = process.env.JWT_SECRET || 'dev-secret-change-me';
  return jwt.sign(payload, secret, { expiresIn: '7d' });
}
export function verifyToken(token: string): AuthPayload | null {
  try { return jwt.verify(token, process.env.JWT_SECRET || 'dev-secret-change-me') as AuthPayload; } catch { return null; }
}
export async function getAuthUser(): Promise<AuthPayload | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyToken(token);
}
export function authCookieOptions() {
  return { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/', maxAge: 60*60*24*7 };
}
