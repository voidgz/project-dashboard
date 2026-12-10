<script lang="ts">
	import PrintDoc from '#lib/PrintDoc.svelte';
	let { data } = $props();
	const o = $derived(data.order);
	const deal = $derived(o.project.deal);
</script>

<PrintDoc title="DELIVERY ORDER" number="DO-{String(o.id).padStart(5, '0')}" issued={o.createdAt} back="/projects/{o.project.id}#delivery" signatures={['Prepared by', 'Delivered by', 'Received by']}>
	<div class="info">
		<div><h3>Deliver to</h3><p><b>{deal.customer}</b><br />{o.address}{#if deal.pic}<br />Attn: {deal.pic}{/if}</p></div>
		<div><h3>Project</h3><p><b>{o.project.name}</b>{#if deal.site}<br />Site: {deal.site}{/if}</p></div>
	</div>
	<table class="items">
		<thead><tr><th style="width: 40px">No.</th><th>Part No.</th><th>Description</th><th class="num">Qty</th><th>Unit</th></tr></thead>
		<tbody>
			{#each o.items as it, i}
				<tr><td>{i + 1}</td><td>{it.boqItem.partNo}</td><td>{it.boqItem.description}</td><td class="num">{it.qty}</td><td>{it.boqItem.unit}</td></tr>
			{/each}
		</tbody>
		<tfoot><tr><th colspan="3">Total items</th><th class="num">{o.items.reduce((s, i) => s + i.qty, 0)}</th><th></th></tr></tfoot>
	</table>
	<p style="margin-top: 16px; color: #555">Goods received in good condition and complete according to the list above.</p>
</PrintDoc>
