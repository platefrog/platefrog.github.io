/* Shared quiz engine: copy alongside config.json for each lecture. */
const $ = id => document.getElementById(id);
const submit = $('quizForm').querySelector('button[type=submit]');
const say = text => $('quizDone').textContent = text;
let live = null, liveError = '', polling = false, busy = false, endpoint = '', localRecord = null;
const randomId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b=>b.toString(16).padStart(2,'0')).join('');
const options = q => q.type === 'scale' ? Array.from({length:q.max-q.min+1},(_,i)=>({value:String(i+q.min),label:String(i+q.min)+'점'})) : q.options;
function key(kind) { return 'lecture_v2_'+CONFIG.lecture_id+'_'+kind; }
function stored(kind) { try {return JSON.parse(localStorage.getItem(key(kind))||'null');} catch (_) {return null;} }
function save(kind,value) {try {localStorage.setItem(key(kind),JSON.stringify(value));return true;}catch(_){return false;}}
function validatedEndpoint(raw) {
  if(!raw) return '';
  const u=new URL(raw);
  if(u.origin!=='https://script.google.com'||!/^\/macros\/s\/[a-zA-Z0-9_-]+\/exec$/.test(u.pathname)||u.search||u.hash) throw Error('invalid webhook');
  return u.href;
}
function api(params) {
  return new Promise((resolve,reject)=>{
    const cb='quizcb_'+randomId(), u=new URL(endpoint), script=document.createElement('script');
    Object.entries({...params,lecture_id:CONFIG.lecture_id,callback:cb,_:Date.now()}).forEach(([k,v])=>u.searchParams.set(k,v));
    let timer;
    const finish=(err,value)=>{clearTimeout(timer);delete window[cb];script.remove();err?reject(err):resolve(value);};
    window[cb]=data=>data&&data.ok?finish(null,data):finish(Error('API error'));
    timer=setTimeout(()=>finish(Error('timeout')),10000);
    script.onerror=()=>finish(Error('connection error'));
    script.src=u.href; document.head.append(script);
  });
}
function localAggregate() {
  const record=localRecord||stored('local');
  const questions={};
  CONFIG.questions.forEach(q=>{
    const counts=Object.fromEntries(options(q).map(o=>[o.value,0]));
    const value=record?.[q.id]; const n=Object.hasOwn(counts,value)?1:0;
    if(n)counts[value]++;
    questions[q.id]={n,counts};
  });
  return {total:record?1:0,questions};
}
function renderDistribution() {
  if(!CONFIG)return;
  const q=CONFIG.questions.find(x=>x.id===$('dist-question').value)||CONFIG.questions[0];
  $('dist-title').textContent=q.prompt;
  $('dist-bars').replaceChildren();
  let data=null, label='', snapshot=false;
  if(mode==='live'){
    data=live?.questions?.[q.id]||null;
    label=liveError ? (live?'연결 끊김 · 마지막 확인값':'실시간 집계 연결 실패') : live ? 'Google Sheets 실시간' : '실시간 연결 중';
    if(live)label+=' · n='+String(data?.n??0)+' · '+new Date(live.updated_at).toLocaleTimeString('ko-KR');
  }else if(mode==='local'){
    data=localAggregate().questions[q.id]; label='이 브라우저의 테스트 응답 · n='+data.n;
  }else {
    snapshot=true;
    const p=CONFIG.snapshot?.pairs?.[0];
    // Only q1 has a matching starter snapshot; other numbers are not measured results.
    data=q.id==='q1'&&p&&p.pair==='인간사냥'?{n:100,counts:{obj:p.obj,subj:p.subj}}:null;
    label=data?'예시 스냅샷 · 실측 자료 아님':'이 문항의 예시 스냅샷 없음';
  }
  options(q).forEach((o,i)=>{
    const row=document.createElement('div'); row.className='bar-row';
    const lab=document.createElement('div');lab.className='bar-label';
    const name=document.createElement('span');name.textContent=o.label;
    const val=document.createElement('span');
    const count=data?.counts?.[o.value]??0;
    const pct=data?.n?Math.round(1000*count/data.n)/10:0;
    val.textContent=!data?'—':snapshot?pct+'%':count+'명 · '+pct+'%';
    lab.append(name,val);
    const bg=document.createElement('div');bg.className='bar-bg';
    const bar=document.createElement('div');bar.className='bar-fill';bar.style.width=Math.max(0,Math.min(100,pct))+'%'; if(i%2)bar.style.background='#f59e0b';
    bg.append(bar);row.append(lab,bg);$('dist-bars').append(row);
  });
  $('dist-source').textContent=label;
  $('data-mode').textContent='데이터: '+({live:'실시간',snapshot:'예시',local:'로컬 테스트'}[mode])+' (S)';
  $('refresh').disabled=!endpoint||polling;
}
async function refreshLive(){
  if(!CONFIG||!endpoint||polling||document.body.classList.contains('quiz-mode'))return;
  polling=true;renderDistribution();
  try{
    const reply=await api({action:'aggregate'});
    if(reply.lecture_id!==CONFIG.lecture_id||!reply.questions||CONFIG.questions.some(q=>!reply.questions[q.id]))throw Error('schema mismatch');
    live=reply;liveError='';
  }catch(_){liveError='연결 실패';}finally{polling=false;renderDistribution();}
}
function toggleDataMode(){
  const modes=endpoint?['live','snapshot','local']:['snapshot','local'];
  mode=modes[(modes.indexOf(mode)+1)%modes.length];renderDistribution();if(mode==='live')refreshLive();
}
function exportCSV(){
  if(!CONFIG)return;
  const rows=[['source','lecture_id','question_id','option','count','n']];
  if(mode==='snapshot'){alert('예시 스냅샷은 실제 응답 CSV로 내보내지 않습니다.');return;}
  if(mode==='live'&&!live){alert('확인된 실시간 응답이 없습니다.');return;}
  const d=mode==='live'?live:localAggregate();
  CONFIG.questions.forEach(q=>options(q).forEach(o=>rows.push([mode,CONFIG.lecture_id,q.id,o.value,d.questions[q.id].counts[o.value],d.questions[q.id].n])));
  const csv='\ufeff'+rows.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n');
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a'); a.href=url;a.download=CONFIG.lecture_id+'-'+mode+'-aggregate.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function buildQuiz(){
  const container=$('questionsContainer'); container.replaceChildren(); $('dist-question').replaceChildren();
  CONFIG.questions.forEach((q,i)=>{
    const opt=document.createElement('option');opt.value=q.id;opt.textContent=(i+1)+'. '+q.prompt;$('dist-question').append(opt);
    const card=document.createElement('fieldset');card.className='q-card';
    const legend=document.createElement('legend');legend.textContent=(i+1)+'. '+q.prompt;card.append(legend);
    options(q).forEach(o=>{
      const label=document.createElement('label');label.className='q-opt';
      const input=document.createElement('input');input.type='radio';input.name=q.id;input.value=o.value;input.required=true;
      label.append(input,document.createTextNode(' '+o.label));card.append(label);
    });
    container.append(card);
  });
  const record=stored(endpoint?'pending':'local');
  if(record){
    for(const q of CONFIG.questions){const input=[...container.querySelectorAll('input')].find(x=>x.name===q.id&&x.value===record[q.id]);if(input)input.checked=true;}
  }
  if(endpoint&&stored('confirmed')){say('이미 제출 확인되었습니다.');submit.disabled=true;container.disabled=true;container.querySelectorAll('input').forEach(x=>x.disabled=true);}
  else if(!endpoint&&record){say('로컬 테스트 저장 완료 · Google Sheets 미전송');submit.disabled=true;}
  else{say(endpoint?(record?'미확인 응답이 있습니다. 다시 제출하면 같은 ID로 확인합니다.':'모든 문항에 응답해 주세요.'):'로컬 테스트 모드 · 다른 기기와 합산되지 않습니다.');submit.disabled=false;}
}
function syncMode(){
  const quiz=location.hash==='#quiz';document.body.classList.toggle('quiz-mode',quiz);
  if(!quiz&&mode==='live')refreshLive();
}
window.addEventListener('hashchange',syncMode);syncMode();
window.addEventListener('keydown',e=>{
  if(document.body.classList.contains('quiz-mode')||/INPUT|SELECT|TEXTAREA|BUTTON/.test(e.target.tagName))return;
  if(e.key==='ArrowRight'||e.key===' '){e.preventDefault();next();}
  if(e.key==='ArrowLeft')prev();if(e.key.toLowerCase()==='q')toggleQR();if(e.key.toLowerCase()==='s')toggleDataMode();if(e.key==='Escape')toggleQR(false);
});
$('dist-question').addEventListener('change',renderDistribution);
$('quizForm').addEventListener('submit',async e=>{
  e.preventDefault();if(!CONFIG||busy)return;
  busy=true;submit.disabled=true;
  try {
    if(!endpoint){
      localRecord={response_id:randomId(),...Object.fromEntries(new FormData(e.target))};
      const saved=save('local',localRecord);say(saved?'로컬 테스트 저장 완료 · Google Sheets 미전송':'현재 화면에만 응답을 기록했습니다. 브라우저 저장 실패');renderDistribution();return;
    }
    const prior=stored('pending');
    const record=prior||{lecture_id:CONFIG.lecture_id,response_id:randomId(),...Object.fromEntries(new FormData(e.target))};
    if(!save('pending',record)){say('브라우저 저장소를 사용할 수 없습니다. 저장소 허용 후 다시 시도해 주세요.');submit.disabled=false;return;}
    say('서버 저장을 확인하는 중…');$('questionsContainer').querySelectorAll('input').forEach(x=>x.disabled=true);
    try{
      await fetch(endpoint,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(record),signal:AbortSignal.timeout(12000)});
    }catch(_){/* Even if the request failed locally, check whether the server stored it. */}
    let receipt;
    for(let i=0;i<2;i++){
      try{receipt=await api({action:'receipt',response_id:record.response_id});if(receipt.received)break;}catch(_){}
    }
    if(receipt?.received){save('confirmed',true);say('제출 완료 · Google Sheets 저장 확인');}
    else{say('저장 여부 미확인. 같은 응답을 다시 제출해 주세요(중복 방지).');submit.disabled=false;}
  }finally{busy=false;}
});
window.addEventListener('storage',()=>{if(mode==='local')renderDistribution();});
fetch('./config.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('config');return r.json();}).then(cfg=>{
  CONFIG=cfg;
  endpoint=validatedEndpoint(cfg.webhook_url);
  [['venue','s-venue'],['title','s-title'],['subtitle','s-sub'],['speaker','s-speaker']].forEach(([k,id])=>$(id).textContent=cfg[k]);
  mode=endpoint?'live':'local';buildQuiz();renderDistribution();syncMode();
  setInterval(()=>{if(mode==='live'&&!document.hidden)refreshLive();},Math.max(5000,Number(cfg.poll_interval_ms)||5000));
}).catch(()=>{say('설정을 불러오지 못했습니다. 강연자에게 문의해 주세요.');$('dist-source').textContent='설정 오류';submit.disabled=true;});
