import { error } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { idParam } from '#lib/server/form.ts';

export const load = async ({ params }) => {
	const order = await db.deliveryOrder.findFirst({
		where: { id: idParam(params.doId), projectId: idParam(params.id) },
		include: {
			project: { select: { id: true, name: true, deal: { select: { customer: true, site: true, pic: true } } } },
			items: { orderBy: { id: 'asc' }, include: { boqItem: { select: { partNo: true, description: true, unit: true } } } }
		}
	});
	if (!order) error(404, 'Delivery order not found');
	return { order };
};
