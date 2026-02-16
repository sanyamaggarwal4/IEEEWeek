import type { ParsedData } from './fileParsers';

/* ============================================
   Types
   ============================================ */
export type ColumnType = 'numeric' | 'categorical' | 'date' | 'boolean';

export interface ColumnStats {
    name: string;
    type: ColumnType;
    uniqueCount: number;
    nullCount: number;
    mean?: number;
    median?: number;
    min?: number;
    max?: number;
}

export interface DatasetMetadata {
    rowCount: number;
    columnCount: number;
    columns: ColumnStats[];
    sampleRows: Record<string, unknown>[];
}

/* ============================================
   Helpers
   ============================================ */
function isNumeric(value: unknown): boolean {
    if (typeof value === 'number') return true;
    if (typeof value === 'string') {
        const trimmed = value.trim();
        return trimmed !== '' && !isNaN(Number(trimmed));
    }
    return false;
}

function isDate(value: unknown): boolean {
    if (value instanceof Date) return true;
    if (typeof value === 'string') {
        const d = Date.parse(value);
        // Only accept if it parses AND the string looks like a date pattern
        return !isNaN(d) && /\d{2,4}[-/]\d{1,2}[-/]\d{1,4}/.test(value);
    }
    return false;
}

function isBoolean(value: unknown): boolean {
    if (typeof value === 'boolean') return true;
    if (typeof value === 'string') {
        const lower = value.trim().toLowerCase();
        return ['true', 'false', 'yes', 'no', '0', '1'].includes(lower);
    }
    return false;
}

function detectColumnType(values: unknown[]): ColumnType {
    const nonNull = values.filter((v) => v != null && String(v).trim() !== '');
    if (nonNull.length === 0) return 'categorical';

    // Sample up to 100 values for detection
    const sample = nonNull.slice(0, 100);

    const boolRatio = sample.filter(isBoolean).length / sample.length;
    if (boolRatio > 0.8) return 'boolean';

    const numericRatio = sample.filter(isNumeric).length / sample.length;
    if (numericRatio > 0.8) return 'numeric';

    const dateRatio = sample.filter(isDate).length / sample.length;
    if (dateRatio > 0.8) return 'date';

    return 'categorical';
}

function computeNumericStats(values: number[]) {
    if (values.length === 0) return {};
    const sorted = [...values].sort((a, b) => a - b);
    const sum = sorted.reduce((a, b) => a + b, 0);
    const mid = Math.floor(sorted.length / 2);
    const median =
        sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;

    return {
        mean: Math.round((sum / sorted.length) * 100) / 100,
        median: Math.round(median * 100) / 100,
        min: sorted[0],
        max: sorted[sorted.length - 1],
    };
}

/* ============================================
   Main
   ============================================ */
export function generateMetadata(data: ParsedData): DatasetMetadata {
    if (data.length === 0) {
        return { rowCount: 0, columnCount: 0, columns: [], sampleRows: [] };
    }

    const columnNames = Object.keys(data[0]);

    const columns: ColumnStats[] = columnNames.map((name) => {
        const values = data.map((row) => row[name]);
        const type = detectColumnType(values);

        const nullCount = values.filter((v) => v == null || String(v).trim() === '').length;
        const uniqueCount = new Set(values.map(String)).size;

        const base: ColumnStats = { name, type, uniqueCount, nullCount };

        if (type === 'numeric') {
            const nums = values
                .filter((v) => v != null && String(v).trim() !== '')
                .map(Number)
                .filter((n) => !isNaN(n));
            return { ...base, ...computeNumericStats(nums) };
        }

        return base;
    });

    return {
        rowCount: data.length,
        columnCount: columnNames.length,
        columns,
        sampleRows: data.slice(0, 10),
    };
}
