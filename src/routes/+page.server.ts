import { db } from '#lib/server/db.ts';
import { progressByDeal } from '#lib/server/progress.ts';
import { todosFor } from '#lib/server/todo.ts';

export const load = async ({ locals }) => {
	const [dealsByStatus, projects, projectCount, sowDone, sowVerified, sowTotal, openWorkOrders, deliveryOrders, recentDeals] = await Promise.all([
		db.deal.groupBy({ by: ['status'], _count: true }),
		db.project.findMany({ select: { id: true, name: true, dealId: true }, orderBy: { createdAt: 'desc' }, take: 6 }),
		db.project.count(),
		db.sowItem.count({ where: { done: true, deal: { project: { isNot: null } } } }),
		db.sowItem.count({ where: { verified: true, deal: { project: { isNot: null } } } }),
		db.sowItem.count({ where: { deal: { project: { isNot: null } } } }),
		db.workOrder.count({ where: { done: false } }),
		db.deliveryOrder.count(),
		db.deal.findMany({ select: { id: true, title: true, customer: true, status: true }, orderBy: { createdAt: 'desc' }, take: 5 })
	]);
	const progress = await progressByDeal(projects.map((p) => p.dealId));
	return {
		dealsByStatus: Object.fromEntries(dealsByStatus.map((d) => [d.status, d._count])) as Record<string, number>,
		projects: projects.map((p) => ({ ...p, progress: progress[p.dealId] })),
		projectCount,
		sow: { done: sowDone, verified: sowVerified, total: sowTotal },
		openWorkOrders,
		deliveryOrders,
		recentDeals,
		todos: await todosFor(locals.user!)
	};
};
