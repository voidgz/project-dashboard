import { db } from '#lib/server/db.ts';
import { progressByDeal } from '#lib/server/progress.ts';

export const load = async () => {
	const projects = await db.project.findMany({
		orderBy: { createdAt: 'desc' },
		include: { deal: { select: { customer: true, site: true } }, _count: { select: { workOrders: true, deliveryOrders: true } } }
	});
	const progress = await progressByDeal(projects.map((p) => p.dealId));
	return { projects: projects.map((p) => ({ ...p, progress: progress[p.dealId] })) };
};
