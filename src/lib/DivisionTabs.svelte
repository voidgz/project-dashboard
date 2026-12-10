<script lang="ts">
	import { page } from '$app/state';
	import { DIVISION_LABEL, type Division } from '#lib/roles.ts';
	// Shown only when a deal involves more than one division: each has its own SOW / BoQ.
	let { divisions, current, counts = {} }: { divisions: Division[]; current: Division | null; counts?: Partial<Record<Division, number>> } = $props();
</script>

{#if divisions.length > 1}
	<nav class="subtabs" aria-label="Divisions">
		{#each divisions as d}
			<a href="{page.url.pathname}?d={d}" aria-current={d === current ? 'page' : undefined}>{DIVISION_LABEL[d]} <span class="count">{counts[d] ?? 0}</span></a>
		{/each}
	</nav>
{/if}

<style>
	.subtabs { display: flex; gap: 6px; flex-wrap: wrap; margin-bottom: 16px; }
	.subtabs a { padding: 6px 14px; border-radius: 99px; border: 1px solid var(--line); background: #fff; color: var(--ink); font-size: 13px; font-weight: 600; }
	.subtabs a:hover { text-decoration: none; border-color: var(--accent); }
	.subtabs a[aria-current='page'] { background: var(--accent-soft); border-color: var(--accent); color: var(--accent-dark); }
	.count { margin-left: 4px; color: var(--muted); font-weight: 500; }
</style>
