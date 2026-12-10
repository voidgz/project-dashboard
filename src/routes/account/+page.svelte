<script lang="ts">
	import { enhance } from '$app/forms';
	import { submit } from '#lib/submit.ts';
	import { ROLE_LABEL } from '#lib/roles.ts';
	import PageHeader from '#lib/PageHeader.svelte';
	let { data } = $props();
</script>

<main class="stack narrow">
	<PageHeader title="My account" subtitle="{data.user?.email} · {data.user && ROLE_LABEL[data.user.role]}" />
	<form method="post" use:enhance={submit()} action="?/password" class="card stack">
		<h3>Change password</h3>
		<label class="field">Current password <input name="current" type="password" autocomplete="current-password" required /></label>
		<label class="field">New password <input name="password" type="password" minlength="8" autocomplete="new-password" required /></label>
		<label class="field">Repeat new password <input name="confirm" type="password" minlength="8" autocomplete="new-password" required /></label>
		<div><button>Change password</button></div>
	</form>
</main>

<style>
	.narrow { max-width: 560px; }
	form { gap: 14px; }
</style>
