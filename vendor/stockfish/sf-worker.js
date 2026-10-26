/* Обёртка над stockfish-19-lite-single.js: если сервер отдаёт .wasm без Content-Type: application/wasm,
   файл скачивается целиком и подаётся движку с правильным типом. Лицензия и исходники движка — рядом (LICENSE.txt, SOURCE.txt). */
const origFetch=self.fetch;
self.fetch=function(u){
  const p=origFetch.apply(self,arguments);
  if(!/\.wasm(\?|#|$)/.test(String(u&&u.url||u)))return p;
  return p.then(r=>{
    if(!r.ok||(r.headers.get('content-type')||'').indexOf('application/wasm')===0)return r;
    return r.arrayBuffer().then(b=>new Response(b,{status:200,headers:{'Content-Type':'application/wasm'}}));
  });
};
importScripts('stockfish-19-lite-single.js');
