import { db } from './db.ts';
import { DIVISION_LABEL, type Division, type Role } from '../roles.ts';

export type Todo = { href: string; title: string; hint: string; tone?: 'warn' };

const activeProject = { project: { is: { status: { not: 'Complete' } } } } as const;
const today = () => new Date(new Date().toDateString());

/** Role-specific "what needs my attention" list for the dashboard (max ~8 items). */
export async function todosFor(user: { id: number; name: string; role: Role; division: Division | null }): Promise<Todo[]> {
	switch (user.role) {
		case 'SALES': {
			const deals = await db.deal.findMany({ where: { ownerId: user.id, status: 'OPEN' }, orderBy: { createdAt: 'desc' }, take: 8, include: { _count: { select: { boqItems: true, sowItems: true } } } });
			return deals.map((d) => ({
				href: `/deals/${d.id}`,
				title: d.title,
				hint: `${d.customer} · ${d._count.sowItems ? 'SOW ready' : 'waiting for SOW'} · ${d.boqSubmittedAt ? 'BoQ submitted' : d._count.boqItems ? 'BoQ needs your prices' : 'waiting for BoQ'}`,
				tone: d._count.boqItems && !d.boqSubmittedAt ? ('warn' as const) : undefined
			}));
		}
		case 'TECHNICAL': {
			const [noSow, tasks] = await Promise.all([
				// Open deals that involve my division and still miss my division's SOW or BoQ.
				user.division
					? db.deal.findMany({
							where: { status: 'OPEN', divisions: { some: { division: user.division } }, OR: [{ sowItems: { none: { division: user.division } } }, { boqItems: { none: { division: user.division } } }] },
							take: 6,
							orderBy: { createdAt: 'desc' },
							include: { sowItems: { where: { division: user.division }, take: 1, select: { id: true } } }
						})
					: Promise.resolve([]),
				db.sowItem.findMany({
					where: { done: false, assignee: { contains: user.name.split(' ')[0] }, deal: activeProject },
					orderBy: [{ startDate: 'asc' }, { position: 'asc' }],
					take: 6,
					include: { deal: { select: { project: { select: { id: true, name: true } } } } }
				})
			]);
			return [
				...noSow.map((d) => ({
					href: `/deals/${d.id}/${d.sowItems.length ? 'boq' : 'sow'}?d=${user.division}`,
					title: `Prepare ${d.sowItems.length ? 'BoQ' : 'SOW'}: ${d.title}`,
					hint: `${d.customer} · ${DIVISION_LABEL[user.division!]}`
				})),
				...tasks.map((t) => ({
					href: `/projects/${t.deal.project!.id}/progress`,
					title: t.task,
					hint: `${t.deal.project!.name}${t.startDate ? ` · starts ${t.startDate.toLocaleDateString('id-ID')}` : ''}`,
					tone: t.startDate && t.startDate < today() ? ('warn' as const) : undefined
				}))
			];
		}
		case 'PROJECT_ADMIN': {
			const [toCheck, wos] = await Promise.all([
				db.sowItem.groupBy({ by: ['dealId'], where: { done: true, verified: false, deal: activeProject }, _count: true }),
				db.workOrder.findMany({ where: { done: false, dueDate: { lt: today() } }, take: 4, include: { project: { select: { name: true } } } })
			]);
			const projects = await db.project.findMany({ where: { dealId: { in: toCheck.map((t) => t.dealId) } }, select: { id: true, name: true, dealId: true } });
			return [
				...projects.map((p) => ({ href: `/projects/${p.id}/progress`, title: `Check ${toCheck.find((t) => t.dealId === p.dealId)!._count} finished task(s)`, hint: p.name })),
				...wos.map((w) => ({ href: `/projects/${w.projectId}#workorders`, title: `Overdue WO-${String(w.id).padStart(4, '0')}`, hint: `${w.project.name} · ${w.assignee}`, tone: 'warn' as const }))
			];
		}
		case 'ADMIN': {
			const projects = await db.project.findMany({
				where: { status: { not: 'Complete' } },
				select: { id: true, name: true, deal: { select: { boqItems: { select: { qty: true, deliveryItems: { select: { qty: true } } } } } } }
			});
			return projects
				.map((p) => ({ p, left: p.deal.boqItems.reduce((s, b) => s + b.qty - b.deliveryItems.reduce((a, d) => a + d.qty, 0), 0) }))
				.filter((x) => x.left > 0)
				.slice(0, 8)
				.map(({ p, left }) => ({ href: `/projects/${p.id}#delivery`, title: `Deliver ${left} unit(s)`, hint: p.name }));
		}
		case 'GM': {
			const issues = await db.sowItem.findMany({ where: { issue: { not: null }, deal: activeProject }, take: 8, include: { deal: { select: { project: { select: { id: true, name: true } } } } } });
			return issues.map((t) => ({ href: `/projects/${t.deal.project!.id}/progress`, title: t.issue!, hint: `${t.deal.project!.name} · ${t.task}`, tone: 'warn' as const }));
		}
	}
}
