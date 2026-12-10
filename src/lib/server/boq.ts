import { can, type Role } from '#lib/roles.ts';

/** Prices are for Sales and GM only: strip them before data leaves the server for other roles. */
export function priced<T extends { unitPrice: number }>(role: Role | undefined, items: T[]): (Omit<T, 'unitPrice'> & { unitPrice?: number })[] {
	return can(role, 'boq.viewPrice') ? items : items.map(({ unitPrice: _, ...i }) => i);
}

/** Deal value, or null when the role may not see prices. */
export const boqValue = (role: Role | undefined, items: { qty: number; unitPrice: number }[]) =>
	can(role, 'boq.viewPrice') ? items.reduce((s, i) => s + i.qty * i.unitPrice, 0) : null;
