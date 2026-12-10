import type { Division, Role } from '#lib/roles.ts';

declare global {
	namespace App {
		interface Locals {
			user: { id: number; name: string; email: string; role: Role; division: Division | null } | null;
		}
	}
}

export {};
