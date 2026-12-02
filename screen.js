/* Реклама /?src=<метка> (functions/index.js отдаёт screen.html): одна задача «мат в 1 ход» без регистрации и без приложения.
   Позиция 6k1/1b3ppp/p1n5/qp6/8/1B3N2/P2Q1PPP/4R1K1 w — единственное решение e1e8 (Re8#): проверено перебором всех 49 ходов
   (chess.js) и Stockfish 19 (мат в 1; следующий лучший — мат в 4). Легальные ходы белых посчитаны заранее (LEGAL), движок не грузим.
   Язык: ?lang → сохранённый на сайте tb-lang → язык браузера (kk/ru) → kk. Переключатель пишет tb-lang (сайт продолжит на нём же).
   Учёт: POST /api/src {src, ev:'open'|'solve'} — анонимные счётчики по меткам за сутки; повтор в той же вкладке не шлём (sessionStorage).
   Кнопки: «Тағы есеп шешу» → /#puzzles (тренажёр, мат в 1 ход), «Тайбурыл туралы» → /#about (лендинг). */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const lget=(k,st)=>{try{return (st||localStorage).getItem(k);}catch(e){return null;}};
const lset=(k,v,st)=>{try{(st||localStorage).setItem(k,v);}catch(e){}};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const FEN='6k1/1b3ppp/p1n5/qp6/8/1B3N2/P2Q1PPP/4R1K1';
const SOLUTION=['e1','e8'];
const LEGAL={b3:'a4 c4 d5 e6 f7 c2 d1',f3:'d4 e5 g5 h4',a2:'a3 a4',d2:'c3 b4 a5 d3 d4 d5 d6 d7 d8 e3 f4 g5 h6 e2 d1 c1 c2 b2',
  g2:'g3 g4',h2:'h3 h4',e1:'e2 e3 e4 e5 e6 e7 e8 f1 d1 c1 b1 a1',g1:'h1 f1'};
for(const k in LEGAL)LEGAL[k]=LEGAL[k].split(' ');

const TX={
  kz:{title:'Ақтар жүреді. 1\u00a0жүрісте мат',ask:'Ақ фигураны таңдап, жүріс жасаңыз.',wrong:'Қайта көріңіз',wrongSub:'Бұл жүріс мат емес.',
    hint:'Көмек',hint1:'Турамен жүріп көріңіз',hint2:'Соңғы қатарға қараңыз',ok:'Керемет!',okSub:'Мат! Тура соңғы қатарға шықты — патшаның қашар жері жоқ.',
    more:'Тағы есеп шешу',about:'Тайбурыл туралы',foot:'Taiburyl — шахмат қазақша және орысша. Тіркелусіз.',
    board:'Шахмат тақтасы. Ақтар жүреді.',docTitle:'Taiburyl — 1 жүрісте мат'},
  ru:{title:'Белые начинают. Мат в\u00a01\u00a0ход',ask:'Выберите белую фигуру и сделайте ход.',wrong:'Попробуйте ещё',wrongSub:'Этот ход не ставит мат.',
    hint:'Подсказка',hint1:'Попробуйте ходом ладьи',hint2:'Посмотрите на последнюю горизонталь',ok:'Отлично!',okSub:'Мат! Ладья вышла на последнюю горизонталь — королю некуда бежать.',
    more:'Ещё задача',about:'О Тайбурыле',foot:'Taiburyl — шахматы на казахском и русском. Без регистрации.',
    board:'Шахматная доска. Ход белых.',docTitle:'Taiburyl — мат в 1 ход'}};

/* ---------- язык ---------- */
const qs=new URLSearchParams(location.search);
function pickLang(){
  const q=(qs.get('lang')||'').toLowerCase();if(q==='ru')return 'ru';if(q==='kk'||q==='kz')return 'kz';
  const s=lget('tb-lang');if(s==='ru'||s==='kz')return s;
  const list=(navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||'']).map(x=>String(x).toLowerCase());
  for(const l of list){if(l.startsWith('kk'))return 'kz';if(l.startsWith('ru'))return 'ru';}
  return 'kz';
}
let lang=pickLang();
const T=()=>TX[lang];

/* ---------- учёт источника ---------- */
const SRC_RE=/^[A-Za-z0-9-]{1,32}$/;
const src=SRC_RE.test(qs.get('src')||'')?qs.get('src').toLowerCase():null;
function count(ev){
  if(!src)return;
  const k='tb-src:'+ev+':'+src;if(lget(k,sessionStorage))return;lset(k,'1',sessionStorage);
  try{fetch('/api/src',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({src,ev}),keepalive:true,credentials:'omit'}).catch(()=>{});}catch(e){}
}

/* ---------- позиция ---------- */
const FILES='abcdefgh';
let pos={};
function load(){pos={};FEN.split('/').forEach((row,ri)=>{let f=0;for(const ch of row){if(/\d/.test(ch)){f+=+ch;continue;}
  pos[FILES[f]+(8-ri)]=(ch===ch.toUpperCase()?'w':'b')+ch.toUpperCase();f++;}});}
load();
const xy=sq=>[FILES.indexOf(sq[0])*45,(8-+sq[1])*45];

/* ---------- состояние ---------- */
const st={sel:null,hint:0,phase:'play',msg:null,last:null,bad:null,drag:null};
const PIECES=window.TB_CLASSIC_PIECES||{};

function draw(){
  const t=T();let h='';
  for(let r=0;r<8;r++)for(let f=0;f<8;f++){const light=(r+f)%2===0;h+=`<rect x="${f*45}" y="${r*45}" width="45" height="45" fill="var(${light?'--sq-l':'--sq-d'})"/>`;}
  const mark=(sq,fill,extra)=>{const [x,y]=xy(sq);return `<rect x="${x}" y="${y}" width="45" height="45" fill="${fill}" ${extra||''}/>`;};
  if(st.last){h+=mark(st.last[0],'var(--sq-hl)')+mark(st.last[1],'var(--sq-hl)');}
  if(st.bad)h+=mark(st.bad,'rgba(181,64,47,.45)');
  if(st.phase==='done')h+=mark('g8','rgba(181,64,47,.55)');
  if(st.sel&&!st.drag)h+=mark(st.sel,'var(--sq-hl)');
  if(st.hint>=1&&st.phase==='play'){const [x,y]=xy(SOLUTION[0]);h+=`<rect class="pulse" x="${x+2}" y="${y+2}" width="41" height="41" fill="none" stroke="var(--gold)" stroke-width="4" rx="3"/>`;}
  if(st.hint>=2&&st.phase==='play'){const [x,y]=xy(SOLUTION[1]);h+=`<rect class="pulse" x="${x+2}" y="${y+2}" width="41" height="41" fill="none" stroke="var(--gold)" stroke-width="4" rx="3"/>`;}
  /* координаты: цифры у левого края, буквы у нижнего */
  for(let i=0;i<8;i++){const dark=i%2===0;   /* dark — цвет подписи на светлой клетке */
    h+=`<text x="2" y="${i*45+9}" font-size="8" font-weight="700" fill="${dark?'#8a7550':'#efe8d9'}">${8-i}</text>`;
    h+=`<text x="${i*45+42}" y="358" font-size="8" font-weight="700" text-anchor="end" fill="${(i%2===1)?'#8a7550':'#efe8d9'}">${FILES[i]}</text>`;}
  if(st.sel&&st.phase==='play')for(const to of LEGAL[st.sel]||[]){const [x,y]=xy(to);
    h+=pos[to]?`<circle cx="${x+22.5}" cy="${y+22.5}" r="20" fill="none" stroke="rgba(20,20,20,.28)" stroke-width="4"/>`:`<circle cx="${x+22.5}" cy="${y+22.5}" r="6.5" fill="rgba(20,20,20,.28)"/>`;}
  for(const sq in pos){if(st.drag&&st.drag.from===sq)continue;const [x,y]=xy(sq);
    h+=`<g class="pc" data-sq="${sq}" transform="translate(${x} ${y})">${PIECES[pos[sq]]||''}</g>`;}
  if(st.drag){const p=pos[st.drag.from];h+=`<g class="pc drag" transform="translate(${st.drag.x-22.5} ${st.drag.y-22.5})">${PIECES[p]||''}</g>`;}
  $('board').innerHTML=`<svg viewBox="0 0 360 360" role="img" aria-label="${esc(t.board)}">${h}</svg>`;
}

function ui(){
  const t=T();
  document.documentElement.lang=lang==='ru'?'ru':'kk';document.title=t.docTitle;
  $('titleT').textContent=t.title;
  document.querySelectorAll('[data-lg]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lg===lang)));
  const m=$('msg');
  if(st.phase==='done'){m.dataset.k='ok';m.innerHTML=`<span><b>${esc(t.ok)}</b><span class="sc-sub">${esc(t.okSub)}</span></span>`;}
  else if(st.msg==='wrong'){m.dataset.k='err';m.innerHTML=`<span><b>${esc(t.wrong)}</b><span class="sc-sub">${esc(t.wrongSub)}</span></span>`;}
  else if(st.hint>0){m.dataset.k='hint';m.textContent=st.hint===1?t.hint1:t.hint2;}
  else{m.dataset.k='';m.textContent=t.ask;}
  const a=$('acts');
  if(st.phase==='done')a.innerHTML=`<a class="sc-btn sc-btn--p" id="goMore" href="/#puzzles" data-go="puzzles">${esc(t.more)}</a><a class="sc-btn" id="goAbout" href="/#about" data-go="about">${esc(t.about)}</a>`;
  else a.innerHTML=`<button type="button" class="sc-btn sc-btn--s" id="hintB"${st.hint>=2||st.busy?' disabled':''}>${esc(t.hint)}${st.hint?` (${st.hint}/2)`:''}</button>`;
  $('foot').textContent=t.foot;
}
function render(){draw();ui();}

/* ---------- ходы ---------- */
let backTimer=0;
function tryMove(from,to){
  if(st.phase!=='play'||st.busy)return;
  if(!(LEGAL[from]||[]).includes(to)){st.sel=null;render();return;}
  st.sel=null;
  if(from===SOLUTION[0]&&to===SOLUTION[1]){
    pos[to]=pos[from];delete pos[from];st.last=[from,to];st.bad=null;st.phase='done';st.msg=null;st.hint=0;
    render();count('solve');const b=$('goMore');if(b)b.focus({preventScroll:true});return;
  }
  /* неверный ход: показываем его на мгновение, потом позиция возвращается */
  const keep=Object.assign({},pos);pos[to]=pos[from];delete pos[from];st.last=null;st.bad=to;st.msg='wrong';st.busy=true;render();
  const bd=$('board');bd.classList.remove('shake');void bd.offsetWidth;bd.classList.add('shake');
  clearTimeout(backTimer);backTimer=setTimeout(()=>{pos=keep;st.bad=null;st.busy=false;render();},700);
}

/* ---------- мышь и палец: нажать-нажать или перетащить ---------- */
const board=$('board');
function sqAt(e){const r=board.getBoundingClientRect();const x=(e.clientX-r.left)/r.width*360,y=(e.clientY-r.top)/r.height*360;
  if(x<0||y<0||x>=360||y>=360)return null;return {sq:FILES[Math.floor(x/45)]+(8-Math.floor(y/45)),x,y};}
const own=sq=>pos[sq]&&pos[sq][0]==='w';
board.addEventListener('pointerdown',e=>{
  if(st.phase!=='play'||st.busy||e.button>0)return;const p=sqAt(e);if(!p)return;
  if(st.sel&&st.sel!==p.sq&&!own(p.sq)){tryMove(st.sel,p.sq);return;}
  if(!own(p.sq)){st.sel=null;render();return;}
  e.preventDefault();
  const was=st.sel===p.sq;st.sel=p.sq;st.drag={from:p.sq,x:p.x,y:p.y,moved:false,was,id:e.pointerId};
  try{board.setPointerCapture(e.pointerId);}catch(er){}
  render();
});
board.addEventListener('pointermove',e=>{
  const d=st.drag;if(!d||e.pointerId!==d.id)return;const r=board.getBoundingClientRect();
  const x=(e.clientX-r.left)/r.width*360,y=(e.clientY-r.top)/r.height*360;
  if(!d.moved&&Math.hypot(x-d.x,y-d.y)<6)return;d.moved=true;d.x=Math.max(0,Math.min(360,x));d.y=Math.max(0,Math.min(360,y));draw();
});
function endDrag(e,cancel){
  const d=st.drag;if(!d||e.pointerId!==d.id)return;st.drag=null;
  const p=cancel?null:sqAt(e);
  if(d.moved){if(p&&p.sq!==d.from)tryMove(d.from,p.sq);else render();return;}
  if(d.was){st.sel=null;}   /* второе нажатие на ту же фигуру снимает выбор */
  render();
}
board.addEventListener('pointerup',e=>endDrag(e,false));
board.addEventListener('pointercancel',e=>endDrag(e,true));

/* ---------- кнопки ---------- */
document.addEventListener('click',e=>{
  const lg=e.target.closest('[data-lg]');
  if(lg){lang=lg.dataset.lg==='ru'?'ru':'kz';lset('tb-lang',lang);render();return;}
  if(e.target.closest('#hintB')){if(st.phase==='play'&&st.hint<2){st.hint++;st.msg=null;st.sel=null;render();}return;}
  if(e.target.closest('[data-go]'))lset('tb-lang',lang);   /* сайт откроется на том же языке */
});

render();
count('open');
window.TBScreen={debug:()=>({phase:st.phase,hint:st.hint,lang,src,sel:st.sel,busy:!!st.busy}),move:tryMove};
})();
