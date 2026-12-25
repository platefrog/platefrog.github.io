const slides = [...document.querySelectorAll('.slide')];
let idx = 0;
const picker = document.getElementById('slide-picker');
const progress = document.getElementById('slide-progress');
const deck = document.getElementById('deck');
const full = document.getElementById('full-btn');
function renderSlide() {
  slides.forEach((s, i) => s.classList.toggle('active', i === idx));
  document.getElementById('pageNum').textContent = `${idx + 1} / ${slides.length}`;
  picker.value = String(idx);
  progress.value = idx + 1;
  document.getElementById('prev-btn').disabled = idx === 0;
  document.getElementById('next-btn').disabled = idx === slides.length - 1;
  slides[idx].scrollTop = 0;
  deck.scrollTop = 0;
}
function next(){idx=Math.min(slides.length-1,idx+1);renderSlide();}
function prev(){idx=Math.max(0,idx-1);renderSlide();}
let group = picker;
slides.forEach((slide,i)=>{
  if(i===1 || slide.classList.contains('section-divider')){
    group=document.createElement('optgroup');
    group.label=i===1?'1부. 간판에서 발견한 문제':slide.dataset.title;
    picker.append(group);
  }
  group.append(new Option((i+1)+'. '+slide.dataset.title,i));
});
picker.addEventListener('change',()=>{idx=Number(picker.value);renderSlide()});
progress.max=slides.length;
const start=Number(new URLSearchParams(location.search).get('slide'));
if(Number.isInteger(start)&&start>=1&&start<=slides.length)idx=start-1;
renderSlide();
function nativeFull(){return document.fullscreenElement || document.webkitFullscreenElement;}
function setFocus(value){
  document.body.classList.toggle('focus-mode',value);
  full.textContent=value?'전체 화면 종료':'전체 화면';
  full.setAttribute('aria-pressed',String(value));
}
async function toggleFullscreen(){
  const focused=document.body.classList.contains('focus-mode');
  if(focused){
    setFocus(false);
    try{if(nativeFull()){const exit=document.exitFullscreen||document.webkitExitFullscreen; if(exit)await exit.call(document);}}catch(_){}
    return;
  }
  setFocus(true);
  // Browser-level fullscreen when supported; otherwise keep the browser viewport filled.
  try{
    const root=document.documentElement;
    const request=root.requestFullscreen||root.webkitRequestFullscreen;
    if(request)await request.call(root);
  }catch(_){}
}
function syncFullscreen(){if(nativeFull())setFocus(true);else setFocus(false);}
document.addEventListener('fullscreenchange',syncFullscreen);
document.addEventListener('webkitfullscreenchange',syncFullscreen);
window.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&document.body.classList.contains('focus-mode')){setFocus(false);return;}
  if(/INPUT|SELECT|TEXTAREA|BUTTON/.test(e.target.tagName))return;
  if(e.key==='ArrowRight'||e.key===' '||e.key==='PageDown'){e.preventDefault();next();}
  if(e.key==='ArrowLeft'||e.key==='PageUp'){e.preventDefault();prev();}
  if(e.key==='Home'){e.preventDefault();idx=0;renderSlide();}
  if(e.key==='End'){e.preventDefault();idx=slides.length-1;renderSlide();}
  if(e.key.toLowerCase()==='f'){e.preventDefault();toggleFullscreen();}
});
    const tabData = [
      ['자료 찾기', '상호를 출발점으로 AB·AC·AD와 BA·CA·DA 사례를 찾아 줘. 실제 용례와 비교를 위해 만든 표현을 구별해 줘.'],
      ['가설 세우기', '각 구성에 ‘의’를 넣어 해석이 달라지는 경우를 나눠 줘. 상호의 친숙도, 결합 유형, 문맥의 영향을 구별해 가설을 세워 줘.'],
      ['반례 찾기', '같은 설명이 상호가 아닌 ‘갈비 생각’ 같은 표현에서도 성립하는지 반례를 찾아 줘.']
    ];
    function showTab(n) {
      document.querySelectorAll('.tab').forEach((t, i) => t.classList.toggle('active', i === n));
      const panel=document.getElementById('tab-content');
      panel.querySelector('h3').textContent=tabData[n][0];
      panel.querySelector('p').textContent=tabData[n][1];
    }

