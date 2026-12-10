import { error } from '@sveltejs/kit';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { db } from '#lib/server/db.ts';
import { authorize } from '#lib/server/auth.ts';
import { idParam, int, oneOf, text } from '#lib/server/form.ts';
import { ALLOWED_EXT, MAX_UPLOAD, UPLOAD_DIR } from '#lib/server/uploads.ts';
import { priced } from '#lib/server/boq.ts';
import { divisionPhases } from '#lib/sow.ts';

/** BoQ items of the project's deal, with how many are still left to deliver. */
async function boqWithRemaining(projectId: number, client: Pick<typeof db, 'project'> = db) {
	const project = await client.project.findUnique({
		where: { id: projectId },
		select: { deal: { select: { boqItems: { orderBy: { id: 'asc' }, include: { deliveryItems: { select: { qty: true } } } } } } }
	});
	if (!project) error(404, 'Project not found');
	return project.deal.boqItems.map(({ deliveryItems, ...i }) => ({
		...i,
		remaining: i.qty - deliveryItems.reduce((s, d) => s + d.qty, 0)
	}));
}

export const load = async ({ params, locals }) => {
	const id = idParam(params.id);
	const project = await db.project.findUnique({
		where: { id },
		include: {
			deal: { select: { id: true, title: true, customer: true, sowItems: { select: { phase: true, done: true, division: true }, orderBy: [{ division: "asc" }, { position: "asc" }, { id: "asc" }] }, site: true } },
			documents: { orderBy: { createdAt: 'desc' }, include: { uploadedBy: { select: { name: true } } } },
			workOrders: { orderBy: { createdAt: 'desc' }, include: { boqItems: { select: { id: true, partNo: true }, orderBy: { id: 'asc' } } } },
			deliveryOrders: { orderBy: { createdAt: 'desc' }, include: { items: { include: { boqItem: { select: { partNo: true, description: true, unit: true } } } } } }
		}
	});
	if (!project) error(404, 'Project not found');
	return { project: { ...project, deal: { ...project.deal, sowItems: divisionPhases(project.deal.sowItems) } }, boq: priced(locals.user?.role, await boqWithRemaining(id)) };
};

export const actions = {
	upload: async ({ request, locals, params }) => {
		const user = authorize(locals, 'doc.upload');
		const fd = await request.formData();
		const kind = oneOf(fd, 'kind', ['MOP', 'PRESENTATION'] as const);
		const file = fd.get('file');
		if (!(file instanceof File) || file.size === 0) error(400, 'Choose a file');
		if (file.size > MAX_UPLOAD) error(400, 'File is larger than 50 MB');
		const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
		if (!ALLOWED_EXT.includes(ext)) error(400, `Allowed file types: ${ALLOWED_EXT.join(', ')}`);
		const storedName = `${randomUUID()}.${ext}`; // never use the client's filename on disk
		await mkdir(UPLOAD_DIR, { recursive: true });
		await writeFile(join(UPLOAD_DIR, storedName), Buffer.from(await file.arrayBuffer()));
		await db.document.create({ data: { projectId: idParam(params.id), kind, filename: file.name, storedName, uploadedById: user.id } });
		return { message: `${kind === 'MOP' ? 'MoP' : 'Kick-off presentation'} submitted` };
	},

	addWorkOrder: async ({ request, locals, params }) => {
		authorize(locals, 'workorder.edit');
		const projectId = idParam(params.id);
		const fd = await request.formData();
		const due = String(fd.get('dueDate') ?? '');
		// Only items of this project's own BoQ may be attached.
		const picked = fd.getAll('boq').map(Number);
		const boq = await db.boqItem.findMany({ where: { id: { in: picked.filter(Number.isInteger) }, deal: { project: { id: projectId } } }, select: { id: true } });
		if (boq.length !== picked.length) error(400, 'Pick BoQ items of this project only');
		await db.workOrder.create({
			data: { projectId, description: text(fd, 'description'), assignee: text(fd, 'assignee'), dueDate: due ? new Date(due) : null, boqItems: { connect: boq } }
		});
		return { message: boq.length ? `Work order created with ${boq.length} BoQ item(s)` : 'Work order created' };
	},
	toggleWorkOrder: async ({ request, locals, params }) => {
		authorize(locals, 'workorder.edit');
		const fd = await request.formData();
		await db.workOrder.updateMany({ where: { id: int(fd, 'id', 1), projectId: idParam(params.id) }, data: { done: fd.get('done') === 'true' } });
	},
	deleteWorkOrder: async ({ request, locals, params }) => {
		authorize(locals, 'workorder.edit');
		await db.workOrder.deleteMany({ where: { id: int(await request.formData(), 'id', 1), projectId: idParam(params.id) } });
		return { message: 'Work order deleted' };
	},

	createDelivery: async ({ request, locals, params }) => {
		authorize(locals, 'delivery.create');
		const projectId = idParam(params.id);
		const fd = await request.formData();
		const address = text(fd, 'address');
		// Check remaining quantities and create the DO in one transaction so two admins cannot over-deliver.
		const order = await db.$transaction(async (tx) => {
			const boq = await boqWithRemaining(projectId, tx);
			const items = boq.map((b) => ({ boqItemId: b.id, qty: int(fd, `qty_${b.id}`, 0, b.remaining) })).filter((i) => i.qty > 0);
			if (!items.length) error(400, 'Enter a quantity for at least one item');
			return tx.deliveryOrder.create({ data: { projectId, address, items: { create: items } } });
		});
		return { message: `Delivery order DO-${String(order.id).padStart(5, '0')} created` };
	},
	deleteDelivery: async ({ request, locals, params }) => {
		authorize(locals, 'delivery.create');
		await db.deliveryOrder.deleteMany({ where: { id: int(await request.formData(), 'id', 1), projectId: idParam(params.id) } });
		return { message: 'Delivery order cancelled' };
	}
};
