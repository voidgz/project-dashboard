import { db } from './db.ts';
import { pct } from '../sow.ts';

/** SOW-based progress (% of tasks done) per deal id. */
export async function progressByDeal(dealIds: number[]): Promise<Record<number, number>> {
	const rows = await db.sowItem.groupBy({ by: ['dealId', 'done'], where: { dealId: { in: dealIds } }, _count: true });
	const acc: Record<number, { done: number; total: number }> = {};
	for (const r of rows) {
		acc[r.dealId] ??= { done: 0, total: 0 };
		acc[r.dealId].total += r._count;
		if (r.done) acc[r.dealId].done += r._count;
	}
	return Object.fromEntries(dealIds.map((id) => [id, pct(acc[id]?.done ?? 0, acc[id]?.total ?? 0)]));
}
