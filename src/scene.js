/* ============================================================
   scene — close-up broadcast band (800 x 190 units ≈ 390 x 92 px)
   Camera sits behind the striker's end: big batter right, bowler far left.
   ============================================================ */
var Scene = (function(){
  var cv, ctx, W = 800, H = 190, seq = null, t0 = 0;

  var HORIZON = 46;
  var CREASE_Y = 176;
  var BAT_X = 596;
  var ST_X  = 540;
  var BOWL_X = 262, BOWL_Y = 132;
  var REL = { x: 292, y: 108 };
  var CONTACT = { x: 578, y: 128 };

  function mount(canvas){ cv = canvas; ctx = cv.getContext('2d'); resize(); loop(); }
  function resize(){
    if(!cv) return;
    var w = cv.getBoundingClientRect().width || 340;
    var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(w * H / W * dpr);
    ctx.setTransform(cv.width / W, 0, 0, cv.width / W, 0, 0);
  }
  function loop(){ requestAnimationFrame(loop); if(ctx) draw(performance.now()); }

  function backdrop(){
    var g = ctx.createLinearGradient(0, 0, 0, HORIZON);
    g.addColorStop(0, '#05141f'); g.addColorStop(1, '#0d3450');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, HORIZON);

    ctx.fillStyle = '#0a2032';
    ctx.beginPath();
    ctx.moveTo(0, HORIZON); ctx.lineTo(0, 12); ctx.lineTo(W, 8); ctx.lineTo(W, HORIZON);
    ctx.closePath(); ctx.fill();
    for(var i = 0; i < 46; i++){
      var x = (i * 173) % W, y = 14 + ((i * 61) % 26);
      ctx.fillStyle = ['#1a3a52', '#234b68', '#2b5b7c'][i % 3];
      ctx.fillRect(x, y, 4, 4);
    }
    [110, 690].forEach(function(x){
      var rg = ctx.createRadialGradient(x, 6, 2, x, 6, 170);
      rg.addColorStop(0, 'rgba(205,236,255,.26)');
      rg.addColorStop(1, 'rgba(205,236,255,0)');
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, 6, 170, 0, 7); ctx.fill();
      ctx.fillStyle = '#eef9ff'; ctx.fillRect(x - 16, 0, 32, 3);
    });
    ctx.fillStyle = '#071c2e'; ctx.fillRect(0, HORIZON, W, 14);
  }
  function field(){
    var g = ctx.createLinearGradient(0, HORIZON + 14, 0, H);
    g.addColorStop(0, '#3a8f5c'); g.addColorStop(.45, '#2b7649'); g.addColorStop(1, '#164a2e');
    ctx.fillStyle = g; ctx.fillRect(0, HORIZON + 14, W, H - HORIZON - 14);
    var y = HORIZON + 14, h = 8;
    for(var i = 0; i < 12 && y < H; i++){
      ctx.fillStyle = i % 2 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.05)';
      ctx.fillRect(0, y, W, h);
      y += h; h *= 1.18;
    }
    ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(0, HORIZON + 14); ctx.lineTo(W, HORIZON + 14); ctx.stroke();
  }
  function strip(){
    var g = ctx.createLinearGradient(0, 78, 0, H);
    g.addColorStop(0, '#e0c48f'); g.addColorStop(.5, '#c9a267'); g.addColorStop(1, '#a87c45');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(352, 78); ctx.lineTo(476, 78); ctx.lineTo(672, H); ctx.lineTo(196, H);
    ctx.closePath(); ctx.fill();

    ctx.fillStyle = 'rgba(110,76,36,.14)';
    ctx.beginPath(); ctx.ellipse(470, 150, 120, 22, 0, 0, 7); ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(340, 84); ctx.lineTo(486, 84); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.moveTo(300, 170); ctx.lineTo(650, 170); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(330, 170); ctx.lineTo(330, 186); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(620, 170); ctx.lineTo(620, 186); ctx.stroke();
  }
  function shadow(x, y, w, a){
    ctx.save(); ctx.globalAlpha = a == null ? .28 : a;
    ctx.fillStyle = '#04150c';
    ctx.beginPath(); ctx.ellipse(x, y, w, w * .26, 0, 0, 7); ctx.fill();
    ctx.restore();
  }

  function bowler(x, y, moving){
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = '#16283a';
    ctx.save(); ctx.rotate(moving ? -.18 : -.05); ctx.fillRect(-3.5, -34, 6, 34); ctx.restore();
    ctx.save(); ctx.rotate(.22); ctx.fillRect(-2, -34, 6, 34); ctx.restore();
    ctx.fillStyle = '#1f4a68';
    ctx.beginPath();
    ctx.moveTo(-9, -34); ctx.lineTo(-7, -58); ctx.lineTo(8, -58); ctx.lineTo(10, -34);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#1f4a68'; ctx.lineWidth = 4.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(6, -54); ctx.lineTo(16, -74); ctx.stroke();
    ctx.fillStyle = '#c79b74';
    ctx.beginPath(); ctx.arc(0, -63, 5, 0, 7); ctx.fill();
    ctx.restore();
  }
  function batter(swing){
    ctx.save(); ctx.translate(BAT_X, CREASE_Y);
    ctx.fillStyle = '#f4f8fc';
    ctx.fillRect(-9, -46, 8, 46);
    ctx.fillRect(1, -46, 8, 46);
    ctx.fillStyle = '#1d5a7f';
    ctx.beginPath();
    ctx.moveTo(-11, -46); ctx.lineTo(-9, -76); ctx.lineTo(10, -76); ctx.lineTo(12, -46);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#0f2d45';
    ctx.beginPath(); ctx.arc(1, -84, 9, Math.PI, 0); ctx.fill();
    ctx.fillRect(-8, -84, 19, 5);
    ctx.strokeStyle = '#cfdae6'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(10, -80); ctx.lineTo(12, -73); ctx.stroke();
    ctx.save();
    ctx.translate(9, -62);
    ctx.rotate(swing);
    ctx.strokeStyle = '#d9b27a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(6, -34); ctx.stroke();
    ctx.fillStyle = '#e6cfa4';
    ctx.beginPath();
    ctx.moveTo(4, -34); ctx.lineTo(11, -34); ctx.lineTo(12, -50); ctx.lineTo(3, -50);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.restore();
  }
  function stumps(broken, u){
    ctx.save(); ctx.translate(ST_X, CREASE_Y);
    ctx.strokeStyle = '#f7f1e2'; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
    for(var i = -1; i <= 1; i++){
      ctx.beginPath();
      if(broken){
        var f = Math.min(1, u) * 26;
        ctx.moveTo(i * 8, 0);
        ctx.lineTo(i * 8 + i * f * .6, -52 + f);
      } else {
        ctx.moveTo(i * 8, 0); ctx.lineTo(i * 8, -54);
      }
      ctx.stroke();
    }
    if(!broken){
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(-9, -54); ctx.lineTo(9, -54); ctx.stroke();
    }
    ctx.restore();
  }

  function flight(d){
    return d === 'short' ? { bx: 400, by: 120, peak: 44 }
         : d === 'good'  ? { bx: 470, by: 148, peak: 30 }
         :                 { bx: 522, by: 166, peak: 16 };
  }
  function ballAt(s, u){
    var f = flight(s.d), out = s.out;
    if(u < .24) return { x: 236 + (u / .24) * 56, y: 104 };
    if(u < .48){
      var k = (u - .24) / .24;
      return { x: REL.x + (f.bx - REL.x) * k,
               y: REL.y + (f.by - REL.y) * k - Math.sin(k * Math.PI) * 26 };
    }
    if(u < .60){
      var k2 = (u - .48) / .12;
      var lift = Math.sin(k2 * Math.PI) * f.peak;
      return { x: f.bx + (CONTACT.x - f.bx) * k2, y: f.by - lift };
    }
    if(u < .66) return { x: CONTACT.x, y: CONTACT.y };

    var k3 = (u - .66) / .34;
    if(out.wicket && out.wicketType === 'bowled'){
      return { x: CONTACT.x - 10 + (ST_X - CONTACT.x + 10) * Math.min(1, k3 * 2.2), y: CONTACT.y + 26 * k3 };
    }
    if(out.wicket){
      return { x: CONTACT.x + 120 * k3, y: CONTACT.y - 60 * Math.sin(k3 * Math.PI) - 40 * k3 };
    }
    if(out.runs >= 6) return { x: CONTACT.x + 340 * k3, y: CONTACT.y - 60 * k3 - 260 * k3 * k3 };
    if(out.runs === 4) return { x: CONTACT.x + 360 * k3, y: CONTACT.y - 26 * k3 };
    return { x: CONTACT.x + 110 * k3, y: 168 + 5 * Math.sin(k3 * 5) };
  }

  function draw(now){
    ctx.clearRect(0, 0, W, H);
    backdrop(); field(); strip();

    var s = seq, u = s ? Math.min(1, (now - t0) / s.dur) : 0;

    shadow(150, 96, 9, .18);
    var bx = BOWL_X + (s && u < .24 ? (u / .24) * 54 : 54);
    shadow(bx, BOWL_Y, 12, .24);
    bowler(bx, BOWL_Y, !!(s && u < .24));

    var swing = 0;
    if(s && u > .46 && u < .72) swing = -0.9 + ((u - .46) / .26) * 2.5;
    batter(swing);
    shadow(BAT_X, CREASE_Y + 2, 22, .3);
    stumps(!!(s && s.out && s.out.wicket && s.out.wicketType === 'bowled' && u > .68), (u - .68) / .32);

    if(s){
      var p = ballAt(s, u);
      if(u > .24 && u < .68){
        for(var i = 1; i <= 5; i++){
          var q = ballAt(s, Math.max(.24, u - i * .012));
          ctx.globalAlpha = .26 - i * .045;
          ctx.fillStyle = '#ffd9b0';
          ctx.beginPath(); ctx.arc(q.x, q.y, 6 - i * .8, 0, 7); ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      if(u > .64 && u < .72 && s.out && (s.out.runs >= 4 || s.out.wicket)){
        ctx.save();
        ctx.globalAlpha = .5;
        ctx.strokeStyle = s.out.wicket ? '#ff6b6b' : '#ffe08a';
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(CONTACT.x, CONTACT.y, 8 + (u - .64) * 300, 0, 7); ctx.stroke();
        ctx.restore();
      }
      shadow(p.x, 172, 6, .2);
      ctx.fillStyle = '#c0272d';
      ctx.beginPath(); ctx.arc(p.x, p.y, 6, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.arc(p.x, p.y, 3.4, .4, 2.3); ctx.stroke();
    }
  }

  function play(d, sh, out, dur, onContact){
    seq = { d:d, s:sh, out:out, dur: dur || 1650 };
    t0 = performance.now();
    if(onContact) setTimeout(onContact, seq.dur * 0.66);
    return new Promise(function(res){ setTimeout(res, seq.dur); });
  }
  function idle(){ seq = null; }

  return { mount: mount, resize: resize, play: play, idle: idle };
})();
