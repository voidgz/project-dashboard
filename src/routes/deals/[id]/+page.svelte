<script lang="ts">
	import { enhance } from '$app/forms';
	import { submit } from '#lib/submit.ts';
	import { can } from '#lib/roles.ts';
	import { date, money } from '#lib/format.ts';
	import Icon from '#lib/Icon.svelte';
	import DivisionPicker from '#lib/DivisionPicker.svelte';
	let { data } = $props();
	const d = $derived(data.deal);
	const steps = $derived([
		['Deal created', true, `by ${d.owner.name}`],
		['Scope of Work', d._count.sowItems > 0, `${d._count.sowItems} tasks`],
		['Bill of Quantity', !!d.boqSubmittedAt, `${d._count.boqItems} items · ${d.boqSubmittedAt ? 'submitted' : d._count.boqItems ? 'waiting for pricing' : 'not started'}`],
		['Deal won', d.status === 'WON', d.status],
		['Project', !!d.project, d.project ? `${data.progress}% · ${d.project.status}` : 'created when won']
	] as const);
</script>

<div class="stack">
	<div class="card">
		<h3 style="margin-bottom: 18px">Workflow</h3>
		<ol class="steps">
			{#each steps as [label, done, hint]}
				<li class:done><span class="dot">{#if done}<Icon name="check" size={14} />{/if}</span><b>{label}</b><small>{hint}</small></li>
			{/each}
		</ol>
	</div>

	<div class="grid">
		<a class="card action" href="/deals/{d.id}/sow">
			<span class="ico"><Icon name="list" size={22} /></span>
			<span><b>Scope of Work</b><small>{d._count.sowItems} tasks · prepared by Technical</small></span>
			<Icon name="arrow" size={16} />
		</a>
		<a class="card action" href="/deals/{d.id}/boq">
			<span class="ico"><Icon name="box" size={22} /></span>
			<span><b>Bill of Quantity</b><small>{d._count.boqItems} items{data.value !== null ? ` · total ${money(data.value)}` : ''} · {d.boqSubmittedAt ? 'submitted by Sales' : 'not submitted'}</small></span>
			<Icon name="arrow" size={16} />
		</a>
	</div>

	<div class="card">
		<h3 style="margin-bottom: 12px">Deal status</h3>
		<p class="muted" style="margin: 0 0 12px">Created {date(d.createdAt)}. Setting the status to <b>WON</b> automatically creates the project.</p>
		{#if can(data.user?.role, 'deal.edit')}
			<form method="post" use:enhance={submit()} action="?/status" class="status">
				{#each ['OPEN', 'WON', 'LOST'] as const as s}
					<button name="status" value={s} class={d.status === s ? '' : 'secondary'} aria-pressed={d.status === s} disabled={!!d.project && s !== 'WON'}>{s}</button>
				{/each}
			</form>
			{#if d.project}<p class="muted" style="margin: 10px 0 0">Locked: a project already runs on this deal.</p>{/if}
		{:else}
			<span class="badge {d.status}">{d.status}</span>
		{/if}
	</div>

	{#if can(data.user?.role, 'deal.edit')}
		<details class="card">
			<summary><b>Edit deal details</b></summary>
			<form method="post" use:enhance={submit()} action="?/edit" class="form-grid" style="margin-top: 14px">
				<label class="field">Deal title <input name="title" value={d.title} required /></label>
				<label class="field">Customer <input name="customer" value={d.customer} required /></label>
				<DivisionPicker checked={d.divisions.map((x) => x.division)} />
				<div><button>Save changes</button></div>
			</form>
		</details>
	{/if}
</div>

<style>
	.steps { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; counter-reset: s; }
	.steps li { position: relative; display: flex; flex-direction: column; align-items: center; text-align: center; gap: 4px; font-size: 13px; }
	.steps li:not(:last-child)::after { content: ''; position: absolute; top: 14px; left: calc(50% + 18px); right: calc(-50% + 18px); height: 2px; background: var(--line); }
	.steps li.done:not(:last-child)::after { background: var(--green); }
	.dot { width: 30px; height: 30px; border-radius: 50%; border: 2px solid var(--line); background: #fff; display: grid; place-items: center; color: #fff; }
	.done .dot { background: var(--green); border-color: var(--green); }
	.steps small { color: var(--muted); }
	.action { display: flex; align-items: center; gap: 14px; color: var(--ink); transition: transform .15s, box-shadow .15s; }
	.action:hover { text-decoration: none; transform: translateY(-2px); box-shadow: 0 8px 24px rgba(16, 24, 40, .1); }
	.action > span:nth-child(2) { flex: 1; }
	.action b { display: block; font-size: 16px; }
	.action small { color: var(--muted); }
	.ico { width: 48px; height: 48px; border-radius: 10px; background: var(--brand-soft); color: var(--brand); display: grid; place-items: center; }
	.status { display: flex; gap: 8px; }
	summary { cursor: pointer; }
	@media (max-width: 700px) { .steps { grid-template-columns: 1fr; } .steps li:not(:last-child)::after { display: none; } }
</style>
