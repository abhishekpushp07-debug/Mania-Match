import {bonusArrival,BONUS_COUNT} from './rush.mjs';
import {drawPal,PALETTE} from './cast.mjs';
import {RADII,aimContact} from './pit.mjs';
import {drawBasket} from './basket.mjs';

export const seats=[133,287];
export const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
const TAU=Math.PI*2;
function rect(c,x,y,w,h,r,fill,stroke,width){
  c.beginPath();c.roundRect(x,y,w,h,r);
  if(fill){c.fillStyle=fill;c.fill();}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
}
function orb(c,x,y,r,fill,stroke,width=2){
  c.beginPath();c.arc(x,y,r,0,TAU);
  if(fill){c.fillStyle=fill;c.fill();}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
}
function gradient(c,y,h,...tones){
  const g=c.createLinearGradient(0,y,0,y+h);
  tones.forEach((color,i)=>g.addColorStop(i/(tones.length-1),color));
  return g;
}
function label(c,text,x,y,size=16,fill='#fff',stroke='#3a295f'){
  c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.font='700 '+size+'px Fredoka, sans-serif';
  c.lineWidth=size*.23;c.strokeStyle=stroke;c.fillStyle=fill;
  c.strokeText(text,x,y+1.1);c.fillText(text,x,y);
}
export function character(c,tier,x,y,r,time,kind='ball',mood='idle'){
  drawPal(c,{id:tier+20,tier,x,y,r,angle:0,kind},time,mood);
}
export function modeIcon(button,mode,style=0){
  button.querySelector('canvas')?.remove();
  const icon=document.createElement('canvas');
  icon.width=260; icon.height=210;icon.setAttribute('aria-hidden','true');
  const c=icon.getContext('2d');
  c.scale(2,2);
  if(mode==='merge'){
    character(c,1,85,47,32,0,'balloon','happy');
    character(c,0,46,60,33,0);
  }else{
    character(c,4,67,30,23,0,'ball','wow');
    c.save();c.translate(-75,-316);c.scale(.69,.69);drawBasket(c,204,0,0,style);c.restore();
  }
  button.prepend(icon);
}

function twinkle(c,x,y,r){
  c.fillStyle='#fff';c.beginPath();c.moveTo(x,y-r);
  c.quadraticCurveTo(x,y,x+r*.74,y);c.quadraticCurveTo(x,y,x,y+r);
  c.quadraticCurveTo(x,y,x-r*.74,y);c.quadraticCurveTo(x,y,x,y-r);c.fill();
}
// Far scenery is intentionally softer than characters and hazards.
export function horizon(c,t,level){
 const scene=(level-1)%5;
 c.save();
 if(scene===4 || scene===3){
  c.globalAlpha=scene===4?.82:.44;
  const moon=c.createRadialGradient(302,237,9,302,237,67);
  moon.addColorStop(0,'#fffbbddf');moon.addColorStop(1,'#fffeb100');
  orb(c,302,237,67,moon);
  orb(c,302,237,28,gradient(c,209,56,'#fff','#ffdf87'));
  for(let i=0;i<22;i++){
   const x=18+i*151%388, y=85+i*63%307;
   twinkle(c,x,y,2.9+2*Math.sin(t*2.3+i));
  }
 }else{
  c.globalAlpha=scene===1?.22:.16;
  const colors=['#f35081','#ffa353','#fff17e','#62ffc1','#58cbff','#bd8aff'];
  for(let i=0;i<6;i++){
   c.beginPath();c.arc(208,518,286-i*9,Math.PI,2*Math.PI);
   c.lineWidth=9;c.strokeStyle=colors[i];c.stroke();
  }
 }
 c.globalAlpha=.27;
 for(let i=0;i<4;i++){
  const x=((t*(i%2?6:9)+162*i+level*23)%615)-100,y=198+70*i+8*Math.sin(t*.48+i);
  const mist=c.createLinearGradient(x,y-30,x,y+14);
  mist.addColorStop(0,'#fff');mist.addColorStop(1,'#ffffff00');
  c.beginPath();c.moveTo(x-76,y+14);
  c.bezierCurveTo(x-81,y-7,x-49,y-19,x-32,y-11);
  c.bezierCurveTo(x-24,y-48,x+21,y-42,x+27,y-14);
  c.bezierCurveTo(x+49,y-23,x+73,y-11,x+74,y+14);c.fillStyle=mist;c.fill();
 }
 c.restore();
}
export function sky(c,t,home,level=1){
  if(!home)horizon(c,t,level);
  // Drifting soap bubbles over the carnival skyline.
  c.save();
  for(let i=0;i<(home?18:9);i++){
    const p=(i*.618033+t*(.033+.007*(i%5)))%1;
    const x=18+(i*101%391)+16*Math.sin(6*p+i),y=820-p*830;
    const r=(6+4*(i%4))*(.91+.13*Math.sin(i+t*1.9));
    c.globalAlpha=(home?.68:.38)*Math.sin(p*Math.PI);
    orb(c,x,y,r,'#efffff30','#ffffffc7',1.8);
    orb(c,x-.37*r,y-.42*r,.21*r,'#fff');
    c.beginPath();c.arc(x,y,r*.78,.3,1.85);c.strokeStyle=i%2?'#f4acff':'#98edff';c.stroke();
  }
  c.restore();
  for(let i=0;i<19;i++){
    const f=.5+.5*Math.cos(t*(1.2+i%3*.29)+i*8);
    const x=(i*113+31)%414, y=(i*61+82)%778+10;
    c.globalAlpha=.3+.65*f;twinkle(c,x,y,(2+f*6)*(home?1:.6));
  }
  c.globalAlpha=1;
  if(home){
    for(const [i,tier] of [3,2,6,4,5].entries()){
      const side=Math.abs(i-2);
      const x=210+(i-2)*65, r=[40,34,29][side];
      const hop=Math.max(0,Math.sin(t*2.85-i*.72))**4;
      const y=388+side*6+Math.sin(i*1.2+3*t)*6-16*hop;
      c.save();c.translate(x,y);c.rotate((i-2)*.09+hop*.14);c.scale(1-.06*hop,1+hop*.09);
      character(c,tier,0,0,r,t,i%2?'balloon':'ball',i===2?'happy':'idle');
      c.restore();
    }
  }
}

export function glass(c,danger,t) {
  c.save();c.shadowColor='#21367a4f';c.shadowBlur=23;c.shadowOffsetY=12;
  rect(c,17,268,386,435,[12,12,36,36],gradient(c,269,434,'#ecffff62','#a3effea1','#a9f4fff0'), '#ffffffd0',3);
  c.restore();
  rect(c,22,270,376,428,[8,8,32,32],null,'#3374b75e',10);
  rect(c,26,270,368,425,[9,9,27,27],null,'#ffffffb0',5);
  rect(c,11,259,398,20,10,gradient(c,259,21,'#fffefa','#abf6ff','#60cedf','#d4ffff'),'#ffffffe5',2.3);
  rect(c,18,261,351,4,2,'#fff');
  const line=danger?'#f13452':'#bb4a79ac';
  c.save();c.setLineDash([8,7]);c.strokeStyle=line;c.lineWidth=danger?4:2;
  c.beginPath();c.moveTo(28,310);c.lineTo(392,310);c.stroke();c.restore();
  if(danger>0){
    c.fillStyle='#ff1248';c.globalAlpha=.12+.12*Math.sin(t*15);c.fillRect(28,280,364,30);c.globalAlpha=1;
    label(c,'Too high!',210,297,17,'#fff','#ba2457');
  }
  for(let i=0;i<3;i++){
    const p=(t*.37+i/3)%1;
    c.globalAlpha=Math.sin(p*Math.PI);
    twinkle(c,i%2?396:24,660-p*350,4+4*p);
  }
  c.globalAlpha=1;
  for(const x of [21,398]){
    rect(c,x-2,296,5,90,3,'#fff9');rect(c,x-2,392,5,16,3,'#fff9');
  }
  c.save();c.beginPath();c.roundRect(29,326,362,360,23);c.clip();
  c.fillStyle='#ffffff23';c.transform(1,0,-.55,1,0,0);
  c.fillRect(394,320,43,370);c.fillRect(444,320,13,370);c.restore();
}
export function evolution(c,t){
  rect(c,20,726,300,49,25,'#fffcf0ed','white',3);
  for(let i=0;i<7;i++){
    const x=46+i*41;
    if(i)label(c,'›',x-21,751,15,'#856485','#fff');
    character(c,i,x,750,13.7+(i*.55),t);
  }
}
function guide(c,contact,tier,t){
  const {x,y,match}=contact;
  const color=PALETTE[tier];
  c.save();c.lineCap='round';
  c.setLineDash([1,13]);c.lineDashOffset=-t*32;
  c.beginPath();c.moveTo(x,232);c.lineTo(x,Math.max(232,y-RADII[tier]));
  c.strokeStyle='white';c.lineWidth=8;c.stroke();c.lineWidth=4;c.strokeStyle=color;c.stroke();
  c.setLineDash([]);
  orb(c,x,y,RADII[tier],color+'38','white',5);
  orb(c,x,y,RADII[tier],null,color,2.6);
  if(match){
    orb(c,x,y,14,'#00a958','white',2);
    c.strokeStyle='white';c.lineWidth=4;c.lineJoin='round';
    c.beginPath();c.moveTo(x-6,y);c.lineTo(x-2,y+5);c.lineTo(x+7,y-6);c.stroke();
  }
  c.restore();
}
export function mergeField(c,g,t,aim,pulses,still){
  glass(c,g.pit.danger,t);
  evolution(c,t);
  const tier=g.choices[aim.which];
  const ready=g.moves<g.budget&&g.status==='playing';
  const waiting=g.time<g.nextDrop;
  const contact=ready&&(!waiting||aim.drag)?aimContact(g.pit,aim.x,tier):null;
  if(contact)guide(c,contact,tier,t);
  for (const b of g.pit.bodies){
    const fx=pulses.get(b.id);
    if(!still&&b.vy>200){
      c.save();c.beginPath();c.rect(21,253,378,440);c.clip();
      for(let j=5;j>=1;j--){
        c.globalAlpha=(6-j)*.076;
        orb(c,b.x-b.vx*j*.018,b.y-b.vy*j*.018,b.r*(1-j*.105),PALETTE[b.tier]);
      }
      c.restore();
    }
    if(contact?.match&&b.id===contact.id){
      orb(c,b.x,b.y,b.r+3+Math.sin(t*6)*1.4,null,'#18ca71',6);
      orb(c,b.x,b.y,b.r+1,null,'#fff',2);
    }
    c.save();c.translate(b.x,b.y);
    if(fx&&!still){
      const stretch=Math.sin(fx.age*24)*Math.exp(-fx.age*7);
      if(fx.born){const k=1+stretch*.36;c.scale(k,k);}
      else c.scale(1+stretch*.16,1-stretch*.17);
    }
    c.translate(-b.x,-b.y);
    drawPal(c,b,t,fx?.born?'happy':b.y<380?'worry':'idle');
    c.restore();
  }
  rect(c,43,688,334,8,4,gradient(c,688,9,'#539cd37a','#f3ffffde'));
  if(!ready)return;
  if(!aim.drag)label(c,'or',210,187,18,'#fff','#20628a');
  g.choices.forEach((k,i)=>{
    const active=i===aim.which;
    if(aim.drag&&!active)return;
    const x=aim.drag?clamp(aim.x,29+RADII[k],391-RADII[k]):seats[i];
    const y=aim.drag?211:185+Math.sin(t*3+i*2)*3;
    c.save();if(waiting&&!aim.drag){
      const enter=still?1:clamp((.42-(g.nextDrop-g.time))/.33,0,1);
      c.globalAlpha=.48+.46*enter;
      c.translate(x,y);c.scale(.72+.28*enter,.72+.28*enter);c.translate(-x,-y);
    }
    if(!aim.drag&&active&&!still){
      const a=t*2.15;
      for(let n=0;n<3;n++)twinkle(c,x+46*Math.cos(a+n*TAU/3),y+46*Math.sin(a+n*TAU/3),6);
    }
    if(!aim.drag)orb(c,x,y,44,active?'#ffffff9c':'#dafbff88',active?'#fff8b4':'#fff9',active?4:2.5);
    character(c,k,x,y,aim.drag?RADII[k]:31,t,i?'balloon':'ball',aim.drag?'aim':'idle');
    c.restore();
  });
}
export function badge(c,item,t){
  const {x,y,r,power}=item;
  const bolt=power==='auto',shield=power==='shield';
  const [light,mid,edge]=bolt?['#fff79c','#ffc114','#ec6208']:
    shield?['#b8ffff','#24cffa','#144bc0']:['#fffeb1','#ffa52a','#db3915'];
  c.save();c.translate(x,y);
  c.rotate(.1*Math.sin(t*4+item.phase));
  c.lineJoin='round';c.lineCap='round';
  c.beginPath();c.moveTo(0,r);c.bezierCurveTo(10,r+10,-10,r+15,3,r+23);
  c.strokeStyle=edge;c.lineWidth=2;c.stroke();
  c.scale(r/29,r/29);
  for(let j=0;j<8;j++){
    const a=t*1.9+j*TAU/8;
    twinkle(c,Math.cos(a)*40,Math.sin(a)*40,4+2*Math.sin(a*4));
  }
  c.beginPath();c.moveTo(-4,34);c.lineTo(0,25);c.lineTo(5,34);c.fillStyle=edge;c.fill();
  c.shadowColor=mid;c.shadowBlur=25;
  orb(c,0,0,30,gradient(c,-30,60,light,mid,edge),'#fffffd',3);
  c.shadowBlur=0;
  orb(c,0,0,26,null,edge,2);
  c.fillStyle='#ffffffbc';c.beginPath();c.ellipse(-13,-18,9,3,-.61,0,TAU);c.fill();
  if(bolt){
    c.beginPath();c.moveTo(2,-20);c.lineTo(-14,3);c.lineTo(-3,3);
    c.lineTo(-8,21);c.lineTo(15,-5);c.lineTo(4,-5);c.lineTo(11,-20);c.closePath();
    c.lineWidth=5;c.strokeStyle='#9d4100';c.stroke();c.fillStyle='white';c.fill();
  }else if(shield){
    c.beginPath();c.moveTo(0,-19);c.lineTo(16,-12);c.quadraticCurveTo(16,10,0,19);
    c.quadraticCurveTo(-16,10,-16,-12);c.closePath();c.strokeStyle='white';c.lineWidth=3;
    c.fillStyle='#165fdd';c.fill();c.stroke();
    c.beginPath();c.moveTo(-8,-1);c.lineTo(-2,5);c.lineTo(8,-6);c.lineWidth=4;c.stroke();
  }else label(c,'×2',0,0,26,'#fff','#a12f00');
  c.restore();
}

export function hazard(c,item,t,still){
  const decoy=item.kind==='decoy';
  c.save();c.translate(item.x,item.y);
  c.lineJoin='round';c.lineCap='round';
  c.rotate(.12*Math.sin(t*5));
  if(decoy){
    c.beginPath();
    for(let i=0;i<20;i++){
      const a=TAU*i/20+t*.8,r=i%2===0?34:22;
      c.lineTo(Math.cos(a)*r,Math.sin(a)*r);
    }
    c.closePath();c.fillStyle='#752caa';c.lineWidth=3;c.strokeStyle='#40115f';c.fill();c.stroke();
  }else{
    c.beginPath();c.moveTo(4,-21);c.quadraticCurveTo(4,-43,23,-34);
    c.strokeStyle='#471426';c.lineWidth=6;c.stroke();c.strokeStyle='#f5ae2f';c.lineWidth=3;c.stroke();
    rect(c,-4,-29,15,10,3,'#535474','#271739',2);
    if(!still)for(let i=0;i<6;i++){
      const u=(t*3.6+i/6)%1;
      orb(c,23+u*(12+i*4)*Math.sin(i*2),-34-u*34,(1-u)*3.6,i%2?'#ffe319':'#ff6217');
    }
    orb(c,23,-34,7+Math.sin(t*19)*2,'#ff6e15');twinkle(c,23,-34,9);
  }
  orb(c,0,0,24,gradient(c,-25,50,decoy?'#d673ff':'#6f7287',decoy?'#651191':'#25253f','#120c26'),'#fff',1.7);
  c.fillStyle='#fff9';c.beginPath();c.ellipse(-12,-15,7,2.5,-.6,0,TAU);c.fill();
  c.beginPath();c.moveTo(-9,-8);c.lineTo(9,10);c.moveTo(9,-8);c.lineTo(-9,10);
  c.lineWidth=10;c.strokeStyle='#fff';c.stroke();c.lineWidth=6;c.strokeStyle='#ff203e';c.stroke();
  c.restore();
}

// Bonus balloons race in from both sides. Their arrival times come from
// the engine so the score, trail and pop all meet the moving basket together.
export function lightning(c,g,t,still){
  const glow=c.createLinearGradient(0,250,0,694);
  glow.addColorStop(0,'#fff59700');glow.addColorStop(.6,'#ffde6a48');glow.addColorStop(1,'#fff4b4c4');
  c.save();c.fillStyle=glow;c.beginPath();
  c.moveTo(0,249);c.quadraticCurveTo(50,561,g.x-38,680);
  c.lineTo(g.x+38,680);c.quadraticCurveTo(365,561,420,249);c.fill();
  for(let i=g.bonus;i<Math.min(BONUS_COUNT,g.bonus+5);i++){
    const eta=bonusArrival(g,i)-g.time;
    const p=1-clamp(eta/.54,0,1);
    if(p<=0)continue;
    const side=i%2?-1:1,from=210+side*176;
    const path=u=>[from+(g.x-from)*u*u-side*53*Math.sin(Math.PI*u),250+428*u];
    const [x,y]=path(p);
    c.beginPath();
    for(let j=0;j<=8;j++)c.lineTo(...path(Math.max(0,p-.24+j*.03)));
    c.lineWidth=8;c.strokeStyle=PALETTE[i%7]+'8c';c.stroke();
    c.lineWidth=3;c.strokeStyle='#fff9';c.stroke();
    if(!still)twinkle(c,x+side*22,y-14,7);
    character(c,i%7,x,y,16,t,'balloon','happy');
  }
  for(let i=0;i<9;i++){
    const f=(t*1.7+i/9)%1;
    twinkle(c,g.x+Math.cos(i*23)*(f*50+21),662-f*115,7*(1-f));
  }
  c.restore();
}

export function flightTrail(c,item,t,age){
  const {kind,x,y,r,tier}=item;
  if(kind==='ball'){
    const vx=(item.landing-item.startX)/item.flight;
    const vy=item.verticalSpeed+item.gravity*age;
    c.save();c.lineCap='round';
    const dx=vx*.115,dy=vy*.115;
    // Leave the rotating seam and the face unobstructed.
    for(let i=1;i<=3;i++){
      c.globalAlpha*=.65;
      c.beginPath();c.moveTo(x,y);
      c.quadraticCurveTo(x-dx*i*.41,y-dy*i*.41,x-dx*i*.8,y-dy*i*.8+item.gravity*(.09*i)**2*.5);
      c.lineWidth=(4-i)*r*.38;c.strokeStyle=i===2?'#ffffef':PALETTE[tier];c.stroke();
    }
    c.restore();
  }else{
    c.save();
    for(let j=0;j<3;j++){
      const f=(t*1.25+j/3+item.phase)%1;
      c.globalAlpha=.65*(1-f);
      const dx=(j===1?1:-1)*(r+8+f*10);
      twinkle(c,x+dx,y-r*f*2,5*(1-f)+1);
    }
    c.restore();
  }
}
export function rushField(c,g,t,kick,still,animation){
  rect(c,9,689,402,13,8,gradient(c,689,13,'#ffffffd1','#bbecff45'),'#fffb',1);
  c.save();c.beginPath();c.rect(0,119,420,641);c.clip();
  // While lightning is active the next manual catch is the one to flag.
  const next=g.items.find(i=>!i.danger&&i.arrival>=g.autoUntil);
  if(g.auto)lightning(c,g,t,still);
  if(next&&next.arrival-g.time<1.45&&g.status==='playing'){
    const x=next.landing,eta=next.arrival-g.time;
      const on=Math.abs(g.x-x)<=55+(g.magnet?40:0);
      const width=18+Math.min(1,eta)*25;
      const color=on?'#47ffad':'#ffe24b';
      // Keep the cue under the trajectory, even when the ball arcs offscreen.
      rect(c,x-22,601,44,94,9,gradient(c,601,94,'#ffffff00',color+'87'));
      c.save();c.translate(x,689);c.scale(1,.26);
      orb(c,0,0,width,color+'ae','#8c491f',9);
      orb(c,0,0,width,null,'#fff',4);c.restore();
      if(!on){
        const side=x>g.x?1:-1;
        const n=Math.min(3,Math.floor((Math.abs(g.x-x)-32)/25));
        for(let j=0;j<n;j++){
          const xx=g.x+side*(62+j*21);
          c.save();c.translate(xx,675);c.scale(side,1);
          c.globalAlpha=.83+.16*Math.sin(t*8-j*1.3);
          c.beginPath();c.moveTo(-6,-7);c.lineTo(2,0);c.lineTo(-6,7);
          c.lineCap='round';c.lineJoin='round';
          c.lineWidth=8;c.strokeStyle='#91472e';c.stroke();c.lineWidth=4;c.strokeStyle='#ffed64';c.stroke();
          c.restore();
        }
      }
    }
  // Paint the most imminent item last so it stays visible during crossings.
  for(let i=g.items.length-1;i>=0;i--){
    const item=g.items[i],eta=item.arrival-g.time;
    if(item.y<80)continue;
    c.save();
    c.globalAlpha=clamp((item.y-97)/57,0,1);
    if(item.danger){
      if(i===0&&eta<1.35){
        const x=item.landing;
        rect(c,x-53,578,106,114,12,gradient(c,578,114,'#f6264000','#ff213f65'));
        rect(c,x-52,687,104,7,4,'#ff1836','white',2);
        if(!still)for(let lane=0;lane<3;lane++){
          const p=(t*2.1+lane/3)%1;
          c.save();c.globalAlpha=.62*(1-p);c.strokeStyle='#ff3344';c.lineWidth=4;
          c.beginPath();c.moveTo(x-20,577+p*63);c.lineTo(x,588+p*63);c.lineTo(x+20,577+p*63);c.stroke();c.restore();
        }
        if(eta>.25)label(c,'Dodge!',x,603,19,'white','#ac062d');
      }
      hazard(c,item,t,still);
      c.restore();continue;
    }
    if(item===next&&g.status==='playing'&&(!g.auto||eta>=g.auto)){
      const y=item.y-item.r-(item.power?32:22)+4*Math.sin(t*7);
      c.save();c.lineJoin='round';
      c.beginPath();c.moveTo(item.x-10,y-7);c.lineTo(item.x+10,y-7);
      c.lineTo(item.x,y+5);c.closePath();c.strokeStyle='#69364a';c.lineWidth=4;
      c.stroke();c.fillStyle='#ffe647';c.fill();c.restore();
    }
    if(!still&&!item.power)flightTrail(c,item,t,g.time-item.start);
    if(item.power)badge(c,item,t);
    else drawPal(c,item,t,eta<.26?'wow':'idle');
    c.restore();
  }
  c.restore();
  if(g.magnet>0){
    c.save();c.strokeStyle='#fffa8b';c.lineWidth=4;c.lineCap='round';
    for(const side of [-1,1]){
      const x=g.x+side*95;
      c.beginPath();c.moveTo(x-side*10,668);c.lineTo(x,668);c.lineTo(x,691);c.lineTo(x-side*10,691);c.stroke();
    }
    c.restore();
  }
  if(g.magnet>0 || g.auto>0)for(let i=0;i<3;i++){
    const f=((t*1.7+i/3)%1);
    c.globalAlpha=1-f;orb(c,g.x,677,56+f*53,null,g.auto?'#fff8af':'#faff7c',4);
  }
  c.globalAlpha=1;
  animation.basket(c,g,t,kick,still);
  if(next&&g.status==='playing'&&next.arrival-g.time<1.45&&Math.abs(next.landing-g.x)<=55){
    // The basket covers a centred landing ring. Show a small ready cue on its lip.
    const pulse=2*Math.sin(t*7);
    c.save();c.translate(g.x,677);
    c.strokeStyle='#fffddf';c.lineWidth=5;c.lineCap='round';
    c.beginPath();c.ellipse(0,0,46+pulse,11,0,.08,Math.PI-.08);c.stroke();
    c.strokeStyle='#3ef899';c.lineWidth=2.7;c.stroke();
    if(!still)for(let j=-1;j<=1;j+=2)twinkle(c,j*45,0,6+pulse);
    c.restore();
  }
  if(g.auto&&g.auto<=3)label(c,'Take over in '+Math.ceil(g.auto),319,145,17,'#fff','#813d9f');
}
// Celebrate in the playfield while the final catch or merge remains visible.
export function celebrate(c,elapsed,stars){
 const enter=clamp((elapsed-.085)/.37,0,1);
 if(!enter)return;
 const size=1+2.4*(enter-1)**3+1.4*(enter-1)**2;
 c.save();c.translate(210,348);c.scale(size,size);
 c.save();c.rotate(elapsed*.36);
 const light=c.createRadialGradient(0,0,8,0,0,204);
 light.addColorStop(0,'#fffeb2fa');light.addColorStop(.48,'#fff9a8b4');light.addColorStop(1,'#fff7b600');
 c.fillStyle=light;
 for(let i=0;i<16;i++){
  c.rotate(TAU/16);c.beginPath();c.moveTo(0,0);c.lineTo(205,-21);c.lineTo(205,21);c.fill();
 }
 c.restore();
 orb(c,0,0,92,gradient(c,-92,184,'#fffde5','#ffb22a','#f78417'),'#fff',7);
 orb(c,0,0,83,gradient(c,-83,166,'#27aaf1','#b3faff'),'#c16a14',4);
 c.save();c.translate(0,-3+4*Math.sin(elapsed*7));c.rotate(.095*Math.sin(elapsed*7));
 character(c,6,0,0,69,elapsed,'ball','happy');c.restore();
 const word=['','Nice!','Great!','Brilliant!'][stars];
 c.save();c.rotate(-.05);c.lineJoin='round';c.textAlign='center';c.textBaseline='middle';
 c.font='700 54px Fredoka,sans-serif';
 c.lineWidth=16;c.strokeStyle='#fff';c.strokeText(word,0,80);
 c.lineWidth=10;c.strokeStyle='#852055';c.strokeText(word,0,80);
 c.fillStyle=gradient(c,54,48,'#fffbd0','#ffe949','#ff9d0d');c.fillText(word,0,76);
 c.restore();
 for(let i=0;i<7;i++){
  const a=TAU*i/7-.8,d=112+Math.cos(elapsed*5+i)*6;
  twinkle(c,d*Math.cos(a),d*Math.sin(a),10+6*Math.cos(elapsed*11+i*2));
 }
 c.restore();
}
