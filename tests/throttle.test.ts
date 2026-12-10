import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loginFailed, loginLocked, loginSucceeded, MAX_FAILURES } from '../src/lib/server/throttle.ts';

test('locks after repeated failures, unlocks after 15 min or success', () => {
	const t0 = 1_000_000;
	for (let i = 0; i < MAX_FAILURES - 1; i++) loginFailed('a', t0);
	assert.equal(loginLocked('a', t0), 0);
	loginFailed('a', t0);
	assert.equal(loginLocked('a', t0), 15);
	assert.equal(loginLocked('a', t0 + 16 * 60_000), 0);
	for (let i = 0; i < MAX_FAILURES; i++) loginFailed('b', t0);
	loginSucceeded('b');
	assert.equal(loginLocked('b', t0), 0);
	assert.equal(loginLocked('other', t0), 0);
});
