// Keys = game id (game-XX). {XX} in ?play={XX} becomes that game's place on the street, read from GameCatalog.ts (lib.js).
const R=(a,b)=>a+Math.random()*(b-a);
const until=async(a,ms,f)=>{const e=Date.now()+ms;while(Date.now()<e)await f()};
// each: query, play button, play loop (runs beside the camera)
let up=0;module.exports={
'18u':{q:'?play={18}&dtGod=1&dtRoom=5',b:[220,715],f:async a=>{const d=up++<4?[0,-1]:[[0,-1],[1,0],[-1,0]][Math.floor(R(0,3))];await a.drag(220,600,220+d[0]*90,600+d[1]*90,6,20);await a.S(500)}},
'13g':{q:'?play={13}&ddGod=1',b:[220,722],f:async a=>{await a.tap(220,600,R(500,1000));await a.S(1500)}},
'00':{q:'?devGame=11',b:[220,300],street:1,f:async a=>{await a.S(3000);await a.drag(220,600,220,520,10,30);await a.S(1500)}},
'02':{go:1,q:'?play={02}&cfLevel=5',b:[220,622],b2:[220,622],f:async a=>{await a.S(4000)}},
'04':{q:'?play={04}&tdStart=30',b:[220,808],b2:[220,820],f:async a=>{await a.drag(220,700,R(80,360),700,14,30)}},
'05':{q:'?play={05}&ccStart=40',b:[220,711],b2:[220,820],f:async a=>{await a.tap(R(0,1)<.5?100:340,600);await a.S(R(300,700))}},
'10':{q:'?play={10}&gsGod=1&gsTier=4&gsAmmo=300',b:[220,786],b2:[220,875],f:async a=>{await a.drag(220,760,R(60,380),R(724,800),20,30)}},
'11':{q:'?play={11}&lxGod=1&lxK=0.4&lxNight=0',b:[220,723],f:async a=>{await a.tap(R(0,1)<.5?100:340,600,R(100,350));await a.S(200)}},
'12':{q:'?play={12}&ltQ=12&ltTime=5',b:[220,631],b2:[220,820],f:async a=>{await a.S(3000)}},
'13':{q:'?play={13}&ddBg=1',b:[220,722],f:async a=>{await a.tap(220,600,R(500,900));await a.S(1200)}},
'14':{go:1,q:'?play={14}&lnStart=300&lnBg=deo&lnWeather=sun',b:[220,779],b2:[220,860],f:async a=>{await a.S(500)}},
'15':{q:'?play={15}&rdStart=15&rdBg=beach',b:[220,825],b2:[220,560],f:async a=>{await a.drag(220,800,R(160,280),R(740,860),10,60)}},
'16':{q:'?play={16}&tmGod=1&tmMaze=3&tmFog=0',b:[220,780],f:async a=>{await a.drag(220,760,R(150,290),R(690,830),10,60);await a.tap(300,700)}},
'17':{q:'?play={17}&daGod=1&daScore=30',b:[220,780],f:async a=>{await a.drag(220,760,R(170,270),R(710,810),8,40);await a.tap(220,760);await a.S(150)}},
'18':{q:'?play={18}&dtGod=1&dtRoom=5',b:[220,715],f:async a=>{const d=[[0,-1],[1,0],[-1,0],[0,1]][Math.floor(R(0,3))];await a.drag(220,600,220+d[0]*90,600+d[1]*90,6,20);await a.S(300)}},
'19':{q:'?play={19}&xtGod=1&xtFloor=6',b:[220,715],f:async a=>{await a.S(R(700,1200));await a.tap(220,500)}},
'20':{q:'?play={20}&dmGod=1&dmBoard=3',b:[220,760],f:async a=>{await a.tap(R(60,380),R(520,800));await a.S(500)}},
'09':{q:'?play={09}&ngGod=1&ngStart=40',b:[220,787],b2:[220,820],f:async a=>{await a.drag(220,700,R(0,1)<.5?100:340,700,5,20);await a.S(400);await a.tap(220,700)}},
'01':{q:'?play={01}',b:[220,350],f:async a=>{await a.tap(220,500);await a.S(430)}},
'21':{q:'?play={21}&nsGod=1&nsSize=6&nsFloor=tile',b:[220,782],b2:[220,859],f:async a=>{await a.p.evaluate(async()=>{
  const find=n=>{for(const c of n.components||[])if(c.owner&&c.owner.enter)return c.owner;for(const k of n.children){const r=find(k);if(r)return r}return null};
  const g=find(cc.director.getScene());if(!g||g.phase!=='playing')return;if(g.step==='wait'){g.score=112;g.floors=8;g.refreshHud();g.endWait();return}
  if(g.step==='draw'&&g.path.length<14)g.enter(g.floor.answer[g.path.length],true)});await a.S(160)}},
};
