/* The robot workshop: making the parts, and going from the test stand to the robot. No page in this file, only the
   numbers and the drawings (the panels are in js/robot-build-ui.js).
   - bars(list, length): which profile is cut from which bar, with the least left over.
   - list(d, A, other): the pieces of a design, with their assembly numbers, and those that only another design needs.
   - sheets(d, A): the flat pieces of the made parts, each one once, with how many are needed.
   - stl(id, mirrored): a printed part as an STL file.
   - transfer(): what of the stand goes into the robot as it is, what changes, what stays, and what is still missing. */
(function (P) {
  'use strict';
  var B = function (he, en) { return { he: he, en: en }; };
  var D = P.robotDesign, M = P.robotBuild, RS = P.robotSheet, KERF = 0.3, TRIM = 0.5;      // cm: the blade, and squaring the end of a new bar
  function f1(v) { return (Math.round(v * 10) / 10).toString(); }

  function pieces(d, A, tag) {
    var L = M.steps(d, A).label;
    return d.parts.filter(function (p) { return p.type === 'profile' && !p.cube && !A.G[p.id].bad; }).map(function (p) { return { len: Math.round(p.len * 10) / 10, sec: D.secOf(p), no: (tag || '') + ((L[p.id].en.match(/(\d+)$/) || ['', ''])[1] || p.name || ''), who: tag ? 1 : 0 }; });
  }
  /* the pieces of a design. `other` (a second design) adds only what the first one does not already have in the same length */
  function list(d, A, other) {
    var out = pieces(d, A);
    if (other) { var have = {}; out.forEach(function (q) { var k = q.sec + '|' + q.len; have[k] = (have[k] || 0) + 1; }); pieces(other.d, other.A, other.tag).forEach(function (q) { var k = q.sec + '|' + q.len; if (have[k]) { have[k]--; return; } out.push(q); }); }
    return out;
  }
  function pack(ps, bar) {                            // the longest piece first, each into the bar where it leaves the least
    var bs = [];
    ps.forEach(function (q) {
      var best = null; bs.forEach(function (b) { var r = b.left - q.len - (b.items.length ? KERF : 0); if (r >= -1e-6 && (!best || r < best.r)) best = { b: b, r: r }; });
      if (best) { best.b.items.push(q); best.b.left = best.r; } else bs.push({ items: [q], left: Math.max(0, bar - TRIM - q.len) });
    });
    return bs;
  }
  function bars(ps, bar) {
    var secs = {}, out = [], over = ps.filter(function (q) { return q.len > bar + 1e-6; });
    ps.forEach(function (q) { if (q.len <= bar + 1e-6) (secs[q.sec] = secs[q.sec] || []).push(q); });
    Object.keys(secs).sort().forEach(function (s) {
      var l = secs[s].slice().sort(function (a, b) { return b.len - a.len; }), best = pack(l, bar), low = Math.ceil(l.reduce(function (n, q) { return n + q.len; }, 0) / (bar - TRIM) - 1e-6), seed = 11;
      function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
      /* other orders, to see if one bar can be saved, or if one long piece is left over instead of many short ones */
      function rest(b) { return Math.max.apply(null, b.map(function (x) { return x.left; })); }
      for (var t = 0; t < 600; t++) {
        if (best.length === low && t > 200) break;
        var o = l.map(function (q) { return { q: q, k: q.len * (0.55 + 0.9 * rnd()) }; }).sort(function (a, b) { return b.k - a.k; }).map(function (x) { return x.q; }), b = pack(o, bar);
        if (b.length < best.length || (b.length === best.length && rest(b) > rest(best) + 0.05)) best = b;
      }
      best.forEach(function (b) { b.items.sort(function (x, y) { return y.len - x.len; }); }); best.sort(function (x, y) { return x.left - y.left; });
      out.push({ sec: s, bar: bar, bars: best, used: l.reduce(function (n, q) { return n + q.len; }, 0) });
    });
    return { groups: out, over: over };
  }

  function sheets(d, A) {
    var out = [], by = {};
    d.parts.forEach(function (p) {
      var g = A.G[p.id]; if (!RS.SOFT[p.type] || !g || g.bad) return;
      RS.flats(g).forEach(function (f) { var k = f.key + '|' + f.w + '|' + f.h; if (by[k]) { by[k].n += f.n; if (g.flip !== undefined) by[k].hands[g.flip ? 1 : 0] = 1; return; } f.hands = {}; if (g.flip !== undefined) f.hands[g.flip ? 1 : 0] = 1; by[k] = f; out.push(f); });
    });
    return out;
  }
  function printed(d, A) { var n = { right: 0, left: 0 }; d.parts.forEach(function (p) { var g = A.G[p.id]; if (p.type === 'guard' && p.kind === 'top' && !g.bad) n[g.flip ? 'left' : 'right']++; }); return n; }
  /* a binary STL in mm, from the same model that is on the screen */
  function stl(id, mirror) {
    var src = P.robotMeshes && P.robotMeshes[id]; if (!src) return null;
    var tris = [], sx = mirror ? -1 : 1;
    function bytes(b64) { var s = atob(b64), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a.buffer; }
    src.forEach(function (b) { var p = new Int16Array(bytes(b.p)), ix = new Uint16Array(bytes(b.i)); for (var f = 0; f < ix.length; f += 3) { var o = mirror ? [f, f + 2, f + 1] : [f, f + 1, f + 2]; tris.push(o.map(function (q) { return [p[ix[q] * 3] * b.s * sx, p[ix[q] * 3 + 1] * b.s, p[ix[q] * 3 + 2] * b.s]; })); } });
    var buf = new ArrayBuffer(84 + tris.length * 50), dv = new DataView(buf), o = 84;
    dv.setUint32(80, tris.length, true);
    tris.forEach(function (t) {
      var u = [0, 1, 2].map(function (k) { return t[1][k] - t[0][k]; }), v = [0, 1, 2].map(function (k) { return t[2][k] - t[0][k]; }), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(n[0], n[1], n[2]) || 1;
      n.concat(t[0], t[1], t[2]).forEach(function (x, i) { dv.setFloat32(o + i * 4, i < 3 ? x / l : x, true); }); o += 50;
    });
    return buf;
  }

  /* ---------- from the test stand to the robot ---------- */
  function sideParts(d, A) {                          // the right side: its two rails, their spacers, the shafts, the motor and what is on them
    var G = A.G, m = d.parts.filter(function (p) { return p.type === 'motor' && G[p.id].out > 0; })[0]; if (!m) return null;
    var lowG = d.parts.filter(function (p) { return p.type === 'guard' && p.kind === 'low' && Math.sign(G[p.id].c[2] - G[m.id].c[2] + 1e-9) !== 5 && Math.abs(G[p.id].c[2] - G[m.id].c[2]) < 8; })[0];
    var out = G[m.on.id], inn = d.parts.filter(function (p) { var g = G[p.id]; return p.type === 'profile' && g.ax === out.ax && Math.abs(g.len - out.len) < 0.01 && Math.abs(g.c[1] - out.c[1]) < 0.01 && Math.abs(out.c[2] - g.c[2] - 13) < 0.05; })[0];
    if (!inn) return null; var ig = G[inn.id];
    var sp = d.parts.filter(function (p) { var g = G[p.id]; return p.type === 'profile' && g.ax === 2 && Math.abs(g.c[1] - out.c[1]) < 0.01 && Math.abs(g.c[2] - (out.c[2] + ig.c[2]) / 2) < 0.05; });
    var end = out.box.min[0], fr = out.box.max[0], sh = d.parts.filter(function (p) { var g = G[p.id]; return p.type === 'shaft' && (g.supports || []).some(function (b) { return b.part.on.id === out.id; }); }).sort(function (a, b) { return G[a.id].c[0] - G[b.id].c[0]; });
    function off(s) { var g = G[s.id]; return d.parts.filter(function (p) { return (p.type === 'sprocket' && p.on.id === s.id) || (p.type === 'bearing' && g.supports.some(function (b) { return b.id === p.id; })); }).map(function (p) { return p.type + (p.n || '') + ':' + f1(G[p.id].c[2] - g.c[2]); }).sort().join(','); }
    return { G: G, m: m, out: out.id, inn: inn.id, sp: sp.map(function (p) { return p.id; }), spAt: sp.map(function (p) { return f1(G[p.id].c[0] - end); }).sort().join(','), rear: sh[0], front: sh[1], rearAt: G[sh[0].id].c[0] - end, frontAt: fr - G[sh[1].id].c[0], rearOff: off(sh[0]), frontOff: off(sh[1]), motorAt: G[m.id].c[0] - G[sh[0].id].c[0], len: out.len, low: lowG };
  }
  var cache = null;
  function transfer() {
    if (cache) return cache;
    var b = D.bench(function (t) { return P.t(t); }), r = D.wired(P.robot.DEFAULTS, function (t) { return P.t(t); }), Ab = D.analyse(b), Ar = D.analyse(r), sb = sideParts(b, Ab), sr = sideParts(r, Ar);
    /* is the upper part of the stand really the right side of the robot? */
    var same = !!(sb && sr && sb.len === sr.len && sb.spAt === sr.spAt && sb.rearOff === sr.rearOff && sb.frontOff === sr.frontOff && Math.abs(sb.motorAt - sr.motorAt) < 0.05);
    function chain(d, A, long) { return d.parts.filter(function (p) { return p.type === 'chain'; }).map(function (p) { return A.G[p.id].n; }).sort(function (x, y) { return long ? y - x : x - y; })[0]; }
    var have = {}, need = [], stay = [];
    Ab.bom.rows.forEach(function (q) { have[q.id] = q; });
    Ar.bom.rows.forEach(function (q) {
      if (!q.used || /^(profile|chain|bolt-|nut-|tnut|made-plate|plate$|made-guard-low|made-guard-lid)/.test(q.id)) return;
      var got = have[q.id] ? have[q.id].used : 0, n = q.used - got; if (n > 0.001) need.push({ name: q.name, n: Math.round(n * 10) / 10, unit: q.unit });
    });
    ['guard-low', 'guard-lid'].forEach(function (k) { var q = Ar.bom.rows.filter(function (x) { return x.id === 'made-' + k; })[0]; if (q) need.push({ name: q.name, n: q.used, unit: '' }); });
    var rob = {}; Ar.bom.rows.forEach(function (q) { rob[q.id] = q.used; });
    Ab.bom.rows.forEach(function (q) { if (!/^elec-/.test(q.id) || !q.used) return; var n = q.used - (rob[q.id] || 0); if (n > 0) stay.push({ name: q.name, n: n }); });
    var used = {}, k0 = pieces(r, Ar), k1 = []; k0.forEach(function (q) { used[q.len] = (used[q.len] || 0) + 1; }); pieces(b, Ab).forEach(function (q) { if (used[q.len]) used[q.len]--; else k1.push(q); });
    var cuts = {}; k1.forEach(function (q) { cuts[q.len] = (cuts[q.len] || 0) + 1; });
    var miss = {}, hv = {}; pieces(b, Ab).forEach(function (q) { hv[q.len] = (hv[q.len] || 0) + 1; }); k0.forEach(function (q) { if (hv[q.len]) hv[q.len]--; else miss[q.len] = (miss[q.len] || 0) + 1; });
    var L = M.steps(r, Ar), done = {};
    /* the steps of the robot that are already built, once the upper part of the stand is its right side */
    if (same) {
      var G = Ar.G, right = [sr.out, sr.inn].concat(sr.sp); right.forEach(function (id) { done['p' + id] = 1; }); [sr.rear, sr.front].forEach(function (s) { done['s' + s.id] = done['b' + s.id] = 1; }); done['m' + sr.m.id] = 1;
      r.parts.forEach(function (p) { if (p.type === 'mount' && p.on.id === sr.m.id) done['t' + p.id] = 1; if (p.type === 'guard' && p.kind === 'top' && p.on.id === sr.m.id) done['g' + p.id] = 1; if (p.type === 'chain' && [G[p.id].A.body, G[p.id].B.body].indexOf(sr.m.id) >= 0) done['c' + p.id] = 1; });
      var ok = {}; L.list.forEach(function (s) { if (done[s.key]) ok[s.key] = 1; }); done = ok;
    }
    return (cache = { same: same, b: b, r: r, Ab: Ab, Ar: Ar, sb: sb, sr: sr, long: [chain(b, Ab, true), chain(r, Ar, true)], short: chain(b, Ab), need: need, stay: stay, cuts: Object.keys(cuts).map(Number).sort(function (x, y) { return y - x; }).map(function (l) { return { len: l, n: cuts[l] }; }), miss: Object.keys(miss).map(Number).sort(function (x, y) { return y - x; }).map(function (l) { return { len: l, n: miss[l] }; }), done: done, steps: L.list });
  }
  P.robotCut = { KERF: KERF, TRIM: TRIM, list: list, bars: bars, sheets: sheets, printed: printed, stl: stl, transfer: transfer };
})(window.PICO);
