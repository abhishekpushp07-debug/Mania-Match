// All positions below use the 420 × 800 playfield. This layer owns no
// physics, hit boxes, power clocks or score. It can be reset mid-effect.
import {drawBasket,drawBasketPieces} from './basket.mjs';
import {drawPal,PALETTE} from './cast.mjs';
import {RUSH_MOUTH as rim,SHIELD_SECONDS} from './rush.mjs';

const tau=2*Math.PI;
const sat=n=>Math.max(0,Math.min(1,n));
const ease=p=>1-(1-sat(p))**3;
function ellipse(c,x,y,r,h,color){
 c.beginPath();c.ellipse(x,y,r,h,0,0,tau);c.fillStyle=color;c.fill();
}
function arc(c,x,y,r,h,angle,span,color,width){
 c.beginPath();c.ellipse(x,y,r,h,0,angle,angle+span);
 c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function shine(c,x,y,r,color='#fff'){
 c.save();c.translate(x,y);c.fillStyle=color;
 c.beginPath();c.moveTo(0,-r);
 for(let i=0;i<4;i++){
  c.quadraticCurveTo(0,0,r,0);c.rotate(Math.PI/2);
 }
 c.fill();c.restore();
}
function flare(c,x,y,r,light,colour){
 const grad=c.createRadialGradient(x,y,0,x,y,r);
 grad.addColorStop(0,light);grad.addColorStop(.46,colour+'b8');grad.addColorStop(1,colour+'00');
 c.fillStyle=grad;c.fillRect(x-r,y-r,r*2,r*2);
}
function flash(c,r,points,phase,colour,outline){
 c.beginPath();
 for(let i=0;i<points*2;i++){
  const a=phase+i*Math.PI/points;
  const len=r*(i%2?.49:1+.16*Math.sin(i*4.3));
  c.lineTo(Math.cos(a)*len,Math.sin(a)*len*.82);
 }
 c.closePath();c.fillStyle=colour;c.fill();
 if(outline){c.strokeStyle=outline;c.lineWidth=2;c.stroke();}
}
function explosion(c,{x,age},style){
 const u=sat(age/.72),p=ease(age/.28);
 c.save();c.translate(x,rim+7);c.lineJoin='round';
 c.globalAlpha=1-u;
 flare(c,0,-7,90+80*p,'#fff5aa','#ff7510');
 // Expanding smoke curls rise independently behind the wicker splinters.
 for(let i=0;i<9;i++){
  const a=i*tau/9, v=28+((i*13)%34), s=1.6+20*Math.sin(Math.PI*u**.68);
  const dx=Math.cos(a)*(v+30*u)*p,dy=Math.sin(a)*v*.78*p-age*108;
  ellipse(c,dx,dy,s*1.19,s,'#624069');
  ellipse(c,dx,dy-3,s,s*.86,'#a37789');
  ellipse(c,dx-4,dy-6,s*.74,s*.55,'#ffcf98');
 }
 c.globalAlpha=sat(1-age/.44);
 arc(c,0,1,15+133*p,12+65*p,0,tau,'#fff5b5',5);
 if(age<.36){
  const radius=(38+73*p)*sat((.36-age)*6);
  flash(c,radius,13,age*.7,'#ff481c','#af244e');
  flash(c,radius*.82,12,-age,'#ffb800');
  flash(c,radius*.55,10,age*1.7,'#fffecc');
 }
 c.restore();
 drawBasketPieces(c,x,rim,age,style);
 c.save();c.globalAlpha=sat((.68-age)*3);
 for(let i=0;i<20;i++){
  const a=tau*i/20,speed=105+(i*71)%240;
  const dx=x+Math.cos(a)*speed*age,dy=rim-10+Math.sin(a)*speed*age-152*age+392*age*age;
  shine(c,dx,dy,4+i%6,i%2?'#ffb40b':'#fff7c0');
 }
 c.restore();
}
function bubble(c,g,t){
 const left=sat((g.shieldUntil-g.time)/SHIELD_SECONDS);
 const r=65+1.9*Math.sin(t*7);
 c.save();c.translate(g.x,rim+14);
 const shell=c.createRadialGradient(-14,-18,4,0,0,r);
 shell.addColorStop(0,'#ffffff02');shell.addColorStop(.64,'#23b6ff15');
 shell.addColorStop(.9,'#64ffff55');shell.addColorStop(1,'#d9ffffe0');
 ellipse(c,0,0,r,r,shell);
 c.lineCap='round';
 arc(c,0,0,r,r,0,tau,'#25acfb',3.8);
 arc(c,0,0,r-2,r-2,0,tau,'#fcffff',1.6);
 arc(c,0,0,r+3,r+3,-tau/4,tau*left,left<.25?'#ffec66':'#78fff5',4.6);
 arc(c,0,0,r-9,r-9,3.72,.58,'#fff',6);
 for(let i=0;i<3;i++){
  const a=t*2.6+tau*i/3;
  arc(c,0,0,r-6,r-6,a,.56,'#ceffff',2.5);
  shine(c,(r-5)*Math.cos(a),(r-5)*Math.sin(a),7);
 }
 c.restore();
}
function shatter(c,{x,age}){
 const p=sat(age/.56),f=ease(p);
 c.save();c.translate(x,rim+12);c.lineJoin='round';
 c.globalAlpha=1-p;
 arc(c,0,0,50+84*f,50+64*f,0,tau,'#b4ffff',5*(1-p)+.5);
 if(p<.35)flare(c,0,-12,97,'#e6feff','#37cfff');
 // Short jagged cracks turn into blue facets and fly away from the shell.
 for(let i=0;i<16;i++){
  const a=i*tau/16+Math.sin(i*4)*.05,dist=57+f*(40+i*3);
  c.save();c.translate(Math.cos(a)*dist,Math.sin(a)*dist-94*age+170*age*age);
  c.rotate(a+age*(i%2?5:-4));c.scale(1-p*.63,1-p*.55);
  c.beginPath();c.moveTo(-16,-4);c.lineTo(3,-10);c.lineTo(8,2);c.lineTo(2,10);c.closePath();
  c.fillStyle=i%2?'#73f7ff':'#3eabff';c.fill();c.strokeStyle='white';c.lineWidth=2;c.stroke();
  c.restore();
  if(i%3===0)shine(c,Math.cos(a)*dist*.7,Math.sin(a)*dist*.7,10);
 }
 c.restore();
}

export function createMotion(){
 let shock, lean=0,previous=210, ribbon=[], flares=[];
 function reset(){
  shock=null;lean=0;previous=210;ribbon.length=flares.length=0;
 }
 function emit(e){
  if(e.type==='block'||(e.type==='hit'&&e.kind==='bomb')){
   shock={age:0,x:e.basketX,broken:e.type==='hit'};
   ribbon.length=0;
  }else if(['catch','merge','burst','dodge','miss','magnet','shield','auto','double','rally'].includes(e.type)){
   if(flares.length>=14)flares.shift();
   flares.push({...e,age:0});
  }
 }
 function step(dt,g,still){
  if(shock && (shock.age+=dt)>.76 && !(shock.broken&&g?.status==='lost'))shock=null;
  for(const f of flares)f.age+=dt;
  while(flares[0]?.age>.68)flares.shift();
  if(!g?.items)return;
  const speed=(g.x-previous)/Math.max(.001,dt);
  lean+=(Math.max(-1,Math.min(1,speed/980))-lean)*(1-Math.exp(-dt*14));
  for(const mark of ribbon)mark.age+=dt;
  while(ribbon[0]?.age>.2)ribbon.shift();
  if(!still&&Math.abs(g.x-previous)>1&&ribbon.length<24)
   ribbon.push({x:previous,age:0,side:Math.sign(speed)});
  previous=g.x;
 }
 function basket(c,g,t,kick,still){
  if(still){
   c.save();c.translate(0,158);drawBasket(c,g.x,0,0,g.skin);c.restore();
   if(g.shield)bubble(c,g,0);
   if(shock?.broken&&shock.age<.35){
    c.save();c.translate(g.x,rim+14);flash(c,39,9,.3,'#ffad16','#e93322');c.restore();
   }
   return;
  }
  c.save();
  for(const mark of ribbon){
   const p=mark.age/.2;
   c.globalAlpha=.73*(1-p);
   const x=mark.x-mark.side*30;
   ellipse(c,x,714-p*12,14*(1-p),6*(1-p),'#fef9bf');
   shine(c,x,698+p*17,7*(1-p));
  }
  c.restore();
  if(!shock?.broken&&g.rally>=5){
   // The ribbon and comet tails grow with the manual streak.
   const level=Math.min(3,Math.floor(g.rally/5));
   c.save();
   const colors=['#ffbe0a','#ff4086','#9647ff'];
   flare(c,g.x,708,80,'#ffffb785',colors[level-1]);
   for(let side of [-1,1]){
    c.save();c.translate(g.x+side*39,702);c.scale(side,1);
    for(let i=0;i<level;i++){
     c.save();c.rotate((i-level*.5)*.34+Math.sin(t*8)*.08);
     const tail=29+(level-i)*5;
     c.beginPath();c.moveTo(0,-5);c.quadraticCurveTo(18,-4,tail,-19);
     c.quadraticCurveTo(tail-6,8,0,7);c.closePath();
     c.fillStyle=colors[i];c.strokeStyle='#fff7e3';c.lineWidth=2;c.fill();c.stroke();c.restore();
    }
    c.restore();
   }
   c.restore();
  }
  if(shock?.broken&&shock.age<=.76)explosion(c,shock,g.skin);
  // The next target crosses at least 610 ms after the bomb. Keep movement
  // live and finish rebuilding the basket comfortably before that crossing.
  const age=shock?.broken?shock.age:1;
  if(age<.23){
   c.save();c.lineCap='round';
   arc(c,g.x,723,45,7,0,tau,'#fff9',3);c.restore();
  }else if(!(shock?.broken&&g.status==='lost')){
   const bounce=sat((age-.23)/.28),k=1+2.5*(bounce-1)**3+1.5*(bounce-1)**2;
   c.save();c.translate(g.x,716+(1-bounce)*20);
   c.rotate(lean*.095);c.scale(k*(1+Math.abs(lean)*.05),k);
   c.translate(-g.x,-558);
   drawBasket(c,g.x,t,kick,g.skin);c.restore();
   if(bounce<1)for(let i=-1;i<2;i++)
    shine(c,g.x+i*45,702-bounce*30,11*Math.sin(bounce*Math.PI),'#fff699');
  }
  // Keep the caught character visible for a beat as it drops through the rim.
  for(const f of flares){
    if(f.type!=='catch'||f.age>.19)continue;
    const u=sat(f.age/.19);
    c.save();
    c.globalAlpha=1-u**2;
    drawPal(c,{x:f.x+(g.x-f.x)*ease(u),y:rim-10+19*u,tier:f.tier,kind:f.kind,
      r:23*(1-u**1.3),angle:.45*u,id:f.tier},t,'happy');
    c.restore();
  }
  if(g.shield)bubble(c,g,t);
  if(shock&&!shock.broken)shatter(c,shock);
 }
 function accents(c,still){
  if(still)return;
  c.save();c.lineCap='round';c.lineJoin='round';
  for(const f of flares){
   const {x,y,age,type}=f;
   const p=sat(age/.64),k=ease(p),color=PALETTE[f.tier]||'#fff3ab';
   c.save();c.translate(x,y);c.globalAlpha=(1-p)**1.3;
   if(type==='merge'||type==='burst'){
    // Keep both original characters visible briefly as they fold into the new one.
    if(age<.18&&f.inputs){
     const sweep=ease(age/.18);
     for(const b of f.inputs){
      const dx=b.x-x,dy=b.y-y;
      drawPal(c,{...b,x:dx*(1-sweep),y:dy*(1-sweep)-9*Math.sin(Math.PI*sweep),
        r:b.r*(1-sweep),angle:b.angle+sweep*.8},age,'wow');
     }
    }
    const span=(type==='burst'?120:52+Math.min(4,f.chain)*9)*k;
    for(let i=0;i<6;i++){
     const a=i*tau/6+p*2.1;
     arc(c,0,0,span,span,a,.42,i%2?color:'#fff',3);
     shine(c,span*Math.cos(a),span*Math.sin(a),5+5*k,'#fffde3');
    }
   }else if(type==='rally'){
    for(let i=0;i<17;i++){
     const a=i*tau/17;
     shine(c,Math.cos(a)*k*125,Math.sin(a)*k*78-p*95,10+4*Math.sin(i),i%2?'#fff5b1':'#ffae16');
    }
   }else if(type==='catch'){
    const r=11+52*k;
    arc(c,0,0,r,r*.25,0,tau,color,5);
    arc(c,0,0,r+2,r*.25+2,0,tau,'#fff',1.4);
    if(f.perfect)for(let j=-1;j<2;j++)shine(c,j*37*k,-k*(j===0?69:46),12,'#fff08c');
   }else if(type==='miss'||type==='dodge'){
    c.translate(0,age*185);
    if(type==='miss'){
     drawPal(c,{x:0,y:0,tier:f.tier,kind:f.kind,id:f.tier,angle:p*2,r:23*(1-p*.46)},age,'worry');
     for(let i=-1;i<=1;i++)ellipse(c,i*14,0,3,16,color);
    }else{
     arc(c,0,0,30+15*k,6,0,tau,'#ff456e',3);
    }
   }else{
    for(let i=0;i<8;i++){
     const a=i*tau/8+p*2;
     shine(c,Math.cos(a)*(35+65*k),Math.sin(a)*(35+65*k),10+4*Math.sin(a*5));
    }
   }
   c.restore();
  }
  c.restore();
 }
 return {reset,emit,step,basket,accents};
}
