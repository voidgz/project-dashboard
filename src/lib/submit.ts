import type { SubmitFunction } from '$app/forms';
import { toast } from './toast.svelte.ts';

/**
 * `use:enhance={submit()}` for every form: no full reload (keeps scroll), the clicked button is
 * disabled while saving (no double DO/WO), `data-confirm` asks first, and server errors or
 * `{ message }` results show as a toast instead of navigating to the error page.
 */
export const submit =
	(): SubmitFunction =>
	({ formElement, submitter, cancel }) => {
		const question = (submitter as HTMLElement | null)?.dataset.confirm ?? formElement.dataset.confirm; // button-level wins
		if (question && !confirm(question)) return cancel();
		submitter?.setAttribute('disabled', '');
		return async ({ result, update }) => {
			submitter?.removeAttribute('disabled');
			if (result.type === 'error') {
				toast(result.error?.message ?? 'Something went wrong', 'error');
				return;
			}
			if (result.type === 'failure') {
				toast(String(result.data?.message ?? 'Please check the form'), 'error');
				return update({ reset: false });
			}
			await update();
			if (result.type === 'success' && typeof result.data?.message === 'string') toast(result.data.message);
		};
	};
