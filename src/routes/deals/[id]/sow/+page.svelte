<script lang="ts">
	import { enhance } from '$app/forms';
	import { submit } from '#lib/submit.ts';
	import { can } from '#lib/roles.ts';
	import { date } from '#lib/format.ts';
	import { endDate, pct } from '#lib/sow.ts';
	import { byPhase } from '#lib/SowPhases.svelte';
	import Icon from '#lib/Icon.svelte';
	import DivisionTabs from '#lib/DivisionTabs.svelte';
	import { DIVISION_LABEL } from '#lib/roles.ts';
	let { data } = $props();
	// Technical edits only their own division's SOW.
	const editable = $derived(can(data.user?.role, 'sow.edit') && !!data.division && data.user?.division === data.division);
	const divisions = $derived(data.deal.divisions.map((d) => d.division));
	const phases = $derived(byPhase(data.items));
	const exclusions = $derived(data.exclusions);
</script>

<div class="stack">
	<DivisionTabs {divisions} current={data.division} counts={data.counts} />
	<div class="card upload-card">
		<div class="intro">
			<span class="ico"><Icon name="list" size={22} /></span>
			<div>
				<h2>Scope of Work{#if data.division && divisions.length > 1}{` — ${DIVISION_LABEL[data.division]}`}{/if}</h2>
				<p class="muted">Fill in the SOW template (Project Milestone sheet) and submit it here. Tasks, phases and dates become the project's progress page.</p>
				<p class="meta">
					{#if data.deal.site}<span>Site: <b>{data.deal.site}</b></span>{/if}
					{#if data.deal.pic}<span>PIC: <b>{data.deal.pic}</b></span>{/if}
					<span><b>{data.items.length}</b> tasks in <b>{phases.length}</b> phases</span>
				</p>
			</div>
		</div>
		<div class="actions">
			<a class="btn secondary" href="/templates/sow" download><Icon name="file" size={16} /> Download template</a>
			{#if data.deal.project}<a class="btn secondary" href="/projects/{data.deal.project.id}/progress"><Icon name="project" size={16} /> Progress page</a>{/if}
		</div>
		{#if editable}
			<form method="post" use:enhance={submit()} action="?/upload" enctype="multipart/form-data" class="form-panel upload" data-confirm={data.items.length ? `Replace the current SOW (${data.items.length} tasks)? Done ticks, checks and issues are kept for tasks with the same phase, group and name.` : undefined}>
				<input type="hidden" name="division" value={data.division} />
				<input name="file" type="file" accept=".xlsx" required aria-label="SOW template file" />
				<button><Icon name="upload" size={16} /> {data.items.length ? 'Replace SOW' : 'Submit SOW'}</button>
			</form>
		{/if}
		{#if can(data.user?.role, 'sow.edit') && !editable && data.division}
			<p class="muted" style="grid-column: 1 / -1; margin: 0">Only the {DIVISION_LABEL[data.division]} team can change this SOW{data.user?.division ? '' : ' — ask the Admin to set your division'}.</p>
		{/if}
	</div>

	{#each phases as ph}
		<div class="card">
			<div class="card-head">
				<h3>{ph.phase || 'General'}</h3>
				<span class="badge {ph.done === ph.tasks.length ? 'green' : ''}">{pct(ph.done, ph.tasks.length)}% · {ph.done}/{ph.tasks.length}</span>
			</div>
			<div class="table-wrap">
				<table>
					<thead><tr><th>Task</th><th>Assigned to</th><th>Start</th><th class="num">Days</th><th>End</th><th>Status</th>{#if editable}<th></th>{/if}</tr></thead>
					<tbody>
						{#each ph.tasks as s, i}
							{#if s.group && s.group !== ph.tasks[i - 1]?.group}
								<tr class="group"><td colspan="7">{s.group}</td></tr>
							{/if}
							<tr>
								<td class:indent={s.group}>{s.task}</td>
								<td>{s.assignee ?? '—'}</td>
								<td>{s.startDate ? date(s.startDate) : '—'}</td>
								<td class="num">{s.days ?? '—'}</td>
								<td>{s.startDate ? date(endDate(s)!) : '—'}</td>
								<td>{#if s.verified}<span class="badge green">Checked</span>{:else if s.done}<span class="badge amber">Done</span>{:else}<span class="badge">Planned</span>{/if}</td>
								{#if editable}
									<td class="num"><form method="post" use:enhance={submit()} action="?/delete" class="inline" data-confirm="Delete task “{s.task}”?"><input type="hidden" name="division" value={data.division} /><input type="hidden" name="id" value={s.id} /><button class="danger-ghost sm">Delete</button></form></td>
								{/if}
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		</div>
	{:else}
		<div class="card empty">No scope of work yet. {editable ? 'Download the template, fill it in and submit it above.' : 'Technical submits it from the template.'}</div>
	{/each}

	{#if exclusions.length}
		<div class="card">
			<h3 style="margin-bottom: 10px">Excluded from this service</h3>
			<ul class="excl">{#each exclusions as e}<li>{e}</li>{/each}</ul>
		</div>
	{/if}

	{#if editable}
		<details class="card">
			<summary><b>Add a task manually</b></summary>
			<form method="post" use:enhance={submit()} action="?/add" class="form-grid" style="margin-top: 14px">
				<input type="hidden" name="division" value={data.division} />
				<label class="field">Phase <input name="phase" list="phases" placeholder="e.g. Installation" /></label>
				<label class="field" style="grid-column: span 2">Task <input name="task" required /></label>
				<label class="field">Assigned to <input name="assignee" /></label>
				<label class="field">Start <input name="startDate" type="date" /></label>
				<label class="field">Days <input name="days" type="number" min="1" value="1" /></label>
				<div><button><Icon name="plus" size={16} /> Add task</button></div>
				<datalist id="phases">{#each phases as ph}<option value={ph.phase}></option>{/each}</datalist>
			</form>
		</details>
	{/if}
</div>

<style>
	.upload-card { display: grid; grid-template-columns: 1fr auto; gap: 16px; align-items: start; }
	.upload-card .upload { grid-column: 1 / -1; margin-top: 0; display: flex; gap: 10px; align-items: center; }
	.upload input[type='file'] { flex: 1; }
	.intro { display: flex; gap: 14px; }
	.intro p { margin: 4px 0 0; }
	.meta { display: flex; gap: 16px; flex-wrap: wrap; font-size: 13px; }
	.actions { display: flex; gap: 8px; flex-wrap: wrap; justify-content: flex-end; }
	.ico { width: 48px; height: 48px; border-radius: 10px; background: var(--brand-soft); color: var(--brand); display: grid; place-items: center; flex: none; }
	.group td { background: #fafbfc; font-weight: 700; font-size: 13px; }
	.indent { padding-left: 28px; }
	.excl { margin: 0; padding-left: 20px; columns: 2; column-gap: 32px; font-size: 13px; color: var(--muted); }
	.excl li { margin-bottom: 4px; break-inside: avoid; }
	summary { cursor: pointer; }
	@media (max-width: 760px) { .upload-card { grid-template-columns: 1fr; } .excl { columns: 1; } }
</style>
