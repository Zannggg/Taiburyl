/* Экран челленджа /c/<slug>?screen=1 — для большого монитора на демо-дне: крупно топ-10, QR на /c/<slug>, обновление каждые 10 с, без звука.
   Язык: ?lang=ru|kk (по умолчанию kk). Если на этом компьютере вошёл администратор — у строк кнопка «Жасыру / Скрыть» (строка пропадает сразу). */
(function(){
'use strict';
const TX={
  kk:{brand:'ТАЙБУРЫЛ',title:'Жылдам',sub:m=>`Блиц-есептер · ${m} минут · 3 қате — ойын бітеді`,players:'қатысушы',runs:'ойын',scan:'Телефоныңызбен сканерлеп, қосылыңыз',
    empty:'Бірінші болыңыз — QR-кодты сканерлеңіз!',soon:d=>`Басталады: ${d}`,over:'Челлендж аяқталды',live:d=>`Аяқталады: ${d}`,hide:'Жасыру',none:'Челлендж табылмады',offline:'Байланыс жоқ — соңғы нәтижелер көрсетілген'},
  ru:{brand:'ТАЙБУРЫЛ',title:'Жылдам',sub:m=>`Блиц-задачи · ${m} минут${m===3?'ы':''} · 3 ошибки — игра окончена`,players:'участников',runs:'игр',scan:'Сканируйте телефоном и присоединяйтесь',
    empty:'Будьте первым — сканируйте QR-код!',soon:d=>`Начало: ${d}`,over:'Челлендж завершён',live:d=>`До ${d}`,hide:'Скрыть',none:'Челлендж не найден',offline:'Нет связи — показаны последние результаты'}};
const qp=new URLSearchParams(location.search),L=qp.get('lang')==='ru'?'ru':'kk',T=TX[L];
document.documentElement.lang=L;
const slug=(location.pathname.match(/^\/c\/([a-z0-9-]{2,32})\/?$/i)||[])[1]||(qp.get('c')||'');
const url=`${location.origin}/c/${slug.toLowerCase()}`,short=url.replace(/^https?:\/\//,'');
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const fmt=t=>{const d=new Date(t*1000);return `${pad(d.getDate())}.${pad(d.getMonth()+1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`;};
let last=null,prev=new Map(),qr='';
try{qr=window.TBQR?TBQR.svg(url,{label:short}):'';}catch(e){qr='';}

function render(d){
  const ev=d.event,st=ev.state==='soon'?T.soon(fmt(ev.starts_at)):ev.state==='over'?T.over:T.live(fmt(ev.ends_at));
  const rows=d.board.slice(0,10);   /* «Жылдам · » — только если его нет в названии челленджа */
  $('cs').innerHTML=`<section class="cs-main">
      <div class="cs-head"><span class="cs-brand">${esc(T.brand)}</span><span class="cs-state">${esc(st)}</span></div>
      <h1 id="csTitle">${/жылдам/i.test(ev.title)?'':esc(T.title)+' · '}${esc(ev.title)}</h1><p class="cs-sub">${esc(T.sub(ev.mode))}</p>
      ${rows.length?`<ol class="cs-rows" id="csRows">${rows.map(r=>{const was=prev.get(r.nick);return `<li class="${was!==undefined&&was!==r.score||was===undefined&&prev.size?'new':''}" data-nick="${esc(r.nick)}">
        <span class="cs-rk">${r.rank}</span><span class="cs-nk">${esc(r.nick)}</span><span class="cs-sc">${r.score}</span>${d.admin&&r.id?`<button type="button" class="cs-hide" data-id="${esc(r.id)}">${esc(T.hide)}</button>`:'<span></span>'}</li>`;}).join('')}</ol>`
        :`<p class="cs-empty">${esc(T.empty)}</p>`}
    </section>
    <aside class="cs-side"><div class="cs-count"><b id="csPlayers">${d.counts.players|0}</b>${esc(T.players)} · ${d.counts.runs|0} ${esc(T.runs)}</div>
      <div class="cs-qr" id="csQR">${qr}</div><div class="cs-url">${esc(short)}</div><p class="cs-hint">${esc(T.scan)}</p></aside>`;
  prev=new Map(rows.map(r=>[r.nick,r.score]));
  $('cs').querySelectorAll('[data-id]').forEach(b=>b.onclick=async()=>{
    b.disabled=true;const li=b.closest('li');if(li)li.remove();   /* сразу пропадает с экрана */
    try{await fetch('/api/admin/hide',{method:'POST',credentials:'same-origin',headers:{'content-type':'application/json'},body:JSON.stringify({kind:'event',id:b.dataset.id,hidden:true})});}catch(e){}
    load();
  });
}
async function load(){
  try{
    const r=await fetch(`/api/hype/event/${encodeURIComponent(slug)}?n=10`,{credentials:'same-origin',cache:'no-store'});
    if(r.status===404){$('cs').innerHTML=`<p class="cs-empty">${esc(T.none)}</p>`;return;}
    if(!r.ok)throw new Error('http');
    last=await r.json();$('csOff').hidden=true;render(last);
  }catch(e){$('csOff').textContent=T.offline;$('csOff').hidden=false;}
}
load();
setInterval(load,10000);
window.TBCScreen={debug:()=>({slug,url,last})};
})();
