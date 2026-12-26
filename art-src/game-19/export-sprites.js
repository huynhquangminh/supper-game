// Exports the game's own drawings (scripts/Art.ts) as SVG for gen.py (icon + cover). 'cc' is replaced by the tiny stub cc-stub.js:
//   npx esbuild export-sprites.js --bundle --platform=node --format=cjs --alias:cc=./cc-stub.js --outfile=/tmp/sp.cjs && node /tmp/sp.cjs sprites.json
import * as A from '../../app/assets/games/game-19/scripts/Art.ts'; import fs from 'fs';
class G{constructor(){this.o=[];this.d='';}moveTo(x,y){this.d+=`M${x.toFixed(2)} ${(-y).toFixed(2)}`}lineTo(x,y){this.d+=`L${x.toFixed(2)} ${(-y).toFixed(2)}`}close(){this.d+='Z'}rect(x,y,w,h){this.moveTo(x,y);this.lineTo(x+w,y);this.lineTo(x+w,y+h);this.lineTo(x,y+h);this.close()}clear(){}
 c(k){return `rgb(${k.r},${k.g},${k.b})`}fill(){this.o.push(`<path d="${this.d}" fill="${this.c(this.fillColor)}"${this.fillColor.a<255?` fill-opacity="${(this.fillColor.a/255).toFixed(3)}"`:''}/>`);this.d=''}
 stroke(){this.o.push(`<path d="${this.d}" fill="none" stroke="${this.c(this.strokeColor)}" stroke-width="${this.lineWidth.toFixed(2)}" stroke-linejoin="round" stroke-linecap="round"${this.strokeColor.a<255?` stroke-opacity="${(this.strokeColor.a/255).toFixed(3)}"`:''}/>`);this.d=''}}
const out={},mk=(n,f)=>{const g=new G();f(new A.Pen(g),g);out[n]=g.o.join('')};
mk('player',p=>A.drawPosed(p,()=>A.drawPlayer(p,'cap'),34,'ak',0.42));
mk('playerCoi',p=>A.drawPosed(p,()=>A.drawPlayer(p,'coi'),34,'revolver',0.36));
mk('ninja',p=>A.drawPosed(p,()=>A.drawPlayer(p,'ninja'),34,'star',0.3));
mk('non',p=>A.drawPosed(p,()=>A.drawPlayer(p,'non'),34,'bow',0.3));
const foe=(kind,genre,color,bh,w,boss=false)=>p=>A.drawPosed(p,()=>A.drawFoe(p,{kind,genre,color,bh,boss}),bh,w,-0.35);
mk('foeGun',foe('thuong','gun','#FF4D5E',44,'pistol'));mk('foeBow',foe('thuong','bow','#23D5C3',40,'bow'));mk('foeNin',foe('thuong','nin','#A07CFF',38,'star'));mk('samurai',foe('samurai','nin','#C22F3F',38,'kunai',true));mk('trum',foe('trum','gun','#6A4FD0',36,'revolver',true));
mk('playerIcon',p=>A.drawPosed(p,()=>A.drawPlayer(p,'cap'),34,'pistol',0.56));mk('foeBare',p=>A.drawFoe(p,{kind:'thuong',genre:'gun',color:'#FF4D5E',bh:40,boss:false}));
mk('star',p=>A.drawWeapon(p,'star',true,false,false));mk('star6',p=>A.drawWeapon(p,'star6',true,false,false));
fs.writeFileSync(process.argv[2],JSON.stringify(out,null,1));console.log(Object.entries(out).map(([k,v])=>k+':'+v.length).join(' '));
