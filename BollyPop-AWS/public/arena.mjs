import { LIMIT_MS } from './round-clock.mjs';

const liveOrigin = typeof globalThis.BOLLYPOP_LIVE_ORIGIN === 'string' ? globalThis.BOLLYPOP_LIVE_ORIGIN : '';
const online = location.protocol !== 'file:';
// Screen names are derived from the public code. No player-supplied text
// or private profile needs to be sent to a stranger.
function nameOf(id) {
  const hash = [...id].reduce((a,b)=>(a * 31 + b.charCodeAt(0))>>>0,0);
  const first = ['Disco','Gold','Royal','Lucky','Neon','Indie','Magic','Star','Silver','Velvet','Ruby','Desi','Retro','Super','Turbo','Sunny'];
  const last = ['Tiger','Rocket','Ace','Hero','Dancer','Spark','Comet','Legend','Falcon','Rider','Panda','Pearl','Beat','Player','Fox','Flash'];
  return first[hash % 16]+' '+last[(hash >>> 4) % 16];
}
const word = s => s[0].toUpperCase()+s.slice(1);
const code = c => c.slice(0,4)+' '+c.slice(4);
const button = (op,text,id='',style='') =>
  `<button type="button" data-op="${op}" data-code="${id}" ${op==='manage'?'aria-label="Manage friend"':''} class="${style}">${text}</button>`;

export function mountArena(host, game) {
  const shell = host.querySelector('.match-shell');
  const card = document.createElement('dialog');
  card.className='arena-dialog';
  card.setAttribute('aria-label','Challenge a friend');
  document.body.append(card);
  const entry = document.createElement('button');
  entry.className = 'versus';
  entry.type = 'button';
  entry.innerHTML = '<b>VS</b> Challenge a friend <span>›</span>';
  // Offline players should never have to supply their own game server.
  if (online || liveOrigin) shell.append(entry);
  const duel = document.createElement('div');
  duel.className = 'duel-strip';
  duel.innerHTML = '<div><small></small><strong></strong></div><b></b>'+button('leave','Leave');
  shell.append(duel);
  const meter = document.createElement('div');
  meter.className = 'race-meter';
  meter.innerHTML = '<div><b>You</b><span></span><b>Rival</b></div><i></i>';
  shell.append(meter);
  let visiblePoints = 0;
  function comparePoints(score, rival) {
    const diff = score - rival;
    meter.querySelector('span').textContent = diff === 0 ? 'Points tied' :
      Math.abs(diff) + (diff > 0 ? ' points ahead' : ' points behind');
    meter.style.setProperty('--share', (score + 10) / (score + rival + 20) * 100 + '%');
  }
  const counter = document.createElement('div');
  counter.className='race-countdown';
  counter.hidden=true;
  host.querySelector('.match-board').append(counter);
  let active = false, data, timeout, sync, offset = 0, room, inFlight = false;
  let pending = null, localMoves = [], forced = false;
  let retry = null;
  let generation = 0;
  const get = q=>card.querySelector(q);
  const closeButton=button('close','×','','exit');
  const notify = text=>{ if (get('.arena-notice')) get('.arena-notice').textContent=text; };
  const open = ()=>{
    if (!card.open) card.showModal();
    game.pause();
  };
  function leaveLobby() {
    generation++;
    active=false;
    clearTimeout(timeout);
    clearInterval(sync);
    const playing=room && !room.outcome;
    room=null;
    counter.hidden=true;
    if (playing) game.restore();
    data=null;
    retry=null;
    pending=null;
    card.close();
    game.resume();
  }
  function lobby() {
    if (!get('#friend-code')) {
      card.innerHTML=closeButton+'<h2>Challenge a friend</h2><div class="player-code"><div><small>Your code</small><strong id="my-code"></strong></div>'+
        button('share','Share')+button('copy','Copy')+'</div>'+
        '<form class="add-friend"><input id="friend-code" aria-label="Friend code" placeholder="Enter friend code" required maxlength="12" autocapitalize="characters" autocomplete="off"><button>Add</button></form>'+
        '<p class="arena-notice" role="status"></p><div class="live-actions"></div>'+
        '<p class="arena-note">Adding a code or playing a stranger makes you friends instantly. Codes stay with this browser.</p>'+
        '<h3>Friends</h3><div class="roster"></div><div class="blocked"></div>';
      get('.player-code small').textContent=nameOf(data.me)+' · Code';
      const shared = /^#friends\/([A-Z2-9]{8})$/.exec(location.hash);
      if (shared && shared[1] !== data.me) get('input').value=shared[1];
      get('form').onsubmit=e=>{
        e.preventDefault();
        run({op:'add',code:get('input').value.trim()});
      };
    }
    get('#my-code').textContent=code(data.me);
    const {topic,level}=game.level();
    const set=(selector,html)=>{
      const panel=get(selector);
      if(panel.dataset.value!==html){panel.innerHTML=html;panel.dataset.value=html;}
    };
    const invites=data.invites.map(i=>`<div class="invite"><strong>${code(i.sender)} · ${word(i.topic)} ${i.level}</strong><div>${button('accept','Play',i.sender,'pink')}${button('decline','Decline',i.sender)}</div></div>`).join('');
    const action=data.waiting ? '<p class="looking">Searching for a new player…</p>'+button('cancel','Cancel') :
      data.sent ? '<p>Waiting for '+code(data.sent.recipient)+' · '+Math.ceil((data.sent.expires-data.time)/1000)+'s</p>'+button('cancel','Cancel invite') :
      button('random','Play a random stranger','','pink whole')+
      '<p><b>'+word(topic)+' · Level '+level+'</b> with friends. Open this panel together. First clear wins, then score at 20s.</p>';
    set('.live-actions',invites+action);
    set('.roster',data.friends.map(f=>`<div class="friend"><strong><i class="${f.online?'here':''}"></i>${nameOf(f.code)}<small>${code(f.code)}</small></strong>${!data.waiting&&!data.sent?button('invite','Challenge',f.code,'pink'):''}${button('manage','•••',f.code,'manage')}</div>`).join('') || '<p class="empty-roster">Enter a code or play a stranger to start your list.</p>');
    set('.blocked',data.blocked.length ? '<h3>Blocked</h3>'+data.blocked.map(id=>'<div class="friend">'+code(id)+button('unblock','Unblock',id)+'</div>').join('') : '');
    open();
  }
  function outcome() {
    if (!get('[data-op=rematch]')) {
      card.innerHTML='<small class="arena-kicker">20 second duel</small><h2>'+room.outcome+'</h2><p>'+room.reason+' · '+word(room.topic)+' '+room.level+'</p><div class="scores"><div>You<strong>'+room.score+'</strong></div><b>VS</b><div>'+nameOf(room.foe)+'<strong>'+room.rival+'</strong></div></div><p class="rematch-note"></p><p class="arena-notice" role="status"></p>'+button('rematch','Rematch','','pink whole')+'<div class="result-exits">'+button('done','Back to friends')+button('home','Back to solo')+'</div>';
    }
    const status = room.rematch ?? 'closed';
    const challenge = get('[data-op=rematch]');
    challenge.hidden = status === 'closed';
    challenge.disabled = status === 'waiting';
    challenge.textContent = status === 'waiting' ? 'Waiting for rival…' : status === 'invited' ? 'Accept rematch' : 'Rematch';
    get('.rematch-note').textContent = {
      open:'You’re friends now. Ready for another round?',
      closed:'Rematch closed. You can challenge them from Friends.',
      waiting:'Your rival has the rematch request.',
      invited:nameOf(room.foe)+' wants a rematch!',
    }[status];
    open();
  }
  const remaining=()=>room.end-(performance.now()+offset);
  function tick() {
    if(!room || room.outcome) return;
    const ms=remaining();
    counter.hidden=ms>0 && ms<=LIMIT_MS;
    if(!counter.hidden) counter.textContent=ms>LIMIT_MS ? Math.ceil((ms-LIMIT_MS)/1000) : 'Time!';
    game.timer(Math.max(0,Math.min(LIMIT_MS,LIMIT_MS-ms)));
  }
  function render() {
    if (!data.room) {
      if (room && !room.outcome) {room=null;game.restore();}
      room=null;
      clearInterval(sync);
      counter.hidden=true;
      lobby();
      return;
    }
    const fresh=room?.id!==data.room.id;
    const playing=room && !room.outcome;
    room=data.room;
    if (room.outcome) {
      clearInterval(sync);
      counter.hidden=true;
      if (pending?.op === 'move') pending=null;
      open();
      if (playing) game.restore();
      outcome();
      return;
    }
    if (fresh || forced || room.moves.length>localMoves.length) {
      forced=false;
      localMoves=room.moves;
      card.close();
      game.start(room);
      clearInterval(sync);
      sync=setInterval(tick,80);
    }
    duel.querySelector('small').textContent=word(room.topic)+' · '+room.level;
    duel.querySelector('strong').textContent='VS '+nameOf(room.foe);
    duel.querySelector('b').textContent='Rival  '+room.rival;
    comparePoints(visiblePoints,room.rival);
    tick();
  }
  function schedule(delay) {
    clearTimeout(timeout);
    timeout=setTimeout(()=>run(retry || {op:'poll'}),delay);
  }
  async function run(cmd) {
    if (!active) return;
    if (inFlight) { pending=cmd; return; }
    const requestGeneration = generation;
    inFlight=true;
    clearTimeout(timeout);
    const t=performance.now();
    const body={...cmd,room:room?.id};
    if(cmd.op==='invite') Object.assign(body,game.level());
    if(cmd.op==='home') body.op='done';
    let failed=false;
    try {
      const response=await fetch('/api/arena',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(4500)});
      const result=await response.json();
      if(!active || requestGeneration !== generation) return;
      retry=null;
      if (get('.arena-notice')?.textContent==='Connection interrupted. Reconnecting…') notify('');
      if (!response.ok) {
        if (room && cmd.op==='move') forced=true;
        if (response.status===401) { leaveLobby(); return; }
        notify(result.error);
        return;
      }
      offset=result.time-(t+performance.now())/2;
      data=result;
      if(cmd.op==='home' || (cmd.exit && !data.room)) {leaveLobby();return;}
      render();
      if (cmd.op==='add' && !room) {
        notify('Added to both friend lists.');
        get('input').value='';
      }
      if(cmd.op==='block' || cmd.op==='remove' || cmd.op==='unblock') notify('Friend list updated.');
    } catch {
      if(!active || requestGeneration !== generation) return;
      if(cmd.exit || cmd.op==='home' || cmd.op==='leave') { leaveLobby();return; }
      failed=true;
      if(cmd.op==='move'||cmd.op==='join')retry=cmd;
      notify(data ? 'Connection interrupted. Reconnecting…' : 'Can’t reach Friends right now. Check your internet. Retrying…');
      if(room && !room.outcome) duel.querySelector('b').textContent='Reconnecting';
    } finally {
      inFlight=false;
      if (active) {
        if (pending) {const next=pending;pending=null;retry=null;void run(next);}
        else if (room?.outcome) {
          if (room.rematch && room.rematch !== 'closed') schedule(1200);
        } else schedule(failed ? 1600 : room ? 550 : data?.waiting || data?.sent ? 800 : 1600);
      }
    }
  }
  async function share(withLink) {
    const text='Play BollyPop with me! My code is '+data.me+'. '+location.origin+'/#friends/'+data.me;
    try {
      if(withLink && navigator.share) await navigator.share({text});
      else { await navigator.clipboard.writeText(withLink ? text : data.me);notify(withLink?'Game link and code copied.':'Code copied.'); }
    } catch(e) {
      if(e.name!=='AbortError') {
        const field=document.createElement('textarea');
        field.readOnly=true;
        field.value=withLink ? text : data.me;
        field.setAttribute('aria-label','Copy friend invitation');
        get('.arena-notice').replaceChildren(field);
        field.select();
      }
    }
  }
  function close() {
    if (room?.outcome) return void run({op:'home'});
    if (active && (inFlight || data?.waiting || data?.sent)) {
      if(data) { pending=null;void run({op:'cancel',exit:true});return; }
    }
    leaveLobby();
  }
  card.oncancel=e=>{e.preventDefault();close();};
  card.onclick=e=>{
    const b=e.target.closest('[data-op]');
    if (!b) return;
    const {op,code:id}=b.dataset;
    if(op==='close') return close();
    if(op==='copy'||op==='share') return void share(op==='share');
    if(op==='manage') {
      const row=b.parentElement;
      row.innerHTML='<strong>'+code(id)+'</strong>'+button('remove','Remove',id)+button('block','Block',id);
      row.querySelector('button')?.focus();
      return;
    }
    notify('');
    void run({op,code:id});
  };
  duel.querySelector('button').onclick=()=>void run({op:'leave'});
  entry.onclick=()=>{
    if (!online) {
      if (liveOrigin) location.assign(liveOrigin+'/#friends');
      return;
    }
    active=true;
    card.innerHTML=closeButton+'<h2>Challenge a friend</h2><p class="arena-notice">Connecting…</p>';
    open();
    void run({op:'join'});
  };
  if (online && /^#friends(?:\/[A-Z2-9]{8})?$/.test(location.hash)) window.addEventListener('bolly-ready',()=>entry.click(),{once:true});
  return {
    visible:()=>card.open,
    live:()=>!!room && !room.outcome,
    canMove:()=>remaining()>0 && remaining()<=LIMIT_MS,
    // The server knows the whole turn at acceptance. During long powers
    // compare the score currently painted, including intermediate combos.
    score(points) {
      visiblePoints = points;
      if (room && !room.outcome) comparePoints(points, room.rival);
    },
    submit(moves) {
      localMoves=moves.slice();
      void run({op:'move',moves:localMoves});
    },
  };
}
