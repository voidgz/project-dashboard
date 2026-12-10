import { error } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { idParam } from '#lib/server/form.ts';
import { progressByDeal } from '#lib/server/progress.ts';
import { byDivision } from '#lib/server/division.ts';

export const load = async ({ params }) => {
	const deal = await db.deal.findUnique({
		where: { id: idParam(params.id) },
		include: {
			owner: { select: { name: true } },
			project: { select: { id: true, status: true } },
			divisions: true,
			_count: { select: { boqItems: true, sowItems: true } }
		}
	});
	if (!deal) error(404, 'Deal not found');
	deal.divisions.sort(byDivision);
	return { deal, progress: (await progressByDeal([deal.id]))[deal.id] };
};
