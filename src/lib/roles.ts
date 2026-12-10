// Pure module (no imports) so tests can run it with plain `node --test`.
export const ROLES = ['GM', 'SALES', 'TECHNICAL', 'PROJECT_ADMIN', 'ADMIN'] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABEL: Record<Role, string> = {
	GM: 'General Manager',
	SALES: 'Sales',
	TECHNICAL: 'Technical',
	PROJECT_ADMIN: 'Project Admin',
	ADMIN: 'Admin'
};

// Who may change what. Everyone logged in may read everything; GM is read-only.
const PERMS = {
	'deal.edit': ['SALES'],
	'boq.edit': ['TECHNICAL'], // raw items: part, description, qty
	'boq.price': ['SALES'], // unit prices + submit
	'boq.viewPrice': ['SALES', 'GM'],
	'project.status': ['PROJECT_ADMIN'],
	'workorder.edit': ['PROJECT_ADMIN'],
	'sow.edit': ['TECHNICAL'],
	'sow.verify': ['PROJECT_ADMIN'],
	'sow.issue': ['TECHNICAL', 'PROJECT_ADMIN'],
	'doc.upload': ['TECHNICAL'],
	'delivery.create': ['ADMIN'],
	'user.manage': ['ADMIN']
} satisfies Record<string, Role[]>;

export type Action = keyof typeof PERMS;

export function can(role: Role | undefined, action: Action): boolean {
	return !!role && (PERMS[action] as Role[]).includes(role);
}

// Technical divisions. A deal involves one or more; its SOW and BoQ are kept per division.
export const DIVISIONS = ['INFRASTRUCTURE', 'NETWORK', 'CYBER_SECURITY'] as const;
export type Division = (typeof DIVISIONS)[number];
export const DIVISION_LABEL: Record<Division, string> = {
	INFRASTRUCTURE: 'Infrastructure',
	NETWORK: 'Network',
	CYBER_SECURITY: 'Cyber Security'
};
