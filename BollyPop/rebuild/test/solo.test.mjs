import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { createGameServer } from '../server.mjs';

test('A static preview cannot create a player, accept a win or open a database', async t => {
  const folder = await mkdtemp(join(tmpdir(), 'bolly-solo-'));
  const web = createGameServer({staticOnly:true,databasePath:join(folder,'test.sqlite')});
  t.after(async () => {
    web.close();
    await once(web,'close');
    await rm(folder,{recursive:true,force:true});
  });
  web.listen(0,'127.0.0.1');
  await once(web,'listening');
  const base = 'http://127.0.0.1:'+web.address().port;
  for (const path of ['/api/arena','/api/results']) {
    const r = await fetch(base+path,{method:'POST',headers:{'content-type':'application/json'},body:'{"op":"join"}'});
    assert.equal(r.status,404);
    assert.equal(r.headers.has('set-cookie'),false);
    await r.text();
  }
  for (const path of ['/arena.mjs','/submit.mjs']) {
    assert.equal((await fetch(base+path)).status,404);
  }
  assert.deepEqual(await readdir(folder),[]);
});

test('Solo app modules have no remote API calls or lobby entry points', async () => {
  const root = new URL('../public/',import.meta.url);
  for (const name of await readdir(root)) {
    if (!/\.(?:html|mjs|js|css)$/.test(name)) continue;
    const source = await readFile(new URL(name,root),'utf8');
    assert.doesNotMatch(source,/\/api\/|#friends|challenge a friend|arena-dialog|BOLLYPOP_LIVE_ORIGIN|bp-live-url|WebSocket|sendBeacon/i,name);
    // The service worker fetches static assets to keep a local offline cache.
    if (name !== 'sw.js') assert.doesNotMatch(source,/\bfetch\s*\(|XMLHttpRequest/,name);
  }
});
