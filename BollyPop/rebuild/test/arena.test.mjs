import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { openArena } from '../server/arena.mjs';

function players(t) {
  let now=200000;
  const dir=mkdtempSync(join(tmpdir(),'bp-'));
  const file=join(dir,'friends.sqlite');
  let server=openArena(file,()=>now);
  t.after(()=>{server.close();rmSync(dir,{recursive:true,force:true});});
  function create() {
    const result=server.handle('{"op":"join"}');
    const cookie=result.headers['set-cookie'];
    const me=JSON.parse(result.body).me;
    assert.match(me,/^[A-Z2-9]{8}$/);
    assert.match(cookie,/HttpOnly/);
    const send=(op='poll',args={},status=200)=>{
      const res=server.handle(JSON.stringify({op,...args}),{cookie});
      assert.equal(res.status,status,res.body);
      return JSON.parse(res.body);
    };
    return {me,send};
  }
  return {a:create(),b:create(),c:create(),wait(ms){now+=ms;},reopen(){server.close();server=openArena(file,()=>now);},
    guest:(op,headers)=>server.handle(JSON.stringify({op}),headers).status};
}

test('A public code is not a session. Friends are mutual, persistent and blockable.',t=>{
  const {a,b,guest,reopen}=players(t);
  assert.equal(guest('poll',{cookie:'bp_session='+a.me}),401);
  assert.equal(guest('join',{'sec-fetch-site':'cross-site'}),403);
  a.send('add',{code:a.me},400);
  a.send('add',{code:'XXX'},400);
  a.send('add',{code:b.me.toLowerCase()});
  a.send('add',{code:b.me});
  reopen();
  assert.deepEqual(a.send().friends.map(f=>f.code),[b.me]);
  assert.deepEqual(b.send().friends.map(f=>f.code),[a.me]);
  b.send('block',{code:a.me});
  a.send('add',{code:b.me},400);
  b.send('unblock',{code:a.me});
  a.send('add',{code:b.me});
  b.send('remove',{code:a.me});
  assert.equal(a.send().friends.length,0);
});

test('Pairing is exclusive and expired or cancelled search entries are ignored',t=>{
  const {a,b,c,wait}=players(t);
  a.send('random');wait(8001);
  assert.equal(b.send('random').waiting,true);
  assert.equal(a.send().waiting,false);
  b.send('cancel');
  assert.equal(c.send('random').waiting,true);
  const {room}=b.send('random');
  assert.equal(room.foe,c.me);
  assert.equal(c.send().room.id,room.id);
  assert.equal(b.send('random').room.id,room.id);
  assert.equal(a.send('random').waiting,true);
  wait(23501);
  assert.equal(b.send().room.outcome,'Draw');
  b.send('done',{room:room.id});c.send('done',{room:room.id});
  assert.equal(c.send().friends[0].code,b.me);
  assert.equal(b.send('random').waiting,true);
  assert.equal(c.send('random').waiting,true);
});

test('Challenge and timeout use the server clock, verified move list and points',t=>{
  const {a,b,c,wait,reopen}=players(t);
  const request={code:b.me,topic:'bollywood',level:1};
  a.send('invite',request,400);
  a.send('add',{code:b.me});
  a.send('invite',request);
  wait(60000);
  b.send('accept',{code:a.me},400);
  a.send('invite',request);
  c.send('accept',{code:a.me},400);
  const {room}=b.send('accept',{code:a.me});
  const move={room:room.id,moves:[[2,1]],score:999999};
  a.send('move',move,400);
  wait(3500);
  assert.equal(a.send('move',move).room.score,10);
  assert.equal(a.send('move',move).room.score,10);
  a.send('move',{...move,moves:[]},400);
  b.send('move',{...move,moves:['power']},400);
  assert.equal(b.send().room.rival,10);
  reopen();
  wait(20000);
  assert.equal(a.send().room.reason,null);
  wait(1);
  assert.equal(b.send('move',move).room.outcome,'Rival wins');
  assert.equal(a.send().room.outcome,'You win!');
  assert.equal(c.send().room,undefined);
});

test('A friend can decline a game without removing the friendship, and leave during the countdown',t=>{
  const {a,b}=players(t);
  const invitation={code:b.me,topic:'cricket',level:10};
  b.send('add',{code:a.me});
  a.send('invite',invitation);
  b.send('decline',{code:a.me});
  assert.equal(a.send().sent,undefined);
  a.send('invite',invitation);
  const {room}=b.send('accept',{code:a.me});
  assert.equal(room.topic,'cricket');
  assert.equal(room.level,10);
  b.send('leave',{room:room.id});
  assert.equal(a.send().room.outcome,'You win!');
  assert.equal(b.send('done',{room:room.id}).friends[0].code,a.me);
});

test('Both players opt in to a fresh rematch on the identical board', t => {
  const {a,b,wait,reopen}=players(t);
  a.send('random');
  const {room}=b.send('random');
  const args={room:room.id};
  wait(23501);
  assert.equal(b.send('rematch',args).room.rematch,'waiting');
  reopen();
  assert.equal(a.send().room.rematch,'invited');
  assert.equal(b.send('rematch',args).room.id,room.id);
  const next=a.send('rematch',args).room;
  assert.notEqual(next.id,room.id);
  assert.equal(b.send().room.id,next.id);
  assert.deepEqual([next.topic,next.level,next.moves,next.score],[room.topic,room.level,[],0]);
  assert.equal(b.send('leave',args).room.outcome,null);
});

test('Leaving a result or waiting too long closes the rematch', t => {
  const {a,b,wait}=players(t);
  a.send('random');
  const {room}=b.send('random');
  const args={room:room.id};
  wait(23501);
  a.send('rematch',args);
  wait(60000);
  assert.equal(b.send('rematch',args).room.rematch,'closed');
  a.send('done',args);
  b.send('done',args);
  a.send('invite',{code:b.me,topic:'cricket',level:500});
  const second={room:b.send('accept',{code:a.me}).room.id};
  a.send('leave',second);
  b.send('done',second);
  assert.equal(a.send('rematch',second).room.rematch,'closed');
  assert.equal(b.send().room,undefined);
});
