import { downloadCSV } from 'react-admin';

/**
 * Escapes a single cell value according to RFC-4180 CSV rules.
 */
export const serializeCsvCell = (value) => {
  if (value === null || value === undefined) return '';
  const raw =
    typeof value === 'object' ? JSON.stringify(value) : String(value);
  if (/[",\r\n]/.test(raw)) {
    return `"${raw.replace(/"/g, '""')}"`;
  }
  return raw;
};

/**
 * Converts an array of records into an RFC-4180 CSV string using an explicit
 * column allowlist so sensitive attributes (such as `password`) are never exported.
 */
export const recordsToSafeCsv = (records = [], columns = []) => {
  const safeRecords = Array.isArray(records) ? records : [];
  const safeColumns = Array.isArray(columns) ? columns : [];
  const headerLine = safeColumns.map(serializeCsvCell).join(',');
  const bodyLines = safeRecords.map((record) =>
    safeColumns
      .map((col) => serializeCsvCell(record && typeof record === 'object' ? record[col] : ''))
      .join(',')
  );
  return [headerLine, ...bodyLines].join('\r\n');
};

/**
 * Creates a React-Admin `exporter` callback restricted strictly to an allowlist
 * of safe columns.
 */
export const createSafeCsvExporter = (columns, filename) => (records) => {
  const csv = recordsToSafeCsv(records, columns);
  downloadCSV(csv, filename);
};
