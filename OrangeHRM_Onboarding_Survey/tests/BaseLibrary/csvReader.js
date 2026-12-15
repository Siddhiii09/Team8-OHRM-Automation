const fs = require('node:fs');

/**
 * Parse a simple CSV file with a header row into an array of objects.
 * @param {string} filePath
 * @returns {Array<Record<string, string>>}
 */
function readCsvFile(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8').trim();
  if (!raw) return [];

  const lines = raw.split(/\r?\n/).filter((line) => line.trim().length > 0);
  if (lines.length < 2) return [];

  const headers = lines[0].split(',').map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const values = line.split(',').map((v) => v.trim());
    const record = {};
    for (let i = 0; i < headers.length; i++) {
      record[headers[i]] = values[i] ?? '';
    }
    return record;
  });
}

module.exports = {
  readCsvFile,
};
