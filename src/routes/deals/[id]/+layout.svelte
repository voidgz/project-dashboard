<script lang="ts">
	import { page } from '$app/state';
	import PageHeader from '#lib/PageHeader.svelte';
	import Icon from '#lib/Icon.svelte';
	import { DIVISION_LABEL } from '#lib/roles.ts';
	let { data, children } = $props();
	const d = $derived(data.deal);
	const base = $derived(`/deals/${d.id}`);
</script>

<main>
	<PageHeader title={d.title} subtitle="{d.customer} · Sales: {d.owner.name} · {d.divisions.map((x) => DIVISION_LABEL[x.division]).join(', ')}" back={['/deals', 'All deals']}>
		{#snippet actions()}
			<span class="badge {d.status}" style="font-size: 13px; padding: 5px 14px">{d.status}</span>
			{#if d.project}<a class="btn" href="/projects/{d.project.id}"><Icon name="project" size={16} /> Open project</a>{/if}
		{/snippet}
	</PageHeader>

	<nav class="tabs" aria-label="Deal sections">
		<a href={base} aria-current={page.url.pathname === base ? 'page' : undefined}><Icon name="deal" size={16} /> Overview</a>
		<a href="{base}/sow" aria-current={page.url.pathname === `${base}/sow` ? 'page' : undefined}><Icon name="list" size={16} /> Scope of Work <span class="count">{d._count.sowItems}</span></a>
		<a href="{base}/boq" aria-current={page.url.pathname === `${base}/boq` ? 'page' : undefined}><Icon name="box" size={16} /> Bill of Quantity <span class="count">{d._count.boqItems}</span></a>
	</nav>

	{@render children()}
</main>
