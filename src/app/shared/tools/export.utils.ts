export const CSV_SEPARATOR = ';';
export const CSV_MIME_TYPE = 'text/csv;charset=utf-8';

const UTF8_BOM = '﻿';
const CSV_LINE_BREAK = '\r\n';

function escapeCsvCell(cell: string, separator: string): string {
  const mustQuote = cell.includes(separator) || cell.includes('"') || /[\r\n]/.test(cell);
  return mustQuote ? `"${cell.replace(/"/g, '""')}"` : cell;
}

/** CSV lisible par Excel FR : séparateur `;`, BOM UTF-8, fins de ligne CRLF. */
export function toCsv(rows: string[][], separator = CSV_SEPARATOR): string {
  const lines = rows.map((row) =>
    row.map((cell) => escapeCsvCell(cell, separator)).join(separator),
  );
  return UTF8_BOM + lines.join(CSV_LINE_BREAK) + CSV_LINE_BREAK;
}

export function toTsv(rows: string[][]): string {
  return rows.map((row) => row.join('\t')).join('\n');
}

export function buildExportFileName(
  prefix: string,
  extension: string,
  date = new Date(),
): string {
  const jj = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const aaaa = date.getFullYear();
  return `${prefix}_${jj}-${mm}-${aaaa}.${extension}`;
}

export function downloadTextFile(
  content: string,
  fileName: string,
  mimeType: string,
): void {
  downloadBlob(new Blob([content], { type: mimeType }), fileName);
}

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
}
