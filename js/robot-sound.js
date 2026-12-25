/* The robot workshop: the sounds of the exercises. They are made in the browser, there are no sound files.
   Every sound belongs to something that happens on the robot, so that the ear learns it too: a relay that closes, a contactor, motors, a fuse.
   P.robotSound
     play(name, wait)          one sound of Kit().SET, `wait` seconds from now
     turn(d, was, is, o)       what is heard when switches move. was, is: { s: the switches, r: solve() of robot-volt.js }. o.wave: when each wire lights up (ms), o.at: wait.
                               It sounds only what really changed in the circuit: a relay with a broken wire stays silent, in "Find the fault" too
     frame(motors, stuck)      on every picture: the hum of the motors, { motor: speed }, and of a motor that cannot turn
     hold(name, level)         a sound that lasts while a button is pressed: solder, gun, strain. hold(null) ends it
     quiet()                   everything that still sounds fades out: another exercise, or the page was left
     on(), set(v)              one setting with the building by hand: `sound` in pico.robot.ui */
(function (P) {
  'use strict';
  var B = function (he, en) { return { he: he, en: en }; };

  /* ================= the instruments, on any audio context (the tests draw them without a loudspeaker) ================= */
  function Kit(ac, bus) {
    var sr = ac.sampleRate, white = ac.createBuffer(1, sr * 2, sr), w = white.getChannelData(0), i;
    for (i = 0; i < w.length; i++) w[i] = Math.random() * 2 - 1;
    function near(f) { return f * (0.98 + Math.random() * 0.04); }                    // no two clicks are the same
    function shape(t, ms, vol, a) { var g = ac.createGain(), e = t + ms / 1000; a = Math.min(a || 0.0015, ms / 2000); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(0.0001, e); g.connect(bus()); return g; }
    /* a note that dies away, from f to `to` */
    function tone(t, f, ms, vol, type, to, a) { var o = ac.createOscillator(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + ms / 1000); o.connect(shape(t, ms, vol, a)); o.start(t); o.stop(t + ms / 1000 + 0.02); }
    /* a rush of air or metal: noise through a filter */
    function rush(t, ms, f, q, vol, type, to, a) { var s = ac.createBufferSource(), l = ac.createBiquadFilter(); s.buffer = white; s.loop = true; l.type = type || 'bandpass'; l.Q.value = q; l.frequency.setValueAtTime(f, t); if (to) l.frequency.exponentialRampToValueAtTime(to, t + ms / 1000); s.connect(l); l.connect(shape(t, ms, vol, a)); s.start(t, Math.random() * 1.5); s.stop(t + ms / 1000 + 0.02); }
    /* a case or a piece of metal that was struck */
    function ring(t, fs, ms, vol) { fs.forEach(function (f, n) { tone(t, near(f), ms / (1 + n * 0.45), vol / (1 + n * 0.7)); }); }
    /* many small cracks one after the other, denser at the start or at the end */
    function crackle(t, s, n, vol, late) { for (var k = 0; k < n; k++) { var u = Math.random(); u = late ? Math.sqrt(u) : u * u; rush(t + u * s, 5 + Math.random() * 14, 1800 + Math.random() * 4200, 1.2, vol * (0.3 + Math.random() * 0.7)); } }
    function notes(t, l, ms, vol, gap) { l.forEach(function (f, n) { tone(t + n * gap, f, ms, vol, 'triangle', 0, 0.008); }); }

    var SET = {
      /* the switches */
      breaker: function (t) { rush(t, 16, 1500, 0.8, 0.8); ring(t, [330, 690, 1280], 75, 0.34); rush(t + 0.042, 14, 2300, 0.9, 0.55); ring(t + 0.042, [240, 520], 90, 0.3); },
      breakerOff: function (t) { rush(t, 18, 1100, 0.8, 0.8); ring(t, [250, 540, 980], 85, 0.36); },
      power: function (t) { rush(t, 10, 2400, 1, 0.6); ring(t, [620, 1350], 45, 0.24); },
      powerOff: function (t) { rush(t, 10, 1800, 1, 0.6); ring(t, [480, 1050], 45, 0.24); },
      plug: function (t) { rush(t, 90, 900, 0.8, 0.25, 'bandpass', 2200, 0.05); rush(t + 0.085, 14, 1700, 0.8, 0.8); ring(t + 0.085, [260, 610], 80, 0.34); },
      unplug: function (t) { rush(t, 60, 2000, 0.8, 0.3, 'bandpass', 800, 0.02); ring(t + 0.05, [340, 760], 60, 0.32); rush(t + 0.05, 10, 1500, 0.8, 0.6); },
      estop: function (t) { rush(t, 20, 900, 0.7, 0.9); ring(t, [150, 310, 640], 120, 0.48); },
      estopUp: function (t) { rush(t, 8, 3000, 1.2, 0.4); rush(t + 0.05, 8, 3300, 1.2, 0.4); rush(t + 0.11, 14, 1700, 0.9, 0.6); ring(t + 0.11, [430, 900], 70, 0.26); },
      start: function (t) { rush(t, 8, 2800, 1, 0.55); ring(t, [820, 1700], 35, 0.2); },
      startUp: function (t) { rush(t, 7, 3400, 1, 0.35); ring(t, [1050, 2100], 28, 0.13); },
      flip: function (t) { rush(t, 8, 3200, 1.1, 0.5); ring(t, [1250, 2600], 32, 0.2); },
      /* what answers inside the robot */
      relay: function (t) { rush(t, 9, 4300, 1, 0.85); ring(t, [1650, 3050], 38, 0.32); rush(t + 0.014, 7, 3600, 1, 0.5); },
      relayOff: function (t) { rush(t, 9, 3100, 1, 0.65); ring(t, [1200, 2350], 34, 0.24); },
      contactor: function (t) { tone(t, 118, 150, 0.55, 'sine', 58); ring(t, [205, 430, 910, 1650], 120, 0.4); rush(t, 22, 1500, 0.7, 0.9); rush(t + 0.021, 10, 2600, 1, 0.4); },
      contactorOff: function (t) { tone(t, 92, 120, 0.55, 'sine', 52); ring(t, [170, 365, 720], 90, 0.32); rush(t, 18, 1000, 0.7, 0.7); },
      wake: function (t) { notes(t, [587, 880], 170, 0.17, 0.085); },
      link: function (t) { notes(t, [1175, 1568], 90, 0.13, 0.07); },
      sleep: function (t) { tone(t, 700, 300, 0.17, 'triangle', 210, 0.01); },
      radioOn: function (t) { notes(t, [988, 1319], 90, 0.15, 0.1); },
      radioOff: function (t) { notes(t, [1319, 880], 110, 0.15, 0.11); },
      /* the multimeter */
      dial: function (t) { rush(t, 8, 2600, 0.9, 0.6); tone(t, 1100, 45, 0.2, 'triangle', 260); },
      probe: function (t) { rush(t, 5, 5200, 1.2, 0.4); ring(t, [2650, 4300, 6100], 55, 0.13); },
      beep: function (t) { var o = ac.createOscillator(), g = ac.createGain(); o.type = 'square'; o.frequency.value = 2300; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.075, t + 0.01); g.gain.setValueAtTime(0.075, t + 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.44); o.connect(g); g.connect(bus()); o.start(t); o.stop(t + 0.46); },
      err: function (t) { [0, 0.13, 0.26].forEach(function (q) { tone(t + q, 1650, 110, 0.15, 'square', 0, 0.004); }); },
      /* what goes wrong */
      spark: function (t) { rush(t, 90, 2600, 0.5, 0.62, 'highpass'); tone(t, 210, 90, 0.4, 'sawtooth', 50); rush(t, 260, 500, 0.6, 0.45, 'lowpass', 90); crackle(t + 0.05, 0.5, 14, 0.6); },
      sizzle: function (t) { rush(t, 2600, 4200, 0.6, 0.2, 'bandpass', 1500, 0.35); rush(t, 1900, 900, 0.7, 0.13, 'bandpass', 400, 0.2); crackle(t, 2.3, 34, 0.5); },
      cook: function (t) { rush(t, 3700, 2400, 0.6, 0.17, 'bandpass', 5200, 1.7); crackle(t + 0.3, 3.2, 40, 0.45, true); },
      blow: function (t) { rush(t, 30, 3200, 0.6, 1); tone(t, 1500, 55, 0.4, 'triangle', 160); ring(t, [2900, 4700], 160, 0.12); tone(t, 170, 90, 0.4, 'sine', 70); },
      snap: function (t) { rush(t, 14, 2600, 0.7, 0.95); tone(t, 2100, 80, 0.26, 'triangle', 280); rush(t + 0.025, 120, 3300, 2.2, 0.2, 'bandpass', 1300); },
      /* the hands: a wire, a tool */
      pick: function (t) { rush(t, 7, 3800, 1, 0.5); tone(t, 880, 60, 0.2, 'triangle'); },
      join: function (t) { rush(t, 70, 1300, 0.9, 0.22, 'bandpass', 2600, 0.045); rush(t + 0.075, 9, 2300, 1, 0.75); ring(t + 0.075, [640, 1420], 50, 0.28); },
      pull: function (t) { rush(t, 80, 2400, 0.9, 0.24, 'bandpass', 900, 0.02); tone(t + 0.06, 420, 60, 0.26, 'sine', 170); },
      metal: function (t) { ring(t, [1900, 3150, 4700], 110, 0.17); rush(t, 6, 4600, 1, 0.4); },
      strip: function (t) { rush(t, 12, 2100, 1, 0.55); rush(t + 0.05, 190, 850, 1.3, 0.5, 'bandpass', 3900, 0.13); rush(t + 0.24, 10, 2900, 0.9, 0.6); },
      slide: function (t) { rush(t, 280, 1500, 0.8, 0.34, 'bandpass', 2700, 0.12); },
      ratchet: function (t) { rush(t, 9, 2700, 1, 0.9); ring(t, [1150, 2300], 34, 0.3); },
      crimped: function (t) { rush(t, 12, 1700, 0.8, 0.85); ring(t, [520, 1100, 2100], 90, 0.32); rush(t + 0.09, 10, 2600, 1, 0.45); ring(t + 0.09, [780, 1600], 60, 0.18); },
      lever: function (t) { rush(t, 12, 1900, 0.8, 0.85); ring(t, [720, 1560], 55, 0.32); },
      thud: function (t) { tone(t, 165, 130, 0.6, 'sine', 78); rush(t, 26, 700, 0.7, 0.5); },
      pop: function (t) { tone(t, 310, 90, 0.55, 'sine', 105); rush(t, 60, 2300, 0.8, 0.5, 'bandpass', 900); },
      /* the exercise answers */
      good: function (t) { notes(t, [660, 880], 210, 0.19, 0.1); },
      win: function (t) { notes(t, [523, 659, 784, 1047], 280, 0.19, 0.12); },
      no: function (t) { tone(t, 262, 190, 0.36, 'triangle', 185, 0.008); },
      so: function (t) { tone(t, 494, 230, 0.17, 'triangle', 0, 0.01); }
    };

    /* ---------- sounds that last. Each: set(level), end() ---------- */
    function lasting(make) {
      var g = ac.createGain(), src = []; g.gain.value = 0.0001; g.connect(bus());
      function osc(type, f, vol, to) { var o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.value = f; v.gain.value = vol; o.connect(v); v.connect(to || g); o.start(); src.push(o); return o; }
      function air(type, f, q, vol) { var s = ac.createBufferSource(), l = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = white; s.loop = true; l.type = type; l.frequency.value = f; l.Q.value = q; v.gain.value = vol; s.connect(l); l.connect(v); v.connect(g); s.start(0, Math.random() * 1.5); src.push(s); return l; }
      function low(f) { var l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = f; l.connect(g); return l; }
      function to(p, v, tau) { p.cancelScheduledValues(ac.currentTime); p.setTargetAtTime(v, ac.currentTime, tau); }
      var set = make({ osc: osc, air: air, low: low, to: to, g: g });
      return { set: set, end: function (tau) { to(g.gain, 0, tau || 0.05); var e = ac.currentTime + (tau || 0.05) * 7; src.forEach(function (s) { s.stop(e); }); setTimeout(function () { g.disconnect(); }, (tau || 0.05) * 7000 + 100); } };
    }
    var LAST = {
      /* a motor with its gear. v: the speed, 1 = 40%, as in the first program */
      motor: function (n) { return lasting(function (m) {
        var l = m.low(900), a = m.osc('sawtooth', 48, 0.36, l), b = m.osc('triangle', 300, 0.13), c = m.osc('sine', 610, 0.06), h = m.air('bandpass', 900, 1.1, 0.34);
        return function (v, share) { v = Math.abs(v); var f = (44 + 52 * v) * (1 + n * 0.013); m.to(a.frequency, f, 0.09); m.to(b.frequency, f * 6.1, 0.09); m.to(c.frequency, f * 12.4, 0.09); m.to(h.frequency, 500 + 520 * v, 0.09); m.to(m.g.gain, v < 0.02 ? 0 : (0.2 + 0.2 * Math.min(1.6, v)) * share, v < 0.02 ? 0.12 : 0.07); };
      }); },
      /* a motor that gets current and cannot turn */
      stall: function () { return lasting(function (m) { var l = m.low(620), a = m.osc('sawtooth', 58, 0.6, l); m.osc('square', 29, 0.25, l); m.air('bandpass', 420, 2, 0.4); return function (v) { m.to(a.frequency, 58 - 10 * v, 0.8); m.to(m.g.gain, 0.3 + 0.18 * v, 0.25); }; }); },
      solder: function () { return lasting(function (m) { var h = m.air('bandpass', 3800, 0.8, 0.8); m.air('highpass', 6500, 0.5, 0.18); return function (v) { m.to(h.frequency, 4300 - 2200 * v, 0.2); m.to(m.g.gain, 0.03 + 0.17 * Math.min(1, v * 1.3), 0.12); }; }); },
      gun: function () { return lasting(function (m) { m.air('lowpass', 1300, 0.5, 0.4); m.air('bandpass', 3000, 0.7, 0.12); m.osc('triangle', 178, 0.1); return function () { m.to(m.g.gain, 0.42, 0.1); }; }); },
      strain: function () { return lasting(function (m) { var l = m.low(1500), o = m.osc('sawtooth', 70, 0.26, l), h = m.air('bandpass', 700, 4, 1.4); return function (v) { m.to(o.frequency, 62 + 70 * v, 0.1); m.to(h.frequency, 600 + 1300 * v, 0.1); m.to(m.g.gain, 0.06 + 0.24 * v, 0.06); }; }); }
    };
    return { SET: SET, LAST: LAST };
  }

  /* ================= the player ================= */
  var ac = null, kit = null, main = null, bus = null, touched = -1e9, box = null, log = [], hum = {}, sig = '', held = null;
  function on() { return !box || box.ui().sound !== false; }
  function room() { bus = ac.createGain(); bus.connect(main); }
  function start() {
    if (ac === null) {
      try {
        ac = new (window.AudioContext || window.webkitAudioContext)(); main = ac.createGain(); main.gain.value = 0.8;
        var lid = ac.createDynamicsCompressor(); lid.threshold.value = -9; lid.ratio.value = 8; lid.attack.value = 0.002; lid.release.value = 0.12; main.connect(lid); lid.connect(ac.destination);
        room(); kit = Kit(ac, function () { return bus; });
      } catch (e) { ac = false; }
    }
    if (ac && ac.state !== 'running' && !document.hidden) { var p = ac.resume(); if (p && p.catch) p.catch(function () { /* not yet: the page was not touched */ }); }
    return ac;
  }
  /* a browser lets a page sound only after a touch. What was asked long before it is dropped, and does not burst out later */
  function ready() { return !!(ac && (ac.state === 'running' || performance.now() - touched < 900)); }
  function play(name, wait) {
    if (!on()) return; log.push(name); if (log.length > 400) log.shift();
    if (start() && ready()) kit.SET[name](ac.currentTime + 0.005 + (wait || 0));
  }
  function quiet() {
    hold(null); Object.keys(hum).forEach(function (k) { hum[k].end(0.06); }); hum = {}; sig = '';
    if (!ac) return; var b = bus; b.gain.setTargetAtTime(0, ac.currentTime, 0.03); setTimeout(function () { b.disconnect(); }, 260); room();
  }
  function hold(name, level) {
    if (held && held.k !== name) { held.v.end(0.04); held = null; }
    if (!name || !on() || !start() || ac.state !== 'running') return;
    if (!held) { log.push(name + '~'); held = { k: name, v: kit.LAST[name]() }; }
    held.v.set(level || 0);
  }
  function frame(m, stuck) {
    if (m && (document.body.classList.contains('fl-on') || !on())) m = stuck = null;
    var ks = m ? Object.keys(m).filter(function (k) { return m[k]; }).sort() : [], s = ks.map(function (k) { return k + Math.round(Math.abs(m[k]) * 40); }).join() + (stuck ? '|' + stuck : '');
    if (s === sig) return;
    if (s && (!start() || ac.state !== 'running')) return;                            // asked again on the next picture
    var was = sig; sig = s;
    Object.keys(hum).forEach(function (k) { if (k === '!' ? !stuck : ks.indexOf(k) < 0) { hum[k].end(k === '!' ? 0.05 : 0.13); delete hum[k]; } });
    ks.forEach(function (k, i) { if (!hum[k]) hum[k] = kit.LAST.motor(i); hum[k].set(m[k], 1 / Math.sqrt(ks.length)); });
    if (stuck) { if (!hum['!']) hum['!'] = kit.LAST.stall(); hum['!'].set(1); }
    if (!was !== !s) log.push(s ? 'motors~' : 'motors.');
  }

  function turn(d, was, is, o) {
    o = o || {}; var a = was.s, b = is.s, c0 = was.r.coils, c1 = is.r.coils, on0 = was.r.on, on1 = is.r.on, t0 = o.at || 0, end = t0, slept = false, robot = d.parts.some(function (p) { return P.robotElec.kindOf(p) === 'breaker'; });
    function say(n, t) { play(n, t); end = Math.max(end, t); }
    /* in the view of the current the sound waits for the light in the wires */
    function wait(id, least) { var q = 1e9; if (o.wave) d.wires.forEach(function (w) { if ((w.a[0] === id || w.b[0] === id) && o.wave[w.id] !== undefined) q = Math.min(q, o.wave[w.id] / 1000); }); return t0 + least + (q < 1e8 ? Math.min(2.6, q) : 0); }
    if (!!a.off !== !!b.off) say(b.off ? 'unplug' : 'plug', t0);
    if (!!a.breaker !== !!b.breaker) say((robot ? 'breaker' : 'power') + (b.breaker ? '' : 'Off'), t0);
    if (!!a.estop !== !!b.estop) say(b.estop ? 'estop' : 'estopUp', t0);
    if (!!a.start !== !!b.start) say(b.start ? 'start' : 'startUp', t0);
    d.parts.forEach(function (p) {
      var k = P.robotElec.kindOf(p), id = p.id;
      if (k === 'relay' || k === 'contactor') { if (c1[id] && !c0[id]) say(k, wait(id, k === 'relay' ? 0.07 : 0.13)); else if (c0[id] && !c1[id]) say(k + 'Off', t0 + (k === 'relay' ? 0.05 : 0.09)); }
      if (k === 'pico' || k === 'receiver') { if (on1[id] && !on0[id]) say(k === 'pico' ? 'wake' : 'link', wait(id, k === 'pico' ? 0.16 : 0.42)); else if (on0[id] && !on1[id] && !slept) { slept = true; say('sleep', t0 + 0.12); } }
    });
    return end;
  }

  ['pointerdown', 'pointerup', 'keydown', 'click'].forEach(function (n) { document.addEventListener(n, function () { touched = performance.now(); if (ac && ac.state !== 'running' && on()) start(); }, true); });
  document.addEventListener('visibilitychange', function () { if (!ac) return; if (document.hidden) ac.suspend(); else if (on()) start(); });

  P.robotSound = {
    play: play, turn: turn, frame: frame, hold: hold, quiet: quiet, on: on, wake: function () { if (on()) start(); }, use: function (b) { box = b; },
    set: function (v) { var u = box && box.ui(); if (!u) return; u.sound = v; box.saveUi(u); if (!v) quiet(); else play('dial'); },
    text: { on: B('הצלילים פועלים. לחיצה משתיקה', 'Sounds are on. Tap to mute'), off: B('הצלילים מושתקים. לחיצה מפעילה', 'Sounds are muted. Tap to turn on') },
    /* for the tests */
    _: { Kit: Kit, log: log, state: function () { return { ctx: ac ? ac.state : '' + ac, hum: Object.keys(hum), held: held && held.k }; } }
  };
})(window.PICO);
