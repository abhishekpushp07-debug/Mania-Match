export const PALETTE = Object.freeze([
  '#ff4886', '#189eff', '#20c878', '#ff8c1e', '#9850f9', '#ef3446', '#ffc522',
]);

const colors = [
  { light: '#ffc0d7', middle: '#ff729d', shade: '#d12b71', deep: '#871852', bounce: '#ffa8d4', accent: '#ffacd2', cheek: '#ff9cc4', eye: '#8b365e' },
  { light: '#bdf4ff', middle: '#4ac5ff', shade: '#126ad2', deep: '#17458f', bounce: '#81dfff', accent: '#96e8ff', cheek: '#92dbff', eye: '#1d698f' },
  { light: '#caffc0', middle: '#58e9a3', shade: '#09955f', deep: '#155a45', bounce: '#89ffd0', accent: '#c8ffad', cheek: '#bcffa6', eye: '#197d58' },
  { light: '#ffe3ac', middle: '#ffaf47', shade: '#de5621', deep: '#963326', bounce: '#ffcb78', accent: '#fff2ce', cheek: '#ffcb9f', eye: '#88483d' },
  { light: '#ead1ff', middle: '#bb81ff', shade: '#752dc9', deep: '#46247f', bounce: '#d2aaff', accent: '#f2abfa', cheek: '#efb3ff', eye: '#7540a3' },
  { light: '#ffc0aa', middle: '#ff6269', shade: '#ca254a', deep: '#861a3d', bounce: '#ff949d', accent: '#ffbba5', cheek: '#ff9b9d', eye: '#a12e55' },
  { light: '#fff5b8', middle: '#ffd84f', shade: '#e49315', deep: '#9a4f23', bounce: '#fff1a8', accent: '#fff6cb', cheek: '#ffe9a3', eye: '#9b6229' },
];

const circle = Math.PI * 2;
const density = 133;
const bodyBounds = [-1.27, -1.58, 2.54, 2.79];
const faceBounds = [-0.88, -0.34, 1.76, 0.98];
const seamBounds = [-1.02, -1.02, 2.04, 2.04];
const eyeHeights = [0.196, 0.204, 0.175, 0.172, 0.187, 0.166, 0.195];
const bodies = new Map();
const faces = new Map();
const moods = new Set(['idle', 'happy', 'wow', 'worry', 'aim']);
let seamSprite;

function ellipse(ctx, x, y, rx, ry, fill, tilt = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, tilt, 0, circle);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
}

function linear(ctx, x0, y0, x1, y1, stops) {
  const paint = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, color] of stops) paint.addColorStop(at, color);
  return paint;
}

function radial(ctx, x0, y0, x1, y1, radius, stops) {
  const paint = ctx.createRadialGradient(x0, y0, 0, x1, y1, radius);
  for (const [at, color] of stops) paint.addColorStop(at, color);
  return paint;
}

function outline(ctx, color, width) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
}

function surface(ctx, color, x0, y0, x1, y1, width = 0.025) {
  ctx.fillStyle = linear(ctx, x0, y0, x1, y1, [
    [0, color.light], [0.3, color.middle], [0.64, color.main], [1, color.shade],
  ]);
  ctx.fill();
  outline(ctx, color.deep, width);
}

function fillPath(ctx, color) {
  ctx.fillStyle = color;
  ctx.fill();
}

function catEar(ctx, color, fox) {
  ctx.beginPath();
  ctx.moveTo(0.46, -0.68);
  if (fox) {
    ctx.bezierCurveTo(0.61, -0.91, 0.86, -1.20, 1.02, -1.16);
    ctx.bezierCurveTo(1.11, -1.10, 1.04, -0.72, 0.87, -0.46);
  } else {
    ctx.bezierCurveTo(0.48, -0.96, 0.60, -1.29, 0.70, -1.24);
    ctx.bezierCurveTo(0.84, -1.20, 1.01, -0.83, 0.93, -0.56);
  }
  ctx.closePath();
  surface(ctx, color, 0.52, -1.07, 0.98, -0.58);

  ctx.beginPath();
  ctx.moveTo(0.61, -0.72);
  if (fox) {
    ctx.quadraticCurveTo(0.79, -1.02, 0.97, -1.08);
    ctx.quadraticCurveTo(0.98, -0.87, 0.84, -0.62);
  } else {
    ctx.quadraticCurveTo(0.63, -1.08, 0.71, -1.14);
    ctx.quadraticCurveTo(0.86, -1.05, 0.84, -0.67);
  }
  ctx.closePath();
  fillPath(ctx, linear(ctx, 0.72, -1.15, 0.81, -0.62, [
    [0, color.accent], [0.62, color.light], [1, color.shade],
  ]));
}

function puppyEar(ctx, color) {
  ctx.beginPath();
  ctx.moveTo(0.55, -0.75);
  ctx.bezierCurveTo(0.74, -1.02, 0.98, -0.88, 1.11, -0.61);
  ctx.bezierCurveTo(1.26, -0.34, 1.25, -0.04, 1.12, 0.04);
  ctx.bezierCurveTo(0.95, 0.14, 0.81, -0.15, 0.78, -0.34);
  ctx.quadraticCurveTo(0.74, -0.59, 0.55, -0.75);
  ctx.closePath();
  surface(ctx, color, 0.90, -0.81, 1.12, 0.05);
  ctx.beginPath();
  ctx.moveTo(0.9, -0.70);
  ctx.quadraticCurveTo(1.08, -0.61, 1.12, -0.38);
  outline(ctx, '#d6f5ff9c', 0.041);
}

function bearEar(ctx, color) {
  ellipse(ctx, 0.73, -0.78, 0.245, 0.242);
  surface(ctx, color, 0.61, -0.98, 0.83, -0.55);
  ellipse(ctx, 0.75, -0.79, 0.132, 0.126, linear(ctx, 0.72, -0.92, 0.77, -0.67, [
    [0, color.shade], [0.48, '#d74763'], [1, color.accent],
  ]));
  ctx.beginPath();
  ctx.arc(0.73, -0.78, 0.185, 3.38, 4.87);
  outline(ctx, '#ffeddfbc', 0.025);
}

function axolotlFin(ctx, color) {
  ctx.beginPath();
  ctx.moveTo(0.72, -0.36);
  ctx.bezierCurveTo(0.91, -0.58, 1.12, -0.73, 1.16, -0.62);
  ctx.quadraticCurveTo(1.18, -0.49, 1.05, -0.28);
  ctx.bezierCurveTo(1.19, -0.35, 1.24, -0.28, 1.24, -0.22);
  ctx.quadraticCurveTo(1.22, -0.11, 1.07, -0.02);
  ctx.bezierCurveTo(1.19, -0.03, 1.23, 0.03, 1.17, 0.10);
  ctx.quadraticCurveTo(1.06, 0.24, 0.83, 0.30);
  ctx.closePath();
  ctx.fillStyle = linear(ctx, 0.99, -0.61, 0.89, 0.23, [
    [0, '#ffcbf7'], [0.43, '#dc83ff'], [0.73, color.middle], [1, color.shade],
  ]);
  ctx.fill();
  outline(ctx, color.deep, 0.025);

  ctx.beginPath();
  ctx.moveTo(0.96, -0.29);
  ctx.quadraticCurveTo(1.00, -0.49, 1.10, -0.57);
  ctx.moveTo(1.01, -0.10);
  ctx.quadraticCurveTo(1.07, -0.21, 1.18, -0.24);
  outline(ctx, '#ffecffa8', 0.024);
}

function leaf(ctx, color) {
  ctx.beginPath();
  ctx.moveTo(-0.10, -0.85);
  ctx.quadraticCurveTo(-0.36, -1.09, -0.35, -1.24);
  outline(ctx, color.deep, 0.11);
  outline(ctx, '#5ad997', 0.056);

  ctx.beginPath();
  ctx.moveTo(-0.12, -1.00);
  ctx.bezierCurveTo(-0.11, -1.28, 0.16, -1.42, 0.49, -1.36);
  ctx.bezierCurveTo(0.40, -1.30, 0.38, -1.10, 0.22, -1.01);
  ctx.quadraticCurveTo(0.04, -0.91, -0.12, -1.00);
  ctx.closePath();
  fillPath(ctx, linear(ctx, 0.13, -1.35, 0.23, -0.94, [
    [0, '#e5ff8b'], [0.33, '#a1ed56'], [0.7, '#4aba47'], [1, '#14865b'],
  ]));
  outline(ctx, color.deep, 0.028);
  ctx.beginPath();
  ctx.moveTo(-0.09, -1.00);
  ctx.quadraticCurveTo(0.08, -1.18, 0.35, -1.29);
  outline(ctx, '#eaffafc9', 0.027);
}

function crown(ctx, color) {
  ctx.beginPath();
  ctx.moveTo(-0.39, -0.88);
  ctx.quadraticCurveTo(-0.49, -1.11, -0.51, -1.32);
  ctx.quadraticCurveTo(-0.51, -1.36, -0.46, -1.34);
  ctx.lineTo(-0.23, -1.19);
  ctx.quadraticCurveTo(-0.10, -1.29, -0.03, -1.49);
  ctx.quadraticCurveTo(0, -1.55, 0.04, -1.49);
  ctx.quadraticCurveTo(0.12, -1.34, 0.23, -1.23);
  ctx.lineTo(0.47, -1.38);
  ctx.quadraticCurveTo(0.52, -1.40, 0.52, -1.34);
  ctx.quadraticCurveTo(0.50, -1.11, 0.39, -0.92);
  ctx.quadraticCurveTo(0.03, -0.99, -0.39, -0.88);
  ctx.closePath();
  fillPath(ctx, linear(ctx, -0.31, -1.43, 0.21, -0.88, [
    [0, '#ffed87'], [0.32, '#fff6c8'], [0.55, '#ffd938'], [0.83, '#e98c13'], [1, '#b05c19'],
  ]));
  outline(ctx, color.deep, 0.028);
  ctx.beginPath();
  ctx.moveTo(-0.39, -1.02);
  ctx.quadraticCurveTo(0, -1.13, 0.4, -1.06);
  outline(ctx, '#ffed88', 0.045);
  ellipse(ctx, 0.005, -1.23, 0.075, 0.10, '#b76a21');
  ellipse(ctx, 0, -1.25, 0.061, 0.08, linear(ctx, -0.03, -1.33, 0.03, -1.16, [
    [0, '#fffbcf'], [0.29, '#ff8f95'], [0.7, '#e64576'], [1, '#a74265'],
  ]));
  ellipse(ctx, -0.014, -1.28, 0.025, 0.032, '#fff8ea');
}

function pairedDetails(ctx, tier, color, balloon) {
  ctx.save();
  if (balloon) ctx.scale(0.91, 1);
  for (let side = 0; side < 2; side++) {
    if (tier === 0 || tier === 3) catEar(ctx, color, tier === 3);
    if (tier === 1) puppyEar(ctx, color);
    if (tier === 4) axolotlFin(ctx, color);
    if (tier === 5) bearEar(ctx, color);
    ctx.scale(-1, 1);
  }
  ctx.restore();
}

function balloonPath(ctx) {
  ctx.beginPath();
  ctx.moveTo(0, -1.013);
  ctx.bezierCurveTo(0.59, -1.037, 0.974, -0.72, 0.977, -0.211);
  ctx.bezierCurveTo(0.977, 0.254, 0.679, 0.591, 0.35, 0.748);
  ctx.quadraticCurveTo(0.14, 0.838, 0.08, 0.938);
  ctx.quadraticCurveTo(0, 0.976, -0.08, 0.938);
  ctx.quadraticCurveTo(-0.14, 0.838, -0.35, 0.748);
  ctx.bezierCurveTo(-0.679, 0.591, -0.977, 0.254, -0.977, -0.211);
  ctx.bezierCurveTo(-0.974, -0.72, -0.59, -1.037, 0, -1.013);
  ctx.closePath();
}

function knot(ctx, color) {
  ctx.beginPath();
  ctx.moveTo(-0.044, 0.91);
  ctx.quadraticCurveTo(-0.087, 0.969, -0.163, 1.034);
  ctx.quadraticCurveTo(-0.182, 1.098, -0.056, 1.079);
  ctx.quadraticCurveTo(0.048, 1.112, 0.16, 1.059);
  ctx.quadraticCurveTo(0.133, 1.005, 0.056, 0.927);
  ctx.closePath();
  surface(ctx, color, -0.12, 0.96, 0.10, 1.08);
  ctx.beginPath();
  ctx.moveTo(-0.085, 1.02);
  ctx.quadraticCurveTo(0.013, 1.06, 0.11, 1.028);
  outline(ctx, '#fff1db7a', 0.023);
}

function felt(ctx) {
  let seed = 165723;
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (const color of ['#ffffed3b', '#fff3f226', '#341d4516']) {
    ctx.beginPath();
    for (let index = 0; index < 760; index++) {
      const direction = random() * circle;
      const radius = Math.sqrt(random()) * 0.986;
      const x = Math.cos(direction) * radius;
      const y = Math.sin(direction) * radius;
      const length = 0.004 + random() * 0.019;
      const turn = random() * circle;
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + length, y - length, x + Math.cos(turn) * length, y + Math.sin(turn) * length);
    }
    outline(ctx, color, 0.007);
  }
}

function material(ctx, color, balloon) {
  if (balloon) balloonPath(ctx);
  else ellipse(ctx, 0, 0, 1, 1);
  const radius = balloon ? 1.19 : 1.22;
  fillPath(ctx, radial(ctx, -0.48, -0.57, -0.15, -0.18, radius, [
    [0, '#fff7e8'], [0.13, color.light], [0.34, color.middle], [0.61, color.main],
    [0.84, color.shade], [1, color.deep],
  ]));
  outline(ctx, color.deep, 0.033);
  ctx.save();
  ctx.clip();

  // A broad warm light above and a cool reflection from below give the pair volume.
  ctx.fillStyle = radial(ctx, 0.46, 0.65, 0.48, 0.68, 0.53, [
    [0, color.bounce + (balloon ? 'b2' : '8f')], [0.42, color.bounce + '4a'], [1, color.bounce + '00'],
  ]);
  ctx.fillRect(-1, -1.04, 2, 2.09);
  ctx.fillStyle = radial(ctx, -0.62, -0.53, -0.58, -0.47, 0.61, [
    [0, '#ffffedad'], [0.36, '#ffffee43'], [1, '#ffffee00'],
  ]);
  ctx.fillRect(-1, -1.04, 2, 2.09);

  if (!balloon) {
    felt(ctx);
    ctx.beginPath();
    ctx.arc(0, 0, 0.969, 3.39, 4.67);
    outline(ctx, '#fff7dc88', 0.025);
  } else {
    ctx.beginPath();
    ctx.moveTo(-0.845, -0.37);
    ctx.bezierCurveTo(-0.82, -0.70, -0.55, -0.922, -0.23, -0.935);
    ctx.bezierCurveTo(-0.43, -0.861, -0.647, -0.659, -0.711, -0.443);
    ctx.quadraticCurveTo(-0.767, -0.308, -0.845, -0.37);
    fillPath(ctx, linear(ctx, -0.62, -0.93, -0.51, -0.29, [
      [0, '#ffffef55'], [0.44, '#ffffffba'], [1, '#fff5fe0b'],
    ]));
    ellipse(ctx, -0.52, -0.65, 0.216, 0.079, '#fffef3df', -0.60);
    ellipse(ctx, -0.709, -0.474, 0.053, 0.033, '#fffef1dc', -0.93);
    ctx.beginPath();
    ctx.moveTo(0.858, 0.15);
    ctx.bezierCurveTo(0.786, 0.375, 0.63, 0.568, 0.412, 0.653);
    ctx.bezierCurveTo(0.585, 0.522, 0.722, 0.384, 0.858, 0.15);
    fillPath(ctx, linear(ctx, 0.84, 0.17, 0.41, 0.69, [
      [0, '#fffafa08'], [0.48, color.bounce + 'a8'], [0.78, '#fff7fc7d'], [1, '#fffafa0d'],
    ]));
    ctx.beginPath();
    ctx.moveTo(0.825, -0.44);
    ctx.quadraticCurveTo(0.91, -0.26, 0.88, -0.107);
    outline(ctx, '#fff4f356', 0.028);
  }
  ctx.restore();
}

function paintSeam(ctx) {
  ellipse(ctx, 0, 0, 0.987, 0.987);
  ctx.clip();
  ctx.beginPath();
  ctx.moveTo(-0.46, -1.02);
  ctx.bezierCurveTo(-0.79, -0.72, -0.89, -0.38, -0.68, -0.13);
  ctx.bezierCurveTo(-0.44, 0.14, -0.53, 0.53, -0.90, 0.76);
  ctx.moveTo(0.88, -0.76);
  ctx.bezierCurveTo(0.53, -0.54, 0.46, -0.14, 0.68, 0.13);
  ctx.bezierCurveTo(0.89, 0.38, 0.77, 0.72, 0.46, 1.02);
  outline(ctx, '#3d254655', 0.142);
  outline(ctx, linear(ctx, -0.29, -0.94, 0.42, 0.91, [
    [0, '#fffefa'], [0.44, '#fff9e2'], [0.8, '#fff1cc'], [1, '#e9dcce'],
  ]), 0.096);
}

function paintBody(ctx, tier, balloon) {
  const color = { ...colors[tier], main: PALETTE[tier] };
  if (balloon) knot(ctx, color);
  else paintShadow(ctx);
  pairedDetails(ctx, tier, color, balloon);
  material(ctx, color, balloon);
  if (tier === 2) leaf(ctx, color);
  if (tier === 6) crown(ctx, color);
}

function cheeks(ctx, tier, color) {
  for (const side of [-1, 1]) {
    const x = side * 0.52;
    const blush = radial(ctx, x, 0.236, x, 0.236, 0.183, [
      [0, color.cheek + 'e5'], [0.54, color.cheek + 'bf'], [1, color.cheek + '00'],
    ]);
    ellipse(ctx, x, 0.237, 0.188, 0.105, blush, -side * 0.16);
    ellipse(ctx, x - 0.033, 0.213, 0.054, 0.021, '#fff6e47a', -side * 0.2);
    if (tier === 5 || tier === 2) {
      for (let dot = 0; dot < 3; dot++) {
        ellipse(ctx, x + side * (dot - 1) * 0.046, 0.23 + (dot === 1 ? -0.027 : 0.01),
          0.014, 0.013, '#fff7e4bb');
      }
    }
  }
}

function drawEye(ctx, x, y, color, tier, mood, side, blink) {
  const wide = mood === 'wow';
  const delighted = mood === 'happy' || (tier === 6 && mood === 'idle');
  if (blink || (delighted && mood === 'happy')) {
    ctx.beginPath();
    ctx.moveTo(x - 0.131, y + 0.023);
    if (delighted) ctx.quadraticCurveTo(x, y - 0.139, x + 0.131, y + 0.023);
    else ctx.quadraticCurveTo(x, y + 0.105, x + 0.131, y + 0.023);
    outline(ctx, '#2a1838', 0.054);
    return;
  }

  const width = wide ? 0.177 : tier === 4 ? 0.153 : 0.165;
  const height = wide ? 0.22 : eyeHeights[tier];
  const tilt = side * (tier === 3 ? 0.22 : 0.065);
  if (tier === 0 && mood === 'idle') {
    ctx.beginPath();
    ctx.moveTo(x + side * 0.12, y - 0.088);
    ctx.quadraticCurveTo(x + side * 0.183, y - 0.117, x + side * 0.19, y - 0.151);
    outline(ctx, '#442344', 0.034);
  }
  ellipse(ctx, x, y + 0.01, width + 0.019, height + 0.022, color.eye + '74', tilt);
  ellipse(ctx, x, y - 0.009, width + 0.003, height + 0.005, linear(ctx, x, y - height, x + 0.02, y + height, [
    [0, '#3c2449'], [0.31, '#23162d'], [0.65, '#171320'], [0.89, '#302540'], [1, color.eye],
  ]), tilt);
  if (tier === 6) {
    const shineX = x - 0.044;
    const shineY = y - 0.073;
    ctx.beginPath();
    ctx.moveTo(shineX - 0.08, shineY);
    ctx.quadraticCurveTo(shineX - 0.014, shineY - 0.009, shineX, shineY - 0.083);
    ctx.quadraticCurveTo(shineX + 0.015, shineY - 0.009, shineX + 0.079, shineY);
    ctx.quadraticCurveTo(shineX + 0.015, shineY + 0.013, shineX, shineY + 0.08);
    ctx.quadraticCurveTo(shineX - 0.014, shineY + 0.013, shineX - 0.08, shineY);
    fillPath(ctx, '#fffdf0');
  } else {
    ellipse(ctx, x - 0.048, y - 0.081, wide ? 0.072 : 0.065, 0.064, '#fffdf9', -0.34);
  }
  ellipse(ctx, x + 0.067, y + 0.070, 0.032, 0.030, '#fce5fff2', 0.22);
  ellipse(ctx, x + 0.001, y + 0.123, 0.062, 0.016, color.bounce + '65', -side * 0.13);

  if (mood === 'worry' || mood === 'aim') {
    ctx.beginPath();
    if (mood === 'worry') {
      ctx.moveTo(x + side * 0.12, y - 0.235);
      ctx.quadraticCurveTo(x + side * 0.03, y - 0.238, x - side * 0.074, y - 0.304);
    } else {
      ctx.moveTo(x + side * 0.11, y - 0.288);
      ctx.quadraticCurveTo(x, y - 0.278, x - side * 0.092, y - 0.235);
    }
    outline(ctx, color.deep, 0.039);
  }
}

function grin(ctx, width = 0.135, deep = 0.113, y = 0.245) {
  ctx.beginPath();
  ctx.moveTo(-width, y);
  ctx.quadraticCurveTo(0, y + 0.062, width, y);
  ctx.quadraticCurveTo(width * 0.83, y + deep, 0, y + deep + 0.018);
  ctx.quadraticCurveTo(-width * 0.83, y + deep, -width, y);
  ctx.closePath();
  fillPath(ctx, '#3e2036');
  outline(ctx, '#3e2036', 0.027);
  ctx.save();
  ctx.clip();
  ellipse(ctx, 0.01, y + deep * 0.91, width * 0.62, 0.042, '#ff839f', -0.08);
  ctx.restore();
}

function omegaMouth(ctx, nose) {
  if (nose) {
    ctx.beginPath();
    ctx.moveTo(-0.059, 0.195);
    ctx.quadraticCurveTo(0, 0.172, 0.059, 0.195);
    ctx.quadraticCurveTo(0.045, 0.228, 0, 0.244);
    ctx.quadraticCurveTo(-0.045, 0.228, -0.059, 0.195);
    fillPath(ctx, '#4b2445');
  }
  ctx.beginPath();
  ctx.moveTo(-0.142, 0.273);
  ctx.quadraticCurveTo(-0.089, 0.363, 0, 0.253);
  ctx.quadraticCurveTo(0.089, 0.363, 0.142, 0.273);
  outline(ctx, '#45243d', 0.036);
}

function puppyMouth(ctx) {
  ellipse(ctx, 0, 0.206, 0.055, 0.04, '#453051');
  ellipse(ctx, -0.017, 0.196, 0.022, 0.011, '#f8daee9e', -0.18);
  grin(ctx, 0.145, 0.129, 0.276);
}

function paintFace(ctx, tier, mood, blink) {
  const color = colors[tier];
  if (tier === 1 || tier === 3 || tier === 5) {
    ellipse(ctx, 0, 0.265, tier === 1 ? 0.266 : 0.229, 0.139, radial(ctx, 0, 0.25, 0, 0.25, 0.27, [
      [0, color.accent + 'bd'], [0.57, color.accent + '9a'], [1, color.accent + '12'],
    ]));
  }
  cheeks(ctx, tier, color);
  const eyeY = mood === 'aim' ? 0.015 : 0.04;
  const eyeX = tier === 4 ? 0.291 : tier === 2 ? 0.316 : 0.298;
  drawEye(ctx, -eyeX, eyeY, color, tier, mood, -1, blink);
  drawEye(ctx, eyeX, eyeY, color, tier, mood, 1, blink);

  if (mood === 'wow') {
    ellipse(ctx, 0, 0.287, 0.086, 0.102, '#422036');
    ellipse(ctx, 0.007, 0.336, 0.054, 0.028, '#ff90a8');
  } else if (mood === 'happy') {
    grin(ctx, 0.185, 0.182, 0.226);
  } else if (mood === 'worry') {
    ctx.beginPath();
    ctx.moveTo(-0.086, 0.322);
    ctx.quadraticCurveTo(0.015, 0.228, 0.089, 0.316);
    outline(ctx, '#46213d', 0.038);
  } else if (mood === 'aim') {
    ctx.beginPath();
    ctx.moveTo(-0.107, 0.307);
    ctx.quadraticCurveTo(-0.023, 0.331, 0.087, 0.272);
    outline(ctx, '#40243b', 0.037);
  } else if (tier === 0 || tier === 3 || tier === 5) {
    omegaMouth(ctx, true);
  } else if (tier === 1) {
    puppyMouth(ctx);
  } else if (tier === 2) {
    omegaMouth(ctx, false);
  } else {
    grin(ctx, tier === 6 ? 0.173 : 0.135);
  }
}

function makeSprite(bounds, paint) {
  const [x, y, width, height] = bounds;
  const pixelsWide = Math.ceil(density * width);
  const pixelsHigh = Math.ceil(density * height);
  let canvas;
  if (typeof OffscreenCanvas !== 'undefined') {
    canvas = new OffscreenCanvas(pixelsWide, pixelsHigh);
  } else if (typeof document !== 'undefined') {
    canvas = document.createElement('canvas');
    canvas.width = pixelsWide;
    canvas.height = pixelsHigh;
  }
  if (!canvas) return { bounds, paint };
  const ctx = canvas.getContext('2d');
  if (!ctx) return { bounds, paint };
  ctx.setTransform(pixelsWide / width, 0, 0, pixelsHigh / height,
    -x * pixelsWide / width, -y * pixelsHigh / height);
  paint(ctx);
  return { canvas, bounds, paint };
}

function drawSprite(ctx, sprite) {
  if (sprite.canvas) {
    ctx.drawImage(sprite.canvas, ...sprite.bounds);
  } else {
    ctx.save();
    sprite.paint(ctx);
    ctx.restore();
  }
}

function paintShadow(ctx) {
  ctx.save();
  ctx.translate(0, 0.953);
  ctx.scale(1, 0.24);
  const shadow = radial(ctx, 0, 0, 0, 0, 0.95, [
    [0, '#30132d69'], [0.4, '#30132d45'], [0.73, '#30132d17'], [1, '#30132d00'],
  ]);
  ellipse(ctx, 0, 0, 0.95, 0.92, shadow);
  ctx.restore();
}

function drawTail(ctx, time, phase) {
  const wave = Math.sin(time * 4.8 + phase) * 0.14;
  ctx.beginPath();
  ctx.moveTo(0.006, 1.06);
  ctx.bezierCurveTo(0.19 + wave, 1.233, -0.14 + wave, 1.26, wave, 1.39);
  ctx.quadraticCurveTo(wave + 0.074, 1.46, wave + 0.173, 1.42);
  outline(ctx, '#502b5b9c', 0.043);
  outline(ctx, '#fff0eece', 0.017);
}

function phaseFor(id) {
  if (typeof id === 'number') return Number.isFinite(id) ? id * 0.7234 : 0;
  if (typeof id !== 'string') return 0;
  let phase = 0;
  for (let index = 0; index < id.length; index++) {
    phase = (phase * 31 + id.charCodeAt(index)) >>> 0;
  }
  return phase % 233 * 0.184;
}

export function drawPal(ctx, item, timeSeconds = 0, mood = 'idle') {
  const { x, y, r, angle = 0, id } = item;
  if (!(r > 0) || !Number.isFinite(r)) return;
  const index = Number(item.tier);
  const tier = Number.isInteger(index) && index >= 0 && index < colors.length ? index : 0;
  const balloon = item.kind === 'balloon';
  const bodyKey = tier * 2 + Number(balloon);
  const phase = phaseFor(id);
  const blinkClock = (timeSeconds + phase) % (3.1 + Math.abs(Math.sin(phase * 3.39)) * 1.9);
  const blink = timeSeconds > 0 && blinkClock > 2.72 && blinkClock < 2.842 && mood !== 'happy' && mood !== 'wow';
  const expression = moods.has(mood) ? mood : 'idle';
  const faceKey = tier + ':' + expression + ':' + Number(blink);
  if (!bodies.has(bodyKey)) bodies.set(bodyKey, makeSprite(bodyBounds, ctx => paintBody(ctx, tier, balloon)));
  if (!faces.has(faceKey)) faces.set(faceKey, makeSprite(faceBounds, ctx => paintFace(ctx, tier, expression, blink)));

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(r, r);
  if (balloon) {
    ctx.rotate(Math.sin(angle) * 0.17 + Math.sin(timeSeconds * 3.05 + phase) * 0.035);
    drawTail(ctx, timeSeconds, phase);
  }

  drawSprite(ctx, bodies.get(bodyKey));
  if (!balloon) {
    seamSprite ??= makeSprite(seamBounds, paintSeam);
    ctx.save();
    ctx.rotate(angle);
    drawSprite(ctx, seamSprite);
    ctx.restore();
  }

  ctx.translate(0, balloon ? -0.09 : 0.012);
  if (balloon) ctx.scale(0.965, 0.965);
  drawSprite(ctx, faces.get(faceKey));
  ctx.restore();
}
