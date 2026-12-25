/* The robot workshop: the electricity itself. No drawing in this file.
   The wired design becomes a real circuit: sources, contacts, coils and loads with their resistances. From it come
   - solve(d, sw)            the voltage of every terminal, the current in every wire and its direction, and which coils, boards and motors work
   - meter(d, sw, mode, a, b)   what a multimeter shows between two terminals
   - FAULTS, spoil()         one hidden fault in a design that works, for "Find the fault"
   - tasks(d)                the measurements to practise. They are the ones that are done later on the real robot (robot-code.js)
   sw: { off: the XT90 is open, breaker, estop, start, go: -1 | 0 | 1, hold, coils: the coils that were closed a moment ago,
         by: { motor: -1..1 }, in place of go: the command that the program gives to every motor } */
(function (P) {
  'use strict';
  var E = P.robotElec, B = function (he, en) { return { he: he, en: en }; };
  var BAT = 26.4, PSU = 24, DUTY = 0.4;                                      // a rested LiFePO4 battery, a bench supply, and the speed that program 3 starts with
  var LINE = { '10': 0.003, '14': 0.008, '18': 0.02, '24': 0.08 };           // the resistance of a wire, about. It only decides how parallel wires share the current
  function key(p, t) { return p + '.' + t; }
  function finder() { var up = {}; function root(k) { if (up[k] === undefined) up[k] = k; while (up[k] !== k) { up[k] = up[up[k]]; k = up[k]; } return k; } return { root: root, tie: function (a, b) { up[root(a)] = root(b); } }; }
  /* n equations: M x = r */
  function linear(M, r) {
    var n = r.length, i, j, k;
    for (i = 0; i < n; i++) {
      var p = i; for (j = i + 1; j < n; j++) if (Math.abs(M[j][i]) > Math.abs(M[p][i])) p = j;
      if (p !== i) { var t = M[i]; M[i] = M[p]; M[p] = t; t = r[i]; r[i] = r[p]; r[p] = t; }
      if (Math.abs(M[i][i]) < 1e-30) continue;
      for (j = i + 1; j < n; j++) { var f = M[j][i] / M[i][i]; if (!f) continue; for (k = i; k < n; k++) M[j][k] -= f * M[i][k]; r[j] -= f * r[i]; }
    }
    for (i = n - 1; i >= 0; i--) { var s = r[i]; for (j = i + 1; j < n; j++) s -= M[i][j] * r[j]; r[i] = Math.abs(M[i][i]) < 1e-30 ? 0 : s / M[i][i]; }
    return r;
  }

  /* what the program of the Pico does with every pin. It is written for the right wiring, so a design with a hidden fault keeps the roles of the healthy one */
  function roles(d) {
    var W = E.wiring(d), out = [];
    W.drivers.forEach(function (q) {
      if (!q.motors.length) return;
      q.c.sig.forEach(function (t) { var g = q.s[t].io[0]; if (g) out.push({ pin: [g.part, g.t], to: [q.id, t], m: q.motors[0], as: q.c.pwm.indexOf(t) >= 0 ? 'pwm' + (q.c.dir ? '' : q.c.pwm.indexOf(t)) : t === q.c.dir ? 'dir' : 'en' }); });
    });
    W.receivers.forEach(function (r) { r.ibus.forEach(function (g) { out.push({ pin: [g.part, g.t], from: [r.id, 'IBUSS'], as: 'bus' }); }); });
    return out;
  }

  /* the contacts that are closed now, as pairs of terminals */
  function contacts(d, sw, coils) {
    var out = [], bad = d.fail || {};
    d.parts.forEach(function (p) {
      var k = E.kindOf(p); if (!k) return;
      if (!bad[p.id] || bad[p.id] === 'coil') (E.KINDS[k].join || []).forEach(function (j) {
        var w = j[2];
        if (k === 'xt90' && sw.off) return;
        if ((w === 'breaker' && !sw.breaker) || (w === 'estop' && sw.estop) || (w === 'pressed' && !sw.estop) || (w === 'start' && !sw.start) || (w === 'coil' && !coils[p.id]) || (w === 'rest' && coils[p.id])) return;
        out.push({ a: key(p.id, j[0]), b: key(p.id, j[1]), r: 0.001, part: p.id });
      });
      if (k === 'buck' && bad[p.id]) out.push({ a: key(p.id, 'INM'), b: key(p.id, 'OUTM'), r: 0.001, part: p.id });       // a dead converter still joins its two minus wires
      if (k === 'pico') { var last = null; Object.keys(E.terms(p)).forEach(function (t) { if (!E.term(p, t).gnd) return; if (last) out.push({ a: key(p.id, last), b: key(p.id, t), r: 0.001, part: p.id }); last = t; }); }
      if (k === 'receiver') ['P', 'M'].forEach(function (r) { ['CH2', 'CH3', 'CH4', 'CH5', 'CH6', 'BVCC', 'IBUS', 'SENS'].forEach(function (c) { out.push({ a: key(p.id, 'CH1' + r), b: key(p.id, c + r), r: 0.001, part: p.id }); }); });
    });
    return out;
  }
  function gndOf(p) { var T = E.terms(p); return Object.keys(T).filter(function (t) { return T[t].gnd; })[0]; }

  /* one picture of the circuit: nets, what lies between them, and the voltages. `add`: more loads or sources, such as the multimeter */
  function circuit(d, joins, items) {
    var f = finder(), nets = {}, list = [], ground = null;
    joins.forEach(function (j) { f.tie(j.a, j.b); });
    (d.wires || []).forEach(function (w) { f.tie(key(w.a[0], w.a[1]), key(w.b[0], w.b[1])); });
    function net(k) { var r = f.root(k); if (nets[r] === undefined) { nets[r] = list.length; list.push(r); } return nets[r]; }
    items.forEach(function (q) { q.i = net(q.a); q.j = net(q.b); });
    d.parts.forEach(function (p) { var k = E.kindOf(p); if (ground === null && (k === 'battery' || k === 'psu')) ground = net(key(p.id, 'N')); });
    var n = list.length, M = [], r = [];
    for (var a = 0; a < n; a++) { M.push(new Float64Array(n)); M[a][a] = 1e-9; r.push(0); }
    if (ground !== null) M[ground][ground] += 1e3;
    items.forEach(function (q) {
      if (q.i === q.j) return;
      var g = 1 / q.r; M[q.i][q.i] += g; M[q.j][q.j] += g; M[q.i][q.j] -= g; M[q.j][q.i] -= g;
      if (q.e) { r[q.i] += q.e * g; r[q.j] -= q.e * g; }
    });
    var V = n ? linear(M, r) : [];
    items.forEach(function (q) { q.v = V[q.i] - V[q.j]; q.amp = (q.v - (q.e || 0)) / q.r; });          // amp: what flows into the item at its first terminal
    return { root: f.root, at: function (k) { var x = nets[f.root(k)]; return x === undefined ? 0 : V[x]; }, known: function (k) { return nets[f.root(k)] !== undefined; }, same: function (x, y) { return f.root(x) === f.root(y); }, ground: ground === null ? null : list[ground], items: items };
  }
  /* the current in every wire: inside one net, from what goes in and out at each terminal */
  function share(d, joins, C) {
    var byNet = {}, amps = {};
    function put(a, b, r, id) { var k = C.root(a); (byNet[k] = byNet[k] || []).push({ a: a, b: b, r: r, id: id }); }
    joins.forEach(function (j) { put(j.a, j.b, j.r); });
    (d.wires || []).forEach(function (w) { amps[w.id] = 0; put(key(w.a[0], w.a[1]), key(w.b[0], w.b[1]), LINE[w.g] || 0.02, w.id); });
    var inj = {}; C.items.forEach(function (q) { if (q.i === q.j) return; inj[q.a] = (inj[q.a] || 0) - q.amp; inj[q.b] = (inj[q.b] || 0) + q.amp; });
    Object.keys(byNet).forEach(function (k) {
      var ed = byNet[k], id = {}, n = 0;
      ed.forEach(function (e) { [e.a, e.b].forEach(function (t) { if (id[t] === undefined) id[t] = n++; }); });
      if (!Object.keys(id).some(function (t) { return Math.abs(inj[t] || 0) > 1e-7; })) return;
      var M = [], r = [], i; for (i = 0; i < n; i++) { M.push(new Float64Array(n)); r.push(0); }
      ed.forEach(function (e) { var g = 1 / e.r, a = id[e.a], b = id[e.b]; M[a][a] += g; M[b][b] += g; M[a][b] -= g; M[b][a] -= g; });
      Object.keys(id).forEach(function (t) { r[id[t]] = inj[t] || 0; });
      M[0][0] += 1e6; linear(M, r);
      ed.forEach(function (e) { if (e.id) amps[e.id] = (r[id[e.a]] - r[id[e.b]]) / e.r; });
    });
    return amps;
  }

  /* what stands between the contacts. on: which boards are awake now */
  function parts(d, sw, on, prog) {
    var out = [], bad = d.fail || {}, by = {};
    function load(a, b, r, tag) { out.push({ a: a, b: b, r: r, tag: tag }); }
    function source(a, b, e, r, tag) { out.push({ a: a, b: b, r: r, e: e, tag: tag }); }
    d.parts.forEach(function (p) {
      var k = E.kindOf(p), id = p.id; if (!k) return; by[id] = p;
      function t(x) { return key(id, x); }
      if (k === 'battery' && !on.cold) source(t('P'), t('N'), BAT, 0.02, 'src');
      if (k === 'psu' && !on.cold && sw.breaker) source(t('P'), t('N'), PSU, 0.05, 'src');
      if (k === 'contactor' && bad[id] !== 'coil') load(t('A1'), t('A2'), 60, 'coil:' + id);
      if (k === 'relay' && bad[id] !== 'coil') load(t('A1'), t('A2'), 650, 'coil:' + id);
      if (k === 'buck') { load(t('INP'), t('INM'), on[id] ? 1700 : 1e5); if (on[id]) source(t('OUTP'), t('OUTM'), 5.05, 0.05); else load(t('OUTP'), t('OUTM'), 2e4); }
      if (k === 'pico') { var g = gndOf(p); load(t('P39'), t(g), on[id] ? 125 : 3e4); load(t('P40'), t(g), on[id] ? 2e3 : 3e4); if (on[id]) source(t('P36'), t(g), 3.3, 1); }
      if (k === 'receiver') { load(t('CH1P'), t('CH1M'), on[id] ? 100 : 3e4); if (on[id]) source(t('IBUSS'), t('CH1M'), 3.2, 1000); }
      if (k === 'motor') load(t('MP'), t('MM'), on.cold ? 0.6 : 3.4, 'motor:' + id);
      (E.CHANNELS[k] || []).forEach(function (c, i) {
        var q = on[id + '#' + i] || {}, lo = t(c.dir ? 'BM' : 'GND');
        if (!i) load(t('BP'), t('BM'), on.cold ? 2e4 : 3000);
        if (!i && E.term(p, 'VCC')) load(t('VCC'), t('GND'), on.cold ? 2e4 : 1000);
        c.sig.forEach(function (s) { load(t(s), t('GND'), 1e4); });
        if (q.on) { source(t(c.m[0]), t('BM'), q.way > 0 ? q.duty * q.vb : 0, 0.02, 'out'); source(t(c.m[1]), t('BM'), q.way < 0 ? q.duty * q.vb : 0, 0.02, 'out'); if (q.way && q.amp) load(t('BP'), t('BM'), q.vb / (q.duty * q.amp)); }
        else { load(t(c.m[0]), t('BM'), 4.7e4); load(t(c.m[1]), t('BM'), 4.7e4); }
      });
    });
    if (!on.cold) prog.forEach(function (r) {
      var p = by[r.pin[0]]; if (!p || !on[p.id]) return;
      if (r.as === 'bus') { load(key(p.id, r.pin[1]), key(p.id, gndOf(p)), 4.7e4); return; }
      var each = on.go && typeof on.go === 'object', go = each ? on.go[r.m] || 0 : on.go || 0, du = 3.3 * (each ? Math.min(1, Math.abs(go)) : DUTY);
      var v = r.as === 'en' ? (each && !on.go.en ? 0 : 3.3) : r.as === 'dir' ? (go > 0 ? 3.3 : 0) : r.as === 'pwm' ? (go ? du : 0) : r.as === 'pwm0' ? (go > 0 ? du : 0) : go < 0 ? du : 0;
      source(key(p.id, r.pin[1]), key(p.id, gndOf(p)), v, 50, 'sig');
    });
    return out;
  }

  function solve(d, sw, opt) {
    opt = opt || {};
    var prog = opt.prog || roles(d), coils = {}, on = {}, C, joins, turn = 0, moved = true, bad = d.fail || {}, sig, last = '';
    Object.keys(sw.coils || {}).forEach(function (k) { if (sw.coils[k]) coils[k] = true; });
    if (opt.on) Object.keys(opt.on).forEach(function (k) { on[k] = opt.on[k]; });
    while (moved && turn++ < 30) {
      joins = contacts(d, sw, coils); C = circuit(d, joins, parts(d, sw, on, prog));
      var next = {}, nc = {};
      function v(p, a, b) { return C.at(key(p, a)) - C.at(key(p, b)); }
      d.parts.forEach(function (p) {
        var k = E.kindOf(p), id = p.id;
        if (k === 'contactor' && bad[id] !== 'coil' && v(id, 'A1', 'A2') > 16) nc[id] = true;
        if (k === 'relay' && bad[id] !== 'coil' && Math.abs(v(id, 'A1', 'A2')) > 16) nc[id] = true;
        if (k === 'buck' && !bad[id] && v(id, 'INP', 'INM') > 8) next[id] = true;
        if (k === 'pico' && !bad[id] && Math.max(v(id, 'P39', gndOf(p)), v(id, 'P40', gndOf(p))) > 4) next[id] = true;
        if (k === 'receiver' && !bad[id] && v(id, 'CH1P', 'CH1M') > 4) next[id] = true;
      });
      /* the stick reaches the program only when the receiver is awake and its signal wire is whole */
      var heard = prog.some(function (r) { return r.as === 'bus' && next[r.pin[0]] && next[r.from[0]] && C.same(key(r.pin[0], r.pin[1]), key(r.from[0], r.from[1])); });
      next.go = sw.by ? (heard ? sw.by : {}) : heard ? sw.go || 0 : 0;
      d.parts.forEach(function (p) {
        (E.CHANNELS[E.kindOf(p)] || []).forEach(function (c, i) {
          var id = p.id, vb = v(id, 'BP', 'BM'), q = { on: vb > 7 && (!E.term(p, 'VCC') || v(id, 'VCC', 'GND') > 3) && c.en.every(function (t) { return v(id, t, 'GND') > 2; }), vb: vb, way: 0, amp: 0 };
          function high(t) { return v(id, t, 'GND') > (sw.by && c.pwm.indexOf(t) >= 0 ? 0.03 : 0.7); }
          q.duty = sw.by ? Math.min(1, Math.max.apply(null, c.pwm.map(function (t) { return v(id, t, 'GND'); })) / 3.28) : DUTY;
          if (q.on) q.way = c.dir ? (high(c.pwm[0]) && !(sw.hold) ? (high(c.dir) ? 1 : -1) : 0) : high(c.pwm[0]) ? 1 : high(c.pwm[1]) ? -1 : 0;
          if (q.way) { var o = on[id + '#' + i], amp = 0; C.items.forEach(function (x) { if (x.tag === 'out' && x.a === key(id, c.m[q.way > 0 ? 0 : 1])) amp = Math.max(0, -x.amp); }); q.amp = o && o.way === q.way ? amp : 0; }
          next[id + '#' + i] = q;
        });
      });
      sig = JSON.stringify([nc, next], function (k, x) { return typeof x === 'number' ? Math.round(x * 50) / 50 : x; });
      moved = sig !== last; last = sig; coils = nc; on = next;
    }
    var amps = share(d, joins, C), motors = {}, look = {}, short = false;
    C.items.forEach(function (q) { var t = q.tag || ''; if (t.indexOf('motor:') === 0) motors[t.slice(6)] = sw.by ? (Math.abs(q.v) > 0.4 ? Math.round(q.v / 2.64) / 10 : 0) : Math.abs(q.v) > 2 ? Math.sign(q.v) : 0; if (t === 'src' && q.i === q.j) short = true; });
    var g = C.ground, run = {}; if (sw.by) C.items.forEach(function (q) { if ((q.tag || '').indexOf('motor:') === 0) run[C.root(q.a)] = run[C.root(q.b)] = 1; });
    (d.wires || []).forEach(function (w) {
      var k = key(w.a[0], w.a[1]), u = C.at(k);
      if (run[C.root(k)]) { look[w.id] = u > 0.4 ? 'mot' : Math.abs(amps[w.id]) > 1e-3 ? '0' : 'off'; return; }
      look[w.id] = short && C.root(k) === g ? 'short' : u > 15 ? '24' : u > 7 ? 'mot' : u > 4 ? '5' : u > 0.7 ? 'sig' : g !== null && C.root(k) === g || Math.abs(amps[w.id]) > 1e-3 ? '0' : 'off';
    });
    return { at: C.at, same: C.same, coils: coils, on: on, start: !!sw.start, amps: amps, motors: motors, look: look, short: short, steady: !moved, joins: joins, prog: prog, items: C.items };
  }

  /* ---------- the multimeter ----------
     -> { t: 'V' | 'beep' | 'ohm' | 'live', v } . live: there is voltage in the circuit, and beep and resistance are measured only without it */
  function meter(d, sw, mode, a, b, opt) {
    opt = opt || {};
    var ka = key(a[0], a[1]), kb = key(b[0], b[1]), S = solve(d, sw, opt);
    if (mode === 'volt') {
      var items = parts(d, sw, S.on, S.prog); items.push({ a: ka, b: kb, r: 1e7, tag: 'meter' });
      var C = circuit(d, S.joins, items), v = C.at(ka) - C.at(kb);
      return { t: 'V', v: Math.abs(v) < 0.005 ? 0 : v };
    }
    var src = d.parts.filter(function (p) { var k = E.kindOf(p); return k === 'battery' || k === 'psu'; })[0], xt = d.parts.some(function (p) { return E.kindOf(p) === 'xt90'; });
    if (src && ((!sw.off && (E.kindOf(src) === 'battery' || sw.breaker)) || Math.abs(S.at(ka)) > 0.3 || Math.abs(S.at(kb)) > 0.3) && (xt || E.kindOf(src) === 'psu')) return { t: 'live' };
    var J = contacts(d, sw, {}), I = parts(d, sw, { cold: true }, S.prog); I.push({ a: ka, b: kb, r: 1e3, e: 1, tag: 'meter' });
    var Z = circuit({ parts: d.parts.filter(function (p) { return E.kindOf(p) !== 'battery' && E.kindOf(p) !== 'psu'; }), wires: d.wires }, J, I), m = I[I.length - 1], r;
    if (m.i === m.j) r = 0.2; else { var i = -m.amp; r = i > 1e-8 ? m.v / i + 0.2 : Infinity; }
    if (r > 2e7) r = Infinity;
    return mode === 'beep' ? { t: 'beep', v: r, on: r < 30 } : { t: 'ohm', v: r };
  }

  /* ---------- how far a wire is from the source, so that the wires light up one after the other ---------- */
  function depth(d, S) {
    var D = {}, moved = true, turn = 0, by = {};
    d.parts.forEach(function (p) { by[p.id] = p; var k = E.kindOf(p); if (k === 'battery' || k === 'psu') { D[key(p.id, 'P')] = 0; } });
    function to(k, v) { if (v < 1e6 && (D[k] === undefined || D[k] > v + 1e-6)) { D[k] = v; moved = true; } }
    function get(k) { return D[k] === undefined ? 1e9 : D[k]; }
    function coilAt(p) { return Math.min(get(key(p, 'A1')), 1e9); }
    while (moved && turn++ < 90) {
      moved = false;
      S.items.forEach(function (q) { if (q.tag !== 'src' && q.tag !== 'out' && Math.abs(q.amp) > 1e-4) to(q.b, get(q.a) + 0.6); });        // through a load, and back along the minus
      (d.wires || []).forEach(function (w) { if (S.look[w.id] === 'off') return; var a = key(w.a[0], w.a[1]), b = key(w.b[0], w.b[1]); to(b, get(a) + 1); to(a, get(b) + 1); });
      S.joins.forEach(function (j) {
        var k = E.kindOf(by[j.part]), late = k === 'contactor' || (k === 'relay' && S.coils[j.part] && S.start) ? coilAt(j.part) + 1.5 : 0;        // a relay that already holds itself waits for nothing
        to(j.b, Math.max(get(j.a), late) + 0.2); to(j.a, Math.max(get(j.b), late) + 0.2);
      });
      d.parts.forEach(function (p) {
        var k = E.kindOf(p), id = p.id;
        if (k === 'buck' && S.on[id]) to(key(id, 'OUTP'), get(key(id, 'INP')) + 1);
        if (k === 'receiver' && S.on[id]) to(key(id, 'IBUSS'), get(key(id, 'CH1P')) + 1);
        (E.CHANNELS[k] || []).forEach(function (c) { var h = Math.max(get(key(id, 'BP')), get(key(id, c.pwm[0])) < 1e6 ? get(key(id, c.pwm[0])) : get(key(id, c.pwm[1] || c.pwm[0]))); c.m.forEach(function (m) { to(key(id, m), h + 1); }); });
      });
      S.prog.forEach(function (r) { if (r.as === 'bus' || !S.on[r.pin[0]]) return; var bus = S.prog.filter(function (q) { return q.as === 'bus'; })[0]; to(key(r.pin[0], r.pin[1]), Math.min(get(key(r.pin[0], 'P39')), get(key(r.pin[0], 'P40'))) + (r.as === 'en' || !bus ? 1 : 0) + (bus && r.as !== 'en' ? Math.max(0, get(key(bus.pin[0], bus.pin[1])) - get(key(r.pin[0], 'P39'))) + 1 : 0)); });
    }
    var out = {}; (d.wires || []).forEach(function (w) { out[w.id] = Math.min(get(key(w.a[0], w.a[1])), get(key(w.b[0], w.b[1]))); });
    return out;
  }

  /* ---------- the three circuits of the robot ---------- */
  var LAYERS = { all: B('הכול', 'All'), power: B('כוח למנועים', 'Motor power'), safe: B('בטיחות', 'Safety'), brain: B('פקודות ו-5V', 'Commands and 5 V') };
  function layers(d) {
    var by = {}, out = {}, S = solve(d, { breaker: true, estop: false, start: true, go: 1 });
    d.parts.forEach(function (p) { by[p.id] = p; });
    (d.wires || []).forEach(function (w) {
      var e = [w.a, w.b].map(function (q) { return { k: E.kindOf(by[q[0]]), t: q[1], x: E.term(by[q[0]], q[1]) || {} }; }), o = {};
      if (w.g === '10' || w.g === '14') o.power = 1;
      if (e.some(function (q) { return q.k === 'estop' || q.k === 'start' || q.k === 'relay' || (q.k === 'contactor' && /^A/.test(q.t)); })) o.safe = 1;
      if (S.look[w.id] === '5' || S.look[w.id] === 'sig' || e.some(function (q) { return q.k === 'buck' || q.k === 'pico' || q.k === 'receiver' || q.x.fit === 'pin' || q.x.fit === 'grove'; })) o.brain = 1;
      if (e.some(function (q) { return q.k === 'fuse'; }) || (e.every(function (q) { return q.k === 'lever' || q.k === 'contactor' || q.k === 'busbar'; }) && !o.power)) { o.safe = 1; o.brain = 1; }
      if (!Object.keys(o).length) o.brain = 1;
      out[w.id] = o;
    });
    return out;
  }

  /* ---------- finding a part and a wire by what they are ---------- */
  function all(d, k) { return d.parts.filter(function (p) { return E.kindOf(p) === k; }); }
  function wireOf(d, k1, t1, k2, t2) {
    var by = {}; d.parts.forEach(function (p) { by[p.id] = p; });
    function is(e, k, t) { return E.kindOf(by[e[0]]) === k && (!t || t.test(e[1])); }
    return (d.wires || []).filter(function (w) { return (is(w.a, k1, t1) && is(w.b, k2, t2)) || (is(w.b, k1, t1) && is(w.a, k2, t2)); })[0];
  }
  function copy(d) { return JSON.parse(JSON.stringify({ parts: d.parts, wires: d.wires || [] })); }
  /* the motor behind one output of a driver, and the terminals of that output */
  function sideOf(d, i) { var W = E.wiring(d), m = W.motors.filter(function (x) { return x.q; }); m = m.filter(function (x) { return (x.p.out || 1) === (i ? -1 : 1); })[0] || (i ? null : m[0]); return m ? { m: m.p, drv: m.q.id, c: m.q.c } : null; }

  /* ---------- faults ----------
     make(d): { d: the spoiled design, ids: the parts and wires to show at the end, probe: the measurement that proves it } or null when the design has no such part.
     The probe is read on the healthy design too: that is what a working part looks like */
  function broken(kind, i) { return function (d) { var p = all(d, kind)[i || 0]; if (!p) return null; var n = copy(d); n.fail = {}; n.fail[p.id] = 'open'; return { d: n, part: p.id }; }; }
  function loose(get) { return function (d) { var w = get(d); if (!w) return null; var n = copy(d); n.wires = n.wires.filter(function (x) { return x.id !== w.id; }); return { d: n, wire: w.id, probe: { mode: 'beep', a: w.a, b: w.b, sw: { off: true } } }; }; }
  function beepOver(t1, t2, sw) { return function (r) { var s = { off: true }; Object.keys(sw || {}).forEach(function (k) { s[k] = sw[k]; }); return { mode: 'beep', a: [r.part, t1], b: [r.part, t2], sw: s }; }; }
  var LOOSE = B('חוט רופף נראה מחובר, ולכן לא רואים את התקלה בעין. שני קצוות של אותו חוט חייבים לצפצף.', 'A loose wire looks connected, so the eye does not see the fault. The two ends of one wire must beep.');
  var FIX_W = B('מושכים בעדינות כל קצה, מפשיטים ולוחצים קצה חדש, ובודקים צפצוף.', 'Pull each end gently, strip it, crimp a new end, and test for a beep.');
  var FIX_F = B('לפני שמחליפים נתיך מבררים למה הוא נשרף: מחפשים קצר או מנוע תקוע. מחליפים רק בנתיך באותו מספר אמפר.', 'Before changing a fuse find out why it blew: look for a short or a jammed motor. Use only a fuse of the same rating.');
  var FAULTS = [
    { k: 'main', lvl: 1, n: B('הנתיך הראשי נשרף', 'The main fuse is blown'), make: function (d) { var r = broken('fuse40')(d), x = all(d, 'xt90')[0]; if (r && x) r.probe = { mode: 'volt', a: [x.id, 'AP'], b: [x.id, 'AM'], sw: { off: true } }; return r && x ? r : null; }, why: B('הנתיך הראשי יושב צמוד למצבר. כשהוא שרוף שום דבר אחריו לא מקבל מתח, ולכן כל הרובוט מת.', 'The main fuse sits right by the battery. When it is blown nothing after it has voltage, so the whole robot is dead.'), fix: FIX_F },
    { k: 'thin', lvl: 1, n: B('הנתיך של 5A נשרף', 'The 5 A fuse is blown'), make: broken('fuse'), probe: beepOver('A', 'B'), why: B('הנתיך הקטן מזין את הממיר ואת מעגל הבטיחות. בלעדיו ה-Pico כבוי, ולחצן ההתנעה לא עושה דבר, אף שיש מתח בכבלים העבים.', 'The small fuse feeds the converter and the safety circuit. Without it the Pico is off and the start button does nothing, although the thick cables have voltage.'), fix: FIX_F },
    { k: 'mfuse', lvl: 1, n: B('הנתיך של מנוע אחד נשרף', 'The fuse of one motor is blown'), make: function (d) { var s = sideOf(d, 0), w = s && (d.wires || []).filter(function (x) { return [x.a, x.b].some(function (e) { return e[0] === s.m.id; }) && [x.a, x.b].some(function (e) { return E.kindOf(d.parts.filter(function (p) { return p.id === e[0]; })[0]) === 'fuse20'; }); })[0]; if (!w) return null; var id = E.kindOf(d.parts.filter(function (p) { return p.id === w.a[0]; })[0]) === 'fuse20' ? w.a[0] : w.b[0], n = copy(d); n.fail = {}; n.fail[id] = 'open'; return { d: n, part: id }; }, probe: beepOver('A', 'B'), why: B('הבקר שולח מתח, אבל הדרך למנוע קטועה בנתיך. לכן רק צד אחד מסתובב.', 'The driver sends voltage, but the way to the motor is cut at the fuse. So only one side turns.'), fix: FIX_F },
    { k: 'brk', lvl: 1, n: B('המגע בתוך המפסק הראשי לא סוגר', 'The contact inside the main breaker does not close'), make: broken('breaker'), probe: beepOver('1', '2', { breaker: true }), why: B('הידית למעלה, אבל בפנים אין מגע. יש מתח בהדק 1 ואין בהדק 2.', 'The handle is up, but inside there is no contact. Terminal 1 has voltage and terminal 2 has none.'), fix: B('מחליפים את המפסק. לא פותחים ולא מתקנים מפסק.', 'Replace the breaker. A breaker is never opened or repaired.') },
    { k: 'stop', lvl: 2, n: B('המגע של לחצן החירום לא חוזר', 'The contact of the emergency stop does not close again'), make: broken('estop'), probe: beepOver('C', 'NC', { estop: false }), why: B('שחררו את הלחצן, אבל המגע בפנים נשאר פתוח, ולכן מעגל הבטיחות לא מקבל מתח. זו תקלה "לכיוון הבטוח": המנועים נשארים מנותקים.', 'The button was released, but the contact inside stayed open, so the safety circuit has no voltage. This fault is on the safe side: the motors stay cut off.'), whyB: B('שחררו את הלחצן, אבל המגע בפנים נשאר פתוח. אות ה-Enable לא מגיע לבקר, ולכן הוא לא מפעיל את המנוע. זו תקלה "לכיוון הבטוח".', 'The button was released, but the contact inside stayed open. The enable signal does not reach the driver, so it does not run the motor. This fault is on the safe side.'), fix: B('מחליפים את יחידת המגע של הלחצן. אסור לגשר עליו בחוט.', 'Replace the contact block of the button. Never bridge it with a wire.') },
    { k: 'hold', lvl: 2, n: B('החוט שמחזיק את ממסר העזר רופף', 'The wire that holds the helper relay is loose'), make: loose(function (d) { return wireOf(d, 'start', /^13$/, 'relay', /^11$/); }), why: B('כל עוד לוחצים על ההתנעה, הזרם עובר דרך הלחצן. כשמשחררים, הממסר צריך להזין את עצמו דרך 11 ו-14. בלי החוט הזה הוא נופל מיד.', 'While start is pressed the current goes through the button. When it is released, the relay has to feed itself through 11 and 14. Without this wire it drops at once.'), fix: FIX_W },
    { k: 'conA1', lvl: 2, n: B('החוט לסליל של הממסר הגדול רופף', 'The wire to the coil of the contactor is loose'), make: loose(function (d) { return wireOf(d, 'relay', /^14$/, 'contactor', /^A1$/); }), why: B('ממסר העזר מחזיק, אבל הפקודה לא מגיעה לסליל של הממסר הגדול, והוא נשאר פתוח.', 'The helper relay holds, but the command does not reach the coil of the contactor, so it stays open.'), fix: FIX_W },
    { k: 'conCoil', lvl: 3, n: B('הסליל של הממסר הגדול קרוע', 'The coil of the contactor is broken'), make: function (d) { var p = all(d, 'contactor')[0]; if (!p) return null; var n = copy(d); n.fail = {}; n.fail[p.id] = 'coil'; return { d: n, part: p.id }; }, probe: function (r) { return { mode: 'ohm', a: [r.part, 'A1'], b: [r.part, 'A2'], sw: { off: true } }; }, why: B('המתח מגיע ל-A1 ול-A2, אבל החוט שבתוך הסליל קרוע. אין זרם, אין מגנט, והמגע לא נסגר. במדידת התנגדות רואים בערך 650Ω במקום 55Ω: זה הסליל של ממסר העזר, שמחובר לאותם שני קווים.', 'Voltage reaches A1 and A2, but the wire inside the coil is broken. No current, no magnet, and the contact does not close. The resistance shows about 650 Ω instead of 55 Ω: that is the coil of the helper relay, which is joined to the same two lines.'), fix: B('מחליפים את הממסר.', 'Replace the contactor.') },
    { k: 'buck', lvl: 2, n: B('הממיר ל-5V מקולקל', 'The 5 V converter is dead'), make: broken('buck'), probe: function (r) { return { mode: 'volt', a: [r.part, 'OUTP'], b: [r.part, 'OUTM'], sw: { breaker: true } }; }, why: B('נכנסים אליו 24V ולא יוצא ממנו 5V. בלי 5V ה-Pico והמקלט כבויים, אבל מעגל הבטיחות עובד כרגיל.', '24 V goes in and no 5 V comes out. Without 5 V the Pico and the receiver are off, but the safety circuit works as usual.'), whyB: B('נכנסים אליו 24V ולא יוצא ממנו 5V. בלי 5V ה-Pico והמקלט כבויים, ואין מי שישלח פקודה לבקר.', '24 V goes in and no 5 V comes out. Without 5 V the Pico and the receiver are off, and nobody sends the driver a command.'), fix: B('מחליפים את הממיר, ומודדים 5V ביציאה שלו לפני שמחברים אליו את ה-Pico.', 'Replace the converter, and measure 5 V at its output before joining the Pico to it.') },
    { k: 'pico5', lvl: 2, n: B('חוט ה-5V של ה-Pico רופף', 'The 5 V wire of the Pico is loose'), make: loose(function (d) { return wireOf(d, 'lever', null, 'pico', /^P(39|40)$/); }), why: B('המקלט דולק, כלומר יש 5V במפצל. רק ה-Pico לא מקבל אותו.', 'The receiver is on, so the splitter has 5 V. Only the Pico does not get it.'), fix: FIX_W },
    { k: 'rx5', lvl: 2, n: B('חוט ה-5V של המקלט רופף', 'The 5 V wire of the receiver is loose'), make: loose(function (d) { return wireOf(d, 'lever', null, 'receiver', /P$/); }), why: B('ה-Pico דולק אבל המקלט כבוי, ולכן אף פקודה מהשלט לא מגיעה.', 'The Pico is on but the receiver is off, so no command from the remote arrives.'), fix: FIX_W },
    { k: 'ibus', lvl: 3, n: B('חוט האות מהמקלט ל-Pico רופף', 'The signal wire from the receiver to the Pico is loose'), make: loose(function (d) { return wireOf(d, 'receiver', /S$/, 'pico', null); }), why: B('הכול דולק ויש מתח לבקר, אבל ה-Pico לא שומע את השלט, ולכן הוא לא שולח פקודה למנועים.', 'Everything is on and the driver has power, but the Pico does not hear the remote, so it sends no command to the motors.'), fix: FIX_W },
    { k: 'pwm', lvl: 3, n: B('חוט המהירות של צד אחד רופף', 'The speed wire of one side is loose'), make: loose(function (d) { var s = sideOf(d, 1) || sideOf(d, 0); return s && (d.wires || []).filter(function (w) { return [w.a, w.b].some(function (e) { return e[0] === s.drv && s.c.pwm.indexOf(e[1]) === 0; }); })[0]; }), why: B('הבקר מקבל כוח, אבל לצד אחד לא מגיעה פקודת מהירות. לכן רק המנוע השני מסתובב.', 'The driver has power, but one side gets no speed command. So only the other motor turns.'), whyB: B('הבקר מקבל כוח, אבל פקודת המהירות לא מגיעה אליו, ולכן המנוע עומד.', 'The driver has power, but the speed command does not reach it, so the motor stands still.'), fix: FIX_W },
    { k: 'swap', lvl: 2, n: B('האדום והשחור של מנוע אחד הוחלפו', 'The red and the black of one motor are swapped'), make: function (d) { var s = sideOf(d, 0), m = s && s.m; if (!m || !sideOf(d, 1)) return null; var n = copy(d); n.wires.forEach(function (w) { [w.a, w.b].forEach(function (e) { if (e[0] === m.id) e[1] = e[1] === 'MP' ? 'MM' : 'MP'; }); }); return { d: n, part: m.id, probe: { mode: 'volt', a: [m.id, 'MP'], b: [m.id, 'MM'], sw: { breaker: true, estop: false, coil: true, go: 1 } } }; }, why: B('מנוע זרם ישר מסתובב לפי הכיוון של הזרם. כשהפלוס והמינוס הפוכים הוא מסתובב הפוך, והרובוט מסתובב במקום במקום לנסוע ישר.', 'A DC motor turns the way the current goes. With plus and minus swapped it turns backwards, and the robot spins on the spot instead of driving straight.'), fix: B('מנתקים את המצבר ומחליפים בין שני החוטים של המנוע.', 'Disconnect the battery and swap the two leads of the motor.') }
  ];
  /* the faults that this design can have, each already made */
  function spoil(d) {
    return FAULTS.map(function (f) { var r = f.make(d); if (!r) return null; r.k = f.k; r.f = f; r.probe = r.probe || f.probe(r); r.prog = roles(d); return r; }).filter(Boolean);
  }
  /* what the student sees when everything is tried: the lamps, the coils and the motors, after start and after letting it go */
  function signs(d, prog) {
    var sw = { breaker: true, estop: false, go: 0 }, a = solve(d, sw, { prog: prog }), c;
    sw.coils = a.coils; sw.start = true; var b = solve(d, sw, { prog: prog }); sw.coils = b.coils; sw.start = false; c = solve(d, sw, { prog: prog }); sw.coils = c.coils; sw.go = 1; var e = solve(d, sw, { prog: prog });
    function n(o) { return Object.keys(o).filter(function (k) { return o[k]; }).sort().join(); }
    function awake(s) { return d.parts.filter(function (p) { return /^(pico|receiver)$/.test(E.kindOf(p)) && s.on[p.id]; }).map(function (p) { return p.id; }).join(); }
    return [awake(a), n(b.coils), n(c.coils), Object.keys(e.motors).sort().map(function (k) { return e.motors[k]; }).join()];
  }

  /* ---------- measurements to practise ----------
     key: the test of the real robot (robot-code.js) that this one prepares for. a, b: the terminals; ok(reading). set: how the switches have to stand */
  function tasks(d) {
    var out = [], one = function (k) { return all(d, k)[0]; }, bat = one('battery') || one('psu'), xt = one('xt90'), buck = one('buck'), brk = one('breaker'), con = one('contactor'), stop = one('estop'), go = one('start'), rel = one('relay'), pico = one('pico'), s = sideOf(d, 0), drv = s && d.parts.filter(function (p) { return p.id === s.drv; })[0], f5 = one('fuse');
    function put(k, mode, a, b, set, he, en, whyHe, whyEn) { out.push({ key: k, mode: mode, a: a, b: b, set: set, t: B(he, en), why: B(whyHe, whyEn) }); }
    if (!bat || !s) return out;
    var off = { off: true }, psu = E.kindOf(bat) === 'psu';
    if (xt) put('src', 'volt', [xt.id, 'AP'], [xt.id, 'AM'], psu ? { breaker: true } : {}, 'כמה מתח מגיע ממקור הכוח? מדדו על שני ההדקים של צד המצבר במחבר ה-XT90.', 'How much voltage comes from the power source? Measure on the two battery-side terminals of the XT90.', 'זה המתח של כל הרובוט. מצבר של 24V מראה בין 24 ל-29.2V, לפי כמה הוא טעון.', 'This is the voltage of the whole robot. A 24 V battery shows 24 to 29.2 V, by how full it is.');
    if (buck) put('v5', 'volt', [buck.id, 'OUTP'], [buck.id, 'OUTM'], { breaker: true, off: false }, 'הדליקו את המפסק, ובדקו שהממיר נותן 5V.', 'Switch the breaker on, and check that the converter gives 5 V.', 'ה-Pico והמקלט עובדים ב-5V. המתח של המצבר היה שורף אותם, ולכן בודקים את הממיר לפני שמחברים אותם.', 'The Pico and the receiver work on 5 V. 24 V would burn them, so the converter is checked before they are joined.');
    if (con) put('dead', 'volt', [drv.id, 'BP'], [drv.id, 'BM'], { breaker: true, estop: true, off: false }, 'הרימו את המפסק, והשאירו את לחצן החירום לחוץ. בדקו שאין מתח בבקר המנועים.', 'Raise the breaker, and leave the emergency stop pressed. Check that the motor driver has no voltage.', 'זו הבדיקה החשובה ביותר: כשלחצן החירום לחוץ, למנועים אסור לקבל מתח.', 'This is the most important test: with the emergency stop pressed the motors must get no voltage.');
    if (con && go) put('powered', 'volt', [drv.id, 'BP'], [drv.id, 'BM'], { breaker: true, estop: false, coil: true, off: false }, 'הרימו את המפסק, שחררו את לחצן החירום ולחצו על ההתנעה. מדדו שוב באותו מקום בבקר, על B+ ועל B−.', 'Raise the breaker, release the emergency stop and press start. Measure again at the same place on the driver, on B+ and B−.', 'עכשיו הממסר הגדול סגור, והמתח המלא של המצבר מגיע לבקר.', 'Now the contactor is closed, and the full battery voltage reaches the driver.');
    if (xt) put('short', 'beep', [xt.id, 'BP'], [xt.id, 'BM'], { off: true, breaker: true }, 'נתקו את ה-XT90, ובדקו שאין קצר בין הפלוס למינוס של הרובוט.', 'Open the XT90, and check that there is no short between the plus and the minus of the robot.', 'צפצוף כאן אומר שהפלוס והמינוס נוגעים. בודקים את זה תמיד לפני שמחברים מצבר.', 'A beep here would mean plus and minus touch. This is always checked before a battery is joined.');
    if (f5) put('fuse5', 'beep', [f5.id, 'A'], [f5.id, 'B'], off, 'הנתיך של 5A שלם? בדקו עם צפצוף, כשה-XT90 מנותק.', 'Is the 5 A fuse whole? Test with the beep, with the XT90 open.', 'נתיך הוא חוט דק שנשרף כשעובר בו יותר מדי זרם. צפצוף אומר שהחוט שלם.', 'A fuse is a thin wire that burns when too much current passes. A beep means the wire is whole.');
    if (stop && con) put('stopNc', 'beep', [stop.id, 'C'], [stop.id, 'NC'], { off: true, estop: true }, 'לחצו על לחצן החירום, ובדקו שהמגע שלו נפתח.', 'Press the emergency stop, and check that its contact opens.', 'בלחיצה הצפצוף נעלם: המגע נפתח ומנתק את מעגל הבטיחות. שחררו את הלחצן ושמעו אותו חוזר.', 'When pressed the beep is gone: the contact opens and cuts the safety circuit. Release the button and hear it come back.');
    if (go) put('startNo', 'beep', [go.id, '13'], [go.id, '14'], { off: true, start: true, estop: true }, 'החזיקו את לחצן ההתנעה, ובדקו שהמגע שלו נסגר. לחצן החירום לחוץ.', 'Hold the start button, and check that its contact closes. The emergency stop is pressed.', 'הלחצן הזה הפוך מלחצן החירום: הוא מחבר רק בזמן הלחיצה.', 'This button is the opposite of the emergency stop: it joins only while it is pressed.');
    if (con) put('coil', 'ohm', [con.id, 'A1'], [con.id, 'A2'], off, 'מדדו את ההתנגדות של הסליל בממסר הגדול.', 'Measure the resistance of the coil in the contactor.', 'סליל הוא חוט ארוך מאוד, ולכן יש לו התנגדות. 0 היה אומר קצר, ו-OL היה אומר שהחוט קרוע.', 'A coil is a very long wire, so it has resistance. 0 would mean a short, and OL a broken wire.');
    put('coil' + s.m.id, 'ohm', [s.m.id, 'MP'], [s.m.id, 'MM'], off, 'מדדו את ההתנגדות של מנוע אחד.', 'Measure the resistance of one motor.', 'למנוע יש התנגדות קטנה מאוד. לכן הוא מושך הרבה זרם, ולכן הכבלים שלו עבים.', 'A motor has a very small resistance. That is why it draws a lot of current, and why its cables are thick.');
    if (pico) put('gnd', 'beep', [pico.id, 'P38'], [drv.id, 'GND'], off, 'בדקו שלמינוס של ה-Pico ולמינוס של הבקר יש חיבור.', 'Check that the minus of the Pico and the minus of the driver are joined.', 'פקודה היא מתח שנמדד מול המינוס. בלי מינוס משותף הבקר לא מבין את ה-Pico.', 'A command is a voltage measured against the minus. Without a common minus the driver does not understand the Pico.');
    return out;
  }
  /* the switches as a measurement wants them. coil: the robot was started and the button let go */
  function stand(d, set, opt) {
    var sw = { off: false, breaker: false, estop: true, start: false, go: 0, hold: false, coils: {} };
    Object.keys(set || {}).forEach(function (k) { if (k !== 'coil') sw[k] = set[k]; });
    if (set && set.coil) { var go = sw.go; sw.go = 0; sw.start = true; sw.coils = solve(d, sw, opt).coils; sw.start = false; sw.coils = solve(d, sw, opt).coils; sw.go = go; }
    return sw;
  }
  /* the tests of the real robot that are not in the list to practise: where the probes go */
  function preset(d, k) {
    var t = tasks(d).filter(function (x) { return x.key === k; })[0]; if (t) return t;
    var id = function (q) { var p = all(d, q)[0]; return p && p.id; }, off = { off: true }, s = sideOf(d, 0), drv = s && s.drv, xt = id('xt90'), con = id('contactor'), buck = id('buck'), rel = id('relay'), stop = id('estop'), m = /^coil(.+)$/.exec(k);
    function r(mode, a, b, set) { return a[0] && b[0] ? { key: k, mode: mode, a: a, b: b, set: set } : null; }
    return k === 'v5short' ? r('beep', [buck, 'OUTP'], [buck, 'OUTM'], off) : k === 'minus' ? r('beep', [xt, 'BM'], [drv, 'BM'], off) : k === 'breaker' ? r('beep', [xt, 'BP'], [con, '1'], { off: true, breaker: true }) : k === 'open' ? r('beep', [con, '1'], [con, '2'], off) :
      k === 'plus' ? r('beep', [xt, 'BP'], [drv, 'BP'], off) : k === 'relayNo' ? r('beep', [rel, '11'], [rel, '14'], off) : k === 'wait' ? r('volt', [drv, 'BP'], [drv, 'BM'], { breaker: true, estop: false }) : k === 'cut' ? r('volt', [drv, 'BP'], [drv, 'BM'], { breaker: true, estop: true }) : k === 'enStop' ? r('beep', [stop, 'C'], [drv, 'REN'], { off: true, estop: false }) :
      k === 'enLive' ? r('volt', [drv, 'REN'], [drv, 'GND'], { breaker: true, estop: false }) : m && d.parts.some(function (p) { return p.id === m[1] && p.type === 'motor'; }) ? r('ohm', [m[1], 'MP'], [m[1], 'MM'], off) : null;
  }
  /* is the measurement of a task done? The probes may be on any terminal of the same two nets, but on the right part */
  function taskDone(d, t, m) {
    if (m.mode !== t.mode || !m.a || !m.b) return 'no';
    function near(e, x) { return e[0] === x[0] && (e[1] === x[1] || (E.kindOf(d.parts.filter(function (p) { return p.id === e[0]; })[0]) === 'pico' && E.term(d.parts.filter(function (p) { return p.id === e[0]; })[0], e[1]).gnd && E.term(d.parts.filter(function (p) { return p.id === e[0]; })[0], x[1]).gnd)); }
    var straight = near(m.a, t.a) && near(m.b, t.b), back = near(m.a, t.b) && near(m.b, t.a);
    if (!straight && !back) return 'no';
    var s = t.set, sw = m.sw, k;
    for (k in s) { if (k === 'coil') { if (!Object.keys(m.coils || {}).some(function (c) { return m.coils[c]; })) return 'set'; } else if (!!sw[k] !== !!s[k]) return 'set'; }
    return back && t.mode === 'volt' ? 'back' : 'ok';
  }

  /* are two terminals on one line? Only wires, splitters and fuses join here: every switch is open */
  function joined(d) {
    var f = finder(), sw = {}; d.parts.forEach(function (p) { if (/^(estop|relay)$/.test(E.kindOf(p))) sw[p.id] = 1; });
    contacts(d, { estop: true }, {}).forEach(function (j) { if (!sw[j.part]) f.tie(j.a, j.b); });
    (d.wires || []).forEach(function (w) { f.tie(key(w.a[0], w.a[1]), key(w.b[0], w.b[1])); });
    return function (a, b) { return f.root(key(a[0], a[1])) === f.root(key(b[0], b[1])); };
  }

  P.robotVolt = { joined: joined, copy: copy, wireOf: wireOf, sideOf: sideOf, all: all, LOOSE: LOOSE, solve: solve, meter: meter, depth: depth, layers: layers, LAYERS: LAYERS, FAULTS: FAULTS, spoil: spoil, signs: signs, tasks: tasks, taskDone: taskDone, preset: preset, stand: stand, roles: roles, BAT: BAT };
})(window.PICO);
