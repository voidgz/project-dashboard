<script lang="ts">
	import '../app.css';
	import { page } from '$app/state';
	import { COMPANY, LOGO } from '#lib/brand.ts';
	import { ROLE_LABEL } from '#lib/roles.ts';
	import Icon from '#lib/Icon.svelte';
	import Toasts from '#lib/Toasts.svelte';
	import { enhance } from '$app/forms';
	import { submit } from '#lib/submit.ts';

	let { children, data } = $props();
	const links = $derived([
		['/', 'Home', 'home'],
		['/deals', 'Deals', 'deal'],
		['/projects', 'Projects', 'project'],
		...(data.user?.role === 'ADMIN' ? [['/users', 'Users', 'users']] : [])
	] as [string, string, 'home'][]);
	const active = (href: string) => (href === '/' ? page.url.pathname === '/' : page.url.pathname.startsWith(href));
	const initials = $derived(data.user?.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase());
</script>

<svelte:head>
	<link rel="icon" href="/favicon.png" />
	<title>{COMPANY} · Project Dashboard</title>
</svelte:head>

{#if data.user && !page.url.pathname.endsWith('/print')}
	<header>
		<div class="bar">
			<a class="logo" href="/" aria-label="{COMPANY} home"><img src={LOGO} alt="Exeed" /><span>Project<br />Dashboard</span></a>
			<nav aria-label="Main">
				{#each links as [href, label, icon]}
					<a {href} aria-current={active(href) ? 'page' : undefined} title={label} aria-label={label}><Icon name={icon} size={16} /><span class="label">{label}</span></a>
				{/each}
			</nav>
			<div class="user">
				<a class="me" href="/account" title="My account">
					<span class="avatar" aria-hidden="true">{initials}</span>
					<span class="who"><b>{data.user.name}</b><small>{ROLE_LABEL[data.user.role]}</small></span>
				</a>
				<form method="post" action="/logout" use:enhance={submit()}><button class="ghost sm" title="Log out" aria-label="Log out"><Icon name="logout" size={16} /></button></form>
			</div>
		</div>
	</header>
{/if}

{@render children()}

<Toasts />

<style>
	header { background: #fff; border-bottom: 1px solid var(--line); position: sticky; top: 0; z-index: 10; }
	.bar { max-width: 1240px; margin: 0 auto; padding: 0 24px; height: 64px; display: flex; align-items: center; gap: 32px; }
	.logo { display: flex; align-items: center; gap: 12px; color: var(--muted); font-size: 11px; font-weight: 700; line-height: 1.15; text-transform: uppercase; letter-spacing: .08em; }
	.logo img { height: 30px; display: block; }
	.logo span { border-left: 2px solid var(--accent); padding-left: 10px; }
	.logo:hover { text-decoration: none; }
	nav { display: flex; gap: 4px; flex: 1; height: 100%; }
	nav a { display: flex; align-items: center; gap: 7px; padding: 0 14px; color: var(--muted); font-weight: 600; font-size: 14px; border-bottom: 3px solid transparent; }
	nav a:hover { color: var(--ink); text-decoration: none; }
	nav a[aria-current='page'] { color: var(--brand); border-bottom-color: var(--accent); }
	.user { display: flex; align-items: center; gap: 10px; }
	.avatar { width: 34px; height: 34px; border-radius: 50%; background: var(--accent-soft); color: var(--accent-dark); display: grid; place-items: center; font-weight: 700; font-size: 13px; }
	.me { display: flex; align-items: center; gap: 10px; color: var(--ink); padding: 4px 8px; border-radius: 8px; }
	.me:hover { background: var(--bg); text-decoration: none; }
	.who { display: flex; flex-direction: column; font-size: 13px; line-height: 1.2; }
	.who small { color: var(--muted); }
	@media (max-width: 760px) { .who, .logo span, .label { display: none; } .bar { gap: 8px; padding: 0 12px; } nav a { padding: 0 10px; } .logo img { height: 24px; } }
</style>
