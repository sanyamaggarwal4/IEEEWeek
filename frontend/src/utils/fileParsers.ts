import Papa from 'papaparse';
import * as XLSX from 'xlsx';

export type ParsedData = Record<string, unknown>[];

/**
 * Parse a CSV file and return an array of row objects.
 */
export function parseCSV(file: File): Promise<ParsedData> {
    return new Promise((resolve, reject) => {
        Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            dynamicTyping: true,
            complete: (results) => resolve(results.data as ParsedData),
            error: (err: Error) => reject(err),
        });
    });
}

/**
 * Parse an XLSX file and return an array of row objects (first sheet only).
 */
export async function parseExcel(file: File): Promise<ParsedData> {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array' });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    return XLSX.utils.sheet_to_json(sheet) as ParsedData;
}

/**
 * Fetch a public Google Sheet as CSV and parse it.
 */
export async function parseGoogleSheet(url: string): Promise<ParsedData> {
    // Extract spreadsheet ID from various Google Sheets URL formats
    const match = url.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    if (!match) throw new Error('Invalid Google Sheets URL');
    const id = match[1];
    const csvUrl = `https://docs.google.com/spreadsheets/d/${id}/export?format=csv`;

    const response = await fetch(csvUrl);
    if (!response.ok) throw new Error('Could not fetch Google Sheet. Make sure it is public.');
    const text = await response.text();

    return new Promise((resolve, reject) => {
        Papa.parse(text, {
            header: true,
            skipEmptyLines: true,
            dynamicTyping: true,
            complete: (results) => resolve(results.data as ParsedData),
            error: (err: Error) => reject(err),
        });
    });
}

/**
 * Route file to correct parser based on extension.
 */
export function parseFile(file: File): Promise<ParsedData> {
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext === 'csv') return parseCSV(file);
    if (ext === 'xlsx' || ext === 'xls') return parseExcel(file);
    throw new Error(`Unsupported file type: .${ext}`);
}
