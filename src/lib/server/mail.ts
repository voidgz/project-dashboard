import nodemailer from 'nodemailer';
import { db } from '#lib/server/db.ts';
import { COMPANY } from '#lib/brand.ts';
import { DIVISION_LABEL, type Division } from '#lib/roles.ts';

// SMTP_URL e.g. smtps://user:password@smtp.office365.com:465 — without it mails are only logged (dev).
const transport = process.env.SMTP_URL ? nodemailer.createTransport(process.env.SMTP_URL) : null;

async function send(to: string[], subject: string, text: string) {
	if (!to.length) return;
	if (!transport) return console.info(`[mail] SMTP_URL not set — would send to ${to.join(', ')}: ${subject}\n${text}`);
	if (!process.env.MAIL_FROM) throw new Error('MAIL_FROM is not set');
	await transport.sendMail({ from: process.env.MAIL_FROM, bcc: to, subject, text });
}

/**
 * Tell each involved division's Technical team about a deal. Runs in the background:
 * a mail problem is logged and never fails the Sales action.
 * shortcut: no retry/queue — a mail lost while SMTP is down is not resent; the dashboard to-do still shows the deal.
 */
export function notifyDivisions(deal: { id: number; title: string; customer: string }, divisions: Division[], by: string, origin: string) {
	void (async () => {
		const users = await db.user.findMany({ where: { role: 'TECHNICAL', active: true, division: { in: divisions } }, select: { email: true, division: true } });
		for (const d of divisions) {
			const to = users.filter((u) => u.division === d).map((u) => u.email);
			await send(
				to,
				`[${COMPANY}] New deal for ${DIVISION_LABEL[d]}: ${deal.title}`,
				[
					`Hello ${DIVISION_LABEL[d]} team,`,
					'',
					`${by} (Sales) has involved your division in a deal:`,
					'',
					`  Deal:      ${deal.title}`,
					`  Customer:  ${deal.customer}`,
					'',
					'Please prepare the Scope of Work and the raw Bill of Quantity for your division:',
					`  SOW: ${origin}/deals/${deal.id}/sow?d=${d}`,
					`  BoQ: ${origin}/deals/${deal.id}/boq?d=${d}`,
					'',
					`— ${COMPANY} Project Dashboard`
				].join('\n')
			).catch((e) => console.error(`[mail] could not notify ${DIVISION_LABEL[d]}:`, e));
		}
	})().catch((e) => console.error('[mail] notify failed:', e));
}
