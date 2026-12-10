<script lang="ts">
	import { ROLE_LABEL } from '#lib/roles.ts';
	import Icon from '#lib/Icon.svelte';
	let { data } = $props();

	const tiles = [
		['/deals', 'Deals', 'Create deals, SOW & BoQ', 'deal'],
		['/projects', 'Projects', 'Progress, kick-off & MoP', 'project'],
		['/projects', 'Work Orders', 'Inside each project', 'wrench'],
		['/projects', 'Delivery Orders', 'Ship parts from the BoQ', 'truck']
	] as const;
	const statuses = [['OPEN', 'var(--brand)'], ['WON', 'var(--accent)'], ['LOST', '#9aa1b1']] as const;
	const totalDeals = $derived(statuses.reduce((s, [k]) => s + (data.dealsByStatus[k] ?? 0), 0));
	const maxDeals = $derived(Math.max(1, ...statuses.map(([k]) => data.dealsByStatus[k] ?? 0)));
	const donePct = $derived(data.sow.total ? Math.round((data.sow.done / data.sow.total) * 100) : 0);
	const hour = new Date().getHours();
	const greeting = hour < 11 ? 'Good morning' : hour < 15 ? 'Good afternoon' : 'Good evening';
</script>

<section class="hero">
	<div class="inner">
		<div>
			<p class="eyebrow">{greeting}</p>
			<h1>Welcome back, {data.user?.name}</h1>
			<span class="role">{data.user && ROLE_LABEL[data.user.role]}</span>
		</div>
		<div class="kpis">
			<div><b>{data.dealsByStatus.OPEN ?? 0}</b><span>Open deals</span></div>
			<div><b>{data.projectCount}</b><span>Projects</span></div>
			<div><b>{data.openWorkOrders}</b><span>Open work orders</span></div>
			<div><b>{data.deliveryOrders}</b><span>Delivery orders</span></div>
		</div>
	</div>
</section>

<main>
	<div class="tiles">
		{#each tiles as [href, label, hint, icon]}
			<a class="card tile" {href}>
				<span class="ico"><Icon name={icon} size={22} /></span>
				<span><b>{label}</b><small>{hint}</small></span>
				<span class="go"><Icon name="arrow" size={16} /></span>
			</a>
		{/each}
	</div>

	<h2 class="section-title">Dashboard</h2>
	<div class="grid">
		<div class="card">
			<div class="card-head"><h3>Deals by status</h3><span class="muted">{totalDeals} total</span></div>
			{#each statuses as [s, color]}
				{@const n = data.dealsByStatus[s] ?? 0}
				<div class="bar-row">
					<span>{s}</span>
					<div class="track"><div class="bar" style="width: {(n / maxDeals) * 100}%; background: {color}"></div></div>
					<b>{n}</b>
				</div>
			{/each}
		</div>

		<div class="card">
			<div class="card-head"><h3>Scope of work</h3><span class="muted">active projects</span></div>
			<div class="donut-wrap">
				<div class="donut" style="--p: {donePct}" role="img" aria-label="{donePct}% of tasks done"><span><b>{donePct}%</b><small>done</small></span></div>
				<ul class="legend">
					<li><i style="background: var(--accent)"></i>{data.sow.done} done</li>
					<li><i style="background: var(--green)"></i>{data.sow.verified} checked</li>
					<li><i style="background: var(--gray-soft)"></i>{data.sow.total - data.sow.done} remaining</li>
				</ul>
			</div>
		</div>

		<div class="card">
			<div class="card-head"><h3>Project progress</h3><a class="muted" href="/projects">View all</a></div>
			{#each data.projects as p}
				<a class="bar-row link" href="/projects/{p.id}">
					<span title={p.name}>{p.name}</span>
					<div class="progress"><div style="width: {p.progress}%"></div></div>
					<b>{p.progress}%</b>
				</a>
			{:else}
				<p class="muted">No projects yet. A project is created automatically when a deal is won.</p>
			{/each}
		</div>
	</div>

	<div class="bottom">
	<div class="card">
		<div class="card-head"><h3>My to-do</h3><span class="badge {data.todos.length ? 'amber' : 'green'}">{data.todos.length || 'All clear'}</span></div>
		{#each data.todos as t}
			<a class="todo" class:warn={t.tone === 'warn'} href={t.href}><b>{t.title}</b><small>{t.hint}</small></a>
		{:else}
			<p class="muted">Nothing needs your attention right now.</p>
		{/each}
	</div>
	<div class="card">
		<div class="card-head"><h3>Latest deals</h3><a class="muted" href="/deals">View all</a></div>
		<div class="table-wrap">
			<table>
				<tbody>
					{#each data.recentDeals as d}
						<tr><td><a href="/deals/{d.id}"><b>{d.title}</b></a></td><td class="muted">{d.customer}</td><td class="num"><span class="badge {d.status}">{d.status}</span></td></tr>
					{:else}
						<tr><td class="empty">No deals yet.</td></tr>
					{/each}
				</tbody>
			</table>
		</div>
	</div>
	</div>
</main>

<style>
	.hero { position: relative; overflow: hidden; background: radial-gradient(circle at 88% 0%, rgba(120, 170, 235, .35) 0, transparent 40%), linear-gradient(120deg, #0b2547, #1b4c8c 65%, #1a5299); color: #fff; }
	.hero::after { content: ''; position: absolute; right: -70px; top: -130px; width: 260px; height: 260px; border-radius: 50%; border: 36px solid rgba(242, 140, 27, .35); }
	.inner { position: relative; z-index: 1; }
	.inner { max-width: 1240px; margin: 0 auto; padding: 40px 24px 40px; display: flex; justify-content: space-between; align-items: flex-end; gap: 32px; flex-wrap: wrap; }
	.eyebrow { margin: 0 0 6px; color: #ffc27d; font-weight: 600; font-size: 14px; }
	.hero h1 { font-size: 36px; }
	.role { display: inline-block; margin-top: 12px; padding: 4px 12px; border-radius: 99px; background: var(--accent); font-size: 13px; font-weight: 600; }
	.kpis { display: grid; grid-template-columns: repeat(4, auto); gap: 12px; }
	.kpis div { background: rgba(255, 255, 255, .12); border: 1px solid rgba(255, 255, 255, .2); border-radius: 12px; padding: 12px 18px; min-width: 120px; display: flex; flex-direction: column; }
	.kpis b { font-size: 26px; }
	.kpis span { font-size: 12px; opacity: .85; }
	main { padding-top: 28px; }
	.tiles { display: grid; gap: 16px; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); }
	.tile { display: flex; align-items: center; gap: 14px; color: var(--ink); padding: 18px; transition: transform .15s, box-shadow .15s; }
	.tile:hover { border-color: var(--accent); text-decoration: none; transform: translateY(-2px); box-shadow: 0 8px 24px rgba(16, 24, 40, .1); }
	.tile b { display: block; }
	.tile small { color: var(--muted); }
	.ico { width: 44px; height: 44px; border-radius: 10px; background: var(--accent-soft); color: var(--accent-dark); display: grid; place-items: center; flex: none; }
	.go { margin-left: auto; color: var(--muted); }
	.section-title { margin: 36px 0 16px; }
	.bar-row { display: grid; grid-template-columns: 110px 1fr 44px; gap: 12px; align-items: center; margin: 14px 0; font-size: 13px; color: var(--ink); }
	.bar-row span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600; }
	.bar-row b { text-align: right; }
	.link:hover { text-decoration: none; color: var(--brand); }
	.track { background: var(--gray-soft); border-radius: 6px; height: 22px; }
	.bar { height: 100%; border-radius: 6px; min-width: 4px; transition: width .4s; }
	.donut-wrap { display: flex; align-items: center; gap: 24px; justify-content: center; }
	.donut { --p: 0; width: 150px; height: 150px; border-radius: 50%; display: grid; place-items: center; background: conic-gradient(var(--accent) calc(var(--p) * 1%), var(--gray-soft) 0); flex: none; }
	.donut span { width: 108px; height: 108px; border-radius: 50%; background: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center; }
	.donut b { font-size: 26px; }
	.donut small { color: var(--muted); }
	.legend { list-style: none; padding: 0; margin: 0; font-size: 13px; display: flex; flex-direction: column; gap: 8px; }
	.legend i { display: inline-block; width: 10px; height: 10px; border-radius: 3px; margin-right: 8px; }
	.bottom { display: grid; gap: 20px; grid-template-columns: 1fr 1fr; margin-top: 20px; }
	.todo { display: flex; flex-direction: column; padding: 10px 12px; border-left: 3px solid var(--brand); background: #fafbfc; border-radius: 6px; margin-bottom: 8px; color: var(--ink); }
	.todo:hover { background: var(--brand-soft); text-decoration: none; }
	.todo.warn { border-left-color: var(--accent); }
	.todo small { color: var(--muted); }
	@media (max-width: 900px) { .bottom { grid-template-columns: 1fr; } }
	@media (max-width: 760px) { .kpis { grid-template-columns: repeat(2, 1fr); width: 100%; } .kpis div { min-width: 0; } .hero h1 { font-size: 28px; } .inner { padding: 28px 16px; } .hero::after { display: none; } }
</style>
