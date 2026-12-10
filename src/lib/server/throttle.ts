// Failed-login throttle. shortcut: in-memory per process, resets on restart; move to the DB if running several instances.
const failures = new Map<string, { count: number; until: number }>();
export const MAX_FAILURES = 5;
const LOCK_MS = 15 * 60_000;

/** Minutes left on a lock for this key, or 0. */
export function loginLocked(key: string, now = Date.now()): number {
	const f = failures.get(key);
	if (!f || f.count < MAX_FAILURES) return 0;
	if (now > f.until) {
		failures.delete(key);
		return 0;
	}
	return Math.ceil((f.until - now) / 60_000);
}

export function loginFailed(key: string, now = Date.now()) {
	const f = failures.get(key);
	const count = f && now <= f.until ? f.count + 1 : 1;
	failures.set(key, { count, until: now + LOCK_MS });
}

export const loginSucceeded = (key: string) => failures.delete(key);
