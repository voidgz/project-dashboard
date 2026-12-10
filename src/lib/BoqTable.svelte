<script lang="ts">
	import { enhance } from '$app/forms';
	import { submit } from '#lib/submit.ts';
	import { money } from '#lib/format.ts';
	import { DIVISION_LABEL, type Division } from '#lib/roles.ts';
	// unitPrice is absent for roles that may not see prices (stripped on the server).
	type Item = { id: number; partNo: string; description: string; qty: number; unit: string; unitPrice?: number; remaining?: number; division?: Division };
	// division: sent with Delete so the server can check the Technical user's division.
	let { items, canDelete = false, priceForm, division }: { items: Item[]; canDelete?: boolean; priceForm?: string; division?: Division | null } = $props();
	const showDivision = $derived(new Set(items.map((i) => i.division)).size > 1);
	const showPrice = $derived(items.some((i) => i.unitPrice !== undefined));
	const total = $derived(items.reduce((s, i) => s + i.qty * (i.unitPrice ?? 0), 0));
	const showRemaining = $derived(items.some((i) => i.remaining !== undefined));
</script>

<div class="table-wrap">
	<table>
		<thead>
			<tr>
				{#if showDivision}<th>Division</th>{/if}<th>Part No.</th><th>Description</th><th class="num">Qty</th><th>Unit</th>
				{#if showPrice}<th class="num">Unit price</th><th class="num">Subtotal</th>{/if}
				{#if showRemaining}<th class="num">To deliver</th>{/if}
				{#if canDelete}<th></th>{/if}
			</tr>
		</thead>
		<tbody>
			{#each items as i}
				<tr>
					{#if showDivision}<td>{i.division ? DIVISION_LABEL[i.division] : ''}</td>{/if}<td><b>{i.partNo}</b></td><td>{i.description}</td><td class="num">{i.qty}</td><td>{i.unit}</td>
					{#if showPrice}
						<td class="num">
							{#if priceForm}
								<input form={priceForm} name="price_{i.id}" type="number" min="0" value={i.unitPrice} required aria-label="Unit price {i.partNo}" class="price" />
							{:else}{money(i.unitPrice ?? 0)}{/if}
						</td>
						<td class="num">{money(i.qty * (i.unitPrice ?? 0))}</td>
					{/if}
					{#if showRemaining}<td class="num">{#if i.remaining === 0}<span class="badge green">Delivered</span>{:else}{i.remaining}{/if}</td>{/if}
					{#if canDelete}
						<td class="num"><form method="post" use:enhance={submit()} action="?/delete" class="inline" data-confirm="Delete BoQ item {i.partNo}?">{#if division}<input type="hidden" name="division" value={division} />{/if}<input type="hidden" name="id" value={i.id} /><button class="danger-ghost sm">Delete</button></form></td>
					{/if}
				</tr>
			{:else}
				<tr><td colspan="8" class="empty">No BoQ items yet.</td></tr>
			{/each}
		</tbody>
		{#if items.length && showPrice}
			<tfoot><tr><th colspan={showDivision ? 6 : 5}>Total</th><th class="num">{money(total)}</th>{#if showRemaining}<th></th>{/if}{#if canDelete}<th></th>{/if}</tr></tfoot>
		{/if}
	</table>
</div>

<style>
	.price { width: 140px; text-align: right; }
</style>
