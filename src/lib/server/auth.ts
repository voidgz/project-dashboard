import { createHash, randomBytes } from 'node:crypto';
import { hash, verify } from '@node-rs/argon2';
import { error, type Cookies } from '@sveltejs/kit';
import { dev } from '$app/env';
import { db } from './db';
import { can, type Action } from '#lib/roles.ts';

const COOKIE = 'session';
const DAY = 86_400_000;
const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

export const hashPassword = (pw: string) => hash(pw);
export const verifyPassword = (h: string, pw: string) => verify(h, pw);

export async function startSession(cookies: Cookies, userId: number) {
	const token = randomBytes(32).toString('base64url');
	const expiresAt = new Date(Date.now() + 30 * DAY);
	await db.session.create({ data: { id: sha256(token), userId, expiresAt } });
	cookies.set(COOKIE, token, { path: '/', httpOnly: true, sameSite: 'lax', secure: !dev, expires: expiresAt });
}

export async function endSession(cookies: Cookies) {
	const token = cookies.get(COOKIE);
	if (token) await db.session.deleteMany({ where: { id: sha256(token) } });
	cookies.delete(COOKIE, { path: '/' });
}

export async function currentUser(cookies: Cookies) {
	const token = cookies.get(COOKIE);
	if (!token) return null;
	const session = await db.session.findUnique({ where: { id: sha256(token) }, include: { user: true } });
	if (!session || session.expiresAt < new Date() || !session.user.active) {
		if (session) await db.session.delete({ where: { id: session.id } });
		cookies.delete(COOKIE, { path: '/' });
		return null;
	}
	const { id, name, email, role, division } = session.user;
	return { id, name, email, role, division };
}

/** Throws 403 unless the logged-in user's role may perform `action`. */
export function authorize(locals: App.Locals, action: Action) {
	if (!can(locals.user?.role, action)) error(403, 'Your role is not allowed to do this');
	return locals.user!;
}

export const purgeExpiredSessions = () => db.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });
