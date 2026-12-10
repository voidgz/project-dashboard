<script lang="ts">
	import PrintDoc from '#lib/PrintDoc.svelte';
	import { date } from '#lib/format.ts';
	let { data } = $props();
	const o = $derived(data.order);
	const deal = $derived(o.project.deal);
</script>

<PrintDoc title="WORK ORDER" number="WO-{String(o.id).padStart(4, '0')}" issued={o.createdAt} back="/projects/{o.project.id}#workorders" signatures={['Issued by (Project Admin)', 'Assigned to', 'Customer acknowledgement']}>
	<div class="info">
		<div><h3>Customer</h3><p><b>{deal.customer}</b>{#if deal.site}<br />Site: {deal.site}{/if}{#if deal.pic}<br />PIC: {deal.pic}{/if}</p></div>
		<div><h3>Project</h3><p><b>{o.project.name}</b></p></div>
	</div>
	<p class="statement">Assignee di bawah ini akan melakukan instalasi / maintenance untuk barang-barang di bawah ini.</p>
	<table class="items">
		<tbody>
			<tr><th style="width: 30%">Assigned to</th><td>{o.assignee}</td></tr>
			<tr><th>Due date</th><td>{o.dueDate ? date(o.dueDate) : '—'}</td></tr>
			<tr><th>Status</th><td>{o.done ? 'Done' : 'Open'}</td></tr>
			<tr><th>Work description</th><td style="height: 90px; vertical-align: top; white-space: pre-wrap">{o.description}</td></tr>
			<tr><th>Notes / result</th><td style="height: 80px"></td></tr>
		</tbody>
	</table>
	<h3 class="sub">Items</h3>
	<table class="items">
		<thead><tr><th style="width: 40px">No.</th><th>Part No.</th><th>Description</th><th class="num">Qty</th><th>Unit</th></tr></thead>
		<tbody>
			{#each o.boqItems as b, n}
				<tr><td>{n + 1}</td><td>{b.partNo}</td><td>{b.description}</td><td class="num">{b.qty}</td><td>{b.unit}</td></tr>
			{:else}
				<tr><td colspan="5" style="color: #777">No BoQ items attached to this work order.</td></tr>
			{/each}
		</tbody>
	</table>
</PrintDoc>

<style>
	.statement { margin: 0 0 10px; font-weight: 600; }
	.sub { margin: 18px 0 8px; font-size: 12px; letter-spacing: .06em; text-transform: uppercase; color: #555; }
</style>
