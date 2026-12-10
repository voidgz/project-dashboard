import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

// Served through a route (not static/) so only logged-in users can download it (hooks.server.ts).
export const GET = async () =>
	new Response(await readFile(resolve(process.env.TEMPLATE_DIR ?? 'templates', 'SOW-template.xlsx')), {
		headers: {
			'content-type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
			'content-disposition': 'attachment; filename="SOW-template.xlsx"'
		}
	});
