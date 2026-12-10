import { error } from '@sveltejs/kit';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { db } from '#lib/server/db.ts';
import { UPLOAD_DIR } from '#lib/server/uploads.ts';
import { idParam } from '#lib/server/form.ts';

// Login is enforced in hooks.server.ts; every logged-in role may read project documents.
export const GET = async ({ params }) => {
	const doc = await db.document.findUnique({ where: { id: idParam(params.id) } });
	if (!doc) error(404, 'File not found');
	const data = await readFile(join(UPLOAD_DIR, doc.storedName)).catch(() => error(404, 'The file is missing on the server (was the uploads folder moved?)'));
	return new Response(data, {
		headers: {
			'content-type': 'application/octet-stream',
			'content-disposition': `attachment; filename*=UTF-8''${encodeURIComponent(doc.filename)}`
		}
	});
};
