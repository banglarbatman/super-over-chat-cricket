/* ============================================================
   core — state, fairness matrix, coins, sound
   ============================================================ */
var $ = function(id){ return document.getElementById(id); };
var rnd = Math.random;
var wait = function(ms){ return new Promise(function(r){ setTimeout(r, ms); }); };
var pickOne = function(a){ return a[Math.floor(rnd() * a.length)]; };
var esc = function(s){
  return String(s).replace(/[&<>"']/g, function(c){
    return { '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c];
  });
};

var DEL = {
  short:{ label:'Short ball', ic:'⬆️', hint:'dug in' },
  good: { label:'Good ball',  ic:'🎯', hint:'on a length' },
  full: { label:'Full ball',  ic:'⏬', hint:'at the feet' }
};
var SHOT = {
  pull: { label:'Pull shot', ic:'💥', hint:'goes aerial' },
  block:{ label:'Block',     ic:'🛡️', hint:'play safe' },
  drive:{ label:'Drive',     ic:'🏏', hint:'through cover' }
};
var KEYS_D = ['short','good','full'];
var KEYS_S = ['pull','block','drive'];

var DIFFS = {
  casual: { name:'Casual', note:'more runs, fewer wickets', wMul:0.62, bMul:1.10 },
  normal: { name:'Normal', note:'balanced',                 wMul:1.00, bMul:1.00 },
  brutal: { name:'Brutal', note:'wickets bite',             wMul:1.30, bMul:0.82 }
};

/* every delivery x shot is a distribution, not a result */
var MATRIX = {
  short: {
    pull:  { W:.05, wt:'caught', r0:.05, r1:.06, r2:.14, r3:.03, r4:.32, r6:.35 },
    block: { W:.02, wt:'caught', r0:.52, r1:.26, r2:.14, r3:.04, r4:.02, r6:0 },
    drive: { W:.42, wt:'caught', r0:.20, r1:.13, r2:.06, r3:0,   r4:.13, r6:.06 }
  },
  good: {
    pull:  { W:.40, wt:'caught', r0:.12, r1:.14, r2:.10, r3:.02, r4:.14, r6:.08 },
    block: { W:.02, wt:'caught', r0:.40, r1:.32, r2:.16, r3:.06, r4:.04, r6:0 },
    drive: { W:.12, wt:'caught', r0:.28, r1:.18, r2:.10, r3:.02, r4:.22, r6:.08 }
  },
  full: {
    pull:  { W:.45, wt:'bowled', r0:.25, r1:.14, r2:.06, r3:0,   r4:.06, r6:.04 },
    block: { W:.03, wt:'caught', r0:.30, r1:.40, r2:.18, r3:.05, r4:.04, r6:0 },
    drive: { W:.06, wt:'bowled', r0:.06, r1:.09, r2:.12, r3:.03, r4:.34, r6:.30 }
  }
};

var state = {
  phase:'idle', mode:null, diff:'casual', overs:1, maxWkts:1,
  inn:null, inningNo:1, target:null, first:null, gen:0,
  names:{}, teams:{A:[],B:[]}, players:[], pot:0, stake:50,
  table:false, humanId:1, botHist:{bowl:[],bat:[]}, sound:true
};

/* ---- randomness ---- */
function resolveBall(d, s){
  var row = MATRIX[d] && MATRIX[d][s];
  if(!row) throw new Error('no combo ' + d + '|' + s);
  var df = DIFFS[state.diff] || DIFFS.normal;
  var w = {
    W: row.W * df.wMul,
    r0: row.r0, r1: row.r1, r2: row.r2, r3: row.r3,
    r4: row.r4 * df.bMul, r6: row.r6 * df.bMul
  };
  var total = 0, k;
  for(k in w) total += w[k];
  var x = rnd() * total;
  for(k in w){
    x -= w[k];
    if(x <= 0){
      if(k === 'W') return { wicket:true, runs:0, wicketType: row.wt };
      return { wicket:false, runs: parseInt(k.slice(1), 10) };
    }
  }
  return { wicket:false, runs:0 };
}
function outcomeKind(o){
  if(o.wicket) return o.wicketType;
  if(o.runs === 6) return 'six';
  if(o.runs === 4) return 'four';
  if(o.runs === 3) return 'three';
  if(o.runs === 2) return 'two';
  if(o.runs === 1) return 'single';
  return 'dot';
}
function bannerFor(o){
  if(o.wicket) return 'OUT!';
  if(o.runs === 6) return 'SIX!';
  if(o.runs === 4) return 'FOUR!';
  if(o.runs === 3) return 'THREE';
  if(o.runs === 2) return 'TWO';
  if(o.runs === 1) return 'SINGLE';
  return 'DOT BALL';
}

/* ---- commentary voice ---- */
var CMT = {
  ball: {
    short: ['dug in halfway down','chest high, angling in','a bouncer, right at the badge'],
    good:  ['on a length, just outside off','holding its line, top of off','back of a length, nibbling away'],
    full:  ['overpitched, right under the bat','swinging in late, at the toes','right up to the bat, no room']
  },
  shot: {
    pull:  ['goes back and pulls','takes on the pull','swings across the line'],
    block: ['drops the bat and blocks','soft hands, defends','gets right behind it'],
    drive: ['throws the hands through cover','leans into the drive','goes hard at the drive']
  },
  result: {
    caught: ['Top edge, and the fielder settles under it. OUT, caught.','Skied it, and taken comfortably. OUT.','Held in the deep — a fine catch. OUT.'],
    bowled: ['Beaten through the gate — timber. BOWLED.','Inside edge onto the stumps. BOWLED.','The stumps are shattered. BOWLED.'],
    six:    ['Middle of the bat — that is out of the ground. SIX.','Flat and hard, over the ropes. SIX runs.','Enormous hit. SIX.'],
    four:   ['Split the ring, and it beats the rope. FOUR.','Timed sweetly through the gap. FOUR runs.','Races away to the boundary. FOUR.'],
    three:  ['Into the deep, they turn for three.','Stopped on the rope — three runs.'],
    two:    ['Placed into the gap, two taken.','Good running between the wickets. Two.'],
    single: ['Pushed into the gap, one run.','Nudged to mid-on, single taken.'],
    dot:    ['Straight to the fielder. No run.','Bat down, no run.','Defended back down the pitch.'],
    miss:   ['Beaten! Fresh air. No run.','Swing and a miss. No run.']
  }
};
function commentaryLine(d, s, out, batName){
  var k = outcomeKind(out);
  return '<span class="tag">' + DEL[d].label + '</span>' + pickOne(CMT.ball[d]) + ' — ' +
         esc(batName) + ' ' + pickOne(CMT.shot[s]) + '. ' + pickOne(CMT.result[k] || CMT.result.dot);
}

/* ---- coins ---- */
var WKEY = 'so.wallet.v2';
function wallets(){
  try{ return JSON.parse(localStorage.getItem(WKEY) || '{}'); }catch(e){ return {}; }
}
function saveWallets(w){
  try{ localStorage.setItem(WKEY, JSON.stringify(w)); }catch(e){}
}
function bal(name){
  var w = wallets();
  if(!Object.prototype.hasOwnProperty.call(w, name)) return 50;
  return w[name];
}
function setBal(name, v){
  var w = wallets();
  w[name] = Math.max(0, Math.round(v));
  saveWallets(w);
}
function ensureBal(name){
  var w = wallets();
  if(!Object.prototype.hasOwnProperty.call(w, name)){ w[name] = 50; saveWallets(w); }
  return w[name];
}

/* ---- names ---- */
function nameOf(id){
  if(!id) return '—';
  if(state.names[id]) return state.names[id];
  if(state.mode === 'bot') return id === state.humanId ? 'You' : 'Bot';
  return 'Player ' + id;
}
function teamOf(id){
  if(state.teams.A.indexOf(id) >= 0) return 'A';
  if(state.teams.B.indexOf(id) >= 0) return 'B';
  return id <= 3 ? 'A' : 'B';
}
var otherTeam = function(t){ return t === 'A' ? 'B' : 'A'; };
function teamLabel(t){
  if(state.mode === 'bot') return t === 'A' ? 'You' : 'Bot';
  var ids = state.teams[t] || [];
  if(ids.length === 1) return nameOf(ids[0]);
  return 'Team ' + t;
}
function rosterOf(t){
  var ids = state.teams[t] || [];
  if(ids.length) return ids.slice();
  return state.mode === 'bot' ? [t === 'A' ? 1 : 2] : [];
}
function isHuman(id){ return state.mode !== 'bot' || id === state.humanId; }
function initials(name){
  var s = String(name || '?').trim();
  var parts = s.split(/\s+/);
  if(parts.length > 1) return (parts[0][0] + parts[1][0]).toUpperCase();
  return s.slice(0, 2).toUpperCase();
}

/* ---- sound: synthesised, no assets ---- */
var SFX = (function(){
  var ctx = null, crowdGain = null, crowdOn = false;
  function ac(){
    if(!ctx){
      var C = window.AudioContext || window.webkitAudioContext;
      if(!C) return null;
      ctx = new C();
    }
    if(ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function noiseBuffer(sec){
    var c = ac(); if(!c) return null;
    var n = c.sampleRate * sec, buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for(var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }
  function burst(dur, freq, q, gain, type){
    var c = ac(); if(!c || !state.sound) return;
    var src = c.createBufferSource(); src.buffer = noiseBuffer(dur);
    var f = c.createBiquadFilter(); f.type = type || 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    var g = c.createGain(); g.gain.setValueAtTime(gain, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    src.connect(f); f.connect(g); g.connect(c.destination);
    src.start(); src.stop(c.currentTime + dur);
  }
  function tone(freq, dur, gain, type){
    var c = ac(); if(!c || !state.sound) return;
    var o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(gain, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(g); g.connect(c.destination);
    o.start(); o.stop(c.currentTime + dur);
  }
  return {
    unlock: function(){ ac(); },
    tick: function(){ tone(880, .05, .05, 'square'); },
    bat: function(hard){ burst(.06, hard ? 1800 : 1100, 1.2, hard ? .5 : .3); tone(hard ? 160 : 110, .12, .18, 'triangle'); },
    stumps: function(){
      burst(.09, 900, .8, .45);
      tone(120, .18, .25, 'square');
      setTimeout(function(){ tone(90, .2, .18, 'triangle'); }, 60);
    },
    cheer: function(big){
      var c = ac(); if(!c || !state.sound) return;
      var src = c.createBufferSource(); src.buffer = noiseBuffer(big ? 1.6 : 1.0);
      var f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 700; f.Q.value = .6;
      var g = c.createGain();
      g.gain.setValueAtTime(0, c.currentTime);
      g.gain.linearRampToValueAtTime(big ? .3 : .18, c.currentTime + .12);
      g.gain.exponentialRampToValueAtTime(.0001, c.currentTime + (big ? 1.6 : 1.0));
      src.connect(f); f.connect(g); g.connect(c.destination);
      src.start(); src.stop(c.currentTime + (big ? 1.6 : 1.0));
    },
    crowd: function(on){
      var c = ac(); if(!c) return;
      if(on && !crowdOn){
        var src = c.createBufferSource(); src.buffer = noiseBuffer(2); src.loop = true;
        var f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500;
        var g = c.createGain(); g.gain.value = 0;
        src.connect(f); f.connect(g); g.connect(c.destination);
        g.gain.linearRampToValueAtTime(state.sound ? .05 : 0, c.currentTime + 1.2);
        src.start(); crowdGain = g; crowdOn = true;
      } else if(!on && crowdOn){
        try{ crowdGain.gain.linearRampToValueAtTime(0, c.currentTime + .4); }catch(e){}
        crowdOn = false;
      }
    }
  };
})();
