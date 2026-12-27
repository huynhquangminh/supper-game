const {run,sheet}=require('./lib');const G=require('./games');
const only=(process.argv[2]||'').split(',').filter(Boolean),lang=process.argv[3]||'vi',N=+(process.argv[4]||8),gap=+(process.argv[5]||1300),pre=process.argv[6]||'g';
(async()=>{const ks=only.length?only:Object.keys(G).sort();
await run(ks.map(k=>({out:pre+k,q:G[k].q,lang,store:G[k].store,f:async a=>{await a.S(+(process.env.W||19000));if(!G[k].street)await a.tap(...G[k].b);await a.S(1200);if(G[k].b2){await a.tap(...G[k].b2);await a.S(300)}if(G[k].go){await a.tap(220,500);await a.S(300)}let on=true;const pl=(async()=>{while(on)await G[k].f(a)})();for(let i=0;i<N;i++){await a.S(gap);await a.shot()}on=false;await pl;}})),2);
for(const k of ks)await sheet(Array.from({length:N},(_,i)=>pre+k+'-'+String(i+1).padStart(2,'0')+'.png'),pre+k+'.jpg',8,190);
console.log('DONE')})()
