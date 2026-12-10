import { error } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { authorize } from '#lib/server/auth.ts';
import { idParam, int, text } from '#lib/server/form.ts';
import { readSowXlsx } from '#lib/server/sow-xlsx.ts';
import { mergeProgress } from '#lib/sow.ts';
import { selectedDivision, targetDivision } from '#lib/server/division.ts';
import { DIVISION_LABEL } from '#lib/roles.ts';

const MAX_SOW_FILE = 5 * 1024 * 1024;

export const load = async ({ params, url, parent, locals }) => {
	const { deal } = await parent();
	const division = selectedDivision(url, deal.divisions.map((d) => d.division), locals.user?.division);
	const dealId = idParam(params.id);
	const [items, counts] = await Promise.all([
		db.sowItem.findMany({ where: { dealId, division: division ?? undefined }, orderBy: [{ position: 'asc' }, { id: 'asc' }] }),
		db.sowItem.groupBy({ by: ['division'], where: { dealId }, _count: true })
	]);
	return {
		division,
		items,
		counts: Object.fromEntries(counts.map((c) => [c.division, c._count])),
		exclusions: deal.divisions.find((d) => d.division === division)?.sowExclusions?.split('\n') ?? []
	};
};

export const actions = {
	upload: async ({ request, locals, params }) => {
		authorize(locals, 'sow.edit');
		const dealId = idParam(params.id);
		const fd = await request.formData();
		const { division } = await targetDivision(dealId, fd, locals.user!);
		const file = fd.get('file');
		if (!(file instanceof File) || file.size === 0) error(400, 'Choose the SOW .xlsx file');
		if (!file.name.toLowerCase().endsWith('.xlsx')) error(400, 'Upload the SOW template as .xlsx');
		if (file.size > MAX_SOW_FILE) error(400, 'SOW file is larger than 5 MB');
		let sow;
		try {
			sow = await readSowXlsx(await file.arrayBuffer());
		} catch (e) {
			error(400, `Could not read SOW: ${(e as Error).message}`);
		}
		const existing = await db.sowItem.findMany({ where: { dealId, division }, select: { phase: true, group: true, task: true, done: true, verified: true, issue: true } });
		const tasks = mergeProgress(sow.tasks, existing);
		await db.$transaction([
			db.sowItem.deleteMany({ where: { dealId, division } }),
			db.sowItem.createMany({ data: tasks.map((t) => ({ ...t, dealId, division })) }),
			db.deal.update({ where: { id: dealId }, data: { site: sow.site, pic: sow.pic } }),
			db.dealDivision.update({ where: { dealId_division: { dealId, division } }, data: { sowExclusions: sow.exclusions.join('\n') || null } })
		]);
		return { message: `${DIVISION_LABEL[division]} SOW imported: ${tasks.length} tasks (${tasks.filter((t) => t.done).length} done) in ${new Set(sow.tasks.map((t) => t.phase)).size} phases` };
	},
	add: async ({ request, locals, params }) => {
		authorize(locals, 'sow.edit');
		const dealId = idParam(params.id);
		const fd = await request.formData();
		const { division } = await targetDivision(dealId, fd, locals.user!);
		const start = String(fd.get('startDate') ?? '');
		await db.sowItem.create({
			data: {
				dealId,
				division,
				position: await db.sowItem.count({ where: { dealId, division } }),
				phase: String(fd.get('phase') ?? '').trim(),
				task: text(fd, 'task'),
				assignee: String(fd.get('assignee') ?? '').trim() || null,
				startDate: start ? new Date(start) : null,
				days: start ? int(fd, 'days', 1, 365) : null
			}
		});
		return { message: 'Task added' };
	},
	delete: async ({ request, locals, params }) => {
		authorize(locals, 'sow.edit');
		const dealId = idParam(params.id);
		const fd = await request.formData();
		const { division } = await targetDivision(dealId, fd, locals.user!);
		await db.sowItem.deleteMany({ where: { id: int(fd, 'id', 1), dealId, division } });
		return { message: 'Task deleted' };
	}
};
