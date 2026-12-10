import { test } from 'node:test';
import assert from 'node:assert/strict';
import { priced, boqValue } from '../src/lib/server/boq.ts';

const items = [{ id: 1, qty: 2, unitPrice: 1000 }, { id: 2, qty: 1, unitPrice: 500 }];

test('prices only reach Sales and GM', () => {
	for (const r of ['TECHNICAL', 'PROJECT_ADMIN', 'ADMIN', undefined] as const) {
		assert.ok(priced(r, items).every((i) => !('unitPrice' in i)), String(r));
		assert.equal(boqValue(r, items), null);
	}
	for (const r of ['SALES', 'GM'] as const) {
		assert.equal(priced(r, items)[0].unitPrice, 1000);
		assert.equal(boqValue(r, items), 2500);
	}
});
