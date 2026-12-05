/* Тайбурыл: рейтинг задач — Glicko-2 (Glickman, 2012), одна «партия» на задачу: игрок против задачи с её рейтингом Lichess.
   Задача считается «выигранной», если решена с первой попытки без подсказок. RD задачи фиксированный (она не меняется).
   Чистые функции без DOM: подключается в браузере (window.TBRating) и в тестах Node (module.exports). */
(function(root){
'use strict';
const SCALE=173.7178,TAU=0.5,EPS=1e-6,PUZZLE_RD=80;
const START=1200,START_RD=350,START_VOL=0.06,MIN_RD=45,MAX_RD=350;
const g=phi=>1/Math.sqrt(1+3*phi*phi/(Math.PI*Math.PI));
/* p = {r, rd, vol}; opp — рейтинг задачи; score 1 | 0. Возвращает новый {r, rd, vol} (r и rd — целые) */
function update(p,opp,score,oppRd){
  const mu=(p.r-1500)/SCALE,phi=p.rd/SCALE,sigma=p.vol;
  const muJ=(opp-1500)/SCALE,phiJ=(oppRd||PUZZLE_RD)/SCALE;
  const gJ=g(phiJ),E=1/(1+Math.exp(-gJ*(mu-muJ)));
  const v=1/(gJ*gJ*E*(1-E));
  const delta=v*gJ*(score-E);
  /* новая волатильность (алгоритм Иллинойса) */
  const a=Math.log(sigma*sigma);
  const f=x=>{const ex=Math.exp(x);return ex*(delta*delta-phi*phi-v-ex)/(2*Math.pow(phi*phi+v+ex,2))-(x-a)/(TAU*TAU);};
  let A=a,B;
  if(delta*delta>phi*phi+v)B=Math.log(delta*delta-phi*phi-v);
  else{let k=1;while(f(a-k*TAU)<0&&k<100)k++;B=a-k*TAU;}
  let fA=f(A),fB=f(B),it=0;
  while(Math.abs(B-A)>EPS&&it++<100){const C=A+(A-B)*fA/(fB-fA),fC=f(C);if(fC*fB<=0){A=B;fA=fB;}else fA/=2;B=C;fB=fC;}
  const sig2=Math.exp(A/2);
  const phiStar=Math.sqrt(phi*phi+sig2*sig2);
  const phi2=1/Math.sqrt(1/(phiStar*phiStar)+1/v);
  const mu2=mu+phi2*phi2*gJ*(score-E);
  return {r:Math.round(Math.max(100,Math.min(3000,mu2*SCALE+1500))),rd:Math.round(Math.max(MIN_RD,Math.min(MAX_RD,phi2*SCALE))),vol:Math.max(0.01,Math.min(0.2,sig2))};
}
/* старт: результат теста уровня (с RD поменьше — тест уже что-то сказал) или 1200 */
function start(testRating){
  return Number.isInteger(testRating)&&testRating>=100&&testRating<=3000?{r:testRating,rd:200,vol:START_VOL}:{r:START,rd:START_RD,vol:START_VOL};
}
/* задача под рейтинг: из списка [id, fen, moves, rating, …] — ближайшие в окне ±win (по умолчанию 150), иначе ближайшая */
function near(list,r,win,skip){
  const w=win||150,ok=list.filter(p=>!(skip&&skip(p))&&Math.abs((p[3]|0)-r)<=w);
  if(ok.length)return ok[Math.floor(Math.random()*ok.length)];
  const rest=list.filter(p=>!(skip&&skip(p)));if(!rest.length)return null;
  return rest.reduce((a,b)=>Math.abs(b[3]-r)<Math.abs(a[3]-r)?b:a);
}
const api={update,start,near,START,PUZZLE_RD};
if(typeof module==='object'&&module.exports)module.exports=api;else root.TBRating=api;
})(typeof window!=='undefined'?window:globalThis);
