/* The robot workshop: the parts that are made and not bought - the motor bracket, the battery tray, the chain guards
   and the cover of the electronics. Each one hangs on another part and takes its place and size from it.
   - geo(p, get, d): where it stands, its panels for the drawing, and its bolts. Centimetres, in the world of the model.
   - flats(g): the flat pieces to cut from sheet, with their holes and bend lines. Millimetres.
   - dxf(flat), svg(flat): the same pieces as a cutting file and as a drawing.
   These parts are "soft": they take no room from other parts, and take part in the weight, the lists and the steps. */
(function (P) {
  'use strict';
  var B = function (he, en) { return { he: he, en: en }; };
  var SOFT = { mount: 1, tray: 1, guard: 1, cover: 1 };
  /* what each kind can hang on, and what to say when it is put on something else */
  var HOST = { mount: ['motor'], tray: ['battery'], guard: ['motor', 'chain'], cover: ['plate'] };
  var NEED = {
    mount: B('תושבת מנוע מניחים על מנוע MY1016Z.', 'A motor bracket goes on an MY1016Z motor.'), tray: B('מגש מניחים על המצבר.', 'A tray goes on the battery.'),
    guard: B('מגן שרשרת מניחים על שרשרת, או על מנוע שיש לו שרשרת.', 'A chain guard goes on a chain, or on a motor that has a chain.'), cover: B('מכסה מניחים על פלטה שיש עליה רכיבים.', 'A cover goes on a plate with parts on it.')
  };
  function add(a, b, k) { return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; }
  function unit(k, s) { var v = [0, 0, 0]; v[k] = s; return v; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function neg(a) { return [-a[0], -a[1], -a[2]]; }
  function rect(x0, y0, x1, y1) { return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; }
  function r2(v) { return Math.round(v * 100) / 100; }
  /* bending: how much shorter the flat piece is than the sum of its outside lengths, for one 90° bend with an inner radius of one thickness */
  function deduct(t) { return 4 * t - Math.PI / 2 * (t + 0.44 * t); }

  /* a frame: a point and three directions. at(x, y, z) gives a point of the world */
  function frame(o, ex, ey, ez) { return { o: o, x: ex, y: ey, z: ez, at: function (x, y, z) { return add(add(add(o, ex, x), ey, y), ez, z); } }; }
  /* a flat panel: its outline in (u, v) of a frame, standing between n0 and n1 of the third direction */
  function panel(F, uvn, out, n0, n1, mat, holes) {
    var ax = { x: F.x, y: F.y, z: F.z }, u = ax[uvn[0]], v = ax[uvn[1]], n = ax[uvn[2]];
    return { o: add(F.o, n, n0), u: u, v: v, n: n, t: n1 - n0, out: out, holes: holes || [], mat: mat };
  }
  function boxOf(F, lo, hi) {
    var a = [Infinity, Infinity, Infinity], b = [-Infinity, -Infinity, -Infinity];
    [lo[0], hi[0]].forEach(function (x) { [lo[1], hi[1]].forEach(function (y) { [lo[2], hi[2]].forEach(function (z) { var q = F.at(x, y, z); for (var k = 0; k < 3; k++) { a[k] = Math.min(a[k], q[k]); b[k] = Math.max(b[k], q[k]); } }); }); });
    return { min: a, max: b };
  }
  function mid(b) { return [0, 1, 2].map(function (k) { return (b.min[k] + b.max[k]) / 2; }); }
  function bolt(p, n, m, l, nut, o) { var b = { p: p, n: n, m: m, l: l, nut: nut }; Object.keys(o || {}).forEach(function (k) { b[k] = o[k]; }); return b; }

  /* the chain on a motor's sprocket, and to which side of the motor it runs: the bracket and its guard come in two mirrored forms */
  function motorChain(d, get, id) {
    var out = null;
    d.parts.forEach(function (c) {
      if (c.type !== 'chain' || out) return;
      var a = get(c.a), b = get(c.b);
      if (a && b && !a.bad && !b.bad && (a.body === id || b.body === id)) { var me = a.body === id ? a : b, far = a.body === id ? b : a; out = { me: me, far: far, id: c.id }; }
    });
    return out;
  }
  function hand(d, get, g) {
    var c = motorChain(d, get, g.id || (g.part && g.part.id));
    if (!c) return 1;
    var v = [0, 1, 2].map(function (k) { return c.far.c[k] - c.me.c[k]; });
    return v[0] * g.ex[0] + v[1] * g.ex[1] + v[2] * g.ex[2] > 0.5 ? -1 : 1;
  }

  /* ---------- the motor bracket (the "Motor bracket" of the 3D Builds project) ---------- */
  function mount(d, p, get, m) {
    if (m.ms !== 1 || (m.part.lift || 0) > 0.01) return { bad: 'mountFit' };
    var h = hand(d, get, m), F = frame(m.base, m.ex.map(function (v) { return v * h; }), m.ey, m.ez), box = boxOf(F, [-8.4, -5.5, -11.6], [7.2, 0.5, 5.4]), bs = [];
    [[-6.6, 3.4], [5.4, 3.4], [-6.6, -9.6], [5.4, -9.6]].forEach(function (q) { bs.push(bolt(F.at(q[0], -4.9, q[1]), F.y, 'M8', 16, 't')); });
    return { c: mid(box), box: box, mesh: 'motor_bracket', base: F.o, ex: F.x, ey: F.y, ez: F.z, flip: h < 0, hand: h, bolts: bs, motor: m.id };
  }
  /* the four bolts that hold the motor itself on the bracket */
  function lugs(m, h) {
    var F = frame(m.base, m.ex, m.ey, m.ez);
    return [[4.723, -1.259], [3.726, -4.009], [-3.726, -4.009], [-4.723, -1.259]].map(function (q) { return bolt(F.at(q[0], q[1], -3.21), F.z, 'M6', 40, 'hex'); });
  }

  /* ---------- the battery tray: one bent sheet and a strap ---------- */
  /* a second profile below the one that carries the battery, on the same face: the tray rests on it too */
  function lowBeam(d, get, host, k, sg, c, half) {
    var low = null, face = host.c[k] + sg * host.h[k];
    d.parts.forEach(function (q) {
      var g = q.type === 'profile' && q.id !== host.id && get(q.id);
      if (!g || g.bad || g.ax !== host.ax || Math.abs(g.c[k] + sg * g.h[k] - face) > 0.1 || g.c[1] > host.c[1] - 8 || g.c[1] < host.c[1] - 60) return;
      if (g.box.min[host.ax] > c - half - 4 || g.box.max[host.ax] < c + half + 4) return;
      if (!low || g.c[1] > low.c[1]) low = g;
    });
    return low;
  }
  /* on a tray the battery stands 3 mm off the profile, and its bottom is level with the lower beam */
  var TR = { t: 0.3, edge: 1.4 };
  function seat(d, get, host, g) {
    var low = host.type === 'profile' && host.ax !== 1 && g.k !== 1 ? lowBeam(d, get, host, g.k, g.sg, g.c[host.ax], g.h[host.ax]) : null, by = [0, 0, 0];
    by[g.k] = g.sg * TR.t; if (low) by[1] = low.c[1] - TR.edge + TR.t - (g.c[1] - g.h[1]);
    g.c = add(g.c, by, 1); g.base = add(g.base, by, 1); g.box = { min: add(g.box.min, by, 1), max: add(g.box.max, by, 1) };
    return g;
  }
  function tray(d, p, get, b) {
    var host = get(b.part.on.id);
    if (!host || host.bad || host.type !== 'profile' || b.k === 1 || host.ax === 1 || !b.base || !b.h) return { bad: 'trayFit' };
    var n = unit(b.k, b.sg), a = unit(host.ax, 1), t = TR.t, bw = b.h[host.ax], bd = b.h[b.k], bot = b.c[1] - b.h[1], top = b.c[1] + b.h[1], low = lowBeam(d, get, host, b.k, b.sg, b.c[host.ax], bw);
    var o = b.c.slice(); o[b.k] = b.c[b.k] - b.sg * (bd + t); o[1] = 0;
    var F = frame(o, a, [0, 1, 0], n), W = bw + 4.4, y0 = bot - t, y1 = host.c[1] + TR.edge, bl = bw + 0.35, z1 = t + 2 * bd + 0.4, lip = 2.5, bx = bw + 2.6, sx = bw + 0.3, sy = bot + (top - bot) * 0.6, bs = [];
    if (y1 - top < 0.6) return { bad: 'trayFit' };
    var holes = [[-bx, host.c[1], 0.9], [bx, host.c[1], 0.9]].concat(low ? [[-bx, low.c[1], 0.9], [bx, low.c[1], 0.9]] : []);
    holes.forEach(function (q) { bs.push(bolt(F.at(q[0], q[1], t), n, 'M8', 16, 't')); });
    var slots = [[-sx, sy, 0.5, 2.8], [sx, sy, 0.5, 2.8]];
    var ps = [
      panel(F, 'xyz', rect(-W, y0, W, y1), 0, t, 'alu', holes.concat(slots)),
      panel(F, 'zxy', rect(0, -bl - t, z1 + t, bl + t), y0, y0 + t, 'alu'),
      panel(F, 'xyz', rect(-bl - t, y0, bl + t, y0 + lip), z1, z1 + t, 'alu'),
      panel(F, 'zyx', rect(t, y0, z1, y0 + lip), bl, bl + t, 'alu'), panel(F, 'zyx', rect(t, y0, z1, y0 + lip), -bl - t, -bl, 'alu')
    ];
    var f = t + 2 * bd, h = 1.25;                    // the strap: behind the sheet, out through its two slots, and round the front of the battery
    ps.push(panel(F, 'xyz', rect(-sx, sy - h, sx, sy + h), -0.12, 0, 'strap'), panel(F, 'xyz', rect(-bw - 0.2, sy - h, bw + 0.2, sy + h), f, f + 0.2, 'strap'),
      panel(F, 'zyx', rect(-0.12, sy - h, f + 0.2, sy + h), bw, bw + 0.2, 'strap'), panel(F, 'zyx', rect(-0.12, sy - h, f + 0.2, sy + h), -bw - 0.2, -bw, 'strap'), panel(F, 'xyz', rect(-2.2, sy - 1.7, 2.2, sy + 1.7), f + 0.2, f + 0.7, 'dark'));
    var box = boxOf(F, [-W, y0, 0], [W, y1, z1 + t]);
    return { c: mid(box), box: box, panels: ps, bolts: bs, F: F, low: low && low.id, W: W, y0: y0, y1: y1, bl: bl, z1: z1, lip: lip, holesT: holes, slots: slots, strapLen: Math.round(4 * (bw + bd) + 20) };
  }

  /* ---------- the guard over the motor sprocket, printed ---------- */
  function guardTop(d, p, get, m) {
    var c = motorChain(d, get, m.id);
    if (!c || m.ms !== 1 || c.me.n !== 12 || (m.part.lift || 0) > 0.01) return { bad: 'guardFit' };
    var h = hand(d, get, m), F = frame(m.base, m.ex.map(function (v) { return v * h; }), m.ey, m.ez), box = boxOf(F, [-15.1, -5.45, -3.2], [5.85, 4.2, 4.6]);
    return { c: mid(box), box: box, kind: 'top', mesh: 'guard_top', base: F.o, ex: F.x, ey: F.y, ez: F.z, flip: h < 0, hand: h, bolts: [[5.2, -2.7], [-5.2, -2.7]].map(function (q) { return bolt(F.at(q[0], q[1], -3.81), neg(F.z), 'M5', 16, ''); }) };
  }
  /* ---------- the guards of the space between the two rails: a channel from below, and a lid on top ---------- */
  function rails(d, get, c) {                         // the two profiles that the chain runs between
    var i = c.i, j = c.j, k = c.axis, lo = null, hi = null, y = Math.max(c.A.c[1], c.B.c[1]);
    if (k === 1 || (i !== 1 && j !== 1)) return null;
    var x = i === 1 ? j : i;                          // the way the chain runs
    d.parts.forEach(function (q) {
      var g = q.type === 'profile' && get(q.id);
      if (!g || g.bad || g.ax !== x || g.c[1] < y || g.c[1] > y + 14 || g.box.min[x] > Math.min(c.A.c[x], c.B.c[x]) || g.box.max[x] < Math.max(c.A.c[x], c.B.c[x])) return;
      if (g.box.max[k] < c.plane && (!lo || g.box.max[k] > lo.box.max[k])) lo = g;
      if (g.box.min[k] > c.plane && (!hi || g.box.min[k] < hi.box.min[k])) hi = g;
    });
    if (!lo || !hi || Math.abs(lo.c[1] - hi.c[1]) > 0.05 || hi.box.min[k] - lo.box.max[k] > 16 || hi.box.min[k] - lo.box.max[k] < 4) return null;
    return { lo: lo, hi: hi, x: x, k: k };
  }
  function guardLow(d, p, get, c) {
    var R = !c.isBelt && rails(d, get, c), t = 0.2, k, x;
    if (!R) return { bad: 'guardFit' };
    k = R.k; x = R.x;
    var yr = R.lo.c[1], under = Math.min(R.lo.box.min[1], R.hi.box.min[1]), xa = Math.max(R.lo.box.min[x], R.hi.box.min[x]), xb = Math.min(R.lo.box.max[x], R.hi.box.max[x]);
    /* everything that turns in this space: how low it reaches, and where the shafts cross the walls */
    var low = Infinity, sh = [], z0 = R.lo.box.max[k], z1 = R.hi.box.min[k], keep = [], up = [];
    d.parts.forEach(function (q) {
      var g = get(q.id);
      if (!g || g.bad) return;
      if (q.type === 'sprocket' && g.axis === k && g.c[k] > z0 && g.c[k] < z1 && g.c[1] < yr) { low = Math.min(low, g.c[1] - g.rad); keep.push([g.c[x] - g.rad, g.c[x] + g.rad]); }
      if (q.type === 'shaft' && g.axis === k && g.c[1] < yr && g.box.min[k] < z1 && g.box.max[k] > z0 && g.c[x] > xa && g.c[x] < xb) sh.push({ x: g.c[x], y: g.c[1], r: g.rad });
      if (q.type === 'profile' && g.ax === k && Math.abs(g.c[1] - yr) < 1 && g.box.min[k] < z1 - 1 && g.box.max[k] > z0 + 1) { if (g.c[x] < (xa + xb) / 2) xa = Math.max(xa, g.box.max[x]); else xb = Math.min(xb, g.box.min[x]); }
      if (q.type === 'chain' && g.axis === k && g.plane > z0 && g.plane < z1 && Math.max(g.A.c[1], g.B.c[1]) > yr) up.push({ z: g.plane, a: Math.min(g.A.c[x] - (g.A.c[1] > yr ? g.A.rad : 4), g.B.c[x] - (g.B.c[1] > yr ? g.B.rad : 4)), b: Math.max(g.A.c[x] + g.A.rad, g.B.c[x] + g.B.rad) });
    });
    if (!isFinite(low) || !sh.length) return { bad: 'guardFit' };
    var x0 = Math.max(xa + 0.1, Math.min.apply(null, keep.map(function (q) { return q[0]; })) - 1.4), x1 = Math.min(xb - 0.1, Math.max.apply(null, keep.map(function (q) { return q[1]; })) + 1.4);
    var yb = low - 0.9, top = under - 0.12, tab = yr + 1.2, w0 = z0 + 0.05, w1 = z1 - 0.05, HW = 2.5;
    var F = frame(add(unit(x, 0), [0, 0, 0], 0), unit(x, 1), [0, 1, 0], unit(k, 1));
    function free(s, wall) {                          // may a tab stand here? not over a shaft, not where a chain climbs past, and not where the corner brackets are
      if (s - HW < Math.max(x0, xa + 3.8) || s + HW > Math.min(x1, xb - 3.8)) return false;
      return sh.every(function (q) { return Math.abs(s - q.x) > HW + 1.6; }) && up.every(function (q) { return Math.abs(wall - q.z) > 2.6 || s + HW < q.a || s - HW > q.b; });
    }
    function tabs(wall) {
      var ok = [], s, out = [];
      for (s = Math.ceil(x0); s <= x1; s += 0.5) if (free(s, wall)) ok.push(s);
      if (!ok.length) return out;
      out.push(ok[0]); if (ok[ok.length - 1] - ok[0] > 2 * HW + 1) out.push(ok[ok.length - 1]);
      if (ok[ok.length - 1] - ok[0] > 26) { var m = (ok[0] + ok[ok.length - 1]) / 2, near = ok.slice().sort(function (a, b) { return Math.abs(a - m) - Math.abs(b - m); })[0]; if (Math.abs(near - m) < 6) out.splice(1, 0, near); }
      return out;
    }
    function wall(tb) {                               // the outline of one wall: up with a tab at each bolt, and down round each shaft
      var ev = tb.map(function (s) { return { s: s - HW, e: s + HW, tab: 1 }; }).concat(sh.map(function (q) { return { s: q.x - q.r - 0.4, e: q.x + q.r + 0.4, sh: q }; })).sort(function (a, b) { return a.s - b.s; }), pts = [[x0, yb], [x1, yb], [x1, top]], back = [];
      ev.forEach(function (q) {
        if (q.tab) back.push([q.s, top], [q.s, tab], [q.e, tab], [q.e, top]);
        else { back.push([q.s, top], [q.s, q.sh.y]); for (var i = 1; i < 10; i++) { var a = Math.PI + Math.PI * i / 10; back.push([q.sh.x + (q.sh.r + 0.4) * Math.cos(a), q.sh.y + (q.sh.r + 0.4) * Math.sin(a)]); } back.push([q.e, q.sh.y], [q.e, top]); }
      });
      return pts.concat(back.reverse(), [[x0, top]]);
    }
    var T0 = tabs(w0), T1 = tabs(w1), out0 = wall(T0), out1 = wall(T1), drain = [0.2, 0.5, 0.8].map(function (f) { return [x0 + (x1 - x0) * f, (w0 + w1) / 2, 0.8]; }), n = unit(k, 1);
    var ps = [
      panel(F, 'xzy', rect(x0, w0, x1, w1), yb, yb + t, 'guard', drain),
      panel(F, 'xyz', out0, w0, w0 + t, 'guard', T0.map(function (s) { return [s, yr, 0.9]; })), panel(F, 'xyz', out1, w1 - t, w1, 'guard', T1.map(function (s) { return [s, yr, 0.9]; }))
    ];
    var bs = T0.map(function (s) { return bolt(F.at(s, yr, w0 + t), n, 'M8', 16, 't'); }).concat(T1.map(function (s) { return bolt(F.at(s, yr, w1 - t), neg(n), 'M8', 16, 't'); })), box = boxOf(F, [x0, yb, w0], [x1, tab, w1]);
    return { c: mid(box), box: box, kind: 'low', panels: ps, bolts: bs, x0: x0, x1: x1, yb: yb, w: w1 - w0, t: t, walls: [{ out: out0, tabs: T0 }, { out: out1, tabs: T1 }], yr: yr, drain: drain, w0: w0, w1: w1 };
  }
  function guardLid(d, p, get, c) {
    var R = !c.isBelt && rails(d, get, c), t = 0.2;
    if (!R) return { bad: 'guardFit' };
    var x = R.x, k = R.k, yt = R.lo.box.max[1], xa = Math.max(R.lo.box.min[x], R.hi.box.min[x]) + 7.7, xb = Math.min(R.lo.box.max[x], R.hi.box.max[x]) - 7.7, mk = null;
    if (Math.abs(yt - R.hi.box.max[1]) > 0.05) return { bad: 'guardFit' };
    d.parts.forEach(function (q) { if (q.type !== 'motor') return; var g = get(q.id); if (g && !g.bad && g.part.on.id && (g.part.on.id === R.lo.id || g.part.on.id === R.hi.id)) mk = g; });
    if (mk) {                                         // the longer side, in front of the motor bracket or behind it
      var h = hand(d, get, mk), e = mk.ex[x] * h, a = mk.c[x] + (e > 0 ? -8.4 : -7.2) - 0.2, b = mk.c[x] + (e > 0 ? 7.2 : 8.4) + 0.2;
      if (xb - b >= a - xa) xa = b; else xb = a;
    }
    if (xb - xa < 8) return { bad: 'guardFit' };
    var F = frame([0, 0, 0], unit(x, 1), [0, 1, 0], unit(k, 1)), za = R.lo.c[k] - 1, zb = R.hi.c[k] + 1, hs = [], bs = [];
    [xa + 2, xb - 2].forEach(function (s) { [R.lo.c[k], R.hi.c[k]].forEach(function (z) { hs.push([s, z, 0.9]); bs.push(bolt(F.at(s, yt + t, z), [0, 1, 0], 'M8', 16, 't')); }); });
    var box = boxOf(F, [xa, yt, za], [xb, yt + t, zb]);
    return { c: mid(box), box: box, kind: 'lid', panels: [panel(F, 'xzy', rect(xa, za, xb, zb), yt, yt + t, 'guard', hs)], bolts: bs, x0: xa, x1: xb, z0: za, z1: zb, t: t, hs: hs };
  }

  /* ---------- the box over the electronics: a bent strip that carries the cable glands, and a clear lid ---------- */
  function coverSpec(p) {
    var s = p.s || {};
    return { u0: +s.u0, u1: +s.u1, v0: +s.v0, v1: +s.v1, dep: +s.dep || 8 };
  }
  function cover(d, p, get, g) {
    var S = coverSpec(p), up = g.a === 1 ? g.a : g.t, n = unit(g.k, g.sg), v = unit(up, 1), u = cross(v, n), t = 0.3, bs = [], ps, box, i, win = null;
    if (up !== 1 || ![S.u0, S.u1, S.v0, S.v1].every(isFinite) || S.u1 - S.u0 < 10 || S.v1 - S.v0 < 8 || S.dep < 3 || S.dep > 20) return { bad: 'coverFit' };
    var o = add(g.c, n, 0.3), F = frame(o, u, v, n), hu = g.h[3 - up - g.k], hv = g.h[up];
    if (S.u0 < -hu + 1.4 || S.u1 > hu - 1.4 || S.v0 < -hv + 1 || S.v1 > hv - 1.4) return { bad: 'coverFit' };
    if (p.kind === 'base') {
      var gl = (p.gl || []).map(function (q) { return { u: +q[0], n: +q[1], d: +q[2] || 1.52 }; }).filter(function (q) { return isFinite(q.u) && isFinite(q.n); }), hs = [];
      for (i = 0; i < 4; i++) { var s = S.u0 + 2.5 + (S.u1 - S.u0 - 5) * i / 3; hs.push([s, S.v0 + 1.5, 0.45]); bs.push(bolt(F.at(s, S.v0 + 1.5, t), n, 'M4', 10, 'tap')); }
      ps = [
        panel(F, 'xyz', rect(S.u0, S.v0 - t, S.u1, S.v0 + 2.5), 0, t, 'alu', hs),
        panel(F, 'xzy', rect(S.u0, 0, S.u1, S.dep), S.v0 - t, S.v0, 'alu', gl.map(function (q) { return [q.u, q.n, q.d]; })),
        panel(F, 'xyz', rect(S.u0, S.v0 - t, S.u1, S.v0 + 1.2), S.dep - t, S.dep, 'alu', [])
      ];
      box = boxOf(F, [S.u0, S.v0 - t, 0], [S.u1, S.v0 + 2.5, S.dep]);
      return { c: mid(box), box: box, kind: 'base', panels: ps, bolts: bs, F: F, S: S, hs: hs, glands: gl.map(function (q) { return { p: F.at(q.u, S.v0, q.n), n: neg(v), d: q.d, u: q.u, z: q.n }; }) };
    }
    d.parts.forEach(function (q) { var e = q.type === 'elec' && q.kind === 'breaker' && q.on && q.on.id === g.id && get(q.id); if (e && !e.bad) { var c0 = [0, 1, 2].map(function (k) { return e.c[k] - o[k]; }), cu = c0[0] * u[0] + c0[1] * u[1] + c0[2] * u[2], cv = c0[1]; win = [cu - 2.6, cv - 2.4, cu + 2.6, cv + 2.4]; } });
    var fl = 1.2, U0 = S.u0 - t, U1 = S.u1 + t, V0 = S.v0 - t, V1 = S.v1 + t, top = [], sc = [], cu;
    for (i = 0; i < 4; i++) top.push([U0 + 3 + (U1 - U0 - 6) * i / 3, V1 + 0.6, 0.45]);
    [U0 - 0.6, U1 + 0.6].forEach(function (s) { [0.18, 0.5, 0.82].forEach(function (f) { sc.push([s, V0 + (V1 - V0) * f, 0.45]); }); });
    [0.15, 0.5, 0.85].forEach(function (f) { cu = U0 + (U1 - U0) * f; bs.push(bolt(F.at(cu, S.v0 + 0.55, S.dep + t), n, 'M4', 10, 'tap', { front: 1 })); });
    top.concat(sc).forEach(function (q) { bs.push(bolt(F.at(q[0], q[1], t), n, 'M4', 16, 'tap')); });
    ps = [
      panel(F, 'xyz', rect(U0, V0, U1, V1), S.dep, S.dep + t, 'clear', [0.15, 0.5, 0.85].map(function (f) { return [U0 + (U1 - U0) * f, S.v0 + 0.55, 0.45]; })),
      panel(F, 'xzy', rect(U0, 0, U1, S.dep), S.v1, V1, 'clear'), panel(F, 'zyx', rect(0, V0, S.dep, S.v1), U0, S.u0, 'clear'), panel(F, 'zyx', rect(0, V0, S.dep, S.v1), S.u1, U1, 'clear'),
      panel(F, 'xyz', rect(U0, V1, U1, V1 + fl), 0, t, 'clear', top), panel(F, 'xyz', rect(U0 - fl, V0, U0, V1), 0, t, 'clear', sc.slice(0, 3)), panel(F, 'xyz', rect(U1, V0, U1 + fl, V1), 0, t, 'clear', sc.slice(3))
    ];
    if (win) ps[0].win = win;
    box = boxOf(F, [U0 - fl, V0, 0], [U1 + fl, V1 + fl, S.dep + t]);
    return { c: mid(box), box: box, kind: 'lid', panels: ps, bolts: bs, F: F, S: S, win: win, tapped: top.concat(sc), seal: 2 * (U1 - U0 + V1 - V0) };
  }

  function geo(p, get, d) {
    var h = p.on && get(p.on.id);
    if (!h || h.bad || HOST[p.type].indexOf(h.type) < 0) return h && !h.bad ? { bad: p.type + 'Fit' } : null;
    var g = p.type === 'mount' ? mount(d, p, get, h) : p.type === 'tray' ? tray(d, p, get, h) : p.type === 'cover' ? cover(d, p, get, h) : h.type === 'motor' ? guardTop(d, p, get, h) : p.kind === 'lid' ? guardLid(d, p, get, h) : guardLow(d, p, get, h);
    if (g && !g.bad) { g.soft = true; g.host = h.id; }
    return g;
  }
  var MSG = {
    mountFit: B('התושבת הזאת בנויה למנוע MY1016Z שמונח ישר על המסילות, בלי הגבהה.', 'This bracket is made for an MY1016Z motor that sits straight on the rails, with no spacers.'),
    trayFit: B('מגש מתאים למצבר במידות האמיתיות, שמחובר לצד של קורה אופקית.', 'A tray suits a battery in its real size, on the side of a level beam.'),
    guardFit: B('המגן מתאים לשרשרת שרצה בין שתי מסילות מקבילות, ומעל גלגל 12 השיניים של המנוע.', 'The guard suits a chain that runs between two parallel rails, and the 12-tooth sprocket of the motor.'),
    coverFit: B('המכסה צריך להיכנס בתוך הפלטה, עם שוליים של 1.4 ס"מ.', 'The cover has to fit inside the plate, with a margin of 1.4 cm.')
  };
  /* the size of a cover that goes over what stands on a plate */
  function coverFor(d, G, plateId) {
    var g = G[plateId], up = g.a === 1 ? 1 : g.t, n = unit(g.k, g.sg), v = unit(up, 1), u = cross(v, n), o = add(g.c, n, 0.3), lo = [1e9, 1e9], hi = [-1e9, -1e9], dep = 3, any = false;
    d.parts.forEach(function (q) {
      var e = q.type === 'elec' && q.kind !== 'xt90' && q.on.id === plateId && G[q.id];
      if (!e || e.bad) return;
      any = true;
      [e.box.min, e.box.max].forEach(function (b) { var c = [b[0] - o[0], b[1] - o[1], b[2] - o[2]], x = c[0] * u[0] + c[1] * u[1] + c[2] * u[2], y = c[1], z = c[0] * n[0] + c[1] * n[1] + c[2] * n[2]; lo[0] = Math.min(lo[0], x); hi[0] = Math.max(hi[0], x); lo[1] = Math.min(lo[1], y); hi[1] = Math.max(hi[1], y); dep = Math.max(dep, z); });
    });
    if (!any) return null;
    return { u0: r2(lo[0] - 0.6), u1: r2(hi[0] + 0.6), v0: r2(lo[1] - 3.5), v1: r2(hi[1] + 0.6), dep: r2(Math.max(8, dep + 0.5)) };
  }

  /* ---------- the flat pieces, in mm ---------- */
  var FOOT = { base: { out: [[-84.0,110.0],[-84.0,-48.0],[-83.88,-49.17],[-83.54,-50.3],[-82.99,-51.33],[-82.24,-52.24],[-81.33,-52.99],[-80.3,-53.54],[-79.17,-53.88],[-78.0,-54.0],[66.0,-54.0],[67.17,-53.88],[68.3,-53.54],[69.33,-52.99],[70.24,-52.24],[70.99,-51.33],[71.54,-50.3],[71.88,-49.17],[72.0,-48.0],[72.0,110.0],[71.88,111.17],[71.54,112.3],[70.99,113.33],[70.24,114.24],[69.33,114.99],[68.3,115.54],[67.17,115.88],[66.0,116.0],[-78.0,116.0],[-79.17,115.88],[-80.3,115.54],[-81.33,114.99],[-82.24,114.24],[-82.99,113.33],[-83.54,112.3],[-83.88,111.17]], cut: [[[-45.0,-9.0],[-45.0,9.0],[-44.94,9.59],[-44.77,10.15],[-44.49,10.67],[-44.12,11.12],[-43.67,11.49],[-43.15,11.77],[-42.59,11.94],[-42.0,12.0],[-4.0,12.0],[-3.41,11.94],[-2.85,11.77],[-2.33,11.49],[-1.88,11.12],[-1.51,10.67],[-1.23,10.15],[-1.06,9.59],[-1.0,9.0],[-1.0,-9.0],[-1.06,-9.59],[-1.23,-10.15],[-1.51,-10.67],[-1.88,-11.12],[-2.33,-11.49],[-2.85,-11.77],[-3.41,-11.94],[-4.0,-12.0],[-42.0,-12.0],[-42.59,-11.94],[-43.15,-11.77],[-43.67,-11.49],[-44.12,-11.12],[-44.49,-10.67],[-44.77,-10.15],[-44.94,-9.59]]], holes: [[-66,-34,9],[54,-34,9],[-66,96,9],[54,96,9]] }, wall: { out: [[-66.0,-4.0],[-66.0,-50.0],[66.0,-50.0],[66.0,-4.0],[58.0,5.0],[40.18,5.0],[40.5,0.0],[40.16,-5.19],[39.12,-10.48],[37.42,-15.5],[35.07,-20.25],[33.09,-23.23],[34.05,-24.24],[34.56,-25.0],[34.97,-25.82],[35.26,-26.69],[35.44,-27.59],[35.5,-28.5],[35.44,-29.41],[35.26,-30.31],[34.97,-31.18],[34.56,-32.0],[34.05,-32.76],[33.45,-33.45],[32.76,-34.05],[32.0,-34.56],[31.18,-34.97],[30.31,-35.26],[29.41,-35.44],[28.5,-35.5],[27.59,-35.44],[26.69,-35.26],[25.82,-34.97],[25.0,-34.56],[24.24,-34.05],[23.23,-33.09],[20.25,-35.07],[15.5,-37.42],[10.48,-39.12],[5.19,-40.16],[0.0,-40.5],[-5.19,-40.16],[-10.48,-39.12],[-15.5,-37.42],[-20.25,-35.07],[-23.24,-33.08],[-23.69,-33.59],[-24.38,-34.19],[-25.14,-34.7],[-25.96,-35.11],[-26.83,-35.4],[-27.73,-35.58],[-28.64,-35.64],[-29.55,-35.58],[-30.45,-35.4],[-31.32,-35.11],[-32.14,-34.7],[-32.9,-34.19],[-33.59,-33.59],[-34.19,-32.9],[-34.7,-32.14],[-35.11,-31.32],[-35.4,-30.45],[-35.58,-29.55],[-35.64,-28.64],[-35.58,-27.73],[-35.4,-26.83],[-35.11,-25.96],[-34.7,-25.14],[-34.19,-24.38],[-33.59,-23.69],[-33.08,-23.24],[-35.07,-20.25],[-37.42,-15.5],[-39.12,-10.48],[-39.64,-7.9],[-41.82,-4.84],[-42.61,-4.0]], cut: [], holes: [[47.23,-12.59,6.6],[37.26,-40.09,6.6],[-37.26,-40.09,6.6],[-47.23,-12.59,6.6],[52,-27,5.5],[-52,-27,5.5]] }, rib: { out: [[37,-50],[82,-50],[82,-44],[46,-4],[37,-4]], cut: [], holes: [] } };
  var M = { al2: B('אלומיניום 2 מ"מ', 'Aluminium, 2 mm'), al3: B('אלומיניום 3 מ"מ', 'Aluminium, 3 mm'), pc3: B('פוליקרבונט שקוף 3 מ"מ', 'Clear polycarbonate, 3 mm'), st6: B('פלדה 6 מ"מ', 'Steel, 6 mm') };
  function mm(pts) { return pts.map(function (q) { return [r2(q[0] * 10), r2(q[1] * 10)]; }); }
  function shift(f) {                                 // moved so that the corner of the sheet is at 0, 0
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    f.out.forEach(function (q) { x0 = Math.min(x0, q[0]); y0 = Math.min(y0, q[1]); x1 = Math.max(x1, q[0]); y1 = Math.max(y1, q[1]); });
    function mv(q) { var o = q.slice(); o[0] = r2(o[0] - x0); o[1] = r2(o[1] - y0); return o; }
    f.out = f.out.map(mv); f.holes = (f.holes || []).map(mv); f.cut = (f.cut || []).map(function (c) { return c.map(mv); }); f.bends = (f.bends || []).map(function (b) { return b.map(mv); });
    f.w = r2(x1 - x0); f.h = r2(y1 - y0);
    return f;
  }
  function flats(g) {
    var t = g.type, out = [], D;
    function put(key, name, mat, n, f, note) { f.key = key; f.name = name; f.mat = M[mat]; f.n = n; f.note = note; out.push(shift(JSON.parse(JSON.stringify(f)))); }
    if (t === 'mount') {
      put('foot-base', B('תושבת מנוע: בסיס', 'Motor bracket: base'), 'st6', 1, FOOT.base); put('foot-wall', B('תושבת מנוע: דופן', 'Motor bracket: wall'), 'st6', 1, FOOT.wall);
      put('foot-rib', B('תושבת מנוע: צלע', 'Motor bracket: rib'), 'st6', 2, FOOT.rib);
    } else if (t === 'tray') {
      D = deduct(3);
      /* v = 0 is the outside corner of the bend between the back and the base. The back goes up, the base goes down */
      var W = g.W * 10, H = (g.y1 - g.y0) * 10, bl = g.bl * 10 + 3, yb = D - (g.z1 * 10 + 3), l = g.lip * 10 - D, s = 4, y = function (v) { return (v - g.y0) * 10; };
      put('tray', B('מגש המצבר', 'Battery tray'), 'al3', 1, {
        out: [[-W, 0], [-bl - s, 0], [-bl - s, 9], [-bl, 9], [-bl, -s], [-bl - l, -s], [-bl - l, yb + s], [-bl, yb + s], [-bl, yb - l], [bl, yb - l], [bl, yb + s], [bl + l, yb + s], [bl + l, -s], [bl, -s], [bl, 9], [bl + s, 9], [bl + s, 0], [W, 0], [W, H], [-W, H]],
        holes: g.holesT.map(function (q) { return [q[0] * 10, y(q[1]), 9]; }), cut: g.slots.map(function (q) { return rect(q[0] * 10 - 2.5, y(q[1]) - 14, q[0] * 10 + 2.5, y(q[1]) + 14); }),
        bends: [[[-bl, D / 2], [bl, D / 2]], [[-bl, yb + D / 2], [bl, yb + D / 2]], [[bl - D / 2, -s], [bl - D / 2, yb + s]], [[-bl + D / 2, -s], [-bl + D / 2, yb + s]]]
      }, B('ארבעה כיפופים של 90° לאותו כיוון, רדיוס פנימי 3 מ"מ', 'Four 90° bends, all the same way, inner radius 3 mm'));
    } else if (t === 'guard' && g.kind === 'low') {
      D = deduct(2); var hb = g.w * 5, up = function (v) { return hb + (v - g.yb) * 10 - D; }, a = g.walls[1].out.slice(2).map(function (q) { return [q[0] * 10, up(q[1])]; }), b = g.walls[0].out.slice(2).map(function (q) { return [q[0] * 10, -up(q[1])]; }).reverse();
      put('guard-low', B('מגן שרשרת תחתון', 'Lower chain guard'), 'al2', 1, {
        out: a.concat(b), holes: g.walls[1].tabs.map(function (q) { return [q * 10, up(g.yr), 9]; }).concat(g.walls[0].tabs.map(function (q) { return [q * 10, -up(g.yr), 9]; }), g.drain.map(function (q) { return [q[0] * 10, 0, 8]; })),
        bends: [[[g.x0 * 10, hb - D / 2], [g.x1 * 10, hb - D / 2]], [[g.x0 * 10, -hb + D / 2], [g.x1 * 10, -hb + D / 2]]]
      }, B('שני כיפופים של 90° לאותו כיוון, רדיוס פנימי 2 מ"מ', 'Two 90° bends, the same way, inner radius 2 mm'));
    } else if (t === 'guard' && g.kind === 'lid') put('guard-lid', B('מגן שרשרת עליון', 'Upper chain guard'), 'al2', 1, { out: mm(rect(g.x0, g.z0, g.x1, g.z1)), holes: g.hs.map(function (q) { return [q[0] * 10, q[1] * 10, 9]; }) });
    else if (t === 'cover' && g.kind === 'base') {
      D = deduct(3);
      var S = g.S, w0 = S.u0 * 10, w1 = S.u1 * 10, dd = S.dep * 10, end = 2 * D - dd - 15;      // 28 mm up the plate, the depth of the box, and a 15 mm lip
      put('cover-base', B('פס מעברי כבלים', 'Cable entry strip'), 'al3', 1, {
        out: rect(w0, end, w1, 28), holes: g.hs.map(function (q) { return [q[0] * 10, 18, 4.5]; }).concat(g.glands.map(function (q) { return [q.u * 10, D - q.z * 10, q.d * 10]; }), [0.15, 0.5, 0.85].map(function (f) { return [w0 - 3 + (w1 - w0 + 6) * f, end + 6.5, 3.3]; })),
        bends: [[[w0, D / 2], [w1, D / 2]], [[w0, 1.5 * D - dd], [w1, 1.5 * D - dd]]]
      }, B('שני כיפופים של 90° לאותו כיוון, רדיוס פנימי 3 מ"מ. בחורים של 3.3 מ"מ חותכים הברגה M4', 'Two 90° bends, the same way, inner radius 3 mm. The 3.3 mm holes get an M4 thread'));
    } else if (t === 'cover') {
      D = deduct(3);
      var Q = g.S, X = [(Q.u0 - 0.3) * 10, (Q.u1 + 0.3) * 10], Y = [(Q.v0 - 0.3) * 10, (Q.v1 + 0.3) * 10], hw = Q.dep * 10 + 3 - D, tot = hw + 15 - D, ye = Y[1] - 4;
      put('cover-lid', B('מכסה שקוף', 'Clear cover'), 'pc3', 1, {
        out: [[X[0] - tot, Y[0]], [X[1] + tot, Y[0]], [X[1] + tot, ye], [X[1], ye], [X[1], Y[1] + tot], [X[0], Y[1] + tot], [X[0], ye], [X[0] - tot, ye]],
        holes: g.tapped.map(function (q) { return q[1] > Q.v1 ? [q[0] * 10, Y[1] + tot - 6, 4.5] : [q[0] < Q.u0 ? X[0] - tot + 6 : X[1] + tot - 6, q[1] * 10, 4.5]; }).concat([0.15, 0.5, 0.85].map(function (f) { return [X[0] + (X[1] - X[0]) * f, (Q.v0 + 0.55) * 10, 4.5]; })),
        cut: g.win ? [mm(rect(g.win[0], g.win[1], g.win[2], g.win[3]))] : [],
        bends: [[[X[1] - D / 2, Y[0]], [X[1] - D / 2, ye]], [[X[0] + D / 2, Y[0]], [X[0] + D / 2, ye]], [[X[0], Y[1] - D / 2], [X[1], Y[1] - D / 2]], [[X[1] + hw - D / 2, Y[0]], [X[1] + hw - D / 2, ye]], [[X[0] - hw + D / 2, Y[0]], [X[0] - hw + D / 2, ye]], [[X[0], Y[1] + hw - D / 2], [X[1], Y[1] + hw - D / 2]]]
      }, B('שלוש דפנות בכיפוף 90° פנימה, ובכל אחת שוליים בכיפוף 90° החוצה. אוטמים את הפינות בסיליקון. פוליקרבונט חותכים בכרסום או בסכין, לא בלייזר', 'Three walls bent 90° in, each with a flange bent 90° out. Seal the corners with silicone. Polycarbonate is milled or scored, not laser cut'));
    }
    return out;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function svg(f) {
    var m = Math.max(f.w, f.h), sw = m / 260;
    function path(p) { return 'M' + p.map(function (q) { return r2(q[0]) + ' ' + r2(f.h - q[1]); }).join('L') + 'Z'; }
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + r2(-m * 0.02) + ' ' + r2(-m * 0.02) + ' ' + r2(f.w + m * 0.04) + ' ' + r2(f.h + m * 0.04) + '" direction="ltr"><path class="rs-sheet" d="' + path(f.out) + f.cut.map(path).join('') + '" fill-rule="evenodd" stroke-width="' + r2(sw) + '"/>' +
      f.holes.map(function (h) { return '<circle class="rs-hole" cx="' + h[0] + '" cy="' + r2(f.h - h[1]) + '" r="' + r2(h[2] / 2) + '" stroke-width="' + r2(sw) + '"/>'; }).join('') +
      f.bends.map(function (b) { return '<path class="rs-bend" d="M' + b[0][0] + ' ' + r2(f.h - b[0][1]) + 'L' + b[1][0] + ' ' + r2(f.h - b[1][1]) + '" stroke-width="' + r2(sw) + '" stroke-dasharray="' + r2(sw * 5) + ' ' + r2(sw * 3) + '"/>'; }).join('') + '<title>' + esc(P.t(f.name)) + '</title></svg>';
  }
  /* DXF R12 in mm: CUT for the outline and the holes, BEND for the bend lines */
  function dxf(f) {
    var o = ['0', 'SECTION', '2', 'HEADER', '9', '$ACADVER', '1', 'AC1009', '9', '$INSUNITS', '70', '4', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES'];
    function line(l, a, b) { o.push('0', 'LINE', '8', l, '10', String(r2(a[0])), '20', String(r2(a[1])), '30', '0', '11', String(r2(b[0])), '21', String(r2(b[1])), '31', '0'); }
    [f.out].concat(f.cut).forEach(function (p) { p.forEach(function (q, i) { line('CUT', q, p[(i + 1) % p.length]); }); });
    f.holes.forEach(function (h) { o.push('0', 'CIRCLE', '8', 'CUT', '10', String(h[0]), '20', String(h[1]), '30', '0', '40', String(r2(h[2] / 2))); });
    f.bends.forEach(function (b) { line('BEND', b[0], b[1]); });
    o.push('0', 'ENDSEC', '0', 'EOF');
    return o.join('\r\n') + '\r\n';
  }
  P.robotSheet = { SOFT: SOFT, seat: seat, HOST: HOST, NEED: NEED, MSG: MSG, geo: geo, lugs: lugs, coverFor: coverFor, flats: flats, svg: svg, dxf: dxf };
})(window.PICO);
