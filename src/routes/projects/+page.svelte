<script lang="ts">
	import { date } from '#lib/format.ts';
	import PageHeader from '#lib/PageHeader.svelte';
	let { data } = $props();
</script>

<main class="stack">
	<PageHeader title="Projects" subtitle="Created automatically when a deal is won." />
	<div class="cards">
		{#each data.projects as p}
			<a class="card project" href="/projects/{p.id}">
				<div class="top"><b>{p.name}</b><span class="badge {p.status === 'Complete' ? 'green' : p.status === 'Pending' ? '' : 'blue'}">{p.status}</span></div>
				<span class="muted">{p.deal.customer}{p.deal.site ? ` · ${p.deal.site}` : ''}</span>
				<div class="prog"><div class="progress"><div style="width: {p.progress}%"></div></div><b>{p.progress}%</b></div>
				<div class="meta">
					<span><b>{p._count.workOrders}</b> work orders</span>
					<span><b>{p._count.deliveryOrders}</b> deliveries</span>
					<span class="muted">since {date(p.createdAt)}</span>
				</div>
			</a>
		{:else}
			<div class="card empty">No projects yet. Mark a deal as <b>WON</b> to create one.</div>
		{/each}
	</div>
</main>

<style>
	.cards { display: grid; gap: 20px; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); }
	.project { display: flex; flex-direction: column; gap: 10px; color: var(--ink); transition: transform .15s, box-shadow .15s; }
	.project:hover { text-decoration: none; transform: translateY(-2px); box-shadow: 0 8px 24px rgba(16, 24, 40, .1); }
	.top { display: flex; justify-content: space-between; gap: 8px; align-items: flex-start; font-size: 16px; }
	.prog { display: flex; align-items: center; gap: 10px; }
	.prog .progress { flex: 1; }
	.meta { display: flex; gap: 14px; font-size: 13px; border-top: 1px solid var(--line); padding-top: 10px; flex-wrap: wrap; }
</style>
