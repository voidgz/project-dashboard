import { error } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { authorize } from '#lib/server/auth.ts';
import { idParam, oneOf, text } from '#lib/server/form.ts';
import { boqValue } from '#lib/server/boq.ts';
import { pickedDivisions } from '#lib/server/division.ts';
import { notifyDivisions } from '#lib/server/mail.ts';
import { DIVISION_LABEL } from '#lib/roles.ts';

export const load = async ({ params, locals }) => {
	const items = await db.boqItem.findMany({ where: { dealId: idParam(params.id) }, select: { qty: true, unitPrice: true } });
	return { value: boqValue(locals.user?.role, items) };
};

export const actions = {
	status: async ({ request, locals, params }) => {
		authorize(locals, 'deal.edit');
		const id = idParam(params.id);
		const status = oneOf(await request.formData(), 'status', ['OPEN', 'WON', 'LOST'] as const);
		const current = await db.deal.findUnique({ where: { id }, include: { project: { select: { id: true } } } });
		if (!current) error(404, 'Deal not found');
		// The project already runs on this deal; reopening/losing it would orphan the project.
		if (current.project && status !== 'WON') error(400, 'This deal already has a project, so it stays WON');
		if (current.status === status) return;
		await db.deal.update({ where: { id }, data: { status } });
		// A won deal automatically gets its project (once; dealId is unique).
		if (status === 'WON') {
			await db.project.upsert({ where: { dealId: id }, create: { dealId: id, name: current.title }, update: {} });
			return { message: 'Deal won — project created' };
		}
		return { message: `Deal marked ${status}` };
	},
	edit: async ({ request, locals, params, url }) => {
		const user = authorize(locals, 'deal.edit');
		const id = idParam(params.id);
		const fd = await request.formData();
		const picked = pickedDivisions(fd);
		const current = (await db.dealDivision.findMany({ where: { dealId: id } })).map((d) => d.division);
		const removed = current.filter((d) => !picked.includes(d));
		const added = picked.filter((d) => !current.includes(d));
		// Removing a division would silently delete its SOW/BoQ work.
		for (const division of removed)
			if ((await db.sowItem.count({ where: { dealId: id, division } })) + (await db.boqItem.count({ where: { dealId: id, division } })))
				error(400, `${DIVISION_LABEL[division]} already has SOW/BoQ items; delete them first`);
		const deal = await db.deal.update({
			where: { id },
			data: {
				title: text(fd, 'title'),
				customer: text(fd, 'customer'),
				divisions: { deleteMany: { division: { in: removed } }, create: added.map((division) => ({ division })) }
			}
		});
		if (added.length) notifyDivisions(deal, added, user.name, url.origin);
		return { message: 'Deal updated' };
	}
};
