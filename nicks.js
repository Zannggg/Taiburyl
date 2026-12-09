/* Ники детей: только из этого списка (правило «никаких персональных данных детей»). Тот же список — NICKS в
   functions/_lib/validate.js (проверяет tests/nicks.test.js). Если ник уже занят в семье или группе, добавляется номер: «Барыс 2». */
window.TB_NICKS=['Тұлпар','Қыран','Сұңқар','Бүркіт','Барыс','Арлан','Бөрі','Түлкі','Құлан','Арқар','Елік','Аққу','Тарлан','Жұлдыз','Шолпан','Темірқазық','Алтай','Ертіс','Самал','Боран'];
window.TB_NICK_NEXT=function(base,taken){const t=new Set(taken||[]);if(!t.has(base))return base;for(let i=2;i<100;i++){const n=base+' '+i;if(!t.has(n))return n;}return base;};
/* Имя ребёнка (политика v7): поле «Аты / Имя» в кабинетах учителя и родителя (space.js, auth.js).
   1–20 символов: буквы (кириллица с казахскими, латиница), пробел, точка, дефис — та же проверка на сервере (validate.childName).
   Готовые ники остаются быстрым выбором: клик подставляет ник в поле. Флажок согласия родителя — пока взрослый его не подтвердил. */
(function(){
const L='\\p{Script=Cyrillic}\\p{Script=Latin}';
const RE=new RegExp(`^[${L}](?:[${L} .-]*[${L}.])?$`,'u');
const TX={
 kz:{label:'Аты',hint:'Тек атын немесе аты мен тегінің бірінші әрпін жазыңыз (Әли Б.)',warn:'Тегін толық жазбаңыз: бірінші әрпі жеткілікті (Әли Б.)',
  quick:'Немесе тізімнен лақап ат таңдаңыз:',consent:'Ата-ананың / заңды өкілдің келісімі бар',
  consentNote:'Бір рет белгіленеді. Аты тек сіздің тобыңызда не отбасыңызда көрінеді, жарияланбайды және баламен бірге өшіріледі.',
  errLen:'Аты 1–20 таңба болуы керек',errChars:'Атында тек әріптер, бос орын, нүкте және сызықша болады',errConsent:'Ата-ананың / заңды өкілдің келісімін белгілеңіз',errBad:'Бұл атты қолдануға болмайды'},
 ru:{label:'Имя',hint:'Только имя или имя и первая буква фамилии (Әли Б.)',warn:'Не пишите фамилию полностью: достаточно первой буквы (Әли Б.)',
  quick:'Или выберите ник из списка:',consent:'Есть согласие родителя / законного представителя',
  consentNote:'Отмечается один раз. Имя видно только в вашей группе или семье, не публикуется и удаляется вместе с ребёнком.',
  errLen:'Имя — от 1 до 20 символов',errChars:'В имени только буквы, пробел, точка и дефис',errConsent:'Отметьте согласие родителя / законного представителя',errBad:'Это имя использовать нельзя'}};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=v=>String(v||'').normalize('NFC').trim().replace(/\s+/g,' ');
const stock=n=>{const m=/^(.+?)(?: ([2-9]|[1-9][0-9]))?$/.exec(n);return !!(m&&window.TB_NICKS.includes(m[1]));};
const warnOf=n=>{const w=norm(n).split(' ');return !stock(norm(n))&&w.length>1&&[...w[1]].length>2;};
/* → '' (можно) или код ошибки: len | chars */
function check(v){const n=norm(v),len=[...n].length;if(stock(n))return '';if(len<1||len>20)return 'len';if(!RE.test(n)||/[.-]{2}| [.-]|- /.test(n))return 'chars';return '';}
/* поле: o = { lang, name (имя input), value, consent (показать флажок), id } */
function field(o){
  const t=TX[o.lang==='ru'?'ru':'kz'],id=o.id||('nm'+o.name),v=o.value||'';
  return `<div class="nm-f"><label class="ax-f sp-f" for="${id}"><span>${esc(t.label)}</span><input id="${id}" name="${esc(o.name)}" data-namefield maxlength="20" autocomplete="off" spellcheck="false" autocapitalize="words" value="${esc(v)}" aria-describedby="${id}h ${id}w"></label>
   <p class="note" id="${id}h">${esc(t.hint)}</p><p class="nm-warn" id="${id}w" aria-live="polite">${warnOf(v)?esc(t.warn):''}</p>
   <p class="note nm-q">${esc(t.quick)}</p><div class="ax-nicks nm-chips">${window.TB_NICKS.map(n=>`<button type="button" class="ax-nick${n===norm(v).replace(/ \d+$/,'')?' on':''}" data-namefill="${esc(n)}">${esc(n)}</button>`).join('')}</div>
   ${o.consent?`<label class="sp-check nm-consent"><input type="checkbox" name="nameConsent" data-nameconsent><span><b>${esc(t.consent)}</b><small>${esc(t.consentNote)}</small></span></label>`:''}</div>`;
}
/* быстрый выбор ника и мягкое предупреждение о фамилии — делегированные обработчики на всей странице */
document.addEventListener('click',e=>{const b=e.target.closest('[data-namefill]');if(!b)return;e.preventDefault();
  const box=b.closest('.nm-f'),inp=box&&box.querySelector('[data-namefield]');if(!inp)return;
  inp.value=b.dataset.namefill;inp.dispatchEvent(new Event('input',{bubbles:true}));box.querySelectorAll('[data-namefill]').forEach(x=>x.classList.toggle('on',x===b));});
document.addEventListener('input',e=>{const inp=e.target.closest&&e.target.closest('[data-namefield]');if(!inp)return;
  const box=inp.closest('.nm-f'),w=box&&box.querySelector('.nm-warn');const lg=document.documentElement.lang==='ru'?'ru':'kz';
  if(w)w.textContent=warnOf(inp.value)?TX[lg].warn:'';
  if(box)box.querySelectorAll('[data-namefill]').forEach(x=>x.classList.toggle('on',x.dataset.namefill===norm(inp.value).replace(/ \d+$/,'')));});
window.TB_NAME={check,field,stock:v=>stock(norm(v)),norm,warn:warnOf,text:(lang,k)=>TX[lang==='ru'?'ru':'kz'][k]};
})();
