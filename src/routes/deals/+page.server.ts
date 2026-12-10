import { redirect } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { authorize } from '#lib/server/auth.ts';
import { text } from '#lib/server/form.ts';
import { boqValue } from '#lib/server/boq.ts';
import { byDivision, pickedDivisions } from '#lib/server/division.ts';
import { notifyDivisions } from '#lib/server/mail.ts';

export const load = async ({ locals }) => {
	const deals = await db.deal.findMany({
		orderBy: { createdAt: 'desc' },
		include: {
			owner: { select: { name: true } },
			project: { select: { id: true } },
			divisions: { select: { division: true } },
			boqItems: { select: { qty: true, unitPrice: true } },
			_count: { select: { sowItems: true } }
		}
	});
	return {
		deals: deals.map(({ boqItems, ...d }) => ({ ...d, divisions: d.divisions.sort(byDivision), boqCount: boqItems.length, value: boqValue(locals.user?.role, boqItems) }))
	};
};

export const actions = {
	create: async ({ request, locals, url }) => {
		const user = authorize(locals, 'deal.edit');
		const fd = await request.formData();
		const divisions = pickedDivisions(fd);
		const deal = await db.deal.create({
			data: { title: text(fd, 'title'), customer: text(fd, 'customer'), ownerId: user.id, divisions: { create: divisions.map((division) => ({ division })) } }
		});
		notifyDivisions(deal, divisions, user.name, url.origin);
		redirect(303, `/deals/${deal.id}`);
	}
};
