import { error } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { idParam } from '#lib/server/form.ts';

export const load = async ({ params }) => {
	const order = await db.workOrder.findFirst({
		where: { id: idParam(params.woId), projectId: idParam(params.id) },
		include: {
			project: { select: { id: true, name: true, deal: { select: { customer: true, site: true, pic: true } } } },
			boqItems: { select: { id: true, partNo: true, description: true, qty: true, unit: true }, orderBy: { id: 'asc' } }
		}
	});
	if (!order) error(404, 'Work order not found');
	return { order };
};
