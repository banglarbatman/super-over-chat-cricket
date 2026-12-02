/* ============================================================
   game — innings, turn loop, settlement
   ============================================================ */
var activePick = null;
var AUTO = { bowl:'short', bat:'block' };

function oversBalls(){ return (state.overs || 1) * 6; }
function newInnings(team){
  var r = rosterOf(team);
  return { team:team, order:r.slice(), alive:r.slice(), runs:0, wkts:0, balls:0, bowler:null, batter:null };
}
function applyBall(inn, o){
  var striker = inn.batter;
  inn.balls += 1;
  if(o.wicket){
    inn.wkts += 1;
    if(inn.alive.length > 1){
      var i = inn.alive.indexOf(striker);
      if(i >= 0) inn.alive.splice(i, 1);
    }
  } else inn.runs += o.runs;
}
function inningsOver(inn, target){
  if(inn.wkts >= state.maxWkts) return true;
  if(inn.balls >= oversBalls()) return true;
  if(target != null && inn.runs >= target) return true;
  return false;
}
function scoreLine(inn){
  return 'Score: ' + inn.runs + '/' + inn.wkts + '  |  Balls: ' + inn.balls + '/' + oversBalls();
}

/* ---------- card ---------- */
function showCard(on){
  $('pinned').classList.toggle('on', !!on);
  if(on) Scene.resize();
}
function paintCard(){
  var inn = state.inn;
  var striker = inn ? (inn.batter || inn.alive[inn.balls % Math.max(1, inn.alive.length)] || inn.alive[0]) : null;
  $('who').textContent = inn
    ? (state.mode === 'bot' ? nameOf(striker).toUpperCase() + ' BATTING'
       : (state.teams[inn.team] && state.teams[inn.team].length > 1 ? 'TEAM ' + inn.team + ' BATTING' : nameOf(striker).toUpperCase() + ' BATTING'))
    : 'SUPER OVER';
  $('score').textContent = inn ? inn.runs + '/' + inn.wkts : '0/0';
  $('overs').textContent = inn
    ? Math.floor(inn.balls / 6) + '.' + (inn.balls % 6) + '/' + (state.overs || 1)
    : '0.0/' + (state.overs || 1);
  $('sub').textContent = inn
    ? nameOf(striker) + ' v ' + nameOf(inn.bowler)
    : 'chat cricket · coin table';
}

/* ---------- bowling turn ---------- */
function askPick(role, playerId, gen){
  return new Promise(function(res){
    var keys = role === 'bowl' ? KEYS_D : KEYS_S;
    var tbl  = role === 'bowl' ? DEL : SHOT;
    var done = false;
    function finish(k, auto){
      if(done) return;
      done = true;
      activePick = null;
      clearQuick();
      stopTimer();
      SFX.tick();
      if(auto) addSys(nameOf(playerId) + ' ran out of time · auto ' + (role === 'bowl' ? 'short ball' : 'block'), 'warn');
      res(k);
    }
    activePick = { pick: finish };
    setQuick(role, keys, tbl, function(k){ finish(k, false); });
    setHint(nameOf(playerId) + ' — your call');
    startTimer(15000, function(){
      if(gen === state.gen) finish(AUTO[role], true);
    });
  });
}

function botPick(role){
  var hist = state.botHist[role] || (state.botHist[role] = []);
  var keys = role === 'bowl' ? KEYS_D : KEYS_S;
  var k;
  var guard = 0;
  do { k = pickOne(keys); guard++; }
  while(hist.length >= 2 && k === hist[hist.length - 1] && k === hist[hist.length - 2] && guard < 20);
  hist.push(k);
  return k;
}

/* ---------- pre-innings: order + bowler ---------- */
function chooseOrder(team){
  return new Promise(function(res){
    var roster = rosterOf(team);
    if(roster.length < 2){ res(roster); return; }
    var picked = [], remain = roster.slice(), t0 = Date.now(), LIMIT = 15000, called = false;

    function done(){
      if(called) return;
      called = true;
      stopTimer();
      uncurtain();
      res(picked.concat(remain));
    }
    function paint(){
      curtain(
        '<span class="lock">🧢</span>' +
        '<h3>' + esc(teamLabel(team)) + ' · batting order</h3>' +
        '<p>Tap your batters in order — 15 seconds, then join order fills the rest.</p>' +
        (picked.length
          ? '<div class="ord">' + picked.map(function(id, i){ return '<div><b>' + (i + 1) + '</b>' + esc(nameOf(id)) + '</div>'; }).join('') + '</div>'
          : '<div class="ord" style="color:#93a1b1">nobody picked yet</div>') +
        '<div class="ordbtns">' + remain.map(function(id){
          return '<button class="btn" data-o="' + id + '">' + esc(nameOf(id)) + '</button>';
        }).join('') + '</div>' +
        '<button class="btn primary" id="ordOk" style="margin-top:10px">Start innings</button>' +
        '<div class="t15"><i id="t15f"></i></div>'
      );
      Array.prototype.forEach.call(document.querySelectorAll('#cbox [data-o]'), function(b){
        b.onclick = function(){
          var id = parseInt(b.getAttribute('data-o'), 10);
          SFX.tick();
          picked.push(id);
          remain = remain.filter(function(x){ return x !== id; });
          paint();
        };
      });
      $('ordOk').onclick = done;
      timerWidth(t0, LIMIT);
    }
    startTimer(LIMIT, done, function(){ timerWidth(t0, LIMIT); });
    paint();
  });
}

function nominate(inn, first){
  return new Promise(function(res){
    var roster = rosterOf(otherTeam(inn.team));
    if(state.mode === 'bot' || roster.length < 2){
      inn.bowler = roster[0] || rosterOf(otherTeam(inn.team))[0];
      res();
      return;
    }
    var opts = roster;
    if(!first && inn.bowler && roster.length > 1){
      var alt = roster.filter(function(id){ return id !== inn.bowler; });
      if(alt.length) opts = alt;
    }
    var t0 = Date.now(), LIMIT = 15000, done = false;

    function finish(id){
      if(done) return;
      done = true;
      stopTimer();
      inn.bowler = id;
      uncurtain();
      res();
    }
    function paint(){
      curtain(
        '<span class="lock">🎯</span>' +
        '<h3>' + esc(teamLabel(otherTeam(inn.team))) + ' bowls</h3>' +
        '<p>' + (first ? 'Nominate your bowler for this over.' : 'New over — pick the next bowler.') +
        ' 15 seconds, then the first name is used.</p>' +
        opts.map(function(id){
          return '<button class="btn" data-b="' + id + '">' + esc(nameOf(id)) + '</button>';
        }).join('') +
        '<div class="t15"><i id="t15f"></i></div>'
      );
      Array.prototype.forEach.call(document.querySelectorAll('#cbox [data-b]'), function(b){
        b.onclick = function(){ SFX.tick(); finish(parseInt(b.getAttribute('data-b'), 10)); };
      });
      timerWidth(t0, LIMIT);
    }
    startTimer(LIMIT, function(){ finish(opts[0]); }, function(){ timerWidth(t0, LIMIT); });
    paint();
  });
}

/* ---------- innings ---------- */
function startInnings(team, next){
  var inn = newInnings(team);
  inn.batter = inn.alive[0];
  state.inn = inn;
  state.phase = 'play';
  showCard(true);
  paintCard();

  (async function(){
    if(rosterOf(team).length > 1 && state.mode !== 'bot'){
      inn.order = await chooseOrder(team);
      inn.alive = inn.order.slice();
      inn.batter = inn.alive[0];
    }
    await nominate(inn, true);
    addSys(nameOf(inn.batter) + ' batting · ' + nameOf(inn.bowler) + ' bowling');
    paintCard();
    next();
  })();
}

async function nextBall(){
  var gen = state.gen;
  var inn = state.inn;
  if(!inn || state.phase !== 'play') return;
  if(inningsOver(inn, state.target) || !inn.alive.length){ endInnings(); return; }

  inn.batter = inn.alive[inn.balls % inn.alive.length];

  if(inn.balls > 0 && inn.balls % 6 === 0){
    await nominate(inn, false);
    if(gen !== state.gen) return;
    addSys('over ' + (Math.floor(inn.balls / 6) + 1) + ' · ' + nameOf(inn.bowler) + ' bowls');
    paintCard();
  }

  var batId = inn.batter, bowlId = inn.bowler;
  addSys('ball ' + (inn.balls + 1) + ' of ' + oversBalls());

  var dBot = !isHuman(bowlId);
  if(dBot){
    var ty1 = addTyping(bowlId);
    var dPick = botPick('bowl');
    await wait(900);
    if(ty1.parentNode) ty1.parentNode.removeChild(ty1);
  } else {
    var dPick2 = await askPick('bowl', bowlId, gen);
    if(gen !== state.gen) return;
    addSys('🔒 ' + nameOf(bowlId) + ' locked in');
  }
  var dBall = dBot ? dPick : dPick2;
  if(gen !== state.gen) return;

  clearQuick();
  setHint(nameOf(batId) + ' is choosing…');

  if(isHuman(bowlId) && isHuman(batId) && bowlId !== batId){
    var ok = await handoff(batId);
    if(!ok || gen !== state.gen) return;
  }

  var sBall;
  if(!isHuman(batId)){
    var ty2 = addTyping(batId);
    sBall = botPick('bat');
    await wait(850);
    if(ty2.parentNode) ty2.parentNode.removeChild(ty2);
  } else {
    sBall = await askPick('bat', batId, gen);
    if(gen !== state.gen) return;
    addSys('🔒 ' + nameOf(batId) + ' locked in');
  }

  clearQuick();
  setHint('ball in progress…');
  await wait(260);
  if(gen !== state.gen) return;

  // batter's shot bubble, then the ball
  addMsg(batId, '<span style="font-size:14px">' + SHOT[sBall].ic + '</span> ' + SHOT[sBall].label.toLowerCase(), {});
  var out = resolveBall(dBall, sBall);
  var kind = outcomeKind(out);

  var anim = Scene.play(dBall, sBall, out, 1650, function(){
    if(out.wicket && out.wicketType === 'bowled') SFX.stumps();
    else SFX.bat(out.runs >= 4);
    if(out.runs >= 4) SFX.cheer(out.runs === 6);
    if(out.wicket && out.wicketType !== 'bowled') SFX.cheer(false);
    if(out.wicket) { flash('OUT!', 'out'); if(navigator.vibrate) navigator.vibrate(40); }
    else if(out.runs >= 6){ flash('SIX!', 'six'); if(navigator.vibrate) navigator.vibrate([20,40,20]); }
    else if(out.runs === 4){ flash('FOUR!', 'four'); if(navigator.vibrate) navigator.vibrate(20); }
  });
  await anim;
  if(gen !== state.gen) return;

  applyBall(inn, out);
  var host = out.wicket ? bowlId : batId;
  addMsg(host, commentaryLine(dBall, sBall, out, nameOf(batId)), { voice:true });
  addPill(scoreLine(inn));
  state.log = state.log || [];
  state.log.push(scoreLine(inn));
  clearQuick('next ball…');
  paintCard();

  var gen2 = state.gen;
  if(inningsOver(inn, state.target)){
    await wait(420);
    if(gen2 !== state.gen) return;
    endInnings();
  } else {
    await wait(360);
    if(gen2 !== state.gen) return;
    nextBall();
  }
}

function handoff(batId){
  return new Promise(function(res){
    curtain(
      '<span class="lock">🔒</span>' +
      '<h3>Locked in</h3>' +
      '<p>Hand the phone to <b>' + esc(nameOf(batId)) + '</b>.<br>The bowler\'s pick stays hidden.</p>' +
      '<button class="btn primary" id="passGo">I\'m ' + esc(nameOf(batId)) + ' — go</button>'
    );
    $('passGo').onclick = function(){ uncurtain(); res(true); };
  });
}

/* ---------- innings end + settlement ---------- */
function endInnings(){
  var inn = state.inn;
  if(state.inningNo === 1){
    state.target = inn.runs + 1;
    state.first = { team: inn.team, runs: inn.runs, wkts: inn.wkts, balls: inn.balls };
    state.inningNo = 2;
    state.phase = 'break';
    addSys('innings over · ' + teamLabel(inn.team) + ' ' + inn.runs + '/' + inn.wkts + ' · target ' + state.target);
    curtain(
      '<span class="lock">🎯</span>' +
      '<h3>' + esc(teamLabel(inn.team)) + ' set ' + inn.runs + '</h3>' +
      '<p>' + esc(teamLabel(otherTeam(inn.team))) + ' need <b>' + state.target + '</b> from ' + oversBalls() +
      ' balls with ' + state.maxWkts + ' wicket' + (state.maxWkts === 1 ? '' : 's') + '.</p>' +
      '<button class="btn primary" id="goChase">Start the chase</button>'
    );
    $('goChase').onclick = function(){
      state.gen += 1;
      uncurtain();
      clearQuick();
      startInnings(otherTeam(inn.team), function(){ setTimeout(nextBall, 160); });
    };
    return;
  }
  finishMatch();
}

function finishMatch(){
  state.phase = 'done';
  var first = state.first, second = state.inn;
  var wTeam = second.runs > first.runs ? second.team
            : second.runs < first.runs ? first.team : null;
  addSys('match over');
  SFX.crowd(false);

  if(state.pot > 0){
    var winners = wTeam ? (state.teams[wTeam] || []) : [];
    if(winners.length){
      var share = Math.round(state.pot / winners.length);
      winners.forEach(function(id){ setBal(nameOf(id), bal(nameOf(id)) + share); });
      addSys('🪙 pot ' + state.pot + ' → ' + share + ' each to ' + winners.map(nameOf).join(', '));
      winners.forEach(function(id){ addSys(nameOf(id) + ' · ' + bal(nameOf(id)) + ' coins'); });
    } else {
      state.players.forEach(function(p){ setBal(p.name, bal(p.name) + state.stake); });
      addSys('tie · every stake refunded');
    }
    state.pot = 0;
  }

  if(wTeam){
    var wid = (state.teams[wTeam] || [])[0] || 1;
    var solo = (state.teams[wTeam] || []).length <= 1;
    addMsg(wid, '<b>' + esc(teamLabel(wTeam)) + (solo ? ' wins' : ' win') + '</b> — ' +
      first.runs + '/' + first.wkts + ' v ' + second.runs + '/' + second.wkts + ' 🏆', {});
    SFX.cheer(true);
  } else {
    addSys('match tied · ' + first.runs + ' – ' + second.runs);
  }

  curtain(
    '<span class="lock">' + (wTeam ? '🏆' : '🤝') + '</span>' +
    '<h3>' + (wTeam ? esc(teamLabel(wTeam)) + ((state.teams[wTeam] || []).length <= 1 ? ' wins' : ' win') : 'Match tied') + '</h3>' +
    '<p>' + esc(teamLabel(first.team)) + ' <b>' + first.runs + '/' + first.wkts + '</b>' +
    (state.pot ? '' : '') + '<br>' +
    esc(teamLabel(second.team)) + ' <b>' + second.runs + '/' + second.wkts + '</b></p>' +
    '<button class="btn primary" id="again">New table</button>' +
    '<button class="btn" id="menu" style="margin-top:8px">Back to chat</button>'
  );
  $('again').onclick = function(){ uncurtain(); openSetup(); };
  $('menu').onclick = function(){ uncurtain(); showCard(false); state.phase = 'idle'; paintCard(); };
}

/* ---------- start a match ---------- */
function beginMatch(cfg){
  state.gen += 1;
  if(activePick) activePick.pick(KEYS_D[0], true);
  state.mode = cfg.mode;
  state.overs = cfg.overs;
  state.diff = cfg.diff;
  state.maxWkts = cfg.wkts;
  state.names = cfg.names;
  state.teams = cfg.teams;
  state.players = cfg.players || [];
  state.pot = cfg.pot || 0;
  state.inningNo = 1;
  state.target = null;
  state.first = null;
  state.botHist = { bowl:[], bat:[] };
  state.humanId = cfg.humanId || 1;
  state.phase = 'play';

  clearQuick();
  uncurtain();
  thread.innerHTML = '';
  showCard(true);
  paintCard();
  SFX.crowd(true);

  if(state.pot > 0) addSys('🪙 pot ' + state.pot + ' coins · winner takes all');
  addSys(esc(teamLabel('A')) + ' v ' + esc(teamLabel('B')) + ' · ' +
         state.overs + ' over' + (state.overs === 1 ? '' : 's') + ' · ' +
         state.maxWkts + ' wicket' + (state.maxWkts === 1 ? '' : 's') + ' · ' + DIFFS[state.diff].name.toLowerCase());

  startInnings('A', function(){ setTimeout(nextBall, 240); });
}
