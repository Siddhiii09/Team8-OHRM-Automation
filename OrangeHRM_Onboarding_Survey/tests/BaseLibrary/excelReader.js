const fs = require('node:fs');
const zlib = require('node:zlib');

/**
 * Extract file entries from an .xlsx ZIP archive into a name -> Buffer map.
 * Uses Node's built-in fs and zlib so no external packages are needed.
 * @param {string} filePath
 * @returns {Record<string, Buffer>}
 */
function unzipEntries(filePath) {
  const buf = fs.readFileSync(filePath);
  // Find End of Central Directory (EOCD) signature: 0x06054b50
  let eocdOffset = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error(`Invalid .xlsx file (EOCD not found): ${filePath}`);
  }

  const totalEntries = buf.readUInt16LE(eocdOffset + 10);
  let cdOffset = buf.readUInt32LE(eocdOffset + 16);
  const entries = {};

  for (let i = 0; i < totalEntries; i++) {
    if (buf.readUInt32LE(cdOffset) !== 0x02014b50) {
      throw new Error(`Invalid ZIP central directory entry at offset ${cdOffset}`);
    }
    const method = buf.readUInt16LE(cdOffset + 10);
    const compressedSize = buf.readUInt32LE(cdOffset + 20);
    const nameLen = buf.readUInt16LE(cdOffset + 28);
    const extraLen = buf.readUInt16LE(cdOffset + 30);
    const commentLen = buf.readUInt16LE(cdOffset + 32);
    const localHeaderOffset = buf.readUInt32LE(cdOffset + 42);

    const entryName = buf.toString('utf8', cdOffset + 46, cdOffset + 46 + nameLen);
    cdOffset += 46 + nameLen + extraLen + commentLen;

    const localNameLen = buf.readUInt16LE(localHeaderOffset + 26);
    const localExtraLen = buf.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const rawData = buf.subarray(dataStart, dataStart + compressedSize);

    if (method === 0) {
      entries[entryName] = rawData;
    } else if (method === 8) {
      entries[entryName] = zlib.inflateRawSync(rawData);
    } else {
      throw new Error(`Unsupported ZIP compression method ${method} for ${entryName}`);
    }
  }

  return entries;
}

function decodeXml(text) {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function columnLettersToIndex(letters) {
  let index = 0;
  for (let i = 0; i < letters.length; i++) {
    index = index * 26 + (letters.charCodeAt(i) - 64);
  }
  return index - 1;
}

function parseSharedStrings(xml) {
  if (!xml) return [];
  const strings = [];
  const siRegex = /<si[^>]*>([\s\S]*?)<\/si>/g;
  let siMatch;
  while ((siMatch = siRegex.exec(xml)) !== null) {
    const parts = [];
    const tRegex = /<t[^>]*>([\s\S]*?)<\/t>/g;
    let tMatch;
    while ((tMatch = tRegex.exec(siMatch[1])) !== null) {
      parts.push(decodeXml(tMatch[1]));
    }
    strings.push(parts.join(''));
  }
  return strings;
}

function parseSheetRows(sheetXml, sharedStrings) {
  const rows = [];
  const rowRegex = /<row\b[^>]*>([\s\S]*?)<\/row>/g;
  let rowMatch;

  while ((rowMatch = rowRegex.exec(sheetXml)) !== null) {
    const rowValues = [];
    const cellRegex = /<c\b([^>]*)(?:\/>|>([\s\S]*?)<\/c>)/g;
    let cellMatch;

    while ((cellMatch = cellRegex.exec(rowMatch[1])) !== null) {
      const attrs = cellMatch[1];
      const body = cellMatch[2] || '';
      const refMatch = attrs.match(/\br="([A-Z]+)\d+"/);
      const colIndex = refMatch ? columnLettersToIndex(refMatch[1]) : rowValues.length;
      const typeMatch = attrs.match(/\bt="([^"]+)"/);
      const cellType = typeMatch ? typeMatch[1] : '';

      let value = '';
      if (cellType === 's') {
        const vMatch = body.match(/<v>([\s\S]*?)<\/v>/);
        const strIndex = vMatch ? Number(vMatch[1]) : -1;
        value = strIndex >= 0 && strIndex < sharedStrings.length ? sharedStrings[strIndex] : '';
      } else if (cellType === 'inlineStr') {
        const tMatch = body.match(/<t[^>]*>([\s\S]*?)<\/t>/);
        value = tMatch ? decodeXml(tMatch[1]) : '';
      } else {
        const vMatch = body.match(/<v>([\s\S]*?)<\/v>/);
        value = vMatch ? decodeXml(vMatch[1]) : '';
      }

      rowValues[colIndex] = value.trim();
    }

    if (rowValues.some((cell) => cell !== undefined && cell !== '')) {
      rows.push(rowValues);
    }
  }

  return rows;
}

/**
 * Read a named sheet from an .xlsx Excel workbook into an array of row objects
 * keyed by the header row (row 1).
 * @param {string} filePath
 * @param {string} sheetName
 * @returns {Array<Record<string, string>>}
 */
/**
 * Read a named sheet (or the first sheet when sheetName is omitted) from an .xlsx workbook
 * into an array of row objects keyed by row 1.
 * @param {string} filePath
 * @param {string | null} [sheetName=null]
 * @returns {Array<Record<string, string>>}
 */
function readExcelSheet(filePath, sheetName = null) {
  const entries = unzipEntries(filePath);
  const workbookXml = entries['xl/workbook.xml']?.toString('utf8') || '';
  const relsXml = entries['xl/_rels/workbook.xml.rels']?.toString('utf8') || '';
  const sharedStrings = parseSharedStrings(entries['xl/sharedStrings.xml']?.toString('utf8'));

  // Map relationship Id -> Target worksheet path
  const relMap = {};
  const relRegex = /<Relationship\b([^>]+)\/>/g;
  let relMatch;
  while ((relMatch = relRegex.exec(relsXml)) !== null) {
    const id = relMatch[1].match(/\bId="([^"]+)"/)?.[1];
    const target = relMatch[1].match(/\bTarget="([^"]+)"/)?.[1];
    if (id && target) {
      const cleanTarget = target.replace(/^\/+/, '');
      relMap[id] = cleanTarget.startsWith('xl/') ? cleanTarget : `xl/${cleanTarget}`;
    }
  }

  // Locate target sheet by name, or pick the first sheet if sheetName is null
  let sheetPath = null;
  const sheetRegex = /<sheet\b([^>]+)\/>/g;
  let sheetMatch;
  while ((sheetMatch = sheetRegex.exec(workbookXml)) !== null) {
    const name = decodeXml(sheetMatch[1].match(/\bname="([^"]+)"/)?.[1] || '');
    const rId = sheetMatch[1].match(/\br:id="([^"]+)"/)?.[1];
    if (rId && relMap[rId] && (!sheetName || name === sheetName)) {
      sheetPath = relMap[rId];
      break;
    }
  }

  if (!sheetPath || !entries[sheetPath]) {
    throw new Error(`Sheet "${sheetName || '(first)'}" not found in Excel file: ${filePath}`);
  }

  const rawRows = parseSheetRows(entries[sheetPath].toString('utf8'), sharedStrings);
  if (rawRows.length < 2) {
    return [];
  }

  const headers = rawRows[0];
  return rawRows.slice(1).map((row) => {
    const record = {};
    for (let i = 0; i < headers.length; i++) {
      if (headers[i]) {
        record[headers[i]] = row[i] ?? '';
      }
    }
    return record;
  });
}

function readFirstExcelSheet(filePath) {
  return readExcelSheet(filePath, null);
}

module.exports = {
  readExcelSheet,
  readFirstExcelSheet,
};
