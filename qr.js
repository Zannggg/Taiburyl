/* Тайбурыл: QR-код без внешних библиотек (CSP: только свои скрипты). Байтовый режим (UTF-8), уровень коррекции M, версии 1–10.
   Алгоритм — по стандарту ISO/IEC 18004 (как в открытой реализации Project Nayuki, MIT): Рида — Соломона, чередование блоков,
   функциональные узоры, маска с наименьшим штрафом. TBQR.svg(text, {px, fg, bg}) → строка <svg>. */
(function(root){
'use strict';
const ECC_M=[-1,10,16,26,18,24,16,18,22,22,26],BLOCKS_M=[-1,1,1,1,2,2,4,4,4,5,5];
const bit=(x,i)=>((x>>>i)&1)!==0;
const rawModules=v=>{let r=(16*v+128)*v+64;if(v>=2){const n=Math.floor(v/7)+2;r-=(25*n-10)*n-55;if(v>=7)r-=36;}return r;};
const dataCodewords=v=>Math.floor(rawModules(v)/8)-ECC_M[v]*BLOCKS_M[v];
function mul(x,y){let z=0;for(let i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11D);z^=((y>>>i)&1)*x;}return z&0xFF;}
function divisor(deg){const r=new Array(deg).fill(0);r[deg-1]=1;let root=1;for(let i=0;i<deg;i++){for(let j=0;j<r.length;j++){r[j]=mul(r[j],root);if(j+1<r.length)r[j]^=r[j+1];}root=mul(root,2);}return r;}
function remainder(data,div){const r=div.map(()=>0);for(const b of data){const f=b^r.shift();r.push(0);div.forEach((c,i)=>{r[i]^=mul(c,f);});}return r;}
function utf8(s){return Array.from(new TextEncoder().encode(s));}
function alignPos(v,size){if(v===1)return [];const n=Math.floor(v/7)+2,step=Math.ceil((v*4+4)/(n*2-2))*2,out=[6];for(let p=size-7;out.length<n;p-=step)out.splice(1,0,p);return out;}

function encode(text){
  const bytes=utf8(text);
  let v=1;for(;v<=10;v++){if(4+8+bytes.length*8<=dataCodewords(v)*8)break;}
  if(v>10)throw new Error('QR: too long');
  const cap=dataCodewords(v)*8,bits=[];
  const put=(val,len)=>{for(let i=len-1;i>=0;i--)bits.push((val>>>i)&1);};
  put(4,4);put(bytes.length,8);bytes.forEach(b=>put(b,8));
  put(0,Math.min(4,cap-bits.length));put(0,(8-bits.length%8)%8);
  for(let pad=0xEC;bits.length<cap;pad^=0xEC^0x11)put(pad,8);
  const data=[];for(let i=0;i<bits.length;i+=8){let b=0;for(let j=0;j<8;j++)b=(b<<1)|bits[i+j];data.push(b);}
  /* блоки и коррекция */
  const nb=BLOCKS_M[v],el=ECC_M[v],raw=Math.floor(rawModules(v)/8),nShort=nb-raw%nb,shortLen=Math.floor(raw/nb),div=divisor(el),blocks=[];
  for(let i=0,k=0;i<nb;i++){const d=data.slice(k,k+shortLen-el+(i<nShort?0:1));k+=d.length;const e=remainder(d,div);if(i<nShort)d.push(0);blocks.push(d.concat(e));}
  const cw=[];for(let i=0;i<blocks[0].length;i++)blocks.forEach((b,j)=>{if(i!==shortLen-el||j>=nShort)cw.push(b[i]);});
  /* матрица */
  const size=v*4+17,M=[...Array(size)].map(()=>new Array(size).fill(false)),F=[...Array(size)].map(()=>new Array(size).fill(false));
  const fn=(x,y,d)=>{M[y][x]=d;F[y][x]=true;};
  for(let i=0;i<size;i++){fn(6,i,i%2===0);fn(i,6,i%2===0);}
  [[3,3],[size-4,3],[3,size-4]].forEach(([x,y])=>{for(let dy=-4;dy<=4;dy++)for(let dx=-4;dx<=4;dx++){const d=Math.max(Math.abs(dx),Math.abs(dy)),xx=x+dx,yy=y+dy;if(xx>=0&&xx<size&&yy>=0&&yy<size)fn(xx,yy,d!==2&&d!==4);}});
  const ap=alignPos(v,size),n=ap.length;
  for(let i=0;i<n;i++)for(let j=0;j<n;j++){if((i===0&&j===0)||(i===0&&j===n-1)||(i===n-1&&j===0))continue;
    for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++)fn(ap[i]+dx,ap[j]+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1);}
  const drawFormat=mask=>{
    const d=(0<<3)|mask;let r=d;for(let i=0;i<10;i++)r=(r<<1)^((r>>>9)*0x537);const b=((d<<10)|r)^0x5412;   /* M = 00 */
    for(let i=0;i<=5;i++)fn(8,i,bit(b,i));fn(8,7,bit(b,6));fn(8,8,bit(b,7));fn(7,8,bit(b,8));
    for(let i=9;i<15;i++)fn(14-i,8,bit(b,i));
    for(let i=0;i<8;i++)fn(size-1-i,8,bit(b,i));
    for(let i=8;i<15;i++)fn(8,size-15+i,bit(b,i));
    fn(8,size-8,true);
  };
  drawFormat(0);
  if(v>=7){let r=v;for(let i=0;i<12;i++)r=(r<<1)^((r>>>11)*0x1F25);const b=(v<<12)|r;for(let i=0;i<18;i++){const bt=bit(b,i),a=size-11+i%3,c=Math.floor(i/3);fn(a,c,bt);fn(c,a,bt);}}
  /* данные зигзагом */
  let k=0;
  for(let right=size-1;right>=1;right-=2){if(right===6)right=5;
    for(let vert=0;vert<size;vert++)for(let j=0;j<2;j++){const x=right-j,up=((right+1)&2)===0,y=up?size-1-vert:vert;
      if(!F[y][x]&&k<cw.length*8){M[y][x]=bit(cw[k>>>3],7-(k&7));k++;}}}
  /* маска с наименьшим штрафом */
  const MASK=[(x,y)=>(x+y)%2===0,(x,y)=>y%2===0,x=>x%3===0,(x,y)=>(x+y)%3===0,(x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2===0,
    (x,y)=>x*y%2+x*y%3===0,(x,y)=>(x*y%2+x*y%3)%2===0,(x,y)=>((x+y)%2+x*y%3)%2===0];
  const apply=m=>{for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(!F[y][x]&&MASK[m](x,y))M[y][x]=!M[y][x];};
  const penalty=()=>{let p=0,dark=0;
    for(let y=0;y<size;y++){let run=1;for(let x=1;x<=size;x++){if(x<size&&M[y][x]===M[y][x-1])run++;else{if(run>=5)p+=run-2;run=1;}}}
    for(let x=0;x<size;x++){let run=1;for(let y=1;y<=size;y++){if(y<size&&M[y][x]===M[y-1][x])run++;else{if(run>=5)p+=run-2;run=1;}}}
    for(let y=0;y<size-1;y++)for(let x=0;x<size-1;x++){const c=M[y][x];if(c===M[y][x+1]&&c===M[y+1][x]&&c===M[y+1][x+1])p+=3;}
    for(let y=0;y<size;y++)for(let x=0;x<size;x++)if(M[y][x])dark++;
    p+=Math.floor(Math.abs(dark*20-size*size*10)/(size*size))*10;return p;};
  let best=0,bestP=Infinity;
  for(let m=0;m<8;m++){apply(m);drawFormat(m);const p=penalty();if(p<bestP){bestP=p;best=m;}apply(m);}
  apply(best);drawFormat(best);
  return {size,modules:M,version:v,mask:best};
}
function svg(text,o){
  o=o||{};const q=encode(text),qz=4,n=q.size+qz*2,fg=o.fg||'#000',bg=o.bg||'#fff';let d='';
  for(let y=0;y<q.size;y++)for(let x=0;x<q.size;x++)if(q.modules[y][x])d+=`M${x+qz},${y+qz}h1v1h-1z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges"${o.px?` width="${o.px}" height="${o.px}"`:''} role="img" aria-label="${(o.label||text).replace(/[&<>"]/g,'')}"><rect width="${n}" height="${n}" fill="${bg}"/><path d="${d}" fill="${fg}"/></svg>`;
}
const api={encode,svg};
if(typeof module==='object'&&module.exports)module.exports=api;else root.TBQR=api;
})(typeof window!=='undefined'?window:globalThis);
