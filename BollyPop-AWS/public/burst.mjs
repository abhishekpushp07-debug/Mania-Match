const TAU = Math.PI * 2;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const MAX_BURSTS = 4;
const SPRITE_SIZE = 64;
const GLINT_DURATION = 184;

// The same colours as the pieces. The last field chooses the accent for glints.
const palettes = [
  ['#f6299b', '#ff7ecc', 2], ['#00d3d2', '#60fff4', 4], ['#ffce1e', '#ffee73', 3],
  ['#406dff', '#80a6ff', 9], ['#b54afc', '#de99ff', 1], ['#1edb63', '#76ff9c', 4],
  ['#fb3344', '#ff8285', 1], ['#a0b2c9', '#dae4f2', 10], ['#a4dc1e', '#d9fa71', 1],
  ['#fd7e27', '#ffb471', 3], ['#1ca6fe', '#71deff', 0], ['#d36c80', '#f8afb5', 2],
];

const easeOut = (value) => 1 - (1 - value) ** 3;
const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const random = (low, high) => low + Math.random() * (high - low);

function makeSprites(doc, [colour, light]) {
  const sprite = (paint) => {
    const canvas = doc.createElement('canvas');
    canvas.width = canvas.height = SPRITE_SIZE;
    const ctx = canvas.getContext('2d');
    if (ctx) paint(ctx);
    return canvas;
  };

  const drop = sprite((ctx) => {
    const glass = ctx.createLinearGradient(14, 18, 48, 50);
    glass.addColorStop(0, `${light}40`);
    glass.addColorStop(.33, `${colour}a8`);
    glass.addColorStop(.67, `${colour}45`);
    glass.addColorStop(1, `${light}f0`);
    ctx.beginPath();
    ctx.moveTo(5, 31);
    ctx.bezierCurveTo(19, 29, 25, 13, 41, 13);
    ctx.bezierCurveTo(60, 13, 62, 46, 43, 50);
    ctx.bezierCurveTo(28, 53, 17, 38, 5, 31);
    ctx.fillStyle = glass;
    ctx.fill();
    ctx.strokeStyle = light;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(30, 22);
    ctx.quadraticCurveTo(43, 13, 50, 24);
    ctx.strokeStyle = '#f8feff';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
  });

  const bubble = sprite((ctx) => {
    const glass = ctx.createRadialGradient(26, 26, 7, 32, 32, 27);
    glass.addColorStop(0, `${light}0a`);
    glass.addColorStop(.6, `${colour}19`);
    glass.addColorStop(.85, `${colour}65`);
    glass.addColorStop(1, `${light}c0`);
    ctx.beginPath();
    ctx.arc(32, 32, 27, 0, TAU);
    ctx.fillStyle = glass;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(32, 32, 23, 3.63, 4.81);
    ctx.strokeStyle = '#f2feff';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(32, 32, 24, .45, 1.38);
    ctx.strokeStyle = light;
    ctx.lineWidth = 3;
    ctx.stroke();
  });

  const spark = sprite((ctx) => {
    const halo = ctx.createRadialGradient(32, 32, 1, 32, 32, 31);
    halo.addColorStop(0, '#ffffffdb');
    halo.addColorStop(.27, `${light}a0`);
    halo.addColorStop(.59, `${colour}49`);
    halo.addColorStop(1, `${colour}00`);
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE);
    ctx.beginPath();
    ctx.moveTo(32, 2);
    ctx.quadraticCurveTo(35, 29, 60, 32);
    ctx.quadraticCurveTo(35, 35, 32, 62);
    ctx.quadraticCurveTo(29, 35, 4, 32);
    ctx.quadraticCurveTo(29, 29, 32, 2);
    ctx.fillStyle = '#fbffff';
    ctx.fill();
  });

  return { drop, bubble, spark };
}

function makeParticle(point, angle, scale, start, speed, kind, palette, travelled) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const bubble = kind === 'bubble';
  return {
    x: point.x + cos * travelled,
    y: point.y + sin * travelled,
    vx: cos * speed * scale,
    vy: (sin * speed - (bubble ? .32 : .56)) * scale,
    gravity: scale * (bubble ? -.75 : random(5.7, 8.8)),
    drag: bubble ? 4.2 : random(2.3, 3.4),
    radius: scale * (kind === 'spark' ? random(.048, .123) : random(.035, .105)),
    life: bubble ? random(470, 860) : random(290, 680),
    spin: random(-2.3, 2.3),
    twist: random(0, TAU),
    trail: kind !== 'bubble' && Math.random() < .52,
    start,
    kind,
    palette,
  };
}

function makeBurst(points, palette, size, combo, power) {
  const [centre] = points;
  const [colour, light, accent] = palettes[palette];
  const scale = centre.size;
  const weight = clamp(size - 2, 0, 4);
  const chain = clamp(combo - 1, 0, 4);
  const surge = weight + chain * .65 + (power ? 1.65 : 0);
  const start = 47;
  const origin = random(0, TAU);
  const particles = [];

  // A local splash at each collapsing tile leads into the larger central burst.
  const sites = points.map((point, site) => {
    const at = site * (points.length > 2 ? 7 : 13);
    const phase = origin + site * GOLDEN_ANGLE;
    const count = 4 + Math.floor(weight / 2);
    for (let index = 0; index < count; index += 1) {
      const angle = phase + TAU * index / count + random(-.23, .23);
      particles.push(makeParticle(point, angle, scale * .72, at + random(0, 33), random(1.4, 2.7),
        index % 3 === 0 ? 'spark' : 'drop', palette, point.size * random(.13, .29)));
    }
    return { ...point, at, phase };
  });

  const quantity = Math.min(54, Math.round(18 + surge * 5));
  for (let index = 0; index < quantity; index += 1) {
    const angle = origin + index * GOLDEN_ANGLE + random(-.24, .24);
    const kind = index % 6 === 3 ? 'bubble' : index % 3 === 0 ? 'spark' : 'drop';
    const spread = kind === 'bubble' ? random(.8, 2.25) : random(2.4, 4.2) + surge * .31;
    const shade = index % 5 === 2 ? accent : palette;
    const at = start + (kind === 'bubble' ? random(64, 154) : random(0, 71));
    particles.push(makeParticle(centre, angle, scale * (1 + surge * .041), at, spread, kind, shade, scale * random(.09, .23)));
  }

  return {
    centre, particles, sites, colour, light, accent: palettes[accent][1], scale, surge, start, origin,
    radius: scale * (1.01 + surge * .147),
    life: Math.max(...particles.map((particle) => particle.start + particle.life)),
  };
}

function makeMerge(points, palette, size) {
  const [centre, ...sources] = points;
  const scale = centre.size;
  const start = 142;
  const particles = sources.flatMap(({ x, y }, site) => {
    const dx = centre.x - x;
    const dy = centre.y - y;
    const spread = Math.min(scale * .42, Math.hypot(dx, dy) * .23);
    const bearing = Math.atan2(dy, dx);
    return Array.from({ length: 6 }, (_, index) => {
      const bend = (index / 5 - .5) * spread * 2;
      return {
        x, y, dx, dy, palette, kind: 'drop',
        bendX: -Math.sin(bearing) * bend,
        bendY: Math.cos(bearing) * bend,
        start: 7 + site * 6 + index * 8,
        life: random(100, 140),
        radius: scale * random(.039, .091),
      };
    });
  });
  return {
    merge: true, centre, scale, particles, start, origin: random(0, TAU),
    surge: 1 + clamp(size - 2, 0, 4) * .45,
    life: start + GLINT_DURATION,
  };
}

function drawSite(ctx, site, beat, colour, light) {
  const progress = (beat - site.at) / 222;
  if (progress < 0 || progress >= 1) return;
  const radius = site.size * (.24 + easeOut(progress) * .39);
  const fade = (1 - progress) ** 1.7;
  ctx.beginPath();
  ctx.ellipse(site.x, site.y, radius, radius * .83, site.phase, 0, TAU);
  ctx.strokeStyle = colour;
  ctx.globalAlpha = .65 * fade;
  ctx.lineWidth = 2.9;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(site.x, site.y, radius, radius * .83, site.phase, -1.84, .65);
  ctx.strokeStyle = light;
  ctx.globalAlpha = .9 * fade;
  ctx.lineWidth = 1.2;
  ctx.stroke();
}

function drawCrest(ctx, effect, beat) {
  const { centre, start, colour, light, accent, origin, scale, surge } = effect;
  const progress = (beat - start) / (345 + surge * 27);
  if (progress < 0 || progress >= 1) return;

  const radius = scale * .16 + effect.radius * easeOut(progress);
  const fade = Math.min(progress * 11, 1) * (1 - progress) ** 1.55;
  const tilt = origin * .29 + progress * .2;
  const lobes = Math.round(6 + surge * .39);
  const foam = scale * (.037 + surge * .009) * Math.sin(Math.PI * progress ** .66);

  ctx.save();
  ctx.translate(centre.x, centre.y);
  ctx.rotate(tilt);
  ctx.scale(1, .82);
  ctx.beginPath();
  for (let step = 0; step <= 96; step += 1) {
    const angle = step * TAU / 96;
    // Sharper crests above a broader ripple give the rim a crown of displaced water.
    const lobedRadius = radius + foam * (Math.sin(angle * lobes + origin) ** 3 + .31 * Math.sin(angle * 3 - origin));
    const x = Math.cos(angle) * lobedRadius;
    const y = Math.sin(angle) * lobedRadius;
    if (step === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.globalAlpha = fade * .24;
  ctx.strokeStyle = colour;
  ctx.lineWidth = 5 + surge * .79;
  ctx.stroke();
  ctx.globalAlpha = fade * .74;
  ctx.strokeStyle = light;
  ctx.lineWidth = 2 + surge * .23;
  ctx.stroke();
  ctx.globalAlpha = fade * .82;
  ctx.strokeStyle = '#f5ffff';
  ctx.lineWidth = 1;
  ctx.setLineDash([16 + surge * 5, 5, 2, 13]);
  ctx.lineDashOffset = -progress * 84 - origin * 7;
  ctx.stroke();
  ctx.restore();

  // A second, offset front splits briefly into prism colours, then settles to a ripple.
  const echo = Math.max(0, radius - scale * (.18 - progress * .12));
  if (echo < 1) return;
  ctx.beginPath();
  ctx.ellipse(centre.x, centre.y, echo, echo * .82, tilt, origin, origin + Math.PI * 1.49);
  ctx.strokeStyle = accent;
  ctx.globalAlpha = fade * .57;
  ctx.lineWidth = 1.35;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(centre.x, centre.y, echo + 3.5, echo * .82 + 2, tilt, origin + Math.PI, origin + Math.PI * 2.38);
  ctx.strokeStyle = '#b4fbff';
  ctx.globalAlpha = fade * .47;
  ctx.lineWidth = .8;
  ctx.stroke();
}

function drawCore(ctx, effect, beat, spark) {
  const time = (beat - effect.start) / GLINT_DURATION;
  if (time < 0 || time >= 1) return;
  const { x, y } = effect.centre;
  const radius = effect.scale * (.18 + effect.surge * .036) * (1 + easeOut(time) * .52);
  const opacity = Math.min(time * 16, 1) * (1 - time) ** 1.7;
  ctx.save();
  ctx.globalAlpha = opacity * .86;
  ctx.translate(x, y);
  ctx.rotate(effect.origin + time * .5);
  ctx.drawImage(spark, -radius, -radius, radius * 2, radius * 2);
  ctx.globalAlpha = opacity * .56;
  ctx.rotate(Math.PI / 4);
  ctx.drawImage(spark, -radius * .82, -radius * .82, radius * 1.64, radius * 1.64);
  ctx.restore();
}

function drawStream(ctx, particle, beat) {
  const phase = (beat - particle.start) / particle.life;
  if (phase < 0 || phase >= 1) return;

  const { x, y, dx, dy, bendX, bendY } = particle;
  const travel = phase ** 1.52;
  const tail = Math.max(0, travel - .18);
  const arc = 4 * travel * (1 - travel);
  const tailArc = 4 * tail * (1 - tail);
  const headX = x + dx * travel + bendX * arc;
  const headY = y + dy * travel + bendY * arc;
  const tailX = x + dx * tail + bendX * tailArc;
  const tailY = y + dy * tail + bendY * tailArc;
  const fade = Math.min(phase * 9, 1) * (1 - phase ** 5);
  const radius = particle.radius * (1 - phase * .58);

  ctx.save();
  ctx.globalAlpha = fade * .72;
  ctx.strokeStyle = palettes[particle.palette][1];
  ctx.lineCap = 'round';
  ctx.lineWidth = .7 + radius * .34;
  ctx.beginPath();
  ctx.moveTo(tailX, tailY);
  ctx.lineTo(headX, headY);
  ctx.stroke();
  ctx.globalAlpha = fade;
  ctx.translate(headX, headY);
  ctx.rotate(Math.atan2(headY - tailY, headX - tailX));
  ctx.drawImage(particle.sprite, -radius * 1.4, -radius, radius * 2.8, radius * 2);
  ctx.restore();
}

function drawParticle(ctx, particle, beat) {
  const elapsed = beat - particle.start;
  if (elapsed < 0 || elapsed >= particle.life) return;
  const time = elapsed / 1000;
  const phase = elapsed / particle.life;
  const drag = Math.exp(-particle.drag * time);
  const distance = (1 - drag) / particle.drag;
  const x = particle.x + particle.vx * distance;
  const y = particle.y + particle.vy * distance + particle.gravity * time * time / 2;
  const angle = Math.atan2(particle.vy * drag + particle.gravity * time, particle.vx * drag);
  const sparkle = particle.kind === 'spark';
  const fade = Math.min(elapsed / 21, 1) * (1 - phase ** 2.2);
  const glimmer = sparkle ? .66 + .34 * Math.cos(phase * 13 + particle.twist) ** 2 : 1;
  const radius = particle.radius * (.77 + .3 * easeOut(phase)) * (sparkle ? glimmer : 1 - phase * .44);

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (particle.trail && phase < .51) {
    const length = radius * (3.9 - phase * 4.5);
    ctx.globalAlpha = fade * (1 - phase * 1.9) * .74;
    ctx.strokeStyle = palettes[particle.palette][1];
    ctx.lineWidth = Math.max(.62, radius * .32);
    ctx.beginPath();
    ctx.moveTo(-length, 0);
    ctx.lineTo(0, 0);
    ctx.stroke();
  }
  ctx.globalAlpha = fade * glimmer;
  if (sparkle) ctx.rotate(particle.twist + particle.spin * time);
  const stretch = particle.kind === 'drop' ? 1.32 : 1;
  ctx.drawImage(particle.sprite, -radius * stretch, -radius, radius * 2 * stretch, radius * 2);
  ctx.restore();
}

export function createBurstLayer(fx) {
  const doc = fx.ownerDocument;
  const view = doc.defaultView;
  const reducedMotion = view.matchMedia('(prefers-reduced-motion: reduce)');
  const sprites = new Map();
  const effects = [];
  let canvas;
  let ctx;
  let frame = null;
  let width = 0;
  let height = 0;
  let displayWidth = 0;
  let displayHeight = 0;
  const observer = view.ResizeObserver ? new view.ResizeObserver(resize) : null;

  function resize() {
    if (!canvas) return;
    const area = fx.getBoundingClientRect();
    displayWidth = area.width;
    displayHeight = area.height;
    const dpr = Math.min(view.devicePixelRatio || 1, 2);
    const pixelsWide = Math.max(1, Math.round(displayWidth * dpr));
    const pixelsHigh = Math.max(1, Math.round(displayHeight * dpr));
    if (canvas.width !== pixelsWide || canvas.height !== pixelsHigh) {
      canvas.width = pixelsWide;
      canvas.height = pixelsHigh;
    }
  }

  function surface() {
    if (!canvas) {
      canvas = doc.createElement('canvas');
      canvas.className = 'match-burst';
      canvas.setAttribute('aria-hidden', 'true');
      Object.assign(canvas.style, {
        position: 'absolute', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: '3',
      });
      ctx = canvas.getContext('2d');
    }
    if (!ctx) return false;
    resize();
    if (displayWidth <= 0 || displayHeight <= 0) return false;
    if (canvas.parentNode !== fx) fx.append(canvas);
    return true;
  }

  function reset() {
    if (frame !== null) view.cancelAnimationFrame(frame);
    frame = null;
    effects.length = 0;
    observer?.disconnect();
    canvas?.remove();
    if (canvas) canvas.width = canvas.height = 1;
  }

  function draw(now) {
    frame = null;
    if (canvas.parentNode !== fx || !fx.isConnected || reducedMotion.matches) {
      reset();
      return;
    }
    while (effects.length && now - effects[0].born >= effects[0].life) effects.shift();
    if (!effects.length) {
      reset();
      return;
    }

    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    ctx.clearRect(0, 0, width, height);
    for (const effect of effects) {
      const beat = now - effect.born;
      if (beat >= effect.life) continue;
      if (!effect.merge) {
        for (const site of effect.sites) drawSite(ctx, site, beat, effect.colour, effect.light);
        drawCrest(ctx, effect, beat);
      }
      drawCore(ctx, effect, beat, effect.core);
      const paintParticle = effect.merge ? drawStream : drawParticle;
      for (const particle of effect.particles) paintParticle(ctx, particle, beat);
    }
    frame = view.requestAnimationFrame(draw);
  }

  function art(group, kind) {
    if (!sprites.has(group)) sprites.set(group, makeSprites(doc, palettes[group]));
    return sprites.get(group)[kind];
  }

  function burst({ bounds, indices, group = 1, size = indices.length, combo = 1, merge = false, power = false }) {
    if (reducedMotion.matches || !fx.isConnected || !indices.length || !surface()) return;
    if (!effects.length) {
      width = displayWidth;
      height = displayHeight;
      observer?.observe(fx);
    }
    const scaleX = width / displayWidth;
    const scaleY = height / displayHeight;
    const points = indices.map((index) => bounds[index]).filter((area) => area?.width > 0).map((area) => ({
      x: (area.x + area.width / 2) * scaleX,
      y: (area.y + area.height / 2) * scaleY,
      size: Math.min(area.width * scaleX, area.height * scaleY),
    }));
    if (!points.length) {
      if (!effects.length) reset();
      return;
    }
    const palette = palettes[group] ? group : 1;
    const effect = merge ? makeMerge(points, palette, size) : makeBurst(points, palette, size, combo, power);
    effect.core = art(palette, 'spark');
    for (const particle of effect.particles) particle.sprite = art(particle.palette, particle.kind);
    effect.born = view.performance.now();
    effects.push(effect);
    if (effects.length > MAX_BURSTS) effects.shift();
    if (frame === null) frame = view.requestAnimationFrame(draw);
  }

  return { burst, reset };
}
