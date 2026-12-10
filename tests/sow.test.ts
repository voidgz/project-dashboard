import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { parseSow, endDate } from '../src/lib/sow.ts';
import { readSowXlsx } from '../src/lib/server/sow-xlsx.ts';

test('parses the real SOW template', async () => {
	const buf = await readFile(new URL('../templates/SOW-template.xlsx', import.meta.url));
	const sow = await readSowXlsx(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
	assert.equal(sow.site, 'Cikarang');
	assert.equal(sow.pic, 'Faqi Bachtiar');
	assert.deepEqual([...new Set(sow.tasks.map((t) => t.phase))], ['Delivery to PT Slickbar Indonesia', 'Installation', 'Report & Documentation']);
	assert.equal(sow.tasks.length, 35);
	const install = sow.tasks.find((t) => t.task === 'Configure network')!;
	assert.equal(install.group, 'UPS SRT6KRMXLI Installation');
	assert.equal(install.assignee, 'Faqi Bachtiar');
	assert.equal(install.days, 2);
	assert.equal(endDate(install)?.toISOString().slice(0, 10), '2026-12-16');
	assert.equal(sow.tasks.at(-1)!.task, 'BAST');
	assert.equal(sow.exclusions.length, 17);
	assert.equal(sow.exclusions[0], 'Electrical Panel');
});

test('unnamed tasks get a readable name, sub-group colon is trimmed', () => {
	const sow = parseSow([
		['TASK', 'Assigned To', 'Task Progress', 'Milestone'],
		['Delivery', null, null, '=COUNTIF(C3:C3,"true")'],
		[null, 'Budi', true],
		['TV Installation :'],
		['Mount TV', 'Budi', 'FALSE']
	]);
	assert.equal(sow.tasks[0].task, 'Delivery – item 1');
	assert.equal(sow.tasks[0].done, true);
	assert.equal(sow.tasks[1].group, 'TV Installation');
	assert.equal(sow.tasks[1].done, false);
});

test('rejects sheets without the template header', () => {
	assert.throws(() => parseSow([['foo'], ['bar']]), /TASK/);
});

test('re-upload keeps app progress for matching tasks', async () => {
	const { mergeProgress } = await import('../src/lib/sow.ts');
	const base = { position: 0, assignee: null, startDate: null, days: null, issue: null, group: 'UPS A', phase: 'Installation' };
	const merged = mergeProgress(
		[{ ...base, task: 'Power-on', done: false }, { ...base, task: 'New task', done: false }, { ...base, task: 'Mount', done: true, issue: 'from sheet' }],
		[
			{ phase: 'installation', group: 'UPS A', task: 'power-on', done: true, verified: true, issue: 'late cable' },
			{ phase: 'Installation', group: 'UPS A', task: 'Mount', done: false, verified: false, issue: null },
			{ phase: 'Installation', group: 'UPS B', task: 'New task', done: true, verified: true, issue: null }
		]
	);
	assert.deepEqual(merged.map((t) => [t.task, t.done, t.verified, t.issue]), [
		['Power-on', true, true, 'late cable'],
		['New task', false, false, null],
		['Mount', true, false, 'from sheet']
	]);
});

test('phases are prefixed by division only when a deal has several', async () => {
	const { divisionPhases } = await import('../src/lib/sow.ts');
	const one = [{ phase: 'Installation', division: 'NETWORK' as const }];
	assert.equal(divisionPhases(one)[0].phase, 'Installation');
	const two = [...one, { phase: '', division: 'CYBER_SECURITY' as const }];
	assert.deepEqual(divisionPhases(two).map((i) => i.phase), ['Network · Installation', 'Cyber Security · General']);
});
