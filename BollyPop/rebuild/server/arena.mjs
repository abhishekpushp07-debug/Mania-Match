import { createHash, randomBytes, randomInt, randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { jsonResponse } from './results.mjs';
import { advanceDuel, Problem, check } from './duel.mjs';

const digest = token => createHash('sha256').update(token).digest('hex');
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const makeCode = () => Array.from(randomBytes(8), x => alphabet[x % 32]).join('');
const ttl = 60_000;
// SQLite serialises pairing, invitation acceptance and simultaneous finishes.
// One server owns the clock. Clients only submit ordered input transcripts.
export function openArena(filename, now = Date.now) {
  const db = new DatabaseSync(filename, { timeout: 3000 });
  db.exec(`
    PRAGMA journal_mode=WAL;
    CREATE TABLE IF NOT EXISTS players(code TEXT PRIMARY KEY, auth TEXT UNIQUE, room TEXT, seen INTEGER);
    CREATE TABLE IF NOT EXISTS friends(me TEXT, other TEXT, PRIMARY KEY(me,other));
    CREATE TABLE IF NOT EXISTS blocks(me TEXT, other TEXT, PRIMARY KEY(me,other));
    CREATE TABLE IF NOT EXISTS waiting(code TEXT PRIMARY KEY, joined INTEGER, ping INTEGER);
    CREATE INDEX IF NOT EXISTS queue ON waiting(joined);
    CREATE INDEX IF NOT EXISTS stale ON waiting(ping);
    CREATE TABLE IF NOT EXISTS invites(sender TEXT PRIMARY KEY, recipient TEXT, topic TEXT, level INTEGER, expires INTEGER);
    CREATE INDEX IF NOT EXISTS inbox ON invites(recipient);
    CREATE INDEX IF NOT EXISTS expiry ON invites(expires);
    CREATE TABLE IF NOT EXISTS rooms(id TEXT PRIMARY KEY, a TEXT, b TEXT, topic TEXT, level INTEGER, start INTEGER,
      movesA TEXT DEFAULT '[]', movesB TEXT DEFAULT '[]', pointsA INTEGER DEFAULT 0, pointsB INTEGER DEFAULT 0,
      winner TEXT, reason TEXT);
    CREATE TABLE IF NOT EXISTS rematches(room TEXT PRIMARY KEY, requester TEXT, expires INTEGER);
    CREATE INDEX IF NOT EXISTS oldrooms ON rooms(start);
  `);
  const statements = new Map();
  function sql(text) {
    if (!statements.has(text)) statements.set(text,db.prepare(text));
    return statements.get(text);
  }
  const player = code => sql('SELECT code,room,seen FROM players WHERE code=?').get(code);
  function connect(a,b) {
    sql('INSERT OR IGNORE INTO friends VALUES(?,?),(?,?)').run(a,b,b,a);
  }
  function match(a,b,topic,level,time) {
    const id = randomUUID();
    sql('DELETE FROM waiting WHERE code IN (?,?)').run(a,b);
    sql('DELETE FROM invites WHERE sender IN (?,?) OR recipient IN (?,?)').run(a,b,a,b);
    sql('INSERT INTO rooms(id,a,b,topic,level,start) VALUES (?,?,?,?,?,?)').run(id,a,b,topic,level,time+3500);
    sql('UPDATE players SET room=? WHERE code IN (?,?)').run(id,a,b);
    connect(a,b);
  }
  function roomFor(code) {
    return sql('SELECT r.* FROM rooms r JOIN players p ON p.room=r.id WHERE p.code=?').get(code);
  }
  function duel(room,me,cmd,time) {
    const before = [room.movesA,room.movesB,room.reason];
    const view = advanceDuel(room,me,cmd,time);
    const {foe,end} = view;
    if (room.movesA !== before[0] || room.movesB !== before[1] || room.reason !== before[2]) {
      sql('UPDATE rooms SET movesA=?,movesB=?,pointsA=?,pointsB=?,winner=?,reason=? WHERE id=?')
        .run(room.movesA,room.movesB,room.pointsA,room.pointsB,room.winner,room.reason,room.id);
    }
    if (room.reason && cmd.room === room.id && cmd.op === 'done') {
      sql('DELETE FROM rematches WHERE room=?').run(room.id);
      sql('UPDATE players SET room=NULL WHERE code=?').run(me);
      return null;
    }
    let rematch;
    if (room.reason) {
      // Both players must still be looking at this result. A late request
      // must never pull someone out of a different game or the lobby.
      const otherHere = player(foe)?.room === room.id;
      const request = sql('SELECT * FROM rematches WHERE room=? AND expires>?').get(room.id,time);
      const available = otherHere && time <= end + ttl;
      if (available && cmd.room === room.id && cmd.op === 'rematch') {
        if (request?.requester === foe) {
          sql('DELETE FROM rematches WHERE room=?').run(room.id);
          match(me,foe,room.topic,room.level,time);
          return duel(roomFor(me),me,{op:'poll'},time);
        }
        sql('INSERT OR REPLACE INTO rematches VALUES(?,?,?)').run(room.id,me,Math.min(end+ttl,time+ttl));
        rematch = 'waiting';
      } else {
        rematch = !available ? 'closed' : !request ? 'open' : request.requester === me ? 'waiting' : 'invited';
      }
    }
    return {...view,rematch};
  }
  function lobby(me,cmd,time) {
    const other = typeof cmd.code === 'string' ? cmd.code.toUpperCase().replace(/[ -]/g,'') : '';
    const op = cmd.op;
    if (['add','invite','accept','decline','block','unblock','remove'].includes(op)) {
      check(other !== me, 'That is your own code.');
      check(player(other),'Check your friend’s eight-character code.');
      if (op !== 'unblock') check(!sql('SELECT 1 FROM blocks WHERE (me=? AND other=?) OR (me=? AND other=?)').get(me,other,other,me),'This player is unavailable.');
    }
    switch(op) {
    case 'add':
      connect(me,other); break;
    case 'remove':
    case 'block':
      if (op === 'block') sql('INSERT OR IGNORE INTO blocks VALUES(?,?)').run(me,other);
      sql('DELETE FROM friends WHERE (me=? AND other=?) OR (me=? AND other=?)').run(me,other,other,me);
      sql('DELETE FROM invites WHERE (sender=? AND recipient=?) OR (sender=? AND recipient=?)').run(me,other,other,me);
      break;
    case 'unblock':
      sql('DELETE FROM blocks WHERE me=? AND other=?').run(me,other); break;
    case 'invite': {
      check(sql('SELECT 1 FROM friends WHERE me=? AND other=?').get(me,other),'Add that code first.');
      check(!player(other).room,'Your friend is still in a match.');
      check(['bollywood','cricket','politics'].includes(cmd.topic) && Number.isInteger(cmd.level) && cmd.level>0 && cmd.level<=1000,'Choose a level.');
      sql('DELETE FROM waiting WHERE code=?').run(me);
      sql('INSERT OR REPLACE INTO invites VALUES(?,?,?,?,?)').run(me,other,cmd.topic,cmd.level,time+ttl);
      break;
    }
    case 'decline':
      sql('DELETE FROM invites WHERE sender=? AND recipient=?').run(other,me); break;
    case 'accept': {
      const invite = sql('SELECT * FROM invites WHERE sender=? AND recipient=?').get(other,me);
      check(invite && !player(other).room,'This challenge has expired.');
      match(other,me,invite.topic,invite.level,time);
      break;
    }
    case 'random': {
      sql('DELETE FROM invites WHERE sender=?').run(me);
      const foe = sql(`SELECT code FROM waiting w WHERE code<>?
        AND NOT EXISTS (SELECT 1 FROM blocks WHERE (me=? AND other=w.code) OR (other=? AND me=w.code))
        AND NOT EXISTS (SELECT 1 FROM friends WHERE me=? AND other=w.code)
        ORDER BY joined LIMIT 1`).get(me,me,me,me);
      if (foe) match(me,foe.code,['bollywood','cricket','politics'][randomInt(3)],randomInt(2,21),time);
      else sql('INSERT OR IGNORE INTO waiting VALUES(?,?,?)').run(me,time,time);
      break;
    }
    case 'cancel':
      sql('DELETE FROM waiting WHERE code=?').run(me);
      sql('DELETE FROM invites WHERE sender=?').run(me); break;
    case 'poll': case 'join': case 'done': case 'move': case 'leave': break;
    default: throw new Problem('Unknown action.');
    }
  }
  let cleaned = -Infinity;
  function handle(input, headers = {}, secure = false) {
    if (headers['sec-fetch-site'] === 'cross-site') return jsonResponse(403,{error:'Use the game on this site.'});
    let cmd;
    try { cmd = JSON.parse(input); } catch { /* handled below */ }
    if (!cmd || typeof cmd.op !== 'string') return jsonResponse(400,{error:'Invalid request.'});
    const token = /(?:^|;\s*)bp_session=([a-f0-9]{64})(?:;|$)/.exec(headers.cookie ?? '')?.[1];
    const res = {};
    db.exec('BEGIN IMMEDIATE');
    try {
      const time = now();
      if (time - cleaned >= 60_000) {
        const cutoff = time-86400000;
        sql('UPDATE players SET room=NULL WHERE room IN (SELECT id FROM rooms WHERE start<?)').run(cutoff);
        sql('DELETE FROM rematches WHERE expires<=?').run(time);
        sql('DELETE FROM rooms WHERE start<?').run(cutoff);
        cleaned = time;
      }
      let me = token && sql('SELECT code FROM players WHERE auth=?').get(digest(token))?.code;
      if (!me) {
        if (cmd.op !== 'join') {
          db.exec('ROLLBACK');
          return jsonResponse(401,{error:'Reopen Friends to reconnect. Allow cookies to keep your player code.'});
        }
        const secret = randomBytes(32).toString('hex');
        do { me = makeCode(); } while (player(me));
        sql('INSERT INTO players(code,auth,seen) VALUES(?,?,?)').run(me,digest(secret),time);
        res['set-cookie'] = 'bp_session='+secret+'; Max-Age=31536000; HttpOnly; Path=/api/arena; SameSite=Strict'+(secure?'; Secure':'');
      }
      const open = roomFor(me);
      let room = open && duel(open,me,cmd,time);
      if (!room) {
        sql('UPDATE players SET seen=? WHERE code=?').run(time,me);
        sql('DELETE FROM waiting WHERE ping<?').run(time-8000);
        sql('DELETE FROM invites WHERE expires<=?').run(time);
        sql('UPDATE waiting SET ping=? WHERE code=?').run(time,me);
        if (!open) lobby(me,cmd,time);
        const created = roomFor(me);
        if (created) room = duel(created,me,cmd,time);
      }
      const data = {me,time,room};
      if (!room) {
        data.waiting = !!sql('SELECT 1 FROM waiting WHERE code=?').get(me);
        data.invites = sql('SELECT sender,topic,level FROM invites WHERE recipient=? ORDER BY expires DESC').all(me);
        data.sent = sql('SELECT recipient,expires FROM invites WHERE sender=?').get(me);
        data.friends = sql('SELECT other AS code,seen FROM friends JOIN players ON other=code WHERE me=? ORDER BY seen DESC,other').all(me)
          .map(friend=>({code:friend.code,online:friend.seen>=time-7500}));
        data.blocked = sql('SELECT other FROM blocks WHERE me=?').all(me).map(r=>r.other);
      }
      db.exec('COMMIT');
      return jsonResponse(200,data,res);
    } catch (error) {
      db.exec('ROLLBACK');
      if (error instanceof Problem) return jsonResponse(400,{error:error.message});
      throw error;
    }
  }
  return {handle,close:()=>db.close()};
}
