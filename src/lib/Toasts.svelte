<script lang="ts">
	import { toasts, dismiss } from './toast.svelte.ts';
</script>

<div class="toasts" role="status" aria-live="polite">
	{#each toasts as t (t.id)}
		<div class="toast {t.kind}">
			<span>{t.text}</span>
			<button class="ghost sm" aria-label="Dismiss" onclick={() => dismiss(t.id)}>✕</button>
		</div>
	{/each}
</div>

<style>
	.toasts { position: fixed; right: 20px; bottom: 20px; z-index: 100; display: flex; flex-direction: column; gap: 10px; max-width: min(420px, calc(100vw - 40px)); }
	.toast { display: flex; align-items: center; gap: 12px; padding: 12px 14px; border-radius: 10px; background: #fff; box-shadow: 0 10px 30px rgba(16, 24, 40, .18); border-left: 4px solid var(--green); font-size: 14px; animation: in .2s ease-out; }
	.toast.error { border-left-color: #d92d20; }
	.toast span { flex: 1; }
	.toast button { padding: 2px 6px; }
	@keyframes in { from { transform: translateY(8px); opacity: 0; } }
	@media print { .toasts { display: none; } }
</style>
