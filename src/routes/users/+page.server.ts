import { error } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { authorize, hashPassword } from '#lib/server/auth.ts';
import { int, oneOf, text } from '#lib/server/form.ts';
import { DIVISIONS, ROLES, type Division, type Role } from '#lib/roles.ts';

export const load = async ({ locals }) => {
	authorize(locals, 'user.manage');
	return { users: await db.user.findMany({ orderBy: { name: 'asc' }, select: { id: true, name: true, email: true, role: true, division: true, active: true } }) };
};

/** Technical users must belong to a division (it decides which SOW/BoQ they edit and which deal mails they get). */
function divisionFor(fd: FormData, role: Role): Division | null {
	if (role !== 'TECHNICAL') return null;
	const d = String(fd.get('division') ?? '') as Division;
	if (!DIVISIONS.includes(d)) error(400, 'Pick a division for Technical users');
	return d;
}

function password(fd: FormData) {
	const pw = text(fd, 'password');
	if (pw.length < 8) error(400, 'Password must be at least 8 characters');
	return hashPassword(pw);
}

export const actions = {
	create: async ({ request, locals }) => {
		authorize(locals, 'user.manage');
		const fd = await request.formData();
		const email = text(fd, 'email').toLowerCase();
		if (await db.user.findUnique({ where: { email } })) error(400, 'Email already in use');
		const role = oneOf(fd, 'role', ROLES);
		await db.user.create({ data: { name: text(fd, 'name'), email, role, division: divisionFor(fd, role), passwordHash: await password(fd) } });
		return { message: 'User added' };
	},
	update: async ({ request, locals }) => {
		const me = authorize(locals, 'user.manage');
		const fd = await request.formData();
		const id = int(fd, 'id', 1);
		const role = oneOf(fd, 'role', ROLES);
		const active = fd.get('active') === 'on';
		if (id === me.id && (role !== 'ADMIN' || !active)) error(400, 'You cannot remove your own admin access');
		await db.user.update({ where: { id }, data: { role, division: divisionFor(fd, role), active } });
		if (!active) await db.session.deleteMany({ where: { userId: id } });
		return { message: 'User updated' };
	},
	resetPassword: async ({ request, locals }) => {
		authorize(locals, 'user.manage');
		const fd = await request.formData();
		const id = int(fd, 'id', 1);
		await db.user.update({ where: { id }, data: { passwordHash: await password(fd) } });
		await db.session.deleteMany({ where: { userId: id } });
		return { message: 'Password reset; the user must log in again' };
	}
};
