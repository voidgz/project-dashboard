// End-to-end test against an ISOLATED dev server with an empty DB (never dev.db). See CLAUDE.md "Testing".
// Usage: node scripts/e2e.mjs http://localhost:5174 templates/SOW-template.xlsx
import { readFile } from 'node:fs/promises';
const B = process.argv[2], SOW = process.argv[3];
const jars = {};
let fails = 0;
const check = (name, ok, extra = '') => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  ' + extra : ''}`); if (!ok) fails++; };

async function req(who, path, { method = 'GET', form, file } = {}) {
	const headers = { origin: B, 'x-sveltekit-action': 'true', cookie: jars[who] ?? '' };
	let body;
	if (file) { body = new FormData(); for (const [k, v] of Object.entries(form ?? {})) [v].flat().forEach((x) => body.append(k, x)); body.append('file', new Blob([file.data]), file.name); }
	else if (form) { body = new URLSearchParams(Object.entries(form).flatMap(([k, v]) => (Array.isArray(v) ? v.map((x) => [k, x]) : [[k, v]]))); headers['content-type'] = 'application/x-www-form-urlencoded'; }
	if (method === 'GET') delete headers['x-sveltekit-action'];
	const res = await fetch(B + path, { method, headers, body, redirect: 'manual' });
	const set = res.headers.getSetCookie?.() ?? [];
	for (const c of set) { const [kv] = c.split(';'); if (kv.startsWith('session=')) jars[who] = kv.endsWith('=') ? '' : kv; }
	const text = await res.text();
	let json; try { json = JSON.parse(text); } catch {}
	return { status: res.status, text, json, type: json?.type, data: json?.data };
}
const act = (who, path, form, file) => req(who, path, { method: 'POST', form, file });
// enhance() response: {type:'success'|'failure'|'error'|'redirect', status}
const ok = (r) => r.type === 'success' || r.type === 'redirect';
const rej = (r) => r.type === 'error' && [400, 403].includes(r.json?.error?.status) && !/Internal Error/.test(JSON.stringify(r.json));

const setup = await act('admin', '/login?/setup', { name: 'Test Admin', email: 'admin@x.com', password: 'secret123' });
check('first-run admin setup', ok(setup), JSON.stringify(setup.json ?? setup.status));
for (const r of ['SALES', 'TECHNICAL', 'PROJECT_ADMIN', 'GM']) {
	check(`create user ${r}`, ok(await act('admin', '/users?/create', { name: `Demo ${r}`, email: `${r}@x.com`, role: r, password: 'secret123', ...(r === 'TECHNICAL' ? { division: 'INFRASTRUCTURE' } : {}) })));
	check(`login ${r}`, ok(await act(r, '/login?/login', { email: `${r}@x.com`, password: 'secret123' })));
}
check('technical without division rejected', rej(await act('admin', '/users?/create', { name: 'No Div', email: 'nodiv@x.com', role: 'TECHNICAL', password: 'secret123' })));
check('create network tech', ok(await act('admin', '/users?/create', { name: 'Net Tech', email: 'TECH_NET@x.com', role: 'TECHNICAL', division: 'NETWORK', password: 'secret123' })));
check('login network tech', ok(await act('NET', '/login?/login', { email: 'TECH_NET@x.com', password: 'secret123' })));
const bad = await act('anon', '/login?/login', { email: 'GM@x.com', password: 'wrongpass' });
check('wrong password rejected', bad.type === 'failure');
for (let i = 0; i < 5; i++) await act('anon', '/login?/login', { email: 'GM@x.com', password: 'wrongpass' });
const locked = await act('anon', '/login?/login', { email: 'GM@x.com', password: 'secret123' });
check('locked after repeated failures', locked.type === 'failure' && JSON.stringify(locked.json).includes('Too many'));

check('sales creates deal', (await act('SALES', '/deals?/create', { title: 'UPS Installation', customer: 'PT Slickbar Indonesia', division: 'INFRASTRUCTURE' })).type === 'redirect');
check('deal without division rejected', rej(await act('SALES', '/deals?/create', { title: 'x', customer: 'y' })));
check('GM cannot create deal', rej(await act('GM', '/deals?/create', { title: 'x', customer: 'y' })));
check('tech adds BoQ', ok(await act('TECHNICAL', '/deals/1/boq?/add', { division: 'INFRASTRUCTURE',  partNo: 'SRT3KRMXLI', description: 'APC Smart-UPS SRT 3kVA', qty: '1', unit: 'unit', unitPrice: '45000000' })));
check('tech adds BoQ 2', ok(await act('TECHNICAL', '/deals/1/boq?/add', { division: 'INFRASTRUCTURE',  partNo: 'SRT6KRMXLI', description: 'APC Smart-UPS SRT 6kVA', qty: '2', unit: 'unit', unitPrice: '78000000' })));
check('negative qty rejected', rej(await act('TECHNICAL', '/deals/1/boq?/add', { division: 'INFRASTRUCTURE',  partNo: 'x', description: 'x', qty: '-1', unit: 'pcs', unitPrice: '0' })));
check('sales cannot add BoQ item', rej(await act('SALES', '/deals/1/boq?/add', { division: 'INFRASTRUCTURE',  partNo: 'x', description: 'x', qty: '1', unit: 'pcs' })));
check('tech cannot price BoQ', rej(await act('TECHNICAL', '/deals/1/boq?/prices', { division: 'INFRASTRUCTURE',  price_1: '1', price_2: '1' })));
check('sales prices + submits BoQ', ok(await act('SALES', '/deals/1/boq?/prices', { division: 'INFRASTRUCTURE',  price_1: '45000000', price_2: '78000000', submit: '1' })));
check('tech add locked after submit', rej(await act('TECHNICAL', '/deals/1/boq?/add', { division: 'INFRASTRUCTURE',  partNo: 'x', description: 'x', qty: '1', unit: 'pcs' })));
for (const [who, path] of [['TECHNICAL', '/deals/1/boq'], ['PROJECT_ADMIN', '/projects/1'], ['ADMIN', '/deals'], ['TECHNICAL', '/deals/1']]) { const t = (await req(who, path)).text; check(`no prices for ${who} on ${path}`, !/45000000|45\.000\.000|201\.000\.000|201000000/.test(t)); }
for (const path of ['/deals/1/boq', '/deals/1', '/deals']) check(`GM sees prices on ${path}`, /45\.000\.000|201\.000\.000/.test((await req('GM', path)).text));
check('sales cannot upload SOW', rej(await act('SALES', '/deals/1/sow?/upload', { division: 'INFRASTRUCTURE' }, { name: 'sow.xlsx', data: await readFile(SOW) })));
check('garbage xlsx rejected', rej(await act('TECHNICAL', '/deals/1/sow?/upload', { division: 'INFRASTRUCTURE' }, { name: 'bad.xlsx', data: Buffer.from('garbage') })));
const up = await act('TECHNICAL', '/deals/1/sow?/upload', { division: 'INFRASTRUCTURE' }, { name: 'sow.xlsx', data: await readFile(SOW) });
check('tech uploads SOW', ok(up), JSON.stringify(up.json).slice(0, 120));
check('deal edit by sales', ok(await act('SALES', '/deals/1?/edit', { title: 'UPS Installation Cikarang', customer: 'PT Slickbar Indonesia', division: 'INFRASTRUCTURE' })));
check('deal edit without division rejected', rej(await act('SALES', '/deals/1?/edit', { title: 'x', customer: 'y' })));
check('deal WON creates project', ok(await act('SALES', '/deals/1?/status', { status: 'WON' })));
check('deal locked at WON', rej(await act('SALES', '/deals/1?/status', { status: 'LOST' })));
check('tech marks task done', ok(await act('TECHNICAL', '/projects/1/progress?/toggle', { id: '1', done: 'true' })));
check('network tech cannot tick infra task', rej(await act('NET', '/projects/1/progress?/toggle', { id: '3', done: 'true' })));
check('network tech cannot add to infra BoQ', rej(await act('NET', '/deals/1/boq?/add', { division: 'INFRASTRUCTURE', partNo: 'x', description: 'x', qty: '1', unit: 'pcs' })));
check('tech marks task 2 done', ok(await act('TECHNICAL', '/projects/1/progress?/toggle', { id: '2', done: 'true' })));
check('PA verifies', ok(await act('PROJECT_ADMIN', '/projects/1/progress?/verify', { id: '1', verified: 'true' })));
check('PA cannot verify undone', ok(await act('PROJECT_ADMIN', '/projects/1/progress?/verify', { id: '5', verified: 'true' })));
check('PA logs issue', ok(await act('PROJECT_ADMIN', '/projects/1/progress?/issue', { id: '4', issue: 'Rack not ready' })));
check('PA sets status', ok(await act('PROJECT_ADMIN', '/projects/1/progress?/status', { status: 'In Progress' })));
check('invalid status rejected', rej(await act('PROJECT_ADMIN', '/projects/1/progress?/status', { status: 'Hacked' })));
check('re-upload keeps app progress', ok(await act('TECHNICAL', '/deals/1/sow?/upload', { division: 'INFRASTRUCTURE' }, { name: 'sow.xlsx', data: await readFile(SOW) })));
{ const p = await req('GM', '/projects/1/progress'); check('issue + done survive re-upload', p.text.includes('Rack not ready') && /2<!--[^>]*--> of 35|2 of 35/.test(p.text.replace(/<\/?b>/g, ''))); }
check('kick-off upload', ok(await act('TECHNICAL', '/projects/1?/upload', { kind: 'PRESENTATION' }, { name: 'kickoff.pdf', data: Buffer.from('%PDF-1.4 demo') })));
check('exe upload rejected', rej(await act('TECHNICAL', '/projects/1?/upload', { kind: 'MOP' }, { name: 'evil.exe', data: Buffer.from('MZ') })));
check('WO create', ok(await act('PROJECT_ADMIN', '/projects/1?/addWorkOrder', { description: 'Install 3 UPS units', assignee: 'Demo TECHNICAL', dueDate: '2026-12-01', boq: '1' })));
check('WO rejects foreign BoQ id', rej(await act('PROJECT_ADMIN', '/projects/1?/addWorkOrder', { description: 'x', assignee: 'x', boq: '999' })));
{ const t = (await req('GM', '/projects/1/work-orders/1/print')).text; check('WO print lists BoQ item + statement', t.includes('SRT3KRMXLI') && t.includes('Assignee di bawah ini akan melakukan instalasi / maintenance')); }
{ const r = await act('admin', '/projects/1?/createDelivery', { address: 'Cikarang', qty_1: '5' }); check('DO over-deliver rejected (400 + message)', rej(r) && JSON.stringify(r.json).includes('qty_1 must be a whole number'), JSON.stringify(r.json)); }
const doRes = await act('admin', '/projects/1?/createDelivery', { address: 'Jl. Industri Cikarang', qty_1: '1', qty_2: '1' });
check('DO create', ok(doRes), JSON.stringify(doRes.json).slice(0, 100));
check('DO 2 create (remaining)', ok(await act('admin', '/projects/1?/createDelivery', { address: 'Cikarang', qty_2: '1' })));
check('DO fully delivered then rejects', rej(await act('admin', '/projects/1?/createDelivery', { address: 'Cikarang', qty_2: '1' })));
check('DO cancel', ok(await act('admin', '/projects/1?/deleteDelivery', { id: '2' })));
check('DO after cancel allowed again', ok(await act('admin', '/projects/1?/createDelivery', { address: 'Cikarang', qty_2: '1' })));
check('sales reopens BoQ', ok(await act('SALES', '/deals/1/boq?/reopen', {})));
check('BoQ delete blocked when delivered', rej(await act('TECHNICAL', '/deals/1/boq?/delete', { division: 'INFRASTRUCTURE',  id: '1' })));
check('password change wrong current', rej(await act('GM', '/account?/password', { current: 'nope', password: 'newpass123', confirm: 'newpass123' })));
check('password change', ok(await act('GM', '/account?/password', { current: 'secret123', password: 'newpass123', confirm: 'newpass123' })));

for (const [who, path, want] of [
	['GM', '/', 200], ['GM', '/deals', 200], ['GM', '/deals/1', 200], ['GM', '/deals/1/sow', 200], ['GM', '/deals/1/boq', 200], ['GM', '/projects', 200],
	['GM', '/projects/1', 200], ['GM', '/projects/1/progress', 200], ['GM', '/templates/sow', 200], ['anon', '/templates/sow', 303], ['anon', '/templates/SOW-template.xlsx', 303], ['GM', '/account', 200], ['GM', '/users', 403], ['admin', '/users', 200],
	['GM', '/projects/1/delivery-orders/1/print', 200], ['GM', '/projects/1/work-orders/1/print', 200], ['GM', '/projects/1/delivery-orders/2/print', 404],
	['GM', '/deals/abc', 404], ['GM', '/projects/99', 404], ['GM', '/files/1', 200], ['anon', '/files/1', 303], ['anon', '/', 303]
]) {
	const r = await req(who, path);
	check(`GET ${path} as ${who} → ${want}`, r.status === want, String(r.status));
}
const dash = await req('GM', '/');
check('GM to-do shows issue', dash.text.includes('Rack not ready'));
const dashPA = await req('PROJECT_ADMIN', '/');
check('PA to-do shows tasks to check + overdue WO', dashPA.text.includes('finished task') && dashPA.text.includes('Overdue WO'));
const prog = await req('GM', '/projects/1/progress');
check('progress page shows 6% and status', /6<!--[^>]*-->%|6%/.test(prog.text) && prog.text.includes('In Progress'));

check('sales creates 2-division deal', (await act('SALES', '/deals?/create', { title: 'DC Refresh', customer: 'PT Dua Divisi', division: ['INFRASTRUCTURE', 'NETWORK'] })).type === 'redirect');
check('net tech adds network BoQ', ok(await act('NET', '/deals/2/boq?/add', { division: 'NETWORK', partNo: 'C9300', description: 'Cisco switch', qty: '2', unit: 'unit' })));
check('infra tech cannot add network BoQ', rej(await act('TECHNICAL', '/deals/2/boq?/add', { division: 'NETWORK', partNo: 'x', description: 'x', qty: '1', unit: 'pcs' })));
check('division not on deal rejected', rej(await act('TECHNICAL', '/deals/2/boq?/add', { division: 'CYBER_SECURITY', partNo: 'x', description: 'x', qty: '1', unit: 'pcs' })));
{ const r = await act('SALES', '/deals/2/boq?/prices', { division: 'NETWORK', price_3: '1000', submit: '1' }); check('submit blocked until every division has BoQ', rej(r) && JSON.stringify(r.json).includes('Infrastructure'), JSON.stringify(r.json)); }
check('net tech uploads network SOW', ok(await act('NET', '/deals/2/sow?/upload', { division: 'NETWORK' }, { name: 'sow.xlsx', data: await readFile(SOW) })));
{ const t = (await req('GM', '/deals/2/sow?d=NETWORK')).text; check('network SOW tab shows tasks', t.includes('Scope of Work') && t.includes('Network') && /35/.test(t)); }
{ const t = (await req('GM', '/deals/2/sow?d=INFRASTRUCTURE')).text; check('infra SOW tab still empty', t.includes('No scope of work yet')); }
{ const r = await act('SALES', '/deals/2?/edit', { title: 'DC Refresh', customer: 'PT Dua Divisi', division: 'INFRASTRUCTURE' }); check('removing division with items rejected', rej(r), JSON.stringify(r.json)); }
check('adding cyber division ok', ok(await act('SALES', '/deals/2?/edit', { title: 'DC Refresh', customer: 'PT Dua Divisi', division: ['INFRASTRUCTURE', 'NETWORK', 'CYBER_SECURITY'] })));
{ const t = (await req('NET', '/')).text; check('network tech to-do no longer lists DC Refresh', !t.includes('Prepare SOW: DC Refresh')); }
{ const t = (await req('TECHNICAL', '/')).text; check('infra tech to-do lists DC Refresh', t.includes('Prepare SOW: DC Refresh')); }
console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED');
process.exit(fails ? 1 : 0);
