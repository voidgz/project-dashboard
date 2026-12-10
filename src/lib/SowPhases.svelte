<script lang="ts" module>
	export type SowRow = { id: number; phase: string; group: string | null; task: string; assignee: string | null; startDate: Date | string | null; days: number | null; done: boolean; verified: boolean; issue: string | null };
	/** Ordered phases → ordered groups → tasks. */
	export function byPhase<T extends { phase: string; done: boolean }>(items: T[]) {
		const phases = new Map<string, T[]>();
		for (const i of items) phases.set(i.phase, [...(phases.get(i.phase) ?? []), i]);
		return [...phases].map(([phase, tasks]) => ({ phase, tasks, done: tasks.filter((t) => t.done).length }));
	}
</script>
