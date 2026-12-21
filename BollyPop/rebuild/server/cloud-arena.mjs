import { createHash, randomBytes, randomInt, randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { advanceDuel, check, Problem } from './duel.mjs';
import { jsonResponse } from './results.mjs';

const lifetime = 60_000;
const topics = ['bollywood','cricket','politics'];
const digest = value => createHash('sha256').update(value).digest('hex');
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from(randomBytes(8), x => alphabet[x % 32]).join('');
const valid = id => /^[A-HJ-NP-Z2-9]{8}$/.test(id);
const blocked = (a,b) => a.blocks.includes(b.code) || b.blocks.includes(a.code);
const active = (p,t) => p.room && p.expires > t;
const waiting = (p,t) => p.search >= t - 8000 && !active(p,t);
const without = (list,id) => list.filter(code => code !== id);

function connect(a,b) {
  for (const [p,f] of [[a,b],[b,a]]) {
    if (!p.friends.includes(f.code)) {
      check(p.friends.length < 100, 'Friend list full. Remove a friend before adding another.');
      p.friends.push(f.code);
    }
  }
}

// Each command reads only the players and room it needs. The store checks
// their revisions in one transaction. A stale queue entry can never pair a
// player twice, even when two Lambda instances select it simultaneously.
export function createCloudArena(store, now = Date.now) {
  async function attempt(cmd, token) {
    const time = now(), headers = {};
    const tx = store.begin();
    const code = token?.slice(0,8);
    let me = code && await tx.get(code);
    if (!me || me.auth !== digest(token)) {
      if (cmd.op !== 'join') return jsonResponse(401,{error:'Reopen Friends to reconnect. Allow cookies to keep your player code.'});
      const id = newCode();
      const secret = id + randomBytes(32).toString('hex');
      me = tx.create(id, {code:id,auth:digest(secret),friends:[],blocks:[],seen:time});
      headers['set-cookie'] = 'bp_session='+secret+'; Max-Age=31536000; HttpOnly; Secure; Path=/api/arena; SameSite=Strict';
    }

    const match = (a,b,topic,level) => {
      connect(a,b);
      const id = randomUUID();
      const expires = time + 86400000;
      for (const p of [a,b]) {
        delete p.search;
        delete p.sent;
        p.room = id;
        p.expires = expires;
        p.since = time;
      }
      const r = tx.create(id, {id,a:a.code,b:b.code,topic,level,start:time+3500,expires,
        movesA:'[]',movesB:'[]',pointsA:0,pointsB:0,reason:null});
      return advanceDuel(r,me.code,{},time);
    };

    async function duel(r) {
      const view = advanceDuel(r,me.code,cmd,time);
      if (!r.reason) return view;
      if (cmd.op === 'done' && cmd.room === r.id) {
        delete me.room;
        delete r.request;
        return null;
      }
      const foe = await tx.get(view.foe);
      const available = foe?.room === r.id && time <= view.end + lifetime;
      if (r.request?.until <= time) delete r.request;
      if (available && cmd.op === 'rematch' && cmd.room === r.id) {
        if (r.request?.by === view.foe) return match(me,foe,r.topic,r.level);
        r.request = {by:me.code,until:Math.min(time,view.end)+lifetime};
      }
      view.rematch = !available ? 'closed' : !r.request ? 'open' : r.request.by === me.code ? 'waiting' : 'invited';
      return view;
    }

    async function findRival() {
      check(me.friends.length < 100,'Friend list full. Remove a friend before playing a new rival.');
      for (const id of await store.candidates(time - 8000)) {
        if (id === me.code || me.friends.includes(id) || me.blocks.includes(id)) continue;
        const candidate = await tx.get(id);
        if (candidate && waiting(candidate,time) && !blocked(me,candidate) && candidate.friends.length < 100) {
          return match(me,candidate,topics[randomInt(3)],randomInt(2,21));
        }
      }
      if (!waiting(me,time) || time - me.search >= 2500) me.search = time;
      return null;
    }

    async function lobby() {
      const op = cmd.op;
      if (op === 'cancel') {
        delete me.search;
        delete me.sent;
      } else if (op === 'random') {
        delete me.sent;
        return findRival();
      } else if (['join','poll'].includes(op)) {
        if (waiting(me,time)) return findRival();
      } else if (['add','invite','accept','decline','block','unblock','remove'].includes(op)) {
        const other = typeof cmd.code === 'string' ? cmd.code.toUpperCase().replace(/[ -]/g,'') : '';
        check(other !== me.code, 'That is your own code.');
        const p = valid(other) && await tx.get(other);
        check(p,'Check your friend’s eight-character code.');
        if (op === 'unblock') {
          me.blocks = without(me.blocks,other);
          return null;
        }
        check(!blocked(me,p),'This player is unavailable.');
        if (op === 'add') connect(me,p);
        if (op === 'block' || op === 'remove') {
          if (op === 'block') {
            check(me.blocks.length < 1000,'Block list full.');
            me.blocks.push(other);
          }
          me.friends = without(me.friends,other);
          p.friends = without(p.friends,me.code);
          if (me.sent?.recipient === other) delete me.sent;
          if (p.sent?.recipient === me.code) delete p.sent;
        }
        if (op === 'invite') {
          check(me.friends.includes(other),'Add that code first.');
          check(!active(p,time),'Your friend is still in a match.');
          check(topics.includes(cmd.topic) && Number.isInteger(cmd.level) && cmd.level>0 && cmd.level<=1000,'Choose a level.');
          delete me.search;
          me.sent = {recipient:other,topic:cmd.topic,level:cmd.level,expires:time+lifetime,created:time};
        }
        if (op === 'decline' && p.sent?.recipient === me.code) delete p.sent;
        if (op === 'accept') {
          const offer = p.sent;
          check(offer?.recipient === me.code && offer.expires > time && offer.created >= (me.since ?? 0)
            && !active(p,time) && me.friends.includes(other),'This challenge has expired.');
          return match(p,me,offer.topic,offer.level);
        }
      } else check(['done','move','leave','rematch'].includes(op),'Unknown action.');
      return null;
    }

    const current = active(me,time) && await tx.get(me.room);
    const room = current ? await duel(current) : await lobby();
    if (!room) {
      if (time - me.seen >= 2500) me.seen = time;
      if (me.sent?.expires <= time) delete me.sent;
      if (!waiting(me,time)) delete me.search;
    }
    if (!await tx.commit()) return null;
    const data = {me:me.code,time,room};
    if (!room) {
      const roster = await store.roster(me.friends);
      data.friends = roster.sort((a,b)=>b.seen-a.seen || a.code.localeCompare(b.code))
        .map(p=>({code:p.code,online:p.seen>=time-7500}));
      data.invites = roster.filter(p=>p.sent?.recipient === me.code && p.sent.expires > time
        && p.sent.created >= (me.since ?? 0)).map(p=>({sender:p.code,topic:p.sent.topic,level:p.sent.level}));
      if (me.sent) data.sent = {recipient:me.sent.recipient,expires:me.sent.expires};
      data.waiting = waiting(me,time);
      data.blocked = me.blocks;
    }
    return jsonResponse(200,data,headers);
  }
  return async function handle(input,headers={}) {
    if (headers['sec-fetch-site'] === 'cross-site') return jsonResponse(403,{error:'Use the game on this site.'});
    let cmd;
    try { cmd = JSON.parse(input); } catch { /* invalid request */ }
    if (typeof cmd?.op !== 'string') return jsonResponse(400,{error:'Invalid request.'});
    const token = /(?:^|;\s*)bp_session=([A-HJ-NP-Z2-9]{8}[a-f0-9]{64})(?:;|$)/.exec(headers.cookie ?? '')?.[1];
    try {
      for (let retry=0;retry<5;retry++) {
        const result = await attempt(cmd,token);
        if (result) return result;
        await delay(randomInt(5,25) * (retry+1));
      }
      return jsonResponse(503,{error:'Match busy. Try again.'});
    } catch (error) {
      if (error instanceof Problem) return jsonResponse(400,{error:error.message});
      throw error;
    }
  };
}
