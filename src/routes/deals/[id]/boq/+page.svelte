<script lang="ts">
	import { enhance } from '$app/forms';
	import { submit } from '#lib/submit.ts';
	import { can, DIVISION_LABEL } from '#lib/roles.ts';
	import DivisionTabs from '#lib/DivisionTabs.svelte';
	import { date, money } from '#lib/format.ts';
	import BoqTable from '#lib/BoqTable.svelte';
	import Icon from '#lib/Icon.svelte';
	let { data } = $props();
	const role = $derived(data.user?.role);
	const submitted = $derived(data.deal.boqSubmittedAt);
	const divisions = $derived(data.deal.divisions.map((d) => d.division));
	const multi = $derived(divisions.length > 1);
	// Technical edits only their own division's raw BoQ.
	const ownDivision = $derived(!!data.division && data.user?.division === data.division);
	const editable = $derived(can(role, 'boq.edit') && ownDivision && !submitted);
	const pricing = $derived(can(role, 'boq.price') && !submitted && data.items.length > 0);
</script>

<DivisionTabs {divisions} current={data.division} counts={data.counts} />

<div class="card">
	<div class="card-head">
		<div>
			<h2>Bill of Quantity{#if multi && data.division}{` — ${DIVISION_LABEL[data.division]}`}{/if}</h2>
			<p class="muted" style="margin: 4px 0 0">
				Technical lists the parts (raw BoQ), Sales adds the prices and submits it. Prices are visible to Sales and the General Manager only.
			</p>
		</div>
		{#if submitted}
			<span class="badge green">Submitted {date(submitted)}</span>
		{:else}
			<span class="badge amber">{data.items.length ? 'Waiting for Sales pricing' : 'Draft'}</span>
		{/if}
	</div>

	<BoqTable items={data.items} canDelete={editable} division={data.division} priceForm={pricing ? 'prices' : undefined} />
	{#if data.dealTotal !== null}<p class="grand">All divisions: <b>{money(data.dealTotal)}</b></p>{/if}

	{#if pricing}
		<form id="prices" method="post" use:enhance={submit()} action="?/prices" class="actions">
			<input type="hidden" name="division" value={data.division} />
			<button class="secondary">Save prices</button>
			<button name="submit" value="1" data-confirm={multi ? 'Submit the BoQ of all divisions? Save the prices of every division first. Technical cannot change items until you reopen it.' : 'Submit this BoQ? Technical cannot change items until you reopen it.'}><Icon name="check" size={16} /> Submit BoQ</button>
		</form>
	{:else if submitted && can(role, 'boq.price')}
		<form method="post" use:enhance={submit()} action="?/reopen" class="actions" data-confirm="Reopen the BoQ so Technical can change items?">
			<button class="secondary">Reopen BoQ</button>
		</form>
	{/if}

	{#if editable}
		<form method="post" use:enhance={submit()} action="?/add" class="form-panel">
			<input type="hidden" name="division" value={data.division} />
			<h3>Add item</h3>
			<div class="form-grid">
				<label class="field">Part No. <input name="partNo" required /></label>
				<label class="field" style="grid-column: span 2">Description <input name="description" required /></label>
				<label class="field">Qty <input name="qty" type="number" min="1" value="1" required /></label>
				<label class="field">Unit <input name="unit" value="pcs" required /></label>
				<div><button><Icon name="plus" size={16} /> Add item</button></div>
			</div>
		</form>
	{:else if can(role, 'boq.edit') && !ownDivision && data.division}
		<p class="muted">Only the {DIVISION_LABEL[data.division]} team can change this BoQ{data.user?.division ? '' : ' — ask the Admin to set your division'}.</p>
	{:else if can(role, 'boq.edit') && submitted}
		<p class="muted">The BoQ is submitted by Sales, so items are locked. Ask Sales to reopen it for changes.</p>
	{/if}
</div>

<style>
	.grand { text-align: right; margin: 10px 4px 0; font-size: 14px; }
	.actions { display: flex; gap: 8px; justify-content: flex-end; margin-top: 14px; }
</style>
