// Coordinates in pixels, seconds, and clockwise radians. All simulation state
// lives on the pit, including fractional ticks, so an undo is an exact replay.
export const RADII = Object.freeze([21, 25, 30, 36, 43, 51, 60]);
const LEFT = 29, RIGHT = 391, FLOOR = 689, RELEASE = 221, LIMIT = 310;
const HZ = 120, DT = 1 / HZ, GRACE = 1.7 * HZ;
// Integer subdivisions keep 60, 90, 120, 144 and 165 Hz frames exact.
const SUBTICKS = 3 * 11 * 1_000_000;
const GOLD = RADII.length - 1;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi));
const lane = (x, r) => clamp(Number.isFinite(x) ? x : 210, LEFT + r, RIGHT - r);

function add(pit, x, y, tier, kind = 'ball') {
  const r = RADII[tier];
  if (!Number.isInteger(tier) || !r) throw new RangeError('Unknown tier');
  if (!Number.isFinite(y)) throw new RangeError('Invalid vertical position');
  const body = {
    id: ++pit.sequence, tier, kind, r,
    x: lane(x, r), y: Math.min(y, FLOOR - r),
    vx: 0, vy: 0, angle: 0, spin: 0,
    inverseMass: 1 / (r * r), supported: false, quiet: 0,
  };
  body.prevX = body.x;
  body.prevY = body.y;
  pit.bodies.push(body);
  return body;
}

export function createPit(initial = []) {
  const pit = { bodies: [], sequence: 0, subticks: 0, overflow: 0, danger: 0, lost: false };
  for (const b of initial) add(pit, b.x, b.y, b.tier, b.kind);
  return pit;
}

export function drop(pit, x, tier, kind) {
  if (pit.lost) return null;
  const b = add(pit, x, RELEASE, tier, kind);
  b.vy = kind === 'balloon' ? 56 : 72;
  b.spin = (b.id % 2 ? 1 : -1) * (kind === 'balloon' ? 0.35 : 1.8);
  return b;
}

// Intersect a vertical ray with each obstacle expanded by the incoming radius.
export function predict(pit, x, tier) {
  const r = RADII[tier];
  x = lane(x, r);
  let y = FLOOR - r;
  for (const b of pit.bodies) {
    const chord = (r + b.r) ** 2 - (x - b.x) ** 2;
    if (chord < 0) continue;
    const h = Math.sqrt(chord);
    if (b.y + h >= RELEASE) y = Math.min(y, Math.max(RELEASE, b.y - h));
  }
  return { x, y };
}

// Highlight only the first actual collision on the current trajectory.
// A same-colour piece behind another character must not light up.
export function aimContact(pit,x,tier){
  const point=predict(pit,x,tier),r=RADII[tier];
  const target=pit.bodies.find(b=>Math.hypot(b.x-point.x,b.y-point.y)<=r+b.r+.001);
  return {...point,id:target?.id??null,match:target?.tier===tier};
}

function snapshot({ id, x, y, tier, kind, r, angle }) {
  return { id, x, y, tier, kind, r, angle };
}

function combine(pit, events, i, j) {
  const [b] = pit.bodies.splice(j, 1);
  const [a] = pit.bodies.splice(i, 1);
  const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
  const inputs = [snapshot(a), snapshot(b)];
  if (a.tier === GOLD) {
    events.push({ type: 'burst', x, y, tier: GOLD, inputs, outputId: null, kind: null });
    return;
  }

  const tier = a.tier + 1;
  const c = add(pit, x, y, tier, tier % 2 ? 'balloon' : 'ball');
  c.vx = (a.vx + b.vx) * 0.35;
  c.vy = clamp((a.vy + b.vy) * 0.25 - 76, -155, 65);
  c.spin = (a.spin + b.spin) * 0.4;
  c.angle = (a.angle + b.angle) / 2;
  events.push({ type: 'merge', x: c.x, y: c.y, tier, inputs, outputId: c.id, kind: c.kind });
}

// A glancing contact may start and end outside the collision circle within
// one tick. Solve |s + t*u|² = radius² for the first touch along that path.
function firstTouch(a, b, radius) {
  const sx = a.prevX - b.prevX, sy = a.prevY - b.prevY;
  const gap = sx * sx + sy * sy - radius * radius;
  if (gap <= 0) return a.tier === b.tier ? { x: sx, y: sy } : null;
  const ux = a.x - b.x - sx, uy = a.y - b.y - sy;
  const approach = -(sx * ux + sy * uy);
  if (approach <= 0) return null;
  const length2 = ux * ux + uy * uy;
  const discriminant = approach * approach - length2 * gap;
  if (discriminant < 0) return null;
  const t = gap / (approach + Math.sqrt(discriminant));
  return t <= 1 ? { x: sx + t * ux, y: sy + t * uy } : null;
}

// n points from a toward b. A null b is an immovable bin surface.
// The tangential impulse accounts for both disks' rotational inertia.
function impulse(a, b, nx, ny, events) {
  const dx = a.vx - (b ? b.vx : 0), dy = a.vy - (b ? b.vy : 0);
  const speed = dx * nx + dy * ny;
  if (speed <= 0) return;

  if (speed > 190 && !a.quiet && !b?.quiet) {
    const source = b && -(b.vx * nx + b.vy * ny) > speed / 2 ? b : a;
    events.push({
      type: 'impact', id: source.id, tier: source.tier, kind: source.kind,
      x: a.x + nx * a.r, y: a.y + ny * a.r, speed,
    });
    a.quiet = 12;
    if (b) b.quiet = 12;
  }

  const bounce = speed < 125 ? 0 : b ? 0.18 : 0.23;
  const normal = (1 + bounce) * speed;
  const slip = dy * nx - dx * ny + a.spin * a.r + (b ? b.spin * b.r : 0);
  const friction = clamp(slip / 3, -normal * 0.22, normal * 0.22);
  const jx = normal * nx - friction * ny, jy = normal * ny + friction * nx;
  const share = b ? a.inverseMass / (a.inverseMass + b.inverseMass) : 1;
  a.vx -= jx * share;
  a.vy -= jy * share;
  a.spin -= 2 * friction * share / a.r;
  if (b) {
    b.vx += jx * (1 - share);
    b.vy += jy * (1 - share);
    b.spin -= 2 * friction * (1 - share) / b.r;
  }
}

function walls(b, events) {
  if (b.x <= LEFT + b.r) {
    b.x = LEFT + b.r;
    impulse(b, null, -1, 0, events);
  } else if (b.x >= RIGHT - b.r) {
    b.x = RIGHT - b.r;
    impulse(b, null, 1, 0, events);
  }
  if (b.y >= FLOOR - b.r) {
    b.y = FLOOR - b.r;
    b.supported = true;
    impulse(b, null, 0, 1, events);
  }
}

function solve(pit, events, first) {
  const bodies = pit.bodies;
  for (let i = 0; i < bodies.length; ++i) {
    const a = bodies[i];
    for (let j = i + 1; j < bodies.length; ++j) {
      const b = bodies[j];
      const dx = a.x - b.x, dy = a.y - b.y;
      const radius = a.r + b.r, d2 = dx * dx + dy * dy;
      const touch = first ? firstTouch(a, b, radius) : null;
      if (d2 > radius * radius && !touch) continue;
      if (a.tier === b.tier) {
        combine(pit, events, i, j);
        i--; // The next surviving body now occupies this slot.
        break;
      }

      const d = Math.sqrt(d2);
      const nx = touch ? -touch.x / radius : d ? -dx / d : 1;
      const ny = touch ? -touch.y / radius : d ? -dy / d : 0;
      const push = touch ? radius + nx * dx + ny * dy : radius - d;
      const move = push * a.inverseMass / (a.inverseMass + b.inverseMass);
      a.x -= nx * move;
      a.y -= ny * move;
      b.x += nx * (push - move);
      b.y += ny * (push - move);
      if (ny > 0.1 && b.supported) a.supported = true;
      if (ny < -0.1 && a.supported) b.supported = true;
      impulse(a, b, nx, ny, events);
    }
  }
  for (const b of bodies) walls(b, events);
}

function tick(pit, events) {
  for (const b of pit.bodies) {
    b.prevX = b.x;
    b.prevY = b.y;
    if (b.quiet) --b.quiet;
    b.vx = clamp(b.vx * (b.supported ? 0.983 : 0.999), -1500, 1500);
    b.spin = clamp(b.spin * (b.supported ? 0.975 : 0.998), -20, 20);
    b.vy = clamp(b.vy + (b.kind === 'balloon' ? 1800 : 2200) * DT, -1500, 1500);
    b.x += b.vx * DT;
    b.y += b.vy * DT;
    b.angle += b.spin * DT;
    b.supported = false;
  }

  // Repeatedly project contact constraints through the pile. Separating
  // positions independently of the impulses keeps a close pack from exploding.
  for (let pass = 0; pass < 20; pass++) solve(pit, events, pass === 0);

  // When many neighbors support one another the final projection can cancel
  // almost all of a disk's motion. Limit its residual drift and spin by how
  // far it actually moved. Leave fresh impact impulses intact.
  for (const b of pit.bodies) {
    if (!b.supported || b.quiet) continue;
    const vx = (b.x - b.prevX) * HZ, vy = (b.y - b.prevY) * HZ;
    const travel2 = vx * vx + vy * vy;
    if (travel2 < b.vx * b.vx + b.vy * b.vy) {
      b.vx = vx;
      b.vy = vy;
    }
    const roll = Math.sqrt(travel2) / b.r;
    b.spin = clamp(b.spin, -roll, roll);
  }

  const over = pit.bodies.some(b => b.supported && b.y - b.r < LIMIT &&
    Math.abs(b.vy) < 65 && Math.abs(b.vx) < 65);
  pit.overflow = over ? pit.overflow + 1 : 0;
  pit.danger = pit.overflow / GRACE;
  pit.lost = pit.overflow >= GRACE;
}

export function stepPit(pit, dtSeconds) {
  const events = [];
  if (pit.lost || !Number.isFinite(dtSeconds) || dtSeconds <= 0) return events;
  const total = pit.subticks + Math.round(dtSeconds * HZ * SUBTICKS);
  if (!Number.isSafeInteger(total)) return events;
  const steps = Math.floor(total / SUBTICKS);
  pit.subticks = total % SUBTICKS;
  for (let i = 0; i < steps && !pit.lost; ++i) {
    tick(pit, events);
    if (!pit.bodies.length) break;
  }
  if (pit.lost) pit.subticks = 0;
  return events;
}
