import {STYLES} from './rewards.mjs';
const fullCircle = Math.PI * 2;
function oval(ctx, x, y, rx, ry, rotation = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, fullCircle);
}

function linear(ctx, x0, y0, x1, y1, stops) {
  const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [offset, color] of stops) gradient.addColorStop(offset, color);
  return gradient;
}

function basketBody(ctx) {
  ctx.beginPath();
  ctx.moveTo(-51, -0.5);
  ctx.quadraticCurveTo(-48, 29, -37, 47.5);
  ctx.bezierCurveTo(-33, 58, 32, 58, 38, 47.5);
  ctx.quadraticCurveTo(48, 29, 51, -0.5);
  ctx.closePath();
}

function drawWeave(ctx) {
  ctx.save();
  basketBody(ctx);
  ctx.clip();

  ctx.fillStyle = linear(ctx, -44, 12, 43, 37, [
    [0, '#b96d2d'], [0.19, '#e7a44b'], [0.47, '#d8933e'],
    [0.76, '#bb662b'], [1, '#925021'],
  ]);
  ctx.fillRect(-54, 0, 108, 57);

  const wicker = linear(ctx, -45, 0, 45, 24, [
    [0, '#d48a3c'], [0.21, '#ffcb74'], [0.53, '#f2b355'],
    [0.76, '#d68a3d'], [1, '#ae6228'],
  ]);
  const stakes = linear(ctx, -41, 2, 38, 42, [
    [0, '#d69648'], [0.27, '#ffe194'], [0.68, '#eeb35e'], [1, '#b37332'],
  ]);
  ctx.lineCap = 'round';

  for (let row = 0; row < 7; row++) {
    const y = row * 7.1 + 2;
    ctx.beginPath();
    ctx.moveTo(-53, y);
    ctx.quadraticCurveTo(0, y + 18 - row, 53, y);
    ctx.lineWidth = 7.5;
    ctx.strokeStyle = '#985221';
    ctx.stroke();
    ctx.lineWidth = 5.7;
    ctx.strokeStyle = wicker;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-52, y - 1.6);
    ctx.quadraticCurveTo(0, y + 16.2 - row, 52, y - 1.6);
    ctx.lineWidth = 0.95;
    ctx.strokeStyle = 'rgba(255,234,163,0.56)';
    ctx.stroke();

    for (let column = row % 2; column < 12; column += 2) {
      const startX = (column - 5.5) * 8.8;
      const crossX = startX * (1 - y / 185);
      const crossY = y + (9 - row * 0.5) * (1 - (startX / 53) ** 2);
      ctx.beginPath();
      ctx.moveTo(crossX + startX * 0.013, crossY - 3.7);
      ctx.quadraticCurveTo(crossX - 0.45, crossY, crossX - startX * 0.013, crossY + 3.6);
      ctx.strokeStyle = 'rgba(131,66,28,0.65)';
      ctx.lineWidth = 4.3;
      ctx.stroke();
      ctx.strokeStyle = stakes;
      ctx.lineWidth = 2.7;
      ctx.stroke();
    }
  }

  ctx.fillStyle = linear(ctx, 0, 5, 0, 55, [
    [0, 'rgba(103,51,27,0.37)'], [0.19, 'rgba(103,51,27,0)'],
    [0.7, 'rgba(110,57,24,0)'], [1, 'rgba(126,55,24,0.38)'],
  ]);
  ctx.fillRect(-54, 0, 108, 57);
  ctx.restore();
}

function drawGingham(ctx, left, top, width, height, size, dark) {
  ctx.fillStyle = dark ? '#d18062' : '#ffe1a6';
  ctx.fillRect(left, top, width, height);
  ctx.fillStyle = dark ? 'rgba(159,37,50,0.61)' : 'rgba(218,53,69,0.44)';
  ctx.beginPath();
  for (let x = left; x < left + width; x += size * 2) {
    ctx.moveTo(x, top);
    ctx.lineTo(x + size * 0.46, top + height);
    ctx.lineTo(x + size * 1.46, top + height);
    ctx.lineTo(x + size, top);
    ctx.closePath();
  }
  ctx.fill();
  for (let y = top + size; y < top + height; y += size * 2) {
    ctx.fillRect(left, y, width, size);
  }
}

function drawLiner(ctx) {
  oval(ctx, 0, 0, 49.5, 11.5);
  ctx.save();
  ctx.clip();
  drawGingham(ctx, -52, -14, 106, 27, 4.6, true);
  const depth = ctx.createRadialGradient(2, 8, 6, 0, 6.5, 36);
  depth.addColorStop(0, 'rgba(80,28,33,0.95)');
  depth.addColorStop(0.4, 'rgba(107,38,39,0.83)');
  depth.addColorStop(1, 'rgba(85,28,39,0.16)');
  ctx.fillStyle = depth;
  ctx.fillRect(-53, -13, 106, 26);
  ctx.restore();

  ctx.beginPath();
  ctx.moveTo(-44, 5.3);
  ctx.bezierCurveTo(-23, 13.8, 23, 13.8, 44, 5.3);
  ctx.bezierCurveTo(44, 13.9, 33, 21, 25, 18.4);
  ctx.quadraticCurveTo(17, 18.1, 13, 20);
  ctx.quadraticCurveTo(8, 21.7, 1, 20.1);
  ctx.bezierCurveTo(-13, 17.2, -16, 21.3, -27, 17.5);
  ctx.bezierCurveTo(-35, 18, -42, 13.6, -44, 5.3);
  ctx.closePath();
  ctx.strokeStyle = '#a14a36';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.save();
  ctx.clip();
  drawGingham(ctx, -47, 3.5, 96, 20, 5.4, false);
  ctx.fillStyle = linear(ctx, -30, 10, 45, 16, [
    [0, 'rgba(190,58,58,0.14)'], [0.22, 'rgba(255,239,190,0.32)'],
    [0.64, 'rgba(255,236,186,0)'], [1, 'rgba(150,36,43,0.27)'],
  ]);
  ctx.fillRect(-46, 3, 92, 20);
  ctx.restore();
}

function drawBadge(ctx) {
  oval(ctx, 0, 34.4, 11.2, 10.7);
  ctx.fillStyle = 'rgba(121,57,24,0.46)';
  ctx.fill();

  oval(ctx, 0, 32.7, 10.3, 10.2);
  ctx.fillStyle = linear(ctx, -4, 23, 5, 42, [
    [0, '#ff9180'], [0.37, '#e54c54'], [1, '#a52940'],
  ]);
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = '#962f35';
  ctx.stroke();

  oval(ctx, 0, 32.7, 8.6, 8.5);
  ctx.strokeStyle = 'rgba(255,220,177,0.69)';
  ctx.lineWidth = 0.74;
  ctx.stroke();

  ctx.beginPath();
  for (let point = 0; point < 10; point++) {
    const angle = point * Math.PI / 5 - Math.PI / 2;
    const radius = point % 2 === 0 ? 6.8 : 3.21;
    const x = Math.cos(angle) * radius;
    const y = 32.7 + Math.sin(angle) * radius;
    if (point === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 0.9;
  ctx.strokeStyle = '#a55d32';
  ctx.stroke();
  ctx.fillStyle = linear(ctx, -2, 26, 3, 39, [
    [0, '#fff6bb'], [0.53, '#ffe080'], [1, '#f7ad41'],
  ]);
  ctx.fill();
}

function paintBasket(ctx) {
  basketBody(ctx);
  ctx.fillStyle = '#bd772f';
  ctx.fill();
  drawWeave(ctx);
  basketBody(ctx);
  ctx.strokeStyle = '#8f4b25';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-36, 46.5);
  ctx.bezierCurveTo(-32, 52.5, -19, 53.6, 0, 53.6);
  ctx.bezierCurveTo(19, 53.6, 32, 52.5, 36, 46.5);
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#a75d29';
  ctx.lineWidth = 5.6;
  ctx.stroke();
  ctx.strokeStyle = '#ebb362';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  oval(ctx, 0, 0, 53, 14.3);
  ctx.fillStyle = linear(ctx, 0, -14, 0, 14, [
    [0, '#ffe7a0'], [0.2, '#e89d46'], [0.52, '#ac5529'],
    [0.72, '#dc8e38'], [1, '#a4562c'],
  ]);
  ctx.fill();
  ctx.lineWidth = 2.15;
  ctx.strokeStyle = '#94522a';
  ctx.stroke();

  drawLiner(ctx);
  oval(ctx, 0, 0, 50, 11.6);
  ctx.strokeStyle = 'rgba(115,55,30,0.72)';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-49.3, 0.2);
  ctx.bezierCurveTo(-43.4, 13, 43.4, 13, 49.3, 0.2);
  ctx.strokeStyle = '#88502d';
  ctx.lineWidth = 8.3;
  ctx.stroke();
  ctx.strokeStyle = linear(ctx, 0, 2, 0, 14, [
    [0, '#ffe29c'], [0.5, '#f7be65'], [0.72, '#df9543'], [1, '#bb692f'],
  ]);
  ctx.lineWidth = 6.6;
  ctx.stroke();

  ctx.lineWidth = 0.85;
  for (let wrap = 0; wrap < 17; wrap++) {
    const u = (wrap - 8) / 8;
    const x = u * 47;
    const y = 10 * Math.sqrt(1 - (x / 51) ** 2);
    ctx.beginPath();
    ctx.moveTo(x - 1.8, y - 2.4);
    ctx.quadraticCurveTo(x + 0.2, y - 1.2, x + 0.7, y + 2.5);
    ctx.strokeStyle = 'rgba(154,76,35,0.53)';
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x - 2.7, y - 2.4);
    ctx.quadraticCurveTo(x - 0.7, y - 1.1, x - 0.3, y + 2);
    ctx.strokeStyle = 'rgba(255,241,178,0.68)';
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.moveTo(-46.8, -5);
  ctx.bezierCurveTo(-40, -11.2, -23, -12.6, -9, -13);
  ctx.lineWidth = 1.6;
  ctx.strokeStyle = '#fff2b9';
  ctx.stroke();

  drawBadge(ctx);
}

const basketSpriteBounds = { x: -57, y: -17, width: 114, height: 76 };
const sprites=new Map();
function decorate(ctx,style){
  const {paint,shape}=STYLES[style];
  if(!paint)return;
  const [dark,main,light]=paint;
  // Keep the weave and rim highlights under translucent enamel.
  ctx.save();
  ctx.globalCompositeOperation='source-atop';
  ctx.globalAlpha=.88;
  ctx.fillStyle=linear(ctx,-56,0,56,0,[[0,dark],[.16,main],[.34,light],[.61,main],[1,dark]]);
  ctx.fillRect(-58,-17,116,77);
  ctx.restore();
  ctx.save();
  basketBody(ctx);ctx.clip();
  ctx.globalAlpha=.78;
  for(let n=-5;n<=5;n++){
    const x=n*13;
    ctx.beginPath();ctx.moveTo(x-8,12);ctx.lineTo(x+7,12);ctx.lineTo(x-4,56);ctx.lineTo(x-14,56);
    ctx.fillStyle=n%2?'#ffffff35':'#32054a26';ctx.fill();
  }
  ctx.restore();
  ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(-49,5);ctx.quadraticCurveTo(0,35,49,5);
  ctx.strokeStyle=dark;ctx.lineWidth=8;ctx.stroke();
  ctx.strokeStyle=light;ctx.lineWidth=5;ctx.stroke();
  ctx.strokeStyle='white';ctx.lineWidth=1.6;ctx.stroke();
  for(let i=-3;i<=3;i++){
    const x=i*12;
    oval(ctx,x,37-x*x*.009,2.1,2.1);ctx.fillStyle='#fff5b3';ctx.fill();
  }
  oval(ctx,0,0,50,11.8);ctx.fillStyle=linear(ctx,0,-11,0,12,[[0,dark],[.57,'#290d39'],[1,main]]);ctx.fill();
  ctx.strokeStyle='#fff1ce';ctx.lineWidth=2.2;ctx.stroke();
  ctx.translate(0,32);
  oval(ctx,0,1.8,15.5,15);ctx.fillStyle=dark;ctx.fill();
  oval(ctx,0,0,14.8,14.8);ctx.fillStyle=linear(ctx,0,-15,0,15,[[0,light],[.4,main],[1,dark]]);ctx.fill();
  ctx.strokeStyle='#ffdd6d';ctx.lineWidth=3;ctx.stroke();
  ctx.beginPath();
  if(shape==='heart'){
    ctx.moveTo(0,10);ctx.bezierCurveTo(-20,-3,-6,-14,0,-6);ctx.bezierCurveTo(6,-14,20,-3,0,10);
  }else if(shape==='moon'){
    ctx.arc(0,0,10,-1.1,1.18,true);ctx.bezierCurveTo(-6,6,-6,-6,4,-9);
  }else if(shape==='drop'){
    ctx.moveTo(0,-11);ctx.bezierCurveTo(26,17,-26,17,0,-11);
  }else{
    const points=shape==='crown'?[[-10,-6],[-5,-1],[0,-9],[5,-1],[10,-6],[7,7],[-7,7]]:
      [[2,-11],[-8,2],[-1,2],[-3,11],[8,-3],[1,-3]];
    for(const [x,y] of points)ctx.lineTo(x,y);
  }
  ctx.closePath();ctx.strokeStyle=dark;ctx.stroke();
  ctx.fillStyle=linear(ctx,0,-10,0,9,[[0,'#fff'],[.4,'#fffed7'],[1,'#ffdb43']]);ctx.fill();
  ctx.restore();
}
export function getBasketSprite(style=0){
  if(sprites.has(style))return sprites.get(style);
  const {x,y,width,height}=basketSpriteBounds,density=3;
  const sprite=typeof OffscreenCanvas==='function'?new OffscreenCanvas(width*density,height*density):
    typeof document==='undefined'?null:document.createElement('canvas');
  if(!sprite)return null;
  sprite.width=width*density;sprite.height=height*density;
  const context=sprite.getContext('2d');
  if(!context)return null;
  context.scale(density,density);context.translate(-x,-y);
  paintBasket(context);
  decorate(context,style);
  sprites.set(style,sprite);
  return sprite;
}

function drawGlint(ctx, time, kick) {
  const glint = Math.max(0, Math.cos(time * 3.2)) ** 14;
  const shine = Math.max(glint * 0.65, kick * 0.88);
  if (shine < 0.02) return;
  ctx.save();
  ctx.translate(-29, -10);
  ctx.scale(0.65 + shine * 0.55, 0.65 + shine * 0.55);
  ctx.beginPath();
  ctx.moveTo(0, -4.7);
  ctx.quadraticCurveTo(0.5, -0.8, 3.7, 0);
  ctx.quadraticCurveTo(0.6, 0.5, 0, 4.8);
  ctx.quadraticCurveTo(-0.7, 0.5, -3.5, 0);
  ctx.quadraticCurveTo(-0.6, -0.6, 0, -4.7);
  ctx.globalAlpha *= shine;
  ctx.fillStyle = '#fff8dc';
  ctx.fill();
  ctx.restore();
}

export function drawBasket(ctx, x, time = 0, kick = 0, style = 0) {
  const squash = Math.max(0, Math.min(1, kick));
  const sprite = getBasketSprite(style);

  ctx.save();
  ctx.translate(x, 577);
  ctx.scale(1 + squash * 0.13, 0.17);
  const shadow = ctx.createRadialGradient(0, 0, 4, 0, 0, 61);
  shadow.addColorStop(0, 'rgba(46,72,43,0.33)');
  shadow.addColorStop(0.57, 'rgba(46,72,43,0.25)');
  shadow.addColorStop(1, 'rgba(46,72,43,0)');
  oval(ctx, 0, 0, 61, 61);
  ctx.fillStyle = shadow;
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(x, 576);
  ctx.scale(1 + squash * 0.11, 1 - squash * 0.22);
  ctx.translate(0, -56);
  if (sprite) {
    const { x: left, y: top, width, height } = basketSpriteBounds;
    ctx.drawImage(sprite, left, top, width, height);
  } else {
    paintBasket(ctx);
  }
  drawGlint(ctx, time, squash);
  ctx.restore();
}

// Cut the painted basket itself into irregular wedges. The fragments retain
// their own woven texture and spin around separate centres of mass.
const breaks=[[-58,-18],[-28,-18],[9,-18],[38,-18],[58,-18],[58,31],
  [58,60],[16,60],[-25,60],[-58,60],[-58,17]];
const pieces=breaks.map(([x,y],i)=>{
  const [u,v]=breaks[(i+1)%breaks.length];
  const cx=(x+u)/3,cy=(y+v+18)/3;
  return {x,y,u,v,cx,cy,vx:cx*7.5,vy:-220-(i*73)%220+cy*2,spin:(i%2?-1:1)*(4+i*.77)};
});

export function drawBasketPieces(ctx,x,y,age,style=0){
  if(age>=.68)return;
  const sprite=getBasketSprite(style),b=basketSpriteBounds;
  ctx.save();ctx.translate(x,y);
  ctx.globalAlpha*=Math.min(1,(.68-age)*4);
  for(const part of pieces){
    const {cx,cy,vx,vy,spin}=part;
    ctx.save();
    ctx.translate(cx+vx*age,cy+vy*age+670*age*age);
    ctx.rotate(spin*age);
    ctx.scale(.8+.2*Math.cos(age*spin),1-age*.55);
    ctx.translate(-cx,-cy);
    ctx.beginPath();ctx.moveTo(0,18);ctx.lineTo(part.x,part.y);
    ctx.lineTo(part.u,part.v);ctx.closePath();ctx.clip();
    if(sprite)ctx.drawImage(sprite,b.x,b.y,b.width,b.height);
    else paintBasket(ctx);
    ctx.restore();
  }
  ctx.restore();
}
