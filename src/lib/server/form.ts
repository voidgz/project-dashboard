import { error } from '@sveltejs/kit';

// Server-side backstop for the `required`/`min` attributes on the forms.
export function text(fd: FormData, name: string): string {
	const v = String(fd.get(name) ?? '').trim();
	if (!v) error(400, `${name} is required`);
	return v;
}

export function int(fd: FormData, name: string, min = 0, max = Number.MAX_SAFE_INTEGER): number {
	const v = Number(fd.get(name));
	if (!Number.isInteger(v) || v < min || v > max) error(400, `${name} must be a whole number between ${min} and ${max}`);
	return v;
}

export function oneOf<T extends string>(fd: FormData, name: string, values: readonly T[]): T {
	const v = text(fd, name);
	if (!values.includes(v as T)) error(400, `Invalid ${name}`);
	return v as T;
}

/** Route `[id]` param as a positive integer, or 404. */
export function idParam(raw: string): number {
	const id = Number(raw);
	if (!Number.isInteger(id) || id < 1) error(404, 'Not found');
	return id;
}
