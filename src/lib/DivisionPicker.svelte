<script lang="ts">
	import { DIVISIONS, DIVISION_LABEL, type Division } from '#lib/roles.ts';
	let { checked = [] }: { checked?: Division[] } = $props();
</script>

<fieldset class="divs">
	<legend>Technical divisions involved</legend>
	{#each DIVISIONS as d}
		<label><input type="checkbox" name="division" value={d} checked={checked.includes(d)} /> {DIVISION_LABEL[d]}</label>
	{/each}
	<small>Each division gets its own SOW and BoQ, and its Technical team is notified by email.</small>
</fieldset>

<style>
	.divs { grid-column: 1 / -1; border: 1px solid var(--line); border-radius: 10px; padding: 10px 14px; margin: 0; display: flex; flex-wrap: wrap; gap: 8px 22px; align-items: center; }
	.divs legend { font-weight: 600; font-size: 13px; padding: 0 6px; }
	.divs label { display: flex; gap: 8px; align-items: center; font-size: 14px; cursor: pointer; }
	.divs small { flex-basis: 100%; color: var(--muted); }
</style>
