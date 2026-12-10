import { error } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { hashPassword, verifyPassword } from '#lib/server/auth.ts';
import { text } from '#lib/server/form.ts';

export const actions = {
	password: async ({ request, locals }) => {
		const me = locals.user!; // hooks.server.ts guarantees a user here
		const fd = await request.formData();
		const user = await db.user.findUniqueOrThrow({ where: { id: me.id } });
		if (!(await verifyPassword(user.passwordHash, text(fd, 'current')))) error(400, 'Current password is wrong');
		const next = text(fd, 'password');
		if (next.length < 8) error(400, 'New password must be at least 8 characters');
		if (next !== String(fd.get('confirm'))) error(400, 'New passwords do not match');
		await db.user.update({ where: { id: me.id }, data: { passwordHash: await hashPassword(next) } });
		return { message: 'Password changed' };
	}
};
