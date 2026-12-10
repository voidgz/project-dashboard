<script lang="ts">
	import { enhance } from '$app/forms';
	import { submit } from '#lib/submit.ts';
	import { DIVISIONS, DIVISION_LABEL, ROLES, ROLE_LABEL } from '#lib/roles.ts';
	import PageHeader from '#lib/PageHeader.svelte';
	import Icon from '#lib/Icon.svelte';
	let { data } = $props();
	let newRole = $state('GM');
</script>

<main class="stack">
	<PageHeader title="Users" subtitle="Add team members and assign their role." />

	<form method="post" use:enhance={submit()} action="?/create" class="card">
		<h3 style="margin-bottom: 12px">Add user</h3>
		<div class="form-grid">
			<label class="field">Name <input name="name" required /></label>
			<label class="field">Email <input name="email" type="email" required /></label>
			<label class="field">Role <select name="role" bind:value={newRole}>{#each ROLES as r}<option value={r}>{ROLE_LABEL[r]}</option>{/each}</select></label>
			{#if newRole === 'TECHNICAL'}
				<label class="field">Division <select name="division" required>{#each DIVISIONS as d}<option value={d}>{DIVISION_LABEL[d]}</option>{/each}</select></label>
			{/if}
			<label class="field">Temporary password <input name="password" type="password" minlength="8" required /></label>
			<div><button><Icon name="plus" size={16} /> Add user</button></div>
		</div>
	</form>

	<div class="card">
		<div class="card-head"><h3>Team</h3><span class="muted">{data.users.length} users</span></div>
		<div class="table-wrap">
			<table>
				<thead><tr><th>User</th><th>Role & access</th><th>Reset password</th></tr></thead>
				<tbody>
					{#each data.users as u (u.id)}
						<tr class:inactive={!u.active}>
							<td>
								<div class="who">
									<span class="avatar">{u.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase()}</span>
									<span><b>{u.name}</b><small class="muted">{u.email}</small></span>
									{#if u.division}<span class="badge blue">{DIVISION_LABEL[u.division]}</span>{/if}
									{#if !u.active}<span class="badge">Inactive</span>{/if}
								</div>
							</td>
							<td>
								<form method="post" use:enhance={submit()} action="?/update" class="row">
									<input type="hidden" name="id" value={u.id} />
									<select name="role" value={u.role} aria-label="Role for {u.name}">{#each ROLES as r}<option value={r}>{ROLE_LABEL[r]}</option>{/each}</select>
									<select name="division" value={u.division ?? ''} aria-label="Division for {u.name} (Technical only)" title="Division (Technical only)">
										<option value="">— no division —</option>
										{#each DIVISIONS as d}<option value={d}>{DIVISION_LABEL[d]}</option>{/each}
									</select>
									<label class="check"><input type="checkbox" name="active" checked={u.active} /> Active</label>
									<button class="secondary sm">Save</button>
								</form>
							</td>
							<td>
								<form method="post" use:enhance={submit()} action="?/resetPassword" class="row">
									<input type="hidden" name="id" value={u.id} />
									<input name="password" type="password" minlength="8" required placeholder="New password" aria-label="New password for {u.name}" />
									<button class="secondary sm">Reset</button>
								</form>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</div>
</main>

<style>
	.who { display: flex; align-items: center; gap: 10px; }
	.who > span:nth-child(2) { display: flex; flex-direction: column; }
	.avatar { width: 34px; height: 34px; border-radius: 50%; background: var(--brand-soft); color: var(--brand); display: grid; place-items: center; font-weight: 700; font-size: 13px; flex: none; }
	.row { display: flex; gap: 8px; align-items: center; }
	.check { display: flex; align-items: center; gap: 4px; font-size: 13px; }
	.inactive { opacity: .6; }
</style>
