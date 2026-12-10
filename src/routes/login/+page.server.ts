import { fail, redirect } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { hashPassword, purgeExpiredSessions, startSession, verifyPassword } from '#lib/server/auth.ts';
import { loginFailed, loginLocked, loginSucceeded } from '#lib/server/throttle.ts';
import { text } from '#lib/server/form.ts';

export const load = async ({ locals }) => {
	if (locals.user) redirect(303, '/');
	return { needsSetup: (await db.user.count()) === 0 };
};

export const actions = {
	login: async ({ request, cookies, getClientAddress }) => {
		const fd = await request.formData();
		const email = text(fd, 'email').toLowerCase();
		const key = `${getClientAddress()}|${email}`;
		const locked = loginLocked(key);
		if (locked) return fail(429, { message: `Too many failed attempts. Try again in ${locked} min.`, email });
		const user = await db.user.findUnique({ where: { email } });
		if (!user || !user.active || !(await verifyPassword(user.passwordHash, text(fd, 'password')))) {
			loginFailed(key);
			return fail(400, { message: 'Wrong email or password', email });
		}
		loginSucceeded(key);
		await purgeExpiredSessions();
		await startSession(cookies, user.id);
		redirect(303, '/');
	},
	// First run only: creates the initial Admin account.
	setup: async ({ request, cookies }) => {
		if ((await db.user.count()) > 0) return fail(400, { message: 'Setup already done' });
		const fd = await request.formData();
		const password = text(fd, 'password');
		if (password.length < 8) return fail(400, { message: 'Password must be at least 8 characters' });
		const user = await db.user.create({
			data: { name: text(fd, 'name'), email: text(fd, 'email').toLowerCase(), role: 'ADMIN', passwordHash: await hashPassword(password) }
		});
		await startSession(cookies, user.id);
		redirect(303, '/');
	}
};
