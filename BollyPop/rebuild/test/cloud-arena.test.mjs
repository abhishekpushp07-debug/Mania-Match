import assert from 'node:assert/strict';
import test from 'node:test';
import { createCloudArena } from '../server/cloud-arena.mjs';
import { createLambdaHandler } from '../server/lambda.mjs';

// Atomic in-memory adapter for reproducible simultaneous Lambda requests.
// Commands use separate snapshots. An intervening commit forces a retry.
function fixture() {
  let records = new Map(), time = 100000, conflicts = 0;
  const store = {
    begin() {
      const initial = records, copy = structuredClone(initial);
      return {
        get: async id => copy.get(id),
        create(id,player) { copy.set(id,player); return player; },
        commit() {
          if (initial !== records) { conflicts++; return false; }
          records = copy;
          return true;
        },
      };
    },
    roster: ids => ids.map(id=>records.get(id)),
    candidates: () => [...records.values()].filter(p=>p.search).map(p=>p.code),
  };
  const handler = createLambdaHandler({},createCloudArena(store,()=>time));
  const post = (op,fields={},cookie,options={}) => handler({
    requestContext:{http:{method:'POST'}},rawPath:'/api/arena',
    body:JSON.stringify({op,...fields}),headers:{'content-type':'application/json'},
    cookies:cookie ? ['other=1',cookie] : [],...options,
  });
  async function player() {
    const res = await post('join');
    assert.equal(res.statusCode,200);
    const [cookie] = res.cookies;
    assert.match(cookie,/HttpOnly; Secure;/);
    assert.equal(res.headers['set-cookie'],undefined);
    const code = JSON.parse(res.body).me;
    const play = async (op='poll',fields={},status=200) => {
      const result = await post(op,fields,cookie.split(';')[0]);
      assert.equal(result.statusCode,status,result.body);
      return JSON.parse(result.body);
    };
    return {code,play};
  }
  return {post,player,advance:ms=>{time+=ms;},conflicts:()=>conflicts};
}

test('AWS lobby accepts an HTTP API v2 cookie and rejects a code as a session',async()=>{
  const {player,post} = fixture();
  const a = await player();
  assert.equal((await a.play()).me,a.code);
  assert.equal((await post('poll',{},'bp_session='+a.code)).statusCode,401);
  assert.equal((await post('join',{},null,{headers:{'content-type':'text/plain'}})).statusCode,415);
  assert.equal((await post('join',{},null,{headers:{'content-type':'application/json','sec-fetch-site':'cross-site'}})).statusCode,403);
  assert.equal((await post('join',{padding:'x'.repeat(17000)})).statusCode,413);
  const encoded = await post('join',{},null,{body:Buffer.from('{"op":"join"}').toString('base64'),isBase64Encoded:true});
  assert.equal(encoded.statusCode,200);
});

test('AWS competing requests cannot pair one waiting player twice',async()=>{
  const {player,conflicts} = fixture();
  const a=await player(), b=await player(), c=await player();
  await a.play('random');
  const pair = await Promise.all([b.play('random'),c.play('random')]);
  assert.ok(conflicts()>0);
  assert.equal(pair.filter(p=>p.waiting).length,1);
  assert.equal(pair.filter(p=>p.room?.foe === a.code).length,1);
  assert.equal((await a.play()).room.id,pair.find(p=>p.room).room.id);
});

test('AWS expiry, blocked users, cancellation and stale searches cannot create a room',async()=>{
  const {player,advance} = fixture();
  const a=await player(), b=await player();
  const offer = {code:b.code,topic:'cricket',level:30};
  await a.play('add',{code:b.code.toLowerCase()});
  await a.play('invite',offer);
  advance(60000);
  await b.play('accept',{code:a.code},400);
  await a.play('invite',offer);
  await a.play('cancel');
  assert.deepEqual((await b.play()).invites,[]);
  await b.play('block',{code:a.code});
  await a.play('add',{code:b.code},400);
  await a.play('random');
  assert.equal((await b.play('random')).waiting,true);
  await b.play('cancel');
  await b.play('unblock',{code:a.code});
  advance(8001);
  assert.equal((await b.play('random')).waiting,true);
  assert.equal((await a.play()).waiting,false);
});

test('AWS replay ignores claimed scores, enforces time and isolates rematches',async()=>{
  const {player,advance} = fixture();
  const a=await player(), b=await player();
  await a.play('add',{code:b.code});
  await a.play('invite',{code:b.code,topic:'bollywood',level:1});
  assert.equal((await b.play()).invites[0].sender,a.code);
  const room = (await b.play('accept',{code:a.code})).room.id;
  const input = {room,moves:[[2,1]],score:20000};
  await a.play('move',input,400);
  advance(3500);
  assert.equal((await a.play('move',input)).room.score,10);
  assert.equal((await b.play()).room.rival,10);
  await a.play('move',{room,moves:[]},400);
  advance(20001);
  assert.equal((await b.play()).room.outcome,'Rival wins');
  assert.equal((await a.play('rematch',{room})).room.rematch,'waiting');
  const next = (await b.play('rematch',{room})).room;
  assert.notEqual(next.id,room);
  assert.equal(next.rival,0);
  assert.equal((await a.play('leave',{room})).room.outcome,null);
  await a.play('leave',{room:next.id});
  assert.equal((await b.play()).room.outcome,'You win!');
  await b.play('done',{room:next.id});
  assert.equal((await a.play('rematch',{room:next.id})).room.rematch,'closed');
});
