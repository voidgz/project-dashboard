export type Toast = { id: number; kind: 'ok' | 'error'; text: string };

export const toasts: Toast[] = $state([]);
let next = 0;

export function toast(text: string, kind: Toast['kind'] = 'ok') {
	const id = ++next;
	toasts.push({ id, kind, text });
	setTimeout(() => dismiss(id), kind === 'error' ? 7000 : 3000);
}

export function dismiss(id: number) {
	const i = toasts.findIndex((t) => t.id === id);
	if (i >= 0) toasts.splice(i, 1);
}
