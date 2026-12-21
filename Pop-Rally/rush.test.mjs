import test from 'node:test';
import {multiplier} from './rewards.mjs';
import assert from 'node:assert/strict';
import {
  createRush, stepRush, RUSH_WIDTH, RUSH_HEIGHT, RUSH_MOUTH, RUSH_HALF_WIDTH, RUSH_LEVELS,
} from './rush.mjs';

function next(game, offset = 0) {
  const item = game.items[0];
  return stepRush(game, item.arrival - game.time, item.landing + offset);
}

function catchOnEdge(game, distance = 48) {
  return next(game, game.items[0].landing <= RUSH_WIDTH / 2 ? distance : -distance);
}

function miss(game) {
  return stepRush(game, game.items[0].arrival - game.time,
    game.items[0].landing <= RUSH_WIDTH / 2 ? RUSH_WIDTH : 0);
}

test('the opening shows three targets and allows time for a centered first catch', () => {
  const game = createRush();
  assert.equal(RUSH_HEIGHT, 800);
  assert.equal(game.x, RUSH_WIDTH / 2);
  assert.deepEqual(game.items.map(({ kind, tier }) => [kind, tier]), [
    ['ball', 0], ['balloon', 0], ['ball', 1],
  ]);
  assert.ok(game.items.every(({ x, y, r }) => x > 0 && x < RUSH_WIDTH && y > 0 && y < RUSH_MOUTH && r >= 23 && r <= 30));
  assert.equal(game.goal, 25);
  assert.equal(game.lives, 5);
  assert.deepEqual(stepRush(game, 0.9), []);
  const [first] = next(game);
  assert.deepEqual(first, {
    type: 'catch', x: 210, y: RUSH_MOUTH, points: 125, perfect: true,
    tier: 0, kind: 'ball', same: false,
  });
});

test('gravity bends the tennis flight while balloons drift and descend', () => {
  const game = createRush(1, 42);
  const ball = game.items[2];
  const balloon = game.items[1];
  const startBallY = ball.y;
  const startBallAngle = ball.angle;
  const startBalloonY = balloon.y;
  const startBalloonX = balloon.x;
  stepRush(game, 0.4);
  const midBallY = ball.y;
  const midBalloonY = balloon.y;
  assert.ok(midBallY < startBallY);
  assert.ok(midBalloonY > startBalloonY);
  assert.notEqual(ball.angle, startBallAngle);
  assert.ok(Math.abs(balloon.x - (startBalloonX + (balloon.landing - startBalloonX) * 0.4 / balloon.flight)) > 4);
  stepRush(game, 0.4);
  assert.ok(ball.y - 2 * midBallY + startBallY > 40);
  assert.ok(balloon.y > midBalloonY);
});

test('input follows the finger promptly and keeps the basket inside the court', () => {
  const game = createRush();
  assert.deepEqual(stepRush(game, -1, 0), []);
  assert.deepEqual(stepRush(game, NaN, 0), []);
  assert.equal(game.x, 210);
  stepRush(game, 1 / 60, 0);
  assert.ok(game.x < 210 && game.x > RUSH_HALF_WIDTH);
  stepRush(game, 0.2, 0);
  assert.equal(game.x, RUSH_HALF_WIDTH);
  stepRush(game, 0.25, 500);
  assert.equal(game.x, RUSH_WIDTH - RUSH_HALF_WIDTH);
});

test('four consecutive perfect catches activate a magnet and the opening pink pair pays a bonus', () => {
  const game = createRush(3);
  const [first] = next(game);
  const [second] = next(game);
  const [third] = next(game);
  const [fourth, magnet] = next(game);
  assert.equal(first.points, 125);
  assert.equal(second.same, true);
  assert.equal(second.points, 195);
  assert.equal(third.same, false);
  assert.equal(third.points, 190);
  assert.equal(fourth.points, 235);
  assert.equal(game.score, first.points + second.points + third.points + fourth.points);
  assert.equal(game.streak, 4);
  assert.equal(magnet.type, 'magnet');
  assert.equal(game.magnet, 3.2);

  const [assisted] = catchOnEdge(game, 88);
  assert.equal(assisted.type, 'catch');
  assert.equal(assisted.perfect, false);
  assert.ok(Math.abs(assisted.x - game.x) < RUSH_HALF_WIDTH);
  assert.equal(game.streak, 0);
  assert.equal(game.chain, 5);
  assert.ok(game.magnet < 3.2);
  while (game.magnet > 0) catchOnEdge(game);
  assert.equal(game.lives, 5);
  assert.equal(catchOnEdge(game, 88)[0].type, 'miss');
});

test('the perfect threshold is inclusive and regular strings build their own score bonus', () => {
  const game = createRush(2);
  assert.equal(next(game, 22)[0].perfect, true);
  assert.equal(catchOnEdge(game, 23)[0].perfect, false);
  assert.equal(game.streak, 0);
  for (let index = 2; index < 9; index++) {
    const [regular] = catchOnEdge(game);
    assert.equal(regular.type, 'catch');
    assert.equal(regular.perfect, false);
    assert.equal(regular.points / multiplier(game.rally) - 100 - 25 * regular.tier - (regular.same ? 50 : 0), 5 * index);
  }
  assert.equal(game.chain, 9);
  assert.equal(game.magnet, 0);
});

test('a fifth miss ends the round and the same level and seed reset it', () => {
  const game = createRush(1, 17);
  next(game);
  assert.equal(miss(game)[0].type, 'miss');
  assert.equal(game.streak, 0);
  assert.equal(game.chain, 0);
  assert.equal(game.lastTier, -1);
  assert.equal(miss(game)[0].type, 'miss');
  assert.equal(miss(game)[0].type, 'miss');
  assert.equal(miss(game)[0].type, 'miss');
  assert.equal(game.lives,1);
  assert.equal(game.status,'playing');
  assert.deepEqual(miss(game).map(({ type }) => type), ['miss', 'lost']);
  const terminal = structuredClone(game);
  assert.equal(game.lives, 0);
  assert.equal(game.status, 'lost');
  assert.deepEqual(stepRush(game, 10, 365), []);
  assert.deepEqual(game, terminal);
  const restart = createRush(game.level, game.seed);
  assert.deepEqual(restart, createRush(1, 17));
  assert.equal(restart.time, 0);
  assert.equal(restart.score, 0);
  assert.equal(restart.lives, 5);
  assert.equal(restart.status, 'playing');
});

test('four misses still leave enough targets to finish the level', () => {
  const game = createRush(1, 23);
  for(let i=0;i<4;i++)miss(game);
  let events;
  while (game.status === 'playing') events = next(game);
  assert.equal(events.at(-1).type, 'won');
  assert.equal(game.caught, game.goal);
  assert.equal(game.lives, 1);
  assert.equal(game.items.length + game.pending.length, 0);
});

test('crossings in a long frame resolve deterministically in the same order', () => {
  const coarse = createRush(6, 42);
  const fine = createRush(6, 42);
  const events = [];
  for (let frame = 0; frame < 600; frame++) events.push(...stepRush(fine, 1 / 60, 195));
  assert.deepEqual(stepRush(coarse, 10, 195), events);
  assert.equal(coarse.score, fine.score);
  assert.equal(coarse.status, fine.status);
  assert.ok(Math.abs(coarse.time-fine.time)<1e-8);
  assert.notDeepEqual(createRush(6, 42), createRush(6, 43));
});


test('lightning protects all regular targets and awards 30 rapid bonuses for exactly four active seconds',()=>{
  const g=createRush(1,1);
  for(let i=0;i<7;i++)next(g);
  const start=g.time, total=g.caught;
  assert.equal(g.auto,4);
  const e=stepRush(g,3.999,55);
  assert.equal(g.bonus,30);
  assert.ok(g.caught>total+3);
  assert.ok(g.auto>0);
  assert.equal(e.filter(x=>x.type==='bonus').length,30);
  assert.ok(e.filter(x=>x.type==='catch').every(x=>x.automatic));
  assert.equal(g.lives,5);
  stepRush(g,start+4-g.time,55);
  assert.equal(g.auto,0);
  assert.equal(miss(g)[0].type,'miss');
  assert.equal(g.lives,4);
});

test('bomb and decoy hits cost one life each and dodging is free',()=>{
  const g=createRush(4,2);
  for(let i=0;i<5;i++)next(g);
  assert.equal(g.items[0].kind,'bomb');
  const safe=structuredClone(g);
  const caught=g.caught;
  assert.equal(next(g)[0].type,'hit');
  assert.equal(g.lives,4);
  assert.equal(g.caught,caught);
  assert.equal(miss(safe)[0].type,'dodge');
  assert.equal(safe.lives,5);
  const d=createRush(21,2);
  while(d.items[0].kind!=='decoy'){
    if(d.items[0].power==='auto')miss(d);else next(d);
  }
  const before=d.lives;
  assert.equal(next(d)[0].type,'hit');
  assert.equal(d.lives,before-1);
});

test('blue shield bursts on a bomb, protects exactly once and expires at four active seconds',()=>{
  const g=createRush(11,2);
  for(let i=0;i<5;i++)next(g);
  const safe=structuredClone(g),start=g.time;
  assert.equal(g.shield,true);
  assert.equal(g.shieldUntil,start+4);
  assert.equal(g.items[0].kind,'bomb');
  assert.equal(next(g)[0].type,'block');
  assert.equal(g.shield,false);
  assert.equal(g.lives,5);
  const bomb={...safe.items[0],arrival:g.time+.15,landing:g.x};
  g.items.unshift(bomb);
  assert.equal(next(g)[0].type,'hit');
  assert.equal(g.lives,4);
  assert.equal(miss(safe)[0].type,'dodge');
  assert.equal(safe.shield,true);
  safe.items=[];safe.pending=[];
  stepRush(safe,start+3.999-safe.time);
  assert.equal(safe.shield,true);
  stepRush(safe,start+4-safe.time);
  assert.equal(safe.shield,false);
});

test('a caught bomb cancels lightning immediately, a dodge does not',()=>{
  const g=createRush(1,3);
  while(!g.auto)next(g);
  const sample=createRush(4,1);
  const hazard=[...sample.items,...sample.pending].find(i=>i.kind==='bomb');
  g.items=[{...hazard,arrival:g.time+.18,landing:g.x}];g.pending=[];
  const avoid=structuredClone(g);
  assert.equal(next(g)[0].type,'block');
  assert.equal(g.lives,5);
  assert.equal(g.shield,false);
  assert.equal(g.auto,0);
  assert.deepEqual(stepRush(g,4),[]);
  assert.equal(miss(avoid)[0].type,'dodge');
  assert.ok(avoid.auto>0&&avoid.shield);
});

test('eight seconds of double points apply only to catches after the coin',()=>{
  const g=createRush(41,1);
  while(!g.double){
    if(g.items[0].danger)miss(g);else next(g);
  }
  assert.equal(g.double,8);
  const plain=structuredClone(g);
  plain.double=plain.doubleUntil=0;
  const base=g.score;
  for(const s of [plain,g])while(s.status==='playing' && s.time<g.doubleUntil){
    if(s.items[0].arrival>=g.doubleUntil)break;
    if(s.items[0].danger)miss(s);else next(s);
  }
  assert.ok(plain.score>base);
  assert.equal(g.score-base,2*(plain.score-base));
});

test('all 100 levels can be cleared by a delayed touch player over four seeds',()=>{
  assert.equal(RUSH_LEVELS,100);
  const tiers=new Set();
  for(let level=1;level<=RUSH_LEVELS;level++){
    for(const seed of [0,1,23,1009]){
      const game=createRush(level,seed);
      let steerAt=.18,target=210;
      for(let frame=0;frame<3600&&game.status==='playing';frame++){
        if(game.time>=steerAt)target=game.items.find(x=>!x.danger)?.landing??game.x;
        for(const e of stepRush(game,1/60,target)){
          if(e.type==='catch'){
            tiers.add(e.tier);
            steerAt=game.time+.17;
            assert.ok(e.perfect||e.automatic,'level '+level+', catch '+game.caught);
          }
        }
      }
      assert.equal(game.status,'won','level '+level+', seed '+seed);
      assert.equal(game.caught,game.goal);
      assert.equal(game.lives,5);
      assert.equal(game.bonus,30);
      if(level>=4)assert.ok(game.dodged>0);
    }
  }
  assert.deepEqual([...tiers].sort(),[0,1,2,3,4,5,6]);
});

test('every Rush level is also beatable if lightning is missed',()=>{
  for(let level=1;level<=100;level++){
    const g=createRush(level,123);
    for(let i=0;i<110&&g.status==='playing';i++){
      if(g.items[0].danger||g.items[0].power==='auto')miss(g);else next(g);
    }
    assert.equal(g.status,'won','level '+level);
    assert.equal(g.lives,4);
    assert.equal(g.bonus,0);
  }
});
