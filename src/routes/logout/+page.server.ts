import { redirect } from '@sveltejs/kit';
import { endSession } from '#lib/server/auth.ts';

export const actions = {
	default: async ({ cookies }) => {
		await endSession(cookies);
		redirect(303, '/login');
	}
};
