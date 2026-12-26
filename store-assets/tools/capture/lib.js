const pp=require('puppeteer-core'),sharp=require('sharp');
const K=1.5;
// ?play=N takes the place on the street (`order`), not the game id
const CAT=process.env.CATALOG||'/Users/minhhuynh/Projects/SupperGame/app/assets/core/scripts/catalog/GameCatalog.ts';
const ORDER={};for(const m of require('fs').readFileSync(CAT,'utf8').matchAll(/id: 'game-(\d+)', order: (\d+)/g))ORDER[m[1]]=m[2];
const place=q=>q.replace(/\{(\d\d)\}/,(_,id)=>ORDER[id]);
const S=ms=>new Promise(r=>setTimeout(r,ms));
async function run(jobs,par=3){
 const b=await pp.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:'new',args:['--use-angle=metal','--mute-audio','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
 const q=[...jobs];
 await Promise.all(Array.from({length:par},async()=>{while(q.length){const j=q.shift();try{await one(b,j)}catch(e){console.log(j.out,String(e).slice(0,200))}}}));
 await b.close();
}
async function one(b,j){
 const c=await b.createBrowserContext();const p=await c.newPage();
 p.on('pageerror',e=>console.log(j.out,'ERR',String(e).slice(0,160)));
 await p.setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1');
 await p.setViewport({width:660,height:1434,deviceScaleFactor:2,isMobile:true,hasTouch:true});
 await p.evaluateOnNewDocument((l,extra)=>{if(localStorage.getItem('xgset'))return;const s=(k,v)=>localStorage.setItem('mmg.'+k,JSON.stringify(v));localStorage.setItem('xgset','1');s('settings.language',l);s('player.profile',{name:l==='vi'?'Minh':'Alex',tag:'4821',gender:'male',createdAt:1790000000000});s('player.figure','C');s('ads.consentDone',true);for(let g=1;g<=20;g++){const n='game.game-'+String(g).padStart(2,'0')+'.';s(n+'tutorialSeen',true);s(n+'tutSeen',true);}for(const k in extra)s(k,extra[k]);},j.lang||'vi',j.store||{});
 await p.goto('http://localhost:7456/'+place(j.q),{waitUntil:'domcontentloaded'});
 await p.addStyleTag({content:'#__vconsole{display:none!important}'});
 const cdp=await p.createCDPSession();
 const lim=(pr,ms)=>Promise.race([pr.catch(()=>{}),S(ms)]);
 const T=(type,x,y)=>lim(cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:x*K,y:y*K}]}),1500);
 let n=0;
 const api={p,S,T,async tap(x,y,ms=60){await T('touchStart',x,y);await S(ms);await T('touchEnd')},async drag(x,y,x2,y2,st=12,ms=16,hold){await T('touchStart',x,y);for(let i=1;i<=st;i++){await T('touchMove',x+(x2-x)*i/st,y+(y2-y)*i/st);await S(ms)}if(!hold)await T('touchEnd')},async shot(){n++;await lim(p.screenshot({path:j.out+'-'+String(n).padStart(2,'0')+'.png'}),8000)}};
 await j.f(api);await lim(c.close(),5000);
}
async function sheet(files,out,cols=5,w=240){const fs=require('fs');files=files.filter(f=>fs.existsSync(f));const h=Math.round(w*1434/660);const ims=await Promise.all(files.map(async(f,i)=>({input:await sharp(f).resize(w,h).toBuffer(),left:(i%cols)*(w+6),top:Math.floor(i/cols)*(h+6)})));await sharp({create:{width:cols*(w+6),height:Math.ceil(files.length/cols)*(h+6),channels:3,background:'#f0f'}}).composite(ims).jpeg({quality:80}).toFile(out)}
module.exports={run,sheet,S};
