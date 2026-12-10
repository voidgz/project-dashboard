<script lang="ts">
	import { enhance } from '$app/forms';
	import { submit } from '#lib/submit.ts';
	import { can, DIVISION_LABEL } from '#lib/roles.ts';
	import { date, money } from '#lib/format.ts';
	import PageHeader from '#lib/PageHeader.svelte';
	import Icon from '#lib/Icon.svelte';
	import DivisionPicker from '#lib/DivisionPicker.svelte';
	let { data } = $props();
	let filter = $state<'ALL' | 'OPEN' | 'WON' | 'LOST'>('ALL');
	let q = $state('');
	const showValue = $derived(can(data.user?.role, 'boq.viewPrice'));
	const shown = $derived(
		data.deals.filter(
			(d) => (filter === 'ALL' || d.status === filter) && `${d.title} ${d.customer} ${d.owner.name} ${d.divisions.map((x) => DIVISION_LABEL[x.division]).join(" ")}`.toLowerCase().includes(q.trim().toLowerCase())
		)
	);
	const count = (s: string) => (s === 'ALL' ? data.deals.length : data.deals.filter((d) => d.status === s).length);
</script>

<main class="stack">
	<PageHeader title="Deals" subtitle="Sales opportunities. Technical prepares the Scope of Work and Bill of Quantity; a won deal becomes a project." />

	{#if can(data.user?.role, 'deal.edit')}
		<form method="post" use:enhance={submit()} action="?/create" class="card">
			<h3 style="margin-bottom: 12px">New deal</h3>
			<div class="form-grid">
				<label class="field">Deal title <input name="title" required placeholder="e.g. UPS installation 2027" /></label>
				<label class="field">Customer <input name="customer" required placeholder="e.g. PT Maju Jaya" /></label>
				<DivisionPicker />
				<div><button><Icon name="plus" size={16} /> Create deal</button></div>
			</div>
		</form>
	{/if}

	<div class="card">
		<div class="card-head">
			<input class="search" type="search" bind:value={q} placeholder="Search deal, customer or sales…" aria-label="Search deals" />
			<div class="filters" role="group" aria-label="Filter by status">
				{#each ['ALL', 'OPEN', 'WON', 'LOST'] as const as f}
					<button class="sm {filter === f ? '' : 'secondary'}" aria-pressed={filter === f} onclick={() => (filter = f)}>{f} <span class="n">{count(f)}</span></button>
				{/each}
			</div>
		</div>
		<div class="table-wrap">
			<table>
				<thead><tr><th>Deal</th><th>Customer</th><th>Status</th><th>Sales</th><th class="num">SOW</th><th class="num">BoQ</th>{#if showValue}<th class="num">Value</th>{/if}<th>Project</th><th>Created</th></tr></thead>
				<tbody>
					{#each shown as d (d.id)}
						<tr>
							<td><a href="/deals/{d.id}"><b>{d.title}</b></a><small class="divs">{d.divisions.map((x) => DIVISION_LABEL[x.division]).join(" · ")}</small></td>
							<td>{d.customer}</td>
							<td><span class="badge {d.status}">{d.status}</span></td>
							<td>{d.owner.name}</td>
							<td class="num">{d._count.sowItems}</td>
							<td class="num">{d.boqCount}</td>
							{#if showValue}<td class="num">{d.value ? money(d.value) : '—'}</td>{/if}
							<td>{#if d.project}<a href="/projects/{d.project.id}">Open →</a>{:else}<span class="muted">—</span>{/if}</td>
							<td class="muted">{date(d.createdAt)}</td>
						</tr>
					{:else}
						<tr><td colspan="9" class="empty">{data.deals.length ? 'No deals match your search.' : 'No deals yet.'}</td></tr>
					{/each}
				</tbody>
			</table>
		</div>
	</div>
</main>

<style>
	.divs { display: block; color: var(--muted); font-size: 12px; margin-top: 2px; }
	.filters { display: flex; gap: 6px; flex-wrap: wrap; }
	.search { flex: 1; max-width: 360px; }
	.n { opacity: .7; font-weight: 500; }
</style>
