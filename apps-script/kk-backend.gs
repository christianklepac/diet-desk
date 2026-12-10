/**
 * Kaizen Kitchen backend. Lets the phone app read and write the Diet progress tracker
 * without a Google sign-in: the app sends a secret key, and this script works on the
 * sheet as you.
 *
 * One-time setup (see README): paste this file into the sheet's Extensions > Apps Script,
 * run setup() once and copy the key from the log, then Deploy > New deployment > Web app,
 * Execute as: Me, Who has access: Anyone. Paste the Web app URL and the key into the app.
 * To change the key later, run setup() again and paste the new one into the app.
 */
const SHEET_ID = '1X1-1NYA5nV_8UVRogmESj5FEm8xYpwdX2fGN-_IvoXA';

function setup() {
  const key = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '').slice(0, 8);
  PropertiesService.getScriptProperties().setProperty('KEY', key);
  Logger.log('Your app key (paste it into Kaizen Kitchen): ' + key);
}

function doGet() {
  return ContentService.createTextOutput('Kaizen Kitchen backend is running.');
}

function doPost(e) {
  let req;
  try { req = JSON.parse(e.postData.contents); } catch (x) { return out({ error: 'bad request' }); }
  const key = PropertiesService.getScriptProperties().getProperty('KEY');
  if (!key || req.key !== key) return out({ error: 'bad key' });
  const ss = SpreadsheetApp.openById(SHEET_ID);
  try {
    if (req.a === 'get') {
      return out({ valueRanges: req.ranges.map(r => ({ range: r, values: trim(ss.getRange(r).getDisplayValues()) })) });
    }
    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      if (req.a === 'put') { req.data.forEach(d => write(ss, d.range, d.values)); SpreadsheetApp.flush(); return out({ ok: true }); }
      if (req.a === 'clear') { ss.getRange(req.range).clearContent(); SpreadsheetApp.flush(); return out({ ok: true }); }
    } finally { lock.releaseLock(); }
    return out({ error: 'unknown action' });
  } catch (x) {
    return out({ error: String((x && x.message) || x) });
  }
}

// Writes like the Sheets API with USER_ENTERED: text is read as if typed (dates, numbers).
// A null leaves that cell as it is.
function write(ss, a1, values) {
  const rg = ss.getRange(a1), sh = rg.getSheet(), r0 = rg.getRow(), c0 = rg.getColumn();
  const w = Math.max.apply(null, values.map(r => r.length));
  const rows = values.map(r => { const x = r.slice(); while (x.length < w) x.push(null); return x; });
  if (!rows.some(r => r.some(v => v === null || v === undefined))) {
    sh.getRange(r0, c0, rows.length, w).setValues(rows);
    return;
  }
  rows.forEach((r, i) => r.forEach((v, j) => { if (v !== null && v !== undefined) sh.getRange(r0 + i, c0 + j).setValue(v); }));
}

// Match the Sheets API: drop empty rows at the end and empty cells at the end of each row.
function trim(rows) {
  const outRows = rows.map(r => { const x = r.slice(); while (x.length && x[x.length - 1] === '') x.pop(); return x; });
  while (outRows.length && !outRows[outRows.length - 1].length) outRows.pop();
  return outRows;
}

function out(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
