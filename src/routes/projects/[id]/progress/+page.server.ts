import { error } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { authorize } from '#lib/server/auth.ts';
import { idParam, int, oneOf } from '#lib/server/form.ts';
import { divisionPhases, PROJECT_STATUSES } from '#lib/sow.ts';
import { DIVISION_LABEL, DIVISIONS, type Division } from '#lib/roles.ts';
import { byDivision } from '#lib/server/division.ts';

export const load = async ({ params }) => {
	const project = await db.project.findUnique({
		where: { id: idParam(params.id) },
		select: {
			id: true, name: true, status: true,
			deal: {
				select: {
					id: true, customer: true, site: true, pic: true,
					divisions: { select: { division: true, sowExclusions: true } },
					sowItems: { orderBy: [{ division: 'asc' }, { position: 'asc' }, { id: 'asc' }] }
				}
			}
		}
	});
	if (!project) error(404, 'Project not found');
	const { divisions, sowItems, ...deal } = project.deal;
	const multi = divisions.length > 1;
	divisions.sort(byDivision);
	const order = (d: Division) => DIVISIONS.indexOf(d);
	sowItems.sort((a, b) => order(a.division) - order(b.division)); // stable: keeps position order inside a division
	return {
		project: { ...project, deal: { ...deal, sowItems: divisionPhases(sowItems) } },
		exclusions: divisions.flatMap((d) => (d.sowExclusions?.split('\n') ?? []).map((e) => (multi ? `${DIVISION_LABEL[d.division]}: ${e}` : e)))
	};
};

// Writes are scoped to this project's deal so ids from another project are ignored.
const ofThisProject = (params: { id: string }) => ({ deal: { project: { id: idParam(params.id) } } });

export const actions = {
	status: async ({ request, locals, params }) => {
		authorize(locals, 'project.status');
		await db.project.update({ where: { id: idParam(params.id) }, data: { status: oneOf(await request.formData(), 'status', PROJECT_STATUSES) } });
		return { message: 'Status updated' };
	},
	toggle: async ({ request, locals, params }) => {
		const user = authorize(locals, 'sow.edit');
		const fd = await request.formData();
		const done = fd.get('done') === 'true';
		// Technical ticks only their own division's tasks. Un-ticking also clears the project admin's check.
		const { count } = await db.sowItem.updateMany({
			where: { id: int(fd, 'id', 1), division: { in: user.division ? [user.division] : [] }, ...ofThisProject(params) },
			data: done ? { done } : { done, verified: false }
		});
		if (!count) error(403, 'You can only tick tasks of your own division');
	},
	verify: async ({ request, locals, params }) => {
		authorize(locals, 'sow.verify');
		const fd = await request.formData();
		await db.sowItem.updateMany({ where: { id: int(fd, 'id', 1), done: true, ...ofThisProject(params) }, data: { verified: fd.get('verified') === 'true' } });
	},
	issue: async ({ request, locals, params }) => {
		authorize(locals, 'sow.issue');
		const fd = await request.formData();
		const issue = String(fd.get('issue') ?? '').trim().slice(0, 500);
		await db.sowItem.updateMany({ where: { id: int(fd, 'id', 1), ...ofThisProject(params) }, data: { issue: issue || null } });
		return { message: issue ? 'Issue saved' : 'Issue cleared' };
	}
};
