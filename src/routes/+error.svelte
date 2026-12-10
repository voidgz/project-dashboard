<script lang="ts">
	import { page } from '$app/state';
	import Icon from '#lib/Icon.svelte';
	const titles: Record<number, string> = { 403: 'Not allowed', 404: 'Page not found', 400: 'Something is not right' };
</script>

<svelte:head><title>{page.status} · {titles[page.status] ?? 'Error'}</title></svelte:head>

<main>
	<div class="card box">
		<span class="code">{page.status}</span>
		<h1>{titles[page.status] ?? 'Something went wrong'}</h1>
		<p class="muted">{page.error?.message}</p>
		<div class="actions">
			<button class="secondary" onclick={() => history.back()}><Icon name="back" size={16} /> Go back</button>
			<a class="btn" href="/"><Icon name="home" size={16} /> Home</a>
		</div>
	</div>
</main>

<style>
	.box { max-width: 520px; margin: 8vh auto; text-align: center; padding: 40px; }
	.code { font-size: 56px; font-weight: 800; color: var(--accent); }
	p { margin: 10px 0 24px; }
	.actions { display: flex; gap: 8px; justify-content: center; }
</style>
