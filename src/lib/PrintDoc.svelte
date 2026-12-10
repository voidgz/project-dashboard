<script lang="ts">
	import type { Snippet } from 'svelte';
	import { COMPANY, COMPANY_ADDRESS, LOGO } from './brand.ts';
	import { date } from './format.ts';
	import Icon from './Icon.svelte';
	let { title, number, issued, back, signatures, children }: { title: string; number: string; issued: Date; back: string; signatures: string[]; children: Snippet } = $props();
</script>

<svelte:head><title>{number}</title></svelte:head>

<div class="toolbar no-print">
	<a class="btn secondary" href={back}><Icon name="back" size={16} /> Back</a>
	<span class="muted">Tip: choose “Save as PDF” as the printer to get a PDF file.</span>
	<button onclick={() => window.print()}><Icon name="file" size={16} /> Print / Save as PDF</button>
</div>

<article class="sheet">
	<header>
		<div class="from">
			<img src={LOGO} alt="Exeed" />
			<div><b>{COMPANY}</b>{#if COMPANY_ADDRESS}<small>{COMPANY_ADDRESS}</small>{/if}</div>
		</div>
		<div class="doc">
			<h1>{title}</h1>
			<table class="kv">
				<tbody>
					<tr><th>No.</th><td>{number}</td></tr>
					<tr><th>Date</th><td>{date(issued)}</td></tr>
				</tbody>
			</table>
		</div>
	</header>

	{@render children()}

	<footer class="signs" style="grid-template-columns: repeat({signatures.length}, 1fr)">
		{#each signatures as s}
			<div><span>{s}</span><div class="line"></div><small>Name / Date</small></div>
		{/each}
	</footer>
</article>

<style>
	:global(body) { background: #e9ebf0; }
	.toolbar { max-width: 210mm; margin: 20px auto 12px; display: flex; gap: 12px; align-items: center; justify-content: space-between; }
	.sheet { -webkit-print-color-adjust: exact; print-color-adjust: exact; width: 210mm; min-height: 297mm; margin: 0 auto 40px; background: #fff; padding: 16mm; box-shadow: var(--shadow); font-size: 13px; color: #111; display: flex; flex-direction: column; }
	header { display: flex; justify-content: space-between; gap: 24px; padding-bottom: 16px; border-bottom: 3px solid var(--accent); margin-bottom: 24px; }
	.from { display: flex; gap: 12px; align-items: center; }
	.from b { font-size: 16px; display: block; color: var(--brand); border-left: 2px solid var(--accent); padding-left: 12px; }
	.from small { color: #555; display: block; max-width: 260px; padding-left: 14px; }
	.from img { height: 40px; }
	.doc { text-align: right; }
	h1 { font-size: 24px; letter-spacing: .08em; color: var(--brand); margin-bottom: 8px; }
	.kv { width: auto; margin-left: auto; font-size: 13px; }
	.kv th, .kv td { padding: 2px 0 2px 12px; border: 0; background: none; text-transform: none; letter-spacing: 0; font-size: 13px; }
	.kv th { color: #555; }
	.signs { margin-top: auto; padding-top: 40px; display: grid; gap: 24px; }
	.signs > div { text-align: center; }
	.signs span { font-weight: 700; }
	.line { height: 70px; border-bottom: 1px solid #333; }
	.signs small { color: #666; }
	/* Shared table look inside documents */
	.sheet :global(table.items) { border: 1px solid #ccc; }
	.sheet :global(table.items th) { background: #f1f1f1; color: #111; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
	.sheet :global(table.items th), .sheet :global(table.items td) { border: 1px solid #ccc; padding: 7px 9px; }
	.sheet :global(.info) { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 20px; }
	.sheet :global(.info h3) { font-size: 11px; text-transform: uppercase; letter-spacing: .06em; color: #666; margin-bottom: 4px; }
	.sheet :global(.info p) { margin: 0; line-height: 1.5; }
	@page { size: A4; margin: 0; }
	@media print {
		:global(body) { background: #fff; }
		.no-print { display: none !important; }
		.sheet { margin: 0; box-shadow: none; width: auto; min-height: 297mm; }
	}
</style>
