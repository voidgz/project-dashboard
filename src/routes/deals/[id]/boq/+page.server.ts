import { error } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { authorize } from '#lib/server/auth.ts';
import { idParam, int, text } from '#lib/server/form.ts';
import { boqValue, priced } from '#lib/server/boq.ts';
import { selectedDivision, targetDivision } from '#lib/server/division.ts';
import { DIVISION_LABEL } from '#lib/roles.ts';

export const load = async ({ params, locals, url, parent }) => {
	const { deal } = await parent();
	const divisions = deal.divisions.map((d) => d.division);
	const division = selectedDivision(url, divisions, locals.user?.division);
	const all = await db.boqItem.findMany({ where: { dealId: idParam(params.id) }, orderBy: { id: 'asc' } });
	const counts = Object.fromEntries(divisions.map((d) => [d, all.filter((i) => i.division === d).length]));
	return {
		division,
		counts,
		items: priced(locals.user?.role, all.filter((i) => i.division === division)),
		dealTotal: divisions.length > 1 ? boqValue(locals.user?.role, all) : null
	};
};

/** Technical may only change the raw list until Sales has submitted the priced BoQ. */
async function assertOpen(dealId: number) {
	const deal = await db.deal.findUnique({ where: { id: dealId }, select: { boqSubmittedAt: true } });
	if (!deal) error(404, 'Deal not found');
	if (deal.boqSubmittedAt) error(400, 'The BoQ was submitted by Sales; ask Sales to reopen it first');
}

export const actions = {
	add: async ({ request, locals, params }) => {
		authorize(locals, 'boq.edit');
		const dealId = idParam(params.id);
		const fd = await request.formData();
		const { division } = await targetDivision(dealId, fd, locals.user!);
		await assertOpen(dealId);
		await db.boqItem.create({
			data: { dealId, division, partNo: text(fd, 'partNo'), description: text(fd, 'description'), qty: int(fd, 'qty', 1), unit: text(fd, 'unit') }
		});
		return { message: 'Item added' };
	},
	delete: async ({ request, locals, params }) => {
		authorize(locals, 'boq.edit');
		const dealId = idParam(params.id);
		const fd = await request.formData();
		const { division } = await targetDivision(dealId, fd, locals.user!);
		await assertOpen(dealId);
		const id = int(fd, 'id', 1);
		if (await db.deliveryItem.count({ where: { boqItemId: id } })) error(400, 'Item is already on a delivery order');
		await db.boqItem.deleteMany({ where: { id, dealId, division } });
		return { message: 'Item deleted' };
	},
	/** Sales saves one division's unit prices; with submit=1 the whole deal's BoQ is submitted (locks the raw lists). */
	prices: async ({ request, locals, params }) => {
		authorize(locals, 'boq.price');
		const dealId = idParam(params.id);
		const fd = await request.formData();
		const { division } = await targetDivision(dealId, fd, locals.user!);
		const deal = await db.deal.findUnique({
			where: { id: dealId },
			select: { boqSubmittedAt: true, divisions: { select: { division: true } }, boqItems: { select: { id: true, division: true } } }
		});
		if (!deal) error(404, 'Deal not found');
		if (deal.boqSubmittedAt) error(400, 'The BoQ is already submitted; reopen it to change prices');
		const submit = fd.get('submit') === '1';
		if (submit) {
			const missing = deal.divisions.filter((d) => !deal.boqItems.some((i) => i.division === d.division)).map((d) => DIVISION_LABEL[d.division]);
			if (missing.length) error(400, `No BoQ items yet for ${missing.join(', ')}`);
		}
		await db.$transaction([
			...deal.boqItems
				.filter((i) => i.division === division)
				.map((i) => db.boqItem.update({ where: { id: i.id }, data: { unitPrice: int(fd, `price_${i.id}`, 0) } })),
			...(submit ? [db.deal.update({ where: { id: dealId }, data: { boqSubmittedAt: new Date() } })] : [])
		]);
		return { message: submit ? 'BoQ submitted' : `${DIVISION_LABEL[division]} prices saved` };
	},
	reopen: async ({ locals, params }) => {
		authorize(locals, 'boq.price');
		await db.deal.update({ where: { id: idParam(params.id) }, data: { boqSubmittedAt: null } });
		return { message: 'BoQ reopened — Technical can edit items again' };
	}
};
