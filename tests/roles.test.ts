import { test } from 'node:test';
import assert from 'node:assert/strict';
import { can, ROLES } from '../src/lib/roles.ts';

test('GM is read-only', () => {
	for (const a of ['deal.edit', 'boq.edit', 'sow.edit', 'delivery.create', 'user.manage'] as const)
		assert.equal(can('GM', a), false);
});

test('each workflow step belongs to the right role', () => {
	assert.ok(can('SALES', 'deal.edit'));
	assert.ok(can('TECHNICAL', 'boq.edit'));
	assert.ok(can('TECHNICAL', 'sow.edit'));
	assert.ok(can('PROJECT_ADMIN', 'project.status'));
	assert.ok(can('PROJECT_ADMIN', 'sow.verify'));
	assert.ok(can('ADMIN', 'delivery.create'));
	assert.equal(can('SALES', 'boq.edit'), false);
	assert.ok(can('SALES', 'boq.price'));
	assert.equal(can('TECHNICAL', 'boq.price'), false);
	for (const r of ['TECHNICAL', 'PROJECT_ADMIN', 'ADMIN'] as const) assert.equal(can(r, 'boq.viewPrice'), false);
	assert.ok(can('GM', 'boq.viewPrice'));
	assert.equal(can('TECHNICAL', 'sow.verify'), false);
	assert.equal(can(undefined, 'deal.edit'), false);
	assert.equal(ROLES.length, 5);
});
