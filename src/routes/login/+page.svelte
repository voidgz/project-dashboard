<script lang="ts">
	import { enhance } from '$app/forms';
	import { COMPANY, LOGO } from '#lib/brand.ts';
	let { data, form } = $props();
	let busy = $state(false);
	const submit = () => {
		busy = true;
		return async ({ update }: { update: () => Promise<void> }) => {
			await update();
			busy = false;
		};
	};
</script>

<svelte:head><title>Log in · {COMPANY}</title></svelte:head>

<div class="split">
	<section class="brand">
		<div class="logo-chip"><img src={LOGO} alt="Exeed" /></div>
		<div>
			<p class="eyebrow">{COMPANY}</p>
			<h1>Project Dashboard</h1>
			<p class="lead">Deals, Bill of Quantity, Scope of Work, project progress and delivery — in one place.</p>
		</div>
		<ul class="steps" aria-label="Workflow">
			<li>Sales</li><li>Technical</li><li>Project Admin</li><li>Admin</li><li>General Manager</li>
		</ul>
	</section>
	<section class="panel">
		<div class="box">
			<img class="mobile-logo" src={LOGO} alt="Exeed" />
			{#if data.needsSetup}
				<h2>Create the admin account</h2>
				<p class="muted">First run: this account manages all other users.</p>
				<form method="post" action="?/setup" use:enhance={submit}>
					<label class="field">Name <input name="name" autocomplete="name" required /></label>
					<label class="field">Email <input name="email" type="email" autocomplete="username" required /></label>
					<label class="field">Password <input name="password" type="password" minlength="8" autocomplete="new-password" required /></label>
					<button disabled={busy}>{busy ? 'Creating…' : 'Create admin'}</button>
				</form>
			{:else}
				<h2>Welcome back</h2>
				<p class="muted">Log in with your {COMPANY} account.</p>
				<form method="post" action="?/login" use:enhance={submit}>
					<label class="field">Email <input name="email" type="email" autocomplete="username" value={form?.email ?? ''} required /></label>
					<label class="field">Password <input name="password" type="password" autocomplete="current-password" required /></label>
					<button disabled={busy}>{busy ? 'Logging in…' : 'Log in'}</button>
				</form>
			{/if}
			{#if form?.message}<p class="error" role="alert">{form.message}</p>{/if}
			<p class="muted foot">Forgot your password? Ask an Admin to reset it.</p>
		</div>
	</section>
</div>

<style>
	.split { min-height: 100vh; display: grid; grid-template-columns: 1.1fr 1fr; }
	.brand { position: relative; overflow: hidden; background: radial-gradient(circle at 80% 10%, rgba(120, 170, 235, .35) 0, transparent 45%), linear-gradient(140deg, #0b2547, #1b4c8c 65%, #1a5299); color: #fff; padding: 56px 64px; display: flex; flex-direction: column; justify-content: space-between; gap: 32px; }
	.brand::after { content: ''; position: absolute; right: -120px; bottom: -120px; width: 380px; height: 380px; border-radius: 50%; border: 50px solid rgba(242, 140, 27, .55); }
	.logo-chip { background: #fff; border-radius: 14px; padding: 14px 20px; width: fit-content; box-shadow: 0 8px 24px rgba(0, 0, 0, .15); }
	.logo-chip img { height: 40px; display: block; }
	.eyebrow { margin: 0 0 8px; color: #ffc27d; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; font-size: 13px; }
	.brand h1 { font-size: 44px; max-width: 520px; }
	.lead { opacity: .85; max-width: 440px; margin: 14px 0 0; font-size: 16px; }
	.steps { list-style: none; padding: 0; margin: 0; display: flex; flex-wrap: wrap; gap: 8px; position: relative; z-index: 1; }
	.steps li { padding: 6px 12px; border-radius: 99px; background: rgba(255, 255, 255, .12); border: 1px solid rgba(255, 255, 255, .2); font-size: 13px; }
	.panel { display: grid; place-items: center; padding: 32px; background: #fff; }
	.box { width: 100%; max-width: 360px; }
	.box h2 { font-size: 26px; }
	.box > .muted { margin: 6px 0 24px; }
	.mobile-logo { display: none; height: 36px; margin-bottom: 24px; }
	form { display: flex; flex-direction: column; gap: 16px; }
	form button { justify-content: center; padding: 11px; }
	.error { color: #b42318; background: #fef3f2; border: 1px solid #fecdca; padding: 10px 12px; border-radius: 8px; font-size: 14px; }
	.foot { margin-top: 24px; text-align: center; }
	@media (max-width: 800px) {
		.split { grid-template-columns: 1fr; }
		.brand { display: none; }
		.mobile-logo { display: block; }
	}
</style>
