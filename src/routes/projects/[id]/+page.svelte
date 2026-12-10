<script lang="ts">
	import { enhance } from '$app/forms';
	import { submit } from '#lib/submit.ts';
	import { can } from '#lib/roles.ts';
	import { date } from '#lib/format.ts';
	import { pct } from '#lib/sow.ts';
	import { byPhase } from '#lib/SowPhases.svelte';
	import BoqTable from '#lib/BoqTable.svelte';
	import PageHeader from '#lib/PageHeader.svelte';
	import Icon from '#lib/Icon.svelte';
	let { data } = $props();
	const role = $derived(data.user?.role);
	const p = $derived(data.project);
	const sow = $derived(p.deal.sowItems);
	const sowDone = $derived(sow.filter((s) => s.done).length);
	const progress = $derived(pct(sowDone, sow.length));
	const startOfToday = new Date(new Date().toDateString());
	const phases = $derived(byPhase(sow));
	const docTypes = [
		['PRESENTATION', 'Kick-off Meeting Presentation', 'present'],
		['MOP', 'Method of Procedure (MoP)', 'file']
	] as const;
	const sections = [['documents', 'Kick-off & MoP'], ['sow', 'Scope of Work'], ['workorders', 'Work Orders'], ['delivery', 'BoQ & Delivery']];
</script>

<main class="stack">
	<PageHeader title={p.name} subtitle="{p.deal.customer}{p.deal.site ? ` · ${p.deal.site}` : ''} · project since {date(p.createdAt)}" back={['/projects', 'All projects']}>
		{#snippet actions()}<span class="badge blue" style="font-size: 13px; padding: 5px 14px">{p.status}</span><a class="btn secondary" href="/deals/{p.deal.id}"><Icon name="deal" size={16} /> View deal</a><a class="btn" href="/projects/{p.id}/progress"><Icon name="project" size={16} /> Progress</a>{/snippet}
	</PageHeader>

	<div class="summary">
		<div class="card">
			<span class="muted">SOW progress</span>
			<div class="big">{progress}%</div>
			<div class="progress"><div style="width: {progress}%"></div></div>
			<a class="muted" href="/projects/{p.id}/progress">Open progress page →</a>
		</div>
		<div class="card"><span class="muted">Scope of work</span><div class="big">{sowDone}/{sow.length}</div><span class="muted">tasks done</span></div>
		<div class="card"><span class="muted">Work orders</span><div class="big">{p.workOrders.filter((w) => !w.done).length}</div><span class="muted">open of {p.workOrders.length}</span></div>
		<div class="card"><span class="muted">Delivery orders</span><div class="big">{p.deliveryOrders.length}</div><span class="muted">{data.boq.filter((b) => b.remaining > 0).length} BoQ items still to deliver</span></div>
	</div>

	<nav class="tabs" aria-label="Project sections">
		{#each sections as [id, label]}<a href="#{id}">{label}</a>{/each}
	</nav>

	<section id="documents" class="grid">
		{#each docTypes as [kind, label, icon]}
			{@const docs = p.documents.filter((d) => d.kind === kind)}
			<div class="card">
				<div class="card-head">
					<h2 class="with-ico"><span class="ico"><Icon name={icon} size={20} /></span>{label}</h2>
					{#if docs.length}<span class="badge green"><Icon name="check" size={12} /> Submitted</span>{:else}<span class="badge amber">Pending</span>{/if}
				</div>
				{#each docs as d, i}
					<a class="doc" href="/files/{d.id}" download={d.filename}>
						<Icon name="file" size={16} /><span>{d.filename}</span>
						{#if i === 0}<span class="badge blue">Latest</span>{/if}
						<small class="muted">{d.uploadedBy.name} · {date(d.createdAt)}</small>
					</a>
				{:else}
					<p class="muted">Not submitted yet.</p>
				{/each}
				{#if can(role, 'doc.upload')}
					<form method="post" use:enhance={submit()} action="?/upload" enctype="multipart/form-data" class="form-panel upload">
						<input type="hidden" name="kind" value={kind} />
						<input name="file" type="file" required aria-label="{label} file" accept=".pdf,.ppt,.pptx,.doc,.docx,.xls,.xlsx,.vsd,.vsdx,.png,.jpg,.jpeg" />
						<button><Icon name="upload" size={16} /> Submit {kind === 'MOP' ? 'MoP' : 'presentation'}</button>
					</form>
				{/if}
			</div>
		{/each}
	</section>

	<section id="sow" class="card">
		<div class="card-head">
			<div><h2>Scope of Work</h2><p class="muted" style="margin: 4px 0 0">{sowDone}/{sow.length} tasks done. Tick tasks and log issues on the progress page.</p></div>
			<a class="btn" href="/projects/{p.id}/progress"><Icon name="project" size={16} /> Open progress</a>
		</div>
		{#each phases as ph}
			{@const v = pct(ph.done, ph.tasks.length)}
			<div class="phase-line"><span>{ph.phase || 'General'}</span><div class="progress"><div style="width: {v}%"></div></div><b>{v}%</b></div>
		{:else}
			<p class="muted">No SOW yet. Technical submits it on the <a href="/deals/{p.deal.id}/sow">deal</a>.</p>
		{/each}
	</section>

	<section id="workorders" class="card">
		<div class="card-head"><h2>Work Orders</h2></div>
		<div class="table-wrap">
			<table>
				<thead><tr><th>WO</th><th>Description</th><th>Assignee</th><th>Due</th><th>Status</th><th></th></tr></thead>
				<tbody>
					{#each p.workOrders as w}
						<tr>
							<td><a href="/projects/{p.id}/work-orders/{w.id}/print" title="Print work order"><b>WO-{String(w.id).padStart(4, '0')}</b></a></td>
							<td>{w.description}{#if w.boqItems.length}<small class="wo-items">BoQ: {w.boqItems.map((b) => b.partNo).join(', ')}</small>{/if}</td><td>{w.assignee}</td><td>{w.dueDate ? date(w.dueDate) : '—'} {#if !w.done && w.dueDate && new Date(w.dueDate) < startOfToday}<span class="badge amber">Overdue</span>{/if}</td>
							<td>
								{#if can(role, 'workorder.edit')}
									<form method="post" use:enhance={submit()} action="?/toggleWorkOrder" class="inline">
										<input type="hidden" name="id" value={w.id} /><input type="hidden" name="done" value={String(!w.done)} />
										<button class="chip" class:on={w.done} aria-pressed={w.done}>{#if w.done}<Icon name="check" size={14} /> Done{:else}Open{/if}</button>
									</form>
								{:else}<span class="badge {w.done ? 'green' : 'blue'}">{w.done ? 'Done' : 'Open'}</span>{/if}
							</td>
							<td class="num nowrap">
								<a class="btn secondary sm" href="/projects/{p.id}/work-orders/{w.id}/print"><Icon name="file" size={14} /> Print / PDF</a>
								{#if can(role, 'workorder.edit')}<form method="post" use:enhance={submit()} action="?/deleteWorkOrder" class="inline" data-confirm="Delete WO-{String(w.id).padStart(4, '0')}?"><input type="hidden" name="id" value={w.id} /><button class="danger-ghost sm">Delete</button></form>{/if}
							</td>
						</tr>
					{:else}
						<tr><td colspan="6" class="empty">No work orders yet.</td></tr>
					{/each}
				</tbody>
			</table>
		</div>
		{#if can(role, 'workorder.edit')}
			<form method="post" use:enhance={submit()} action="?/addWorkOrder" class="form-panel">
				<h3>New work order</h3>
				<div class="form-grid">
					<label class="field" style="grid-column: span 2">Description <input name="description" required /></label>
					<label class="field">Assignee <input name="assignee" required /></label>
					<label class="field">Due date <input name="dueDate" type="date" /></label>
				</div>
				{#if data.boq.length}
					<fieldset class="pick">
						<legend>BoQ items to install / maintain <span class="muted">(optional)</span></legend>
						{#each data.boq as b}
							<label><input type="checkbox" name="boq" value={b.id} /> <b>{b.partNo}</b> {b.description} <span class="muted">· {b.qty} {b.unit}</span></label>
						{/each}
					</fieldset>
				{/if}
				<div class="form-actions">
					<div><button><Icon name="plus" size={16} /> Create</button></div>
				</div>
			</form>
		{/if}
	</section>

	<section id="delivery" class="card">
		<div class="card-head"><h2>Bill of Quantity</h2><a class="muted" href="/deals/{p.deal.id}/boq">Edit on deal</a></div>
		<BoqTable items={data.boq} />

		<h2 style="margin: 28px 0 14px">Delivery Orders</h2>
		<div class="stack">
			{#each p.deliveryOrders as o}
				<div class="do">
					<div class="do-head"><b><Icon name="truck" size={16} /> DO-{String(o.id).padStart(5, '0')}</b><span class="muted">{date(o.createdAt)} · {o.address}</span><span class="nowrap">
						<a class="btn secondary sm" href="/projects/{p.id}/delivery-orders/{o.id}/print"><Icon name="file" size={14} /> Print / PDF</a>
						{#if can(role, 'delivery.create')}<form method="post" use:enhance={submit()} action="?/deleteDelivery" class="inline" data-confirm="Cancel DO-{String(o.id).padStart(5, '0')}? Its quantities become deliverable again."><input type="hidden" name="id" value={o.id} /><button class="danger-ghost sm">Cancel DO</button></form>{/if}
					</span></div>
					<div class="table-wrap">
						<table>
							<thead><tr><th>Part No.</th><th>Description</th><th class="num">Qty</th></tr></thead>
							<tbody>{#each o.items as it}<tr><td><b>{it.boqItem.partNo}</b></td><td>{it.boqItem.description}</td><td class="num">{it.qty} {it.boqItem.unit}</td></tr>{/each}</tbody>
						</table>
					</div>
				</div>
			{:else}
				<p class="muted">No delivery orders yet.</p>
			{/each}
		</div>

		{#if can(role, 'delivery.create') && data.boq.some((b) => b.remaining > 0)}
			<form method="post" use:enhance={submit()} action="?/createDelivery" class="form-panel" data-confirm="Create this delivery order?">
				<h3>New delivery order</h3>
				<div class="table-wrap">
					<table>
						<thead><tr><th>Part No.</th><th>Description</th><th class="num">Remaining</th><th class="num">Deliver now</th></tr></thead>
						<tbody>
							{#each data.boq.filter((b) => b.remaining > 0) as b}
								<tr>
									<td><b>{b.partNo}</b></td><td>{b.description}</td><td class="num">{b.remaining} {b.unit}</td>
									<td class="num"><input name="qty_{b.id}" type="number" min="0" max={b.remaining} value="0" aria-label="Quantity for {b.partNo}" style="width: 90px" /></td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
				<div class="form-grid" style="grid-template-columns: 1fr auto; margin-top: 12px">
					<label class="field">Delivery address <input name="address" required /></label>
					<button><Icon name="truck" size={16} /> Create delivery order</button>
				</div>
			</form>
		{/if}
	</section>
</main>

<style>
	.wo-items { display: block; color: var(--muted); font-size: 12px; margin-top: 2px; }
	.pick { border: 1px solid var(--line, #e4e7ec); border-radius: 10px; padding: 10px 14px; margin: 14px 0 0; display: grid; gap: 6px; }
	.pick legend { font-weight: 600; font-size: 13px; padding: 0 6px; }
	.pick label { display: flex; gap: 8px; align-items: center; font-size: 13px; cursor: pointer; }
	.form-actions { display: flex; justify-content: flex-end; margin-top: 12px; }
	.summary { display: grid; gap: 16px; grid-template-columns: 1.4fr 1fr 1fr 1fr; }
	.summary .card { display: flex; flex-direction: column; gap: 6px; }
	.big { font-size: 30px; font-weight: 800; }
	.phase-line { display: grid; grid-template-columns: 220px 1fr 48px; gap: 12px; align-items: center; margin: 10px 0; font-size: 14px; }
	.phase-line b { text-align: right; }
	@media (max-width: 600px) { .phase-line { grid-template-columns: 1fr 48px; } .phase-line .progress { grid-column: 1 / -1; grid-row: 2; } }
	.tabs { margin: 0; position: sticky; top: 72px; z-index: 5; }
	section { scroll-margin-top: 140px; }
	.with-ico { display: flex; align-items: center; gap: 10px; }
	.ico { width: 38px; height: 38px; border-radius: 10px; background: var(--brand-soft); color: var(--brand); display: grid; place-items: center; }
	.doc { display: flex; align-items: center; gap: 8px; padding: 10px 12px; border: 1px solid var(--line); border-radius: 8px; margin-bottom: 8px; color: var(--ink); flex-wrap: wrap; }
	.doc:hover { border-color: var(--blue); text-decoration: none; }
	.doc span:first-of-type { font-weight: 600; }
	.doc small { margin-left: auto; }
	.upload { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
	.upload input[type='file'] { flex: 1; background: #fff; }
	.do { border: 1px solid var(--line); border-radius: 10px; padding: 14px; }
	.do-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 10px; flex-wrap: wrap; }
	.do-head b { display: flex; align-items: center; gap: 6px; }
	@media (max-width: 900px) { .summary { grid-template-columns: 1fr 1fr; } }
</style>
