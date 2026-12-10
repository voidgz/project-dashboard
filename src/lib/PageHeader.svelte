<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from './Icon.svelte';
	let { title, subtitle, back, actions }: { title: string; subtitle?: string; back?: [href: string, label: string]; actions?: Snippet } = $props();
</script>

<div class="page-header">
	<div>
		{#if back}<a class="back" href={back[0]}><Icon name="back" size={14} /> {back[1]}</a>{/if}
		<h1>{title}</h1>
		{#if subtitle}<p class="muted">{subtitle}</p>{/if}
	</div>
	{#if actions}<div class="actions">{@render actions()}</div>{/if}
</div>

<style>
	.page-header { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; flex-wrap: wrap; }
	h1::after { content: ''; display: block; width: 48px; height: 4px; background: var(--accent); border-radius: 2px; margin-top: 10px; }
	p { margin: 8px 0 0; font-size: 14px; }
	.back { display: inline-flex; align-items: center; gap: 4px; font-size: 13px; color: var(--muted); margin-bottom: 8px; }
	.actions { display: flex; gap: 8px; align-items: center; }
</style>
