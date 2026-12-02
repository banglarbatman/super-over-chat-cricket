/* ============================================================
   ui — thread, sheet, composer, timers, boot
   ============================================================ */
var thread = $('thread');
var RKEY = 'so.roster.v2';

/* ---------- thread primitives ---------- */
function scrollDown(){ thread.scrollTop = thread.scrollHeight; }

function addSys(text, kind){
  var d = document.createElement('div');
  d.className = 'sys' + (kind === 'warn' ? ' warn' : '');
  d.innerHTML = text;
  thread.appendChild(d);
  scrollDown();
  return d;
}
function addPill(text){
  var d = document.createElement('div');
  d.className = 'pill';
  d.textContent = text;
  thread.appendChild(d);
  scrollDown();
  return d;
}
function addMsg(id, html, opts){
  opts = opts || {};
  var row = document.createElement('div');
  row.className = 'msg' + (opts.self ? ' self' : '');
  var name = id === 0 ? 'Super Over' : nameOf(id);
  var av = null;
  if(!opts.self){
    av = document.createElement('div');
    av.className = 'av ' + (opts.voice ? 'vm' : (id === 0 ? 'vm' : (teamOf(id) === 'A' ? 'ta' : 'tb')));
    av.textContent = opts.voice ? '🎙' : (id === 0 ? '🤖' : initials(name));
    row.appendChild(av);
  }
  var b = document.createElement('div');
  b.className = 'bub' + (opts.voice ? ' voice' : '');
  var un = (!opts.self && !opts.voice && id !== 0)
    ? '<span class="un ' + (teamOf(id) === 'A' ? 'ta' : 'tb') + '">' + esc(name) + '</span>'
    : '';
  b.innerHTML = un + html + '<span class="tm">' + timeNow() + '</span>';
  row.appendChild(b);
  thread.appendChild(row);
  scrollDown();
  return row;
}
function addTyping(id){
  var d = document.createElement('div');
  d.className = 'sys';
  d.textContent = (id === 0 ? 'Super Over' : nameOf(id)) + ' is typing…';
  thread.appendChild(d);
  scrollDown();
  return d;
}
function timeNow(){
  var d = new Date();
  return d.toLocaleTimeString([], { hour:'numeric', minute:'2-digit' });
}

/* ---------- banner ---------- */
function flash(text, tone){
  var b = $('banner'), t = $('bannerTxt');
  t.textContent = text;
  b.className = 'banner' + (tone ? ' ' + tone : '');
  void b.offsetWidth;
  b.classList.remove('go');
  void b.offsetWidth;
  b.classList.add('go');
}

/* ---------- quick replies ---------- */
function setQuick(role, keys, tbl, onPick){
  var box = $('quick');
  box.innerHTML = '';
  keys.forEach(function(k){
    var b = document.createElement('button');
    b.className = 'qb';
    b.innerHTML = '<span class="qi">' + tbl[k].ic + '</span>' +
                  '<span class="ql">' + esc(tbl[k].label) + '</span>' +
                  '<span class="qh">' + esc(tbl[k].hint) + '</span>';
    b.onclick = function(){
      Array.prototype.forEach.call(box.children, function(c){ c.disabled = true; });
      onPick(k);
    };
    box.appendChild(b);
  });
  scrollDown();
}
function clearQuick(text){
  $('quick').innerHTML = '';
  if(text) setHint(text);
}
function setHint(t){
  $('cmd').placeholder = t;
  $('cmd').classList.toggle('hot', /your call|choosing/i.test(t));
}

/* ---------- timer ---------- */
var timerId = null, timerEnd = 0, timerTickFn = null;
function startTimer(ms, onEnd, onTick){
  stopTimer();
  timerEnd = Date.now() + ms;
  timerTickFn = onTick || null;
  $('tline').classList.add('on');
  $('tline').classList.remove('warn');
  $('tfill').style.width = '100%';
  timerId = setInterval(function(){
    var left = timerEnd - Date.now();
    var pct = Math.max(0, left / ms * 100);
    $('tfill').style.width = pct + '%';
    if(pct < 30) $('tline').classList.add('warn');
    if(timerTickFn) timerTickFn();
    if(left <= 0){
      stopTimer();
      onEnd();
    }
  }, 100);
}
function stopTimer(){
  if(timerId) clearInterval(timerId);
  timerId = null;
  timerTickFn = null;
  $('tfill').style.width = '0%';
  $('tline').classList.remove('warn');
}
function timerWidth(t0, limit){
  var pct = Math.max(0, 100 - (Date.now() - t0) / limit * 100);
  var el = $('t15f');
  if(el) el.style.width = pct + '%';
}

/* ---------- curtain ---------- */
function curtain(html){
  $('cbox').innerHTML = html;
  $('curtain').classList.add('on');
}
function uncurtain(){
  $('curtain').classList.remove('on');
}

/* ---------- roster ---------- */
function roster(){
  try{ return JSON.parse(localStorage.getItem(RKEY) || '[]'); }catch(e){ return []; }
}
function saveRoster(list){
  try{ localStorage.setItem(RKEY, JSON.stringify(list)); }catch(e){}
}
function cleanName(raw){
  var s = String(raw || '').replace(/[<>\"'`&]/g, '').replace(/\s+/g, ' ').trim();
  return s.slice(0, 16);
}
function addToRoster(name){
  name = cleanName(name);
  if(!name) return false;
  var list = roster();
  var exists = list.some(function(n){ return n.toLowerCase() === name.toLowerCase(); });
  if(!exists){ list.push(name); saveRoster(list); }
  ensureBal(name);
  return !exists;
}
function removeFromRoster(name){
  var list = roster().filter(function(n){ return n.toLowerCase() !== name.toLowerCase(); });
  saveRoster(list);
}

/* ---------- setup sheet ---------- */
var setup = { sides:1, overs:1, diff:'casual', sel:[], bot:false, botName:'You' };

function openSetup(bot){
  setup.bot = !!bot;
  setup.sides = bot ? 1 : Math.min(6, Math.max(1, Math.floor((roster().length || 2) / 2)));
  setup.sel = [];
  $('sheet').classList.add('on');
  paintSetup();
}
function closeSetup(){ $('sheet').classList.remove('on'); }

function paintSetup(){
  var need = setup.bot ? 1 : setup.sides * 2;
  var list = roster();

  var fmt = '';
  for(var n = 1; n <= 6; n++){
    fmt += '<button class="opt' + (n === setup.sides ? ' on' : '') + '" data-sides="' + n + '">' +
           n + ' v ' + n + '<small>' + (n * 2) + ' players</small></button>';
  }
  var ov = '';
  for(var o = 1; o <= 5; o++){
    ov += '<button class="opt' + (o === setup.overs ? ' on' : '') + '" data-overs="' + o + '">' + o + '<small>over' + (o === 1 ? '' : 's') + '</small></button>';
  }
  var df = '';
  ['casual','normal','brutal'].forEach(function(k){
    df += '<button class="opt' + (k === setup.diff ? ' on' : '') + '" data-diff="' + k + '">' +
          DIFFS[k].name + '<small>' + DIFFS[k].note + '</small></button>';
  });

  var pl = list.length ? list.map(function(n){
    var on = setup.sel.indexOf(n) >= 0;
    var broke = bal(n) < 50;
    return '<div class="pl' + (on ? ' on' : '') + '" data-pl="' + esc(n) + '">' +
           '<span class="pk">' + (on ? '✓' : '') + '</span>' +
           '<span class="pn">' + esc(n) + '</span>' +
           '<span class="pc" style="' + (broke ? 'color:#c2410c' : '') + '">' + bal(n) + ' 🪙</span>' +
           '<button class="px" data-del="' + esc(n) + '">✕</button></div>';
  }).join('') : '<div class="empty">Nobody in the room yet — add players below.</div>';

  if($('botName') && setup.bot) setup.botName = $('botName').value;
  $('shTitle').textContent = setup.bot ? 'Play vs Bot' : 'New table';
  $('shBody').innerHTML =
    '<div class="lbl">Opponent</div><div class="grid2">' +
      '<button class="opt' + (!setup.bot ? ' on' : '') + '" data-mode="human">Players<small>2 to 12 in the room</small></button>' +
      '<button class="opt' + (setup.bot ? ' on' : '') + '" data-mode="bot">vs Bot<small>you against the machine</small></button>' +
    '</div>' +
    (setup.bot ? '' :
      '<div class="lbl">Format</div><div class="grid3">' + fmt + '</div>') +
    '<div class="lbl">Overs</div><div class="grid3" style="grid-template-columns:repeat(5,1fr)">' + ov + '</div>' +
    '<div class="lbl">Difficulty</div><div class="grid3">' + df + '</div>' +
    (setup.bot ? '<div class="lbl">Your name</div>' +
      '<input class="cmd" id="botName" value="' + esc(setup.botName || 'You') + '" maxlength="16" autocomplete="off">' :
      '<div class="lbl">Players · ' + setup.sel.length + ' of ' + need + ' selected · 50 coins each</div>' + pl +
      '<div class="sum">' + setup.sides + ' v ' + setup.sides + ' · ' + setup.overs + ' over' + (setup.overs===1?'':'s') +
      ' · ' + DIFFS[setup.diff].name + ' · pot ' + (setup.sel.length * 50) + ' coins</div>') +
    (setup.bot ? '' :
      '<div class="addrow"><input class="cmd" id="newName" placeholder="Add a player" autocomplete="off">' +
      '<button class="btn" id="addName" style="width:auto;padding:0 16px">Add</button></div>' +
      '<p class="hint">Tap players to pick teams. Teams alternate down the list; the pot is 50 × players.</p>');

  var ready = setup.bot ? true : (setup.sel.length === need && list.length >= need);
  var broke = setup.sel.filter(function(n){ return bal(n) < 50; });
  $('shFoot').innerHTML = '<button class="btn primary" id="go" ' + (ready ? '' : 'disabled') + '>' +
    (setup.bot ? 'Start vs Bot'
      : broke.length ? 'Top up ' + broke.length + ' and start'
      : setup.bot ? 'Start vs Bot'
      : ready ? 'Start · ' + (setup.sel.length * 50) + ' coins pot'
      : 'Select ' + Math.max(0, need - setup.sel.length) + ' more player' + (need - setup.sel.length === 1 ? '' : 's')) + '</button>';

  // wiring
  Array.prototype.forEach.call($('shBody').querySelectorAll('[data-mode]'), function(b){
    b.onclick = function(){
      var mode = b.getAttribute('data-mode');
      setup.bot = (mode === 'bot');
      setup.sel = setup.sel.slice(0, setup.bot ? 1 : setup.sides * 2);
      if(setup.bot && !setup.sel.length && list.length) setup.sel = [list[0]];
      paintSetup();
    };
  });
  Array.prototype.forEach.call($('shBody').querySelectorAll('[data-sides]'), function(b){
    b.onclick = function(){ setup.sides = +b.getAttribute('data-sides'); setup.sel = []; paintSetup(); };
  });
  Array.prototype.forEach.call($('shBody').querySelectorAll('[data-overs]'), function(b){
    b.onclick = function(){ setup.overs = +b.getAttribute('data-overs'); paintSetup(); };
  });
  Array.prototype.forEach.call($('shBody').querySelectorAll('[data-diff]'), function(b){
    b.onclick = function(){ setup.diff = b.getAttribute('data-diff'); paintSetup(); };
  });
  Array.prototype.forEach.call($('shBody').querySelectorAll('[data-pl]'), function(row){
    row.onclick = function(e){
      if(e.target.hasAttribute && e.target.hasAttribute('data-del')) return;
      var n = row.getAttribute('data-pl');
      var i = setup.sel.indexOf(n);
      if(i >= 0) setup.sel.splice(i, 1);
      else if(setup.sel.length < (setup.bot ? 1 : setup.sides * 2)) setup.sel.push(n);
      SFX.tick();
      paintSetup();
    };
  });
  Array.prototype.forEach.call($('shBody').querySelectorAll('[data-del]'), function(b){
    b.onclick = function(e){
      e.stopPropagation();
      var n = b.getAttribute('data-del');
      removeFromRoster(n);
      setup.sel = setup.sel.filter(function(x){ return x !== n; });
      paintSetup();
    };
  });
  var addBtn = $('addName');
  if(addBtn){
    addBtn.onclick = function(){
      var v = cleanName($('newName').value);
      if(!v) return;
      addToRoster(v);
      if(setup.sel.length < setup.sides * 2) setup.sel.push(v);
      paintSetup();
    };
    $('newName').addEventListener('keydown', function(e){
      if(e.key === 'Enter'){ e.preventDefault(); addBtn.click(); }
    });
  }
  $('go').onclick = startFromSetup;
}

function startFromSetup(){
  var names = {}, teams = { A:[], B:[] }, players = [];
  var ids = {};

  if(setup.bot){
    var nm = cleanName(($('botName') && $('botName').value) || '') || 'You';
    names = { 1: nm, 2: 'Bot' };
    teams = { A:[1], B:[2] };
    beginMatch({ mode:'bot', overs:setup.overs, diff:setup.diff, wkts:1, names:names, teams:teams, players:[], pot:0, humanId:1 });
    closeSetup();
    return;
  }

  var sel = setup.sel.slice(0, setup.sides * 2);
  sel.forEach(function(n){ if(bal(n) < 50) setBal(n, 50); });
  sel.forEach(function(n, i){
    var id = i + 1;
    ids[n] = id;
    names[id] = n;
    teams[i % 2 ? 'B' : 'A'].push(id);
    players.push({ id:id, name:n });
  });
  var pot = sel.length * 50;
  sel.forEach(function(n){ setBal(n, bal(n) - 50); });

  closeSetup();
  beginMatch({
    mode: sel.length === 2 ? '2p' : 'team',
    overs: setup.overs, diff: setup.diff,
    wkts: teams.A.length >= 2 ? Math.max(teams.A.length, teams.B.length) : 3,
    names: names, teams: teams, players: players, pot: pot, humanId: 1
  });
}

/* ---------- composer commands ---------- */
function runCommand(raw){
  var t = String(raw || '').trim().replace(/\s+/g, ' ');
  if(!t) return;
  var parts = t.split(' ');
  var cmd = parts[0].toLowerCase();
  var arg = parts.slice(1).join(' ');

  if(cmd === 'help'){
    addSys('join &lt;name&gt; · start · coins · reset · leave &lt;name&gt;');
    return;
  }
  if(cmd === 'join'){
    var nm = cleanName(arg);
    if(!nm){ addSys('join &lt;your name&gt; — e.g. join Asif'); return; }
    var added = addToRoster(nm);
    addSys(added ? esc(nm) + ' joined the room · ' + bal(nm) + ' coins'
                 : esc(nm) + ' is already here · ' + bal(nm) + ' coins');
    if(state.phase === 'idle' || state.phase === 'done') setHint('type start to open a table');
    return;
  }
  if(cmd === 'start' || cmd === 'play' || cmd === 'cricket' || cmd === 'table' || cmd === 'new'){
    if(roster().length < 1){ addSys('nobody in the room yet · join &lt;name&gt; first', 'warn'); return; }
    openSetup(false);
    return;
  }
  if(cmd === 'bot'){
    openSetup(true);
    return;
  }
  if(cmd === 'coins' || cmd === 'bal' || cmd === 'balance'){
    var w = wallets(), names = Object.keys(w);
    if(!names.length){ addSys('everyone starts on 50 coins'); return; }
    names.sort(function(a, b){ return w[b] - w[a]; });
    addSys(names.map(function(n){ return esc(n) + ' ' + w[n]; }).join(' · '));
    return;
  }
  if(cmd === 'reset'){
    saveWallets({});
    addSys('wallet reset · everyone back to 50 coins');
    return;
  }
  if(cmd === 'leave'){
    if(!arg){ addSys('leave &lt;name&gt;'); return; }
    removeFromRoster(arg);
    addSys(esc(arg) + ' left the room');
    return;
  }
  addSys('unknown · try join &lt;name&gt;, start, coins');
}

/* ---------- boot ---------- */
function boot(){
  Scene.mount($('pitch'));
  paintCard();
  showCard(false);

  addSys('Super Over · chat cricket');
  addMsg(0, 'Tap below to open a table. Everyone starts with <b>50 coins</b> and the winner takes the pot.',
            { voice:false });
  var row = thread.lastChild;
  var b = document.createElement('button');
  b.className = 'btn primary';
  b.style.margin = '2px 0 6px 38px';
  b.style.width = 'calc(100% - 38px)';
  b.textContent = 'Open a table';
  b.onclick = function(){ openSetup(false); };
  thread.appendChild(b);

  // restore roster chips as a system line
  var list = roster();
  if(list.length) addSys('in the room · ' + list.map(esc).join(', '));

  $('cmd').addEventListener('keydown', function(e){
    if(e.key === 'Enter'){
      e.preventDefault();
      var v = this.value;
      this.value = '';
      SFX.unlock();
      runCommand(v);
    }
  });
  $('send').onclick = function(){
    var v = $('cmd').value;
    $('cmd').value = '';
    SFX.unlock();
    runCommand(v);
  };
  $('shX').onclick = closeSetup;
  $('back').onclick = function(){ openSetup(false); };
  $('strip').onclick = function(){
    var c = $('card').classList.toggle('compact');
    $('chev').textContent = c ? '▸' : '▾';
    try{ localStorage.setItem('so.compact.v2', c ? '1' : '0'); }catch(e){}
    Scene.resize();
  };
  try{
    if(localStorage.getItem('so.compact.v2') === '1'){
      $('card').classList.add('compact');
      $('chev').textContent = '▸';
    }
  }catch(e){}

  $('mute').onclick = function(){
    state.sound = !state.sound;
    this.textContent = state.sound ? '🔊' : '🔇';
    if(state.sound) SFX.unlock();
  };
  document.addEventListener('pointerdown', function once(){ SFX.unlock(); document.removeEventListener('pointerdown', once); }, { once:true });

  function fitViewport(){
    var vv = window.visualViewport;
    var room = document.querySelector('.room');
    if(!room) return;
    if(window.innerWidth <= 600 && vv){
      room.style.height = vv.height + 'px';
    } else {
      room.style.height = '';
    }
    Scene.resize();
  }
  if(window.visualViewport){
    window.visualViewport.addEventListener('resize', fitViewport);
    window.visualViewport.addEventListener('scroll', fitViewport);
  }
  fitViewport();
  window.addEventListener('resize', function(){ fitViewport(); });
  window.addEventListener('orientationchange', function(){ setTimeout(Scene.resize, 200); });
}

/* test hook */
window.__cricket = {
  state: state, resolve: resolveBall, outcomeKind: outcomeKind, bannerFor: bannerFor,
  beginMatch: beginMatch, runCommand: runCommand, openSetup: openSetup, boot: boot,
  bal: bal, setBal: setBal, wallets: wallets, roster: roster, saveRoster: saveRoster,
  _t: { newInnings: newInnings, applyBall: applyBall, inningsOver: inningsOver, rosterOf: rosterOf }
};

if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
