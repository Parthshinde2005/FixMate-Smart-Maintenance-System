/**
 * Escapes a single CSV field and guards against CSV formula injection
 * when opened in Excel or Google Sheets.
 */
function escapeCsvCell(value) {
  if (value === null || value === undefined) return '""';
  let str = String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  str = str.replace(/"/g, '""');
  return `"${str}"`;
}

function toCsvRow(values) {
  return values.map(escapeCsvCell).join(',');
}

module.exports = { escapeCsvCell, toCsvRow };
