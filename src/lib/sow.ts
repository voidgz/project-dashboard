import { DIVISION_LABEL, type Division } from './roles.ts';
// Pure SOW-template logic (only pure imports) so it is shared by server, UI and `node --test`.

export const PROJECT_STATUSES = ['Pending', 'In Progress', 'Complete', 'Customer', 'Technical', 'Project Owner', 'Delivery', '3rd Party'] as const;

export type Cell = string | number | boolean | Date | null | undefined;
export type SowTask = {
	position: number;
	phase: string;
	group: string | null;
	task: string;
	assignee: string | null;
	startDate: Date | null;
	days: number | null;
	issue: string | null;
	done: boolean;
};
export type ParsedSow = { site: string | null; pic: string | null; tasks: SowTask[]; exclusions: string[] };

const MAX_TASKS = 1000;
const norm = (v: Cell) => String(v ?? '').trim().toLowerCase();
const text = (v: Cell) => (v == null || v instanceof Date ? null : String(v).trim() || null);
const bool = (v: Cell) => (typeof v === 'boolean' ? v : ['true', 'false'].includes(norm(v)) ? norm(v) === 'true' : null);

/**
 * Parses the "Project Milestone" sheet layout:
 * header row starting with TASK; a row with a Milestone value starts a phase;
 * a row with a Task Progress true/false is a task; other named rows are sub-groups;
 * everything after the "...excluded..." line is the exclusion list.
 */
export function parseSow(rows: Cell[][]): ParsedSow {
	const metaRow = rows.slice(0, 10).findIndex((r) => r.some((c) => norm(c) === 'site'));
	const meta = (name: string) => {
		if (metaRow < 0) return null;
		const i = rows[metaRow].findIndex((c) => norm(c) === name);
		return i < 0 ? null : text(rows[metaRow + 1]?.[i]);
	};

	const headRow = rows.findIndex((r) => norm(r[0]) === 'task');
	if (headRow < 0) throw new Error('Header row starting with "TASK" not found');
	const head = rows[headRow].map(norm);
	const col = { task: 0, assignee: head.indexOf('assigned to'), progress: head.indexOf('task progress'), milestone: head.indexOf('milestone'), issue: head.indexOf('issue'), start: head.indexOf('start'), days: head.indexOf('days') };
	if (col.progress < 0) throw new Error('"Task Progress" column not found');

	const tasks: SowTask[] = [];
	const exclusions: string[] = [];
	let phase = '';
	let group: string | null = null;
	let inExclusions = false;

	for (const r of rows.slice(headRow + 1)) {
		const name = text(r[col.task]);
		if (inExclusions) {
			if (name) exclusions.push(name);
			continue;
		}
		if (name && /excluded/i.test(name)) {
			inExclusions = true;
			continue;
		}
		const done = bool(r[col.progress]);
		if (done !== null) {
			if (tasks.length >= MAX_TASKS) throw new Error(`More than ${MAX_TASKS} tasks`);
			const start = r[col.start];
			const days = Number(r[col.days]);
			tasks.push({
				position: tasks.length,
				phase,
				group,
				task: name ?? `${group ?? phase ?? 'Task'} – item ${tasks.filter((t) => t.phase === phase).length + 1}`,
				assignee: col.assignee < 0 ? null : text(r[col.assignee]),
				startDate: start instanceof Date && !isNaN(+start) ? start : null,
				days: Number.isInteger(days) && days > 0 ? days : null,
				issue: col.issue < 0 ? null : text(r[col.issue]),
				done
			});
		} else if (col.milestone >= 0 && text(r[col.milestone])) {
			phase = name ?? '';
			group = null;
		} else if (name) {
			group = name.replace(/\s*:\s*$/, '');
		}
	}
	if (!tasks.length) throw new Error('No tasks found (rows need TRUE/FALSE in "Task Progress")');
	return { site: meta('site'), pic: meta('pic'), tasks, exclusions };
}

/** End date of a task = start + days - 1 (as in the template's End column). */
export function endDate(t: { startDate: Date | string | null; days: number | null }): Date | null {
	if (!t.startDate) return null;
	const d = new Date(t.startDate);
	d.setUTCDate(d.getUTCDate() + (t.days ?? 1) - 1);
	return d;
}

export const pct = (done: number, total: number) => (total ? Math.round((done / total) * 100) : 0);

type Progress = { phase: string; group: string | null; task: string; done: boolean; verified: boolean; issue: string | null };
const key = (t: { phase: string; group: string | null; task: string }) => `${t.phase}\u0000${t.group ?? ''}\u0000${t.task}`.toLowerCase();

/**
 * Re-uploading a SOW keeps what was recorded in the app: tasks are matched by phase + group + name,
 * a task done in either source stays done, the PA check survives only while done, app issues win.
 */
export function mergeProgress<T extends SowTask>(tasks: T[], existing: Progress[]): (T & { verified: boolean })[] {
	const old = new Map(existing.map((e) => [key(e), e]));
	return tasks.map((t) => {
		const e = old.get(key(t));
		const done = t.done || !!e?.done;
		return { ...t, done, verified: done && !!e?.verified, issue: e?.issue ?? t.issue };
	});
}

/** On a deal with several divisions, prefix each phase with its division so phases of the same name stay apart. */
export function divisionPhases<T extends { phase: string; division: Division }>(items: T[]): T[] {
	if (new Set(items.map((i) => i.division)).size < 2) return items;
	return items.map((i) => ({ ...i, phase: `${DIVISION_LABEL[i.division]} · ${i.phase || 'General'}` }));
}
