/* Taiburyl v2: общие кусочки интерфейса для лендинга, главной ученика, профиля и отдельных страниц.
   Знак (SVG), мини-доска с классическими фигурами (vendor/cburnett-pieces.js), статус-иконки, приветствие по времени суток.
   Без зависимостей; подключается до landing.js, trainer.js и auth.js. Цвета — только токены ui.css. */
(function(){
'use strict';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* знак: основной (чёрный квадрат), light (белый с рамкой), gold. Цвета знака фиксированы брендом */
const HORSE='M19 54 L45 54 L45 49 L41 44 L43 35 L39 22 L32 13 L28 8 L26 15 L17 22 L13 31 L18 35 L26 29 L28 33 L21 44 L19 49 Z';
function mark(variant,cls){
  const v=variant||'ink';
  const bg=v==='light'?'<rect x="1" y="1" width="62" height="62" rx="15" fill="#FFFFFF" stroke="#E4E1D8" stroke-width="2"/>'
    :`<rect width="64" height="64" rx="16" fill="${v==='gold'?'#D49A1E':'#141414'}"/>`;
  const horse=v==='ink'?'#F7F6F2':'#141414',eye=v==='ink'?'#141414':v==='gold'?'#D49A1E':'#FFFFFF',mane=v==='gold'?'#141414':'#D49A1E';
  return `<svg class="v-mark${cls?' '+cls:''}" viewBox="0 0 64 64" aria-hidden="true" focusable="false">${bg}<path d="${HORSE}" fill="${horse}"/><circle cx="27" cy="19" r="1.8" fill="${eye}"/><path d="M28 8 C 33 6, 38 9, 39 14" fill="none" stroke="${mane}" stroke-width="2.4" stroke-linecap="round"/></svg>`;
}
const brand=(tag,attrs)=>`<${tag||'a'} class="v-brand" ${attrs||''}>${mark()}<b>Taiburyl</b></${tag||'a'}>`;

/* мини-доска: fen, opt = { flip, hl:[клетки], from, to (подсветка хода), coords } → SVG */
const FILES='abcdefgh';
function parseFen(fen){
  const rows=String(fen||'').split(' ')[0].split('/'),out={};
  rows.forEach((row,r)=>{let c=0;for(const ch of row){if(/\d/.test(ch)){c+=+ch;continue;}
    const col=ch===ch.toUpperCase()?'w':'b';out[FILES[c]+(8-r)]=col+ch.toUpperCase();c++;}});
  return out;
}
function board(fen,opt){
  const o=opt||{},P=window.TB_CLASSIC_PIECES||{},pos=parseFen(fen),hl=new Set((o.hl||[]).concat(o.from?[o.from]:[],o.to?[o.to]:[]));
  let sq='',pc='';
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){
    const f=o.flip?7-c:c,rk=o.flip?r+1:8-r,name=FILES[f]+rk,dark=(f+rk)%2===1;   /* a1 тёмная */
    sq+=`<rect x="${c*45}" y="${r*45}" width="45" height="45" fill="var(${dark?'--sq-d':'--sq-l'})"/>`;
    if(hl.has(name))sq+=`<rect x="${c*45}" y="${r*45}" width="45" height="45" fill="var(--sq-hl)"/>`;
    const p=pos[name];if(p&&P[p])pc+=`<g transform="translate(${c*45} ${r*45})" data-sq="${name}">${P[p]}</g>`;
  }
  const label=o.label?` role="img" aria-label="${esc(o.label)}"`:' aria-hidden="true"';
  return `<svg class="v-board${o.cls?' '+o.cls:''}" viewBox="0 0 360 360"${label} focusable="false">${sq}${pc}</svg>`;
}

/* статус темы: done (зелёная галочка), part (полукруг), none (пустой круг) */
function stIcon(s,label){
  const a=label?` role="img" aria-label="${esc(label)}"`:' aria-hidden="true"';
  if(s==='done')return `<span class="v-st v-st--done"${a}>${window.TBI?TBI('check'):''}</span>`;
  if(s==='part')return `<span class="v-st v-st--part"${a}><svg viewBox="0 0 22 22" focusable="false"><circle cx="11" cy="11" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M11 2a9 9 0 0 1 0 18z" fill="currentColor"/></svg></span>`;
  return `<span class="v-st v-st--none"${a}></span>`;
}
/* приветствие по времени суток (локальное время устройства) */
function greet(lang){
  const h=new Date().getHours(),ru=lang==='ru';
  if(h>=5&&h<12)return ru?'Доброе утро.':'Қайырлы таң.';
  if(h>=12&&h<18)return ru?'Добрый день.':'Қайырлы күн.';
  return ru?'Добрый вечер.':'Қайырлы кеш.';
}
window.TBV2={esc,mark,brand,board,parseFen,stIcon,greet,icon:(n,c)=>window.TBI?TBI(n,c):''};
})();
