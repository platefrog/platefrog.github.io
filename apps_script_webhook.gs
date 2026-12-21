// Deploy as a web app executing as owner. Keep the spreadsheet private.
const DEFAULT_SCHEMAS = {
  "2027-01-knu-adnominal": {
    q1: ["obj","subj"], q2: ["subj","obj"], q3: ["no_ui","with_ui"],
    q4: ["1","2","3","4","5","6","7"]
  }
};
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error("Run setup from a spreadsheet-bound project.");
  const props = PropertiesService.getScriptProperties();
  props.setProperty("SPREADSHEET_ID", ss.getId());
  if (!props.getProperty("LECTURE_SCHEMAS")) {
    props.setProperty("LECTURE_SCHEMAS", JSON.stringify(DEFAULT_SCHEMAS));
  }
}
function schemaFor(id) {
  if (typeof id !== "string" || !/^[a-zA-Z0-9_-]{1,31}$/.test(id)) throw new Error("invalid lecture");
  const schemas = JSON.parse(PropertiesService.getScriptProperties().getProperty("LECTURE_SCHEMAS") || "{}");
  if (!Object.prototype.hasOwnProperty.call(schemas,id)) throw new Error("unknown lecture");
  const schema = schemas[id];
  if (!schema || !Object.keys(schema).length || Object.entries(schema).some(([key,opts]) =>
    !/^q[1-9][0-9]*$/.test(key) || !Array.isArray(opts) || !opts.length ||
    new Set(opts).size !== opts.length || opts.some(o => typeof o !== "string" || !/^[a-zA-Z0-9_-]{1,40}$/.test(o))
  )) throw new Error("invalid schema");
  return schema;
}
function sheetFor(id, schema, create) {
  const sid = PropertiesService.getScriptProperties().getProperty("SPREADSHEET_ID");
  if (!sid) throw new Error("not configured");
  const ss = SpreadsheetApp.openById(sid);
  let sheet = ss.getSheetByName(id);
  const header = ["timestamp","lecture_id","response_id", ...Object.keys(schema)];
  if (!sheet && create) sheet = ss.insertSheet(id);
  if (sheet && sheet.getLastRow() === 0 && create) sheet.appendRow(header);
  if (sheet && sheet.getLastRow() > 0) {
    const actual = sheet.getRange(1,1,1,sheet.getLastColumn()).getDisplayValues()[0];
    if (JSON.stringify(actual) !== JSON.stringify(header)) throw new Error("sheet header mismatch");
  }
  return sheet;
}
function validResponseId(id) { return typeof id === "string" && /^[a-f0-9]{32}$/.test(id); }
function rowsFor(sheet, schema) {
  return !sheet || sheet.getLastRow() <= 1 ? [] :
    sheet.getRange(2,1,sheet.getLastRow()-1,3+Object.keys(schema).length).getDisplayValues();
}
function output(data, callback) {
  const json = JSON.stringify(data);
  if (callback && /^quizcb_[a-f0-9]{32}$/.test(callback)) {
    return ContentService.createTextOutput(callback + "(" + json + ");").setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}
function doPost(e) {
  let lock;
  try {
    if (!e || !e.postData || e.postData.contents.length > 16000) return output({ok:false,error:"invalid request"});
    const data = JSON.parse(e.postData.contents);
    const schema = schemaFor(data.lecture_id);
    if (!validResponseId(data.response_id)) return output({ok:false,error:"invalid response"});
    const keys = Object.keys(schema);
    if (keys.some(k => typeof data[k] !== "string" || !schema[k].includes(data[k]))) return output({ok:false,error:"invalid answers"});
    lock = LockService.getScriptLock();
    if (!lock.tryLock(15000)) return output({ok:false,error:"busy"});
    const sheet = sheetFor(data.lecture_id,schema,true);
    if (rowsFor(sheet,schema).some(r=>r[2] === data.response_id)) return output({ok:true,duplicate:true});
    // Validated codes only; server time, no name/email/IP fields.
    sheet.appendRow([new Date().toISOString(),data.lecture_id,data.response_id,...keys.map(k=>data[k])]);
    SpreadsheetApp.flush();
    return output({ok:true});
  } catch (_) { return output({ok:false,error:"request failed"}); }
  finally { if(lock && lock.hasLock()) lock.releaseLock(); }
}
function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    const schema = schemaFor(p.lecture_id);
    const rows = rowsFor(sheetFor(p.lecture_id,schema,false),schema);
    if (p.action === "receipt") {
      if (!validResponseId(p.response_id)) return output({ok:false,error:"invalid response"},p.callback);
      return output({ok:true,received:rows.some(r=>r[2]===p.response_id)},p.callback);
    }
    if (p.action && p.action !== "aggregate") return output({ok:false,error:"unknown action"},p.callback);
    const questions = {};
    Object.keys(schema).forEach((k,i)=>{
      const counts = Object.fromEntries(schema[k].map(v=>[v,0]));
      let n=0;
      rows.forEach(r=>{if(Object.prototype.hasOwnProperty.call(counts,r[i+3])) {counts[r[i+3]]++; n++;}});
      questions[k] = {n,counts};
    });
    return output({ok:true,lecture_id:p.lecture_id,total:rows.length,questions,updated_at:new Date().toISOString()},p.callback);
  } catch (_) { return output({ok:false,error:"aggregate unavailable"},p.callback); }
}
