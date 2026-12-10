import ExcelJS from 'exceljs';
import { parseSow, type Cell } from '../sow.ts';

const MAX_ROWS = 5000;

/** Reads the first worksheet of a SOW template workbook. Throws Error with a user-facing message. */
export async function readSowXlsx(data: ArrayBuffer) {
	const wb = new ExcelJS.Workbook();
	try {
		await wb.xlsx.load(data);
	} catch {
		throw new Error('Not a valid .xlsx file');
	}
	const ws = wb.worksheets[0];
	if (!ws) throw new Error('Workbook has no sheets');
	const rows: Cell[][] = [];
	ws.eachRow({ includeEmpty: false }, (row, r) => {
		if (r > MAX_ROWS) return;
		const out: Cell[] = [];
		row.eachCell({ includeEmpty: false }, (c, i) => (out[i - 1] = cellValue(c.value)));
		rows[r - 1] = out;
	});
	return parseSow(Array.from(rows, (r) => r ?? []));
}

function cellValue(v: ExcelJS.CellValue): Cell {
	if (v == null || v instanceof Date || typeof v !== 'object') return v as Cell;
	if ('richText' in v) return v.richText.map((t) => t.text).join('');
	if ('formula' in v || 'sharedFormula' in v) {
		const r = v.result;
		// Uncalculated formulas (e.g. the Milestone COUNTIF) still mark the cell as non-empty.
		if (r == null) return '=' + ('formula' in v ? v.formula : v.sharedFormula);
		return typeof r === 'object' && !(r instanceof Date) ? null : (r as Cell);
	}
	if ('text' in v) return String(v.text);
	return null;
}
