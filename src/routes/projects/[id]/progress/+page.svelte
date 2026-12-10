<script lang="ts">
	import { enhance } from '$app/forms';
	import { submit } from '#lib/submit.ts';
	import { can } from '#lib/roles.ts';
	import { date } from '#lib/format.ts';
	import { endDate, pct, PROJECT_STATUSES } from '#lib/sow.ts';
	import { byPhase } from '#lib/SowPhases.svelte';
	import PageHeader from '#lib/PageHeader.svelte';
	import Icon from '#lib/Icon.svelte';
	let { data } = $props();
	const role = $derived(data.user?.role);
	const p = $derived(data.project);
	const items = $derived(p.deal.sowItems);
	const phases = $derived(byPhase(items));
	const done = $derived(items.filter((s) => s.done).length);
	const checked = $derived(items.filter((s) => s.verified).length);
	const issues = $derived(items.filter((s) => s.issue).length);
	const exclusions = $derived(data.exclusions);

	// Gantt range: earliest start → latest end (capped so a typo can't render 10 years of columns).
	const DAY = 86_400_000;
	const dayOf = (d: Date | string) => Math.floor(new Date(d).getTime() / DAY);
	const dated = $derived(items.filter((s) => s.startDate));
	const first = $derived(dated.length ? Math.min(...dated.map((s) => dayOf(s.startDate!))) : 0);
	const last = $derived(dated.length ? Math.max(...dated.map((s) => dayOf(endDate(s)!))) : 0);
	const span = $derived(Math.min(last - first + 1, 120));
	const days = $derived(Array.from({ length: dated.length ? span : 0 }, (_, i) => new Date((first + i) * DAY)));
	const today = dayOf(new Date(Date.now() - new Date().getTimezoneOffset() * 60_000));
	const late = (s: (typeof items)[number]) => !s.done && s.startDate && dayOf(endDate(s)!) < today;
</script>

<main class="stack">
	<PageHeader title="{p.name} — Progress" subtitle="{p.deal.customer}{p.deal.site ? ` · ${p.deal.site}` : ''}{p.deal.pic ? ` · PIC ${p.deal.pic}` : ''}" back={[`/projects/${p.id}`, 'Project']}>
		{#snippet actions()}
			<a class="btn secondary" href="/deals/{p.deal.id}/sow"><Icon name="list" size={16} /> SOW</a>
		{/snippet}
	</PageHeader>

	<div class="summary">
		<div class="card overall">
			<div class="ring" style="--p: {pct(done, items.length)}"><span>{pct(done, items.length)}%</span></div>
			<div>
				<span class="muted">Project progress</span>
				<div><b>{done}</b> of {items.length} tasks done · <b>{checked}</b> checked</div>
				{#if days.length}<div class="muted">{date(days[0])} → {date(days.at(-1)!)}</div>{/if}
			</div>
		</div>
		<div class="card">
			<span class="muted">Status project</span>
			{#if can(role, 'project.status')}
				<form method="post" use:enhance={submit()} action="?/status" class="status-form">
					<select name="status" value={p.status} aria-label="Project status">{#each PROJECT_STATUSES as s}<option>{s}</option>{/each}</select>
					<button class="sm">Save</button>
				</form>
			{:else}
				<div class="big">{p.status}</div>
			{/if}
		</div>
		<div class="card"><span class="muted">Open issues</span><div class="big" class:warn={issues}>{issues}</div></div>
	</div>

	{#if items.length}
		<div class="phases">
			{#each phases as ph}
				{@const v = pct(ph.done, ph.tasks.length)}
				<div class="card phase">
					<div class="card-head"><b>{ph.phase || 'General'}</b><span class="badge {v === 100 ? 'green' : ''}">{v}%</span></div>
					<div class="progress"><div style="width: {v}%"></div></div>
					<span class="muted">{ph.done}/{ph.tasks.length} tasks</span>
				</div>
			{/each}
		</div>

		{#if days.length}
			<div class="card">
				<div class="card-head"><h2>Timeline</h2><span class="legend"><i class="b-plan"></i>Planned <i class="b-done"></i>Done <i class="b-late"></i>Late</span></div>
				<div class="gantt-wrap">
					<table class="gantt" style="--days: {days.length}">
						<thead>
							<tr>
								<th class="name">Task</th>
								{#each days as d}
									<th class="day" class:weekend={[0, 6].includes(d.getUTCDay())} class:today={dayOf(d) === today}>
										<span>{d.toLocaleDateString('en-GB', { weekday: 'narrow', timeZone: 'UTC' })}</span>{d.getUTCDate()}
									</th>
								{/each}
							</tr>
						</thead>
						<tbody>
							{#each phases as ph}
								<tr class="phase-row"><td colspan={days.length + 1}>{ph.phase || 'General'}</td></tr>
								{#each ph.tasks as s, i}
									{#if s.group && s.group !== ph.tasks[i - 1]?.group}<tr class="group"><td class="name sub" colspan={days.length + 1}>{s.group}</td></tr>{/if}
									{@const a = s.startDate ? dayOf(s.startDate) - first : -1}
									{@const len = s.startDate ? dayOf(endDate(s)!) - dayOf(s.startDate) + 1 : 0}
									<tr>
										<td class="name" class:indent={s.group} title={s.task}>{s.task}</td>
										{#each days as d, i}
											<td class="cell" class:weekend={[0, 6].includes(d.getUTCDay())} class:today={dayOf(d) === today}>
												{#if i === a}<div class="bar" class:done={s.done} class:late={late(s)} style="width: calc({len} * 100% + {len - 1}px)"></div>{/if}
											</td>
										{/each}
									</tr>
								{/each}
							{/each}
						</tbody>
					</table>
				</div>
			</div>
		{/if}

		<div class="card">
			<div class="card-head"><h2>Task checklist</h2><span class="muted">Technical ticks Done · Project Admin checks</span></div>
			<div class="table-wrap">
				<table>
					<thead><tr><th>Task</th><th>Assigned to</th><th>Dates</th><th>Done</th><th>Checked</th><th style="width: 28%">Issue</th></tr></thead>
					<tbody>
						{#each phases as ph}
							<tr class="phase-row"><td colspan="6">{ph.phase || 'General'} <span class="muted">· {pct(ph.done, ph.tasks.length)}%</span></td></tr>
							{#each ph.tasks as s, i}
								{#if s.group && s.group !== ph.tasks[i - 1]?.group}<tr class="group"><td colspan="6">{s.group}</td></tr>{/if}
								<tr>
									<td class:indent={s.group}>{s.task} {#if late(s)}<span class="badge amber">Late</span>{/if}</td>
									<td>{s.assignee ?? '—'}</td>
									<td class="muted">{s.startDate ? `${date(s.startDate)} → ${date(endDate(s)!)}` : '—'}</td>
									<td>
										{#if can(role, 'sow.edit') && s.division === data.user?.division}
											<form method="post" use:enhance={submit()} action="?/toggle" class="inline">
												<input type="hidden" name="id" value={s.id} /><input type="hidden" name="done" value={String(!s.done)} />
												<button class="chip" class:on={s.done} aria-pressed={s.done}>{#if s.done}<Icon name="check" size={14} /> Done{:else}Mark done{/if}</button>
											</form>
										{:else if s.done}<span class="badge green">Done</span>{:else}<span class="badge">Open</span>{/if}
									</td>
									<td>
										{#if can(role, 'sow.verify') && s.done}
											<form method="post" use:enhance={submit()} action="?/verify" class="inline">
												<input type="hidden" name="id" value={s.id} /><input type="hidden" name="verified" value={String(!s.verified)} />
												<button class="chip" class:on={s.verified} aria-pressed={s.verified}>{#if s.verified}<Icon name="check" size={14} /> Checked{:else}Check{/if}</button>
											</form>
										{:else if s.verified}<span class="badge green">Checked</span>{:else}<span class="muted">—</span>{/if}
									</td>
									<td>
										{#if can(role, 'sow.issue')}
											<form method="post" use:enhance={submit()} action="?/issue" class="issue">
												<input type="hidden" name="id" value={s.id} />
												<input name="issue" value={s.issue ?? ''} placeholder="No issue" maxlength="500" aria-label="Issue for {s.task}" class:has={s.issue} />
												<button class="ghost sm">Save</button>
											</form>
										{:else}{s.issue ?? '—'}{/if}
									</td>
								</tr>
							{/each}
						{/each}
					</tbody>
				</table>
			</div>
		</div>

		{#if exclusions.length}
			<details class="card">
				<summary><b>Excluded from this service</b> <span class="muted">({exclusions.length})</span></summary>
				<ul class="excl">{#each exclusions as e}<li>{e}</li>{/each}</ul>
			</details>
		{/if}
	{:else}
		<div class="card empty">No SOW yet. Technical submits the SOW template on the <a href="/deals/{p.deal.id}/sow">deal's Scope of Work</a>.</div>
	{/if}
</main>

<style>
	.summary { display: grid; gap: 16px; grid-template-columns: 2fr 1fr 1fr; }
	.summary .card { display: flex; flex-direction: column; gap: 8px; }
	.overall { flex-direction: row !important; align-items: center; gap: 20px !important; }
	.ring { --p: 0; width: 92px; height: 92px; border-radius: 50%; background: conic-gradient(var(--accent) calc(var(--p) * 1%), var(--gray-soft) 0); display: grid; place-items: center; flex: none; }
	.ring span { width: 70px; height: 70px; border-radius: 50%; background: #fff; display: grid; place-items: center; font-size: 20px; font-weight: 800; }
	.big { font-size: 26px; font-weight: 800; }
	.warn { color: var(--amber); }
	.status-form { display: flex; gap: 8px; }
	.status-form select { flex: 1; }
	.phases { display: grid; gap: 16px; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); }
	.phase { display: flex; flex-direction: column; gap: 8px; }
	.phase .card-head { margin: 0; }
	.legend { display: flex; gap: 6px; align-items: center; font-size: 12px; color: var(--muted); }
	.legend i { width: 14px; height: 8px; border-radius: 3px; margin-left: 8px; }
	.b-plan { background: #93b4f5; } .b-done { background: var(--green); } .b-late { background: #f59e0b; }
	.gantt-wrap { overflow-x: auto; border: 1px solid var(--line); border-radius: 10px; }
	.gantt { border-collapse: separate; border-spacing: 0; table-layout: fixed; width: max(100%, calc(260px + var(--days) * 30px)); }
	.gantt th, .gantt td { padding: 0; border-bottom: 1px solid var(--line); }
	.gantt .name { width: 260px; padding: 8px 12px; position: sticky; left: 0; background: #fff; z-index: 3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-size: 13px; border-right: 1px solid var(--line); }
	.gantt thead .name { background: #fafbfc; }
	.day { width: 30px; text-align: center; font-size: 11px; padding: 6px 0 !important; text-transform: none; letter-spacing: 0; }
	.day span { display: block; font-size: 10px; }
	.cell { height: 34px; position: relative; border-left: 1px solid #f1f2f5; }
	.weekend { background: #fafafa; }
	.day.today { background: var(--brand); color: #fff; }
	.cell.today { background: var(--brand-soft); }
	.bar { position: absolute; top: 9px; left: 2px; height: 16px; border-radius: 4px; background: #93b4f5; z-index: 2; }
	.gantt .sub { background: #fafbfc; font-weight: 600; }
	.bar.done { background: var(--green); }
	.bar.late { background: #f59e0b; }
	.phase-row td { background: #f3f4f8; font-weight: 700; font-size: 13px; padding: 8px 12px; position: sticky; left: 0; }
	.group td { background: #fafbfc; font-weight: 600; font-size: 13px; }
	.indent { padding-left: 28px; }
	.issue { display: flex; gap: 4px; }
	.issue input { flex: 1; font-size: 13px; padding: 5px 8px; }
	.issue input.has { border-color: #f5c47a; background: var(--amber-soft); }
	.excl { margin: 12px 0 0; padding-left: 20px; columns: 2; column-gap: 32px; font-size: 13px; color: var(--muted); }
	.excl li { margin-bottom: 4px; break-inside: avoid; }
	summary { cursor: pointer; }
	@media (max-width: 900px) { .summary { grid-template-columns: 1fr; } .excl { columns: 1; } }
</style>
