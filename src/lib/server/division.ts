import { error } from '@sveltejs/kit';
import { db } from '#lib/server/db.ts';
import { DIVISION_LABEL, DIVISIONS, type Division } from '#lib/roles.ts';

/** Division picked on a SOW/BoQ page (`?d=`), else the user's own one if the deal involves it, else the deal's first. */
export function selectedDivision(url: URL, divisions: Division[], own?: Division | null): Division | null {
	const d = url.searchParams.get('d') as Division;
	if (divisions.includes(d)) return d;
	return own && divisions.includes(own) ? own : (divisions[0] ?? null);
}

/** Sort deal divisions in the standard order (Infrastructure, Network, Cyber Security). */
export const byDivision = (a: { division: Division }, b: { division: Division }) => DIVISIONS.indexOf(a.division) - DIVISIONS.indexOf(b.division);

/**
 * The deal division a SOW/BoQ change targets. It must belong to the deal, and Technical
 * may only change their own division's part.
 */
export async function targetDivision(dealId: number, fd: FormData, user: NonNullable<App.Locals['user']>) {
	const division = String(fd.get('division') ?? '') as Division;
	if (!DIVISIONS.includes(division)) error(400, 'Pick a division');
	const row = await db.dealDivision.findUnique({ where: { dealId_division: { dealId, division } } });
	if (!row) error(400, `This deal does not involve ${DIVISION_LABEL[division]}`);
	if (user.role === 'TECHNICAL' && user.division !== division) error(403, `Only the ${DIVISION_LABEL[division]} team can change this part`);
	return row;
}

/** Divisions ticked in a form (checkboxes named `division`); at least one. */
export function pickedDivisions(fd: FormData): Division[] {
	const picked = [...new Set(fd.getAll('division').map(String))] as Division[];
	if (!picked.length || picked.some((d) => !DIVISIONS.includes(d))) error(400, 'Pick at least one technical division');
	return picked;
}
