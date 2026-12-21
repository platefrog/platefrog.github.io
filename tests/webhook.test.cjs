const vm=require('node:vm'), fs=require('node:fs'), assert=require('node:assert/strict');
const props=new Map(), sheets=new Map(); let locked=false;
const spreadsheet={getId:()=> 'test',getSheetByName:id=>sheets.get(id),insertSheet:id=>{
  const rows=[];const sh={rows,appendRow:r=>rows.push(r),getLastRow:()=>rows.length,getLastColumn:()=>rows[0]?.length||0,
  getRange:(r,c,n,w)=>({getDisplayValues:()=>rows.slice(r-1,r-1+n).map(row=>row.slice(c-1,c-1+w).map(String))})};sheets.set(id,sh);return sh;
}};
const ctx=vm.createContext({SpreadsheetApp:{getActiveSpreadsheet:()=>spreadsheet,openById:()=>spreadsheet,flush(){}},
 PropertiesService:{getScriptProperties:()=>({getProperty:k=>props.get(k),setProperty:(k,v)=>props.set(k,v)})},
 LockService:{getScriptLock:()=>({tryLock:()=>{locked=true;return true},hasLock:()=>locked,releaseLock:()=>locked=false})},
 ContentService:{MimeType:{JSON:'json',JAVASCRIPT:'js'},createTextOutput:body=>({body,setMimeType(m){this.mime=m;return this;}})}});
vm.runInContext(fs.readFileSync(require('node:path').join(__dirname,'../apps_script_webhook.gs'),'utf8'),ctx);
ctx.setup();
const lecture_id='2027-01-knu-adnominal';
const get=(p={})=>JSON.parse(ctx.doGet({parameter:{lecture_id,...p}}).body);
const post=(r)=>JSON.parse(ctx.doPost({postData:{contents:JSON.stringify(r)}}).body);
const base={lecture_id,response_id:'a'.repeat(32),q1:'obj',q2:'subj',q3:'no_ui',q4:'5'};
assert.equal(get().total,0);
assert.equal(post(base).ok,true);
assert.equal(post(base).duplicate,true);
assert.equal(get({action:'receipt',response_id:base.response_id}).received,true);
assert.equal(get({action:'receipt',response_id:'c'.repeat(32)}).received,false);
assert.equal(post({...base,response_id:'b'.repeat(32),q1:'subj',q4:'7'}).ok,true);
const a=get();assert.equal(a.total,2);assert.equal(a.questions.q1.counts.obj,1);assert.equal(a.questions.q4.counts['7'],1);
assert.equal(post({...base,response_id:'c'.repeat(32),q4:'8'}).ok,false);
assert.equal(post({...base,response_id:'d'.repeat(32),q1:'=BAD()'}).ok,false);
assert.equal(post({...base,lecture_id:'forbidden'}).ok,false);
assert.equal(get({lecture_id:'forbidden'}).ok,false);
assert.equal(get().total,2);
assert.equal(Object.hasOwn(a,'rows'),false);
const jsonp=ctx.doGet({parameter:{lecture_id,callback:'quizcb_'+'a'.repeat(32)}});
assert.equal(jsonp.mime,'js');assert.ok(jsonp.body.startsWith('quizcb_'));
assert.equal(ctx.doGet({parameter:{lecture_id,callback:'alert(1)//'}}).mime,'json');
const schemas=JSON.parse(props.get('LECTURE_SCHEMAS'));schemas['other-lecture']={q1:['yes','no']};props.set('LECTURE_SCHEMAS',JSON.stringify(schemas));
assert.equal(post({lecture_id:'other-lecture',response_id:'a'.repeat(32),q1:'yes'}).ok,true);
assert.equal(get({lecture_id:'other-lecture'}).total,1);assert.equal(get().total,2);
assert.equal(locked,false);
console.log('PASS: empty, save, duplicate, receipt, counts, validation, public privacy, callback safety, lecture isolation, lock release');
