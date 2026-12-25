/* The robot workshop: the wires on the screen.
   P.robotWires  draws the cables, their connectors and the terminals to click, for robot-builder.js.
   P.robotWirePanel  is the "Wiring" tab: connecting, switching on, and assembly step by step, for robot-free.js.
   What is allowed, and what a wire does, is decided in robot-elec.js. */
(function (P) {
  'use strict';
  var E = P.robotElec, B = function (he, en) { return { he: he, en: en }; };
  var LAB = /^(power|meter|fault|solo|what|run)$/;        // the views of robot-lab.js that change the drawing

  /* ================= drawing ================= */
  P.robotWires = function (THREE, kit, store) {
    var G = new THREE.Group(), marks = new THREE.Group(), live = new THREE.Group(), mats = {}, geoSleeve = new THREE.CylinderGeometry(1, 1, 1, 10), geoBox = new THREE.BoxGeometry(1, 1, 1), geoDot = new THREE.SphereGeometry(1, 10, 8), geoRing = new THREE.CylinderGeometry(1, 1, 1, 16);
    var flow = new THREE.Group(), beads = [], lit = [], geoTip = new THREE.ConeGeometry(1, 2.4, 8); geoTip.translate(0, 0.2, 0);
    G.add(marks); G.add(live); G.add(flow);
    var cables = new THREE.Group(); G.add(cables);
    var fxG = new THREE.Group(), fx = null, puffTex = null; G.add(fxG);
    var ghosts = new THREE.Group(); G.add(ghosts);
    var spots = [], routes = {}, tails = {}, laid = {}, plugs = {}, before = null;
    function mat(hex, o) {
      var k = hex + '|' + (o || '');
      if (mats[k]) return mats[k];
      var m = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.55, metalness: o === 'metal' ? 0.85 : 0 });
      if (o === 'glow') { m.emissive = new THREE.Color(hex); m.emissiveIntensity = 0.55; }
      if (o === 'volt') { m.color.convertSRGBToLinear(); m.emissive = m.color.clone(); m.emissiveIntensity = 0.45; }          // a wire with voltage: a deep colour, so that the arrows on it stand out
      if (o === 'hot') { m.color.set('#7a1600'); m.emissive = new THREE.Color('#ff5a00'); m.emissiveIntensity = 1; }
      if (o === 'burnt') { m.color.set('#17120f'); m.roughness = 1; }
      if (o === 'dim') { m.transparent = true; m.opacity = 0.16; m.depthWrite = false; }
      return (mats[k] = m);
    }
    /* a tube along a path of points that is already smooth */
    function tube(pts, r, seg) {
      var n = pts.length, pos = [], nor = [], idx = [], t = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3(), last = null, a = new THREE.Vector3(), b = new THREE.Vector3();
      for (var i = 0; i < n; i++) {
        a.fromArray(pts[Math.max(0, i - 1)]); b.fromArray(pts[Math.min(n - 1, i + 1)]); t.subVectors(b, a);
        if (t.lengthSq() < 1e-8) t.copy(last || new THREE.Vector3(0, 1, 0)); t.normalize();
        if (!last) { u.set(Math.abs(t.y) > 0.9 ? 1 : 0, Math.abs(t.y) > 0.9 ? 0 : 1, 0); }
        u.addScaledVector(t, -u.dot(t));
        if (u.lengthSq() < 1e-6) { u.set(t.y, t.z, t.x); u.addScaledVector(t, -u.dot(t)); }
        u.normalize(); v.crossVectors(t, u); last = t.clone();
        for (var k = 0; k < seg; k++) {
          var c = Math.cos(k / seg * 2 * Math.PI), s = Math.sin(k / seg * 2 * Math.PI), nx = u.x * c + v.x * s, ny = u.y * c + v.y * s, nz = u.z * c + v.z * s;
          pos.push(pts[i][0] + nx * r, pts[i][1] + ny * r, pts[i][2] + nz * r); nor.push(nx, ny, nz);
          if (i < n - 1) { var p = i * seg + k, q = i * seg + (k + 1) % seg; idx.push(p, q, p + seg, q, q + seg, p + seg); }
        }
      }
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
      return g;
    }
    var up = new THREE.Vector3(0, 1, 0);
    function along(geo, m, p, d, from, to, rx, rz, parent) {          // a piece of a connector, from `from` to `to` along the way the wire leaves
      var me = new THREE.Mesh(geo, m), dir = new THREE.Vector3(d[0], d[1], d[2]).normalize();
      me.scale.set(rx, to - from, rz || rx);
      me.position.set(p[0], p[1], p[2]).addScaledVector(dir, (from + to) / 2);
      me.quaternion.setFromUnitVectors(up, dir);
      me.castShadow = true; parent.add(me);
    }
    /* the end of a wire as it is made in the workshop */
    function ending(fit, w, at, m, parent) {
      var r = E.GAUGES[w.g].r, tin = mat('#c9ced3', 'metal'), sl = m;
      if (fit === 'ring8' || fit === 'ring5') { var R = fit === 'ring8' ? 0.75 : 0.5; along(geoBox, tin, at.p, at.d, -0.15, 0.9 + r, R * 1.1, 0.1, parent); along(geoSleeve, tin, at.p, at.d, 0.7, 1.2 + r * 2, r * 1.05, null, parent); along(geoSleeve, sl, at.p, at.d, 1.1 + r, 2 + r * 3, r * 1.3, null, parent); }
      else if (fit === 'spade') { along(geoBox, tin, at.p, at.d, 0, 0.8, 0.7, 0.14, parent); along(geoSleeve, sl, at.p, at.d, 0.7, 1.7, r * 1.6, null, parent); }
      else if (fit === 'pin') along(geoBox, mat('#1b1d20'), at.p, at.d, 0, 1.35, 0.245, 0.245, parent);
      else if (fit === 'solder' || fit === 'splice') along(geoSleeve, sl, at.p, at.d, 0, 1.5, r * 1.3, null, parent);
      else if (fit === 'lead') along(geoSleeve, mat('#2f6fd6'), at.p, at.d, 0.1, 1.6, Math.max(0.22, r * 1.35), null, parent);
      else along(geoSleeve, mat(w.g === '24' ? '#e8ebee' : '#8b949b'), at.p, at.d, 0, 0.9, r * 1.15, null, parent);
    }
    function empty(group) { while (group.children.length) { var c = group.children[0]; group.remove(c); c.traverse(function (o) { if (o.userData.own && o.geometry) o.geometry.dispose(); if (o.userData.ownMat) o.material.dispose(); if (o.isSprite) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } if (o.isInstancedMesh && o.dispose) o.dispose(); }); } }

    /* ---------- the end of a wire that is moved: the wire follows it, less and less along the way. va, vb: how far each end went ---------- */
    function pulled(r, va, vb) {
      if (!r || (!va && !vb)) return r;
      var p = r.pts, at = [0], k, len = 0, L, q = [], u;
      for (k = 1; k < p.length; k++) at.push(len += Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1], p[k][2] - p[k - 1][2]));
      L = Math.min(11, len * 0.48);
      function fall(u) { return u >= 1 ? 0 : (1 - u) * (1 - u) * (1 + 2 * u); }
      function add(pt, s) { var a = va ? fall(s / L) : 0, b = vb ? fall((len - s) / L) : 0; q.push([0, 1, 2].map(function (i) { return pt[i] + (va ? va[i] * a : 0) + (vb ? vb[i] * b : 0); })); }
      for (k = 0; k < p.length; k++) {
        if (k) { var d = at[k] - at[k - 1], n = Math.min(40, Math.floor(d / 0.7)); if (at[k - 1] < L || at[k] > len - L) for (u = 1; u <= n; u++) { var f = u / (n + 1); add([0, 1, 2].map(function (i) { return p[k - 1][i] + (p[k][i] - p[k - 1][i]) * f; }), at[k - 1] + d * f); } }      // a straight piece gets more points, so that it can bend
        add(p[k], at[k]);
      }
      function end(e, v) { return v ? { p: [0, 1, 2].map(function (i) { return e.p[i] + v[i]; }), d: e.d } : e; }
      return { pts: q, len: r.len, a: end(r.a, va), b: end(r.b, vb) };
    }
    /* the half of the XT90 that is out takes its cables along (robot-move.js) */
    function shift(e) { var s = store.pull; return s && s.id === e[0] && s.t[e[1]] ? s.v : null; }
    function spot(g, id, t) { var at = E.place(g, t), v = at && shift([id, t]); return v ? { p: [0, 1, 2].map(function (i) { return at.p[i] + v[i]; }), d: at.d } : at; }
    function out(e, by) { var l = Math.hypot(e.d[0], e.d[1], e.d[2]) || 1; return by > 0.001 ? e.d.map(function (x) { return x / l * by; }) : null; }
    /* the mesh of one wire: the cable, and what is on its two ends */
    function shape(g, w, r, m, parts, dim) {
      while (g.children.length) { var c = g.children[0]; g.remove(c); if (c.userData.own) c.geometry.dispose(); }
      var me = new THREE.Mesh(tube(r.pts, E.GAUGES[w.g].r, w.g === '10' || w.g === '14' ? 9 : 6), m); me.userData.own = true; me.castShadow = !dim; g.add(me);
      if (!dim) [[w.a, r.a], [w.b, r.b]].forEach(function (q) { var x = parts[q[0][0]] && E.term(parts[q[0][0]], q[0][1]); if (x) ending(x.fit, w, q[1], m, g); });
    }
    /* ---------- a wire that was just joined goes into its terminals, and one that was taken off comes out ---------- */
    var OUT = 2.6, IN = 560, OFF = 460;
    function ways(w) { return w.id + '|' + w.a.join('.') + '|' + w.b.join('.'); }
    function changes(d, view, parts, broken) {
      var is = { view: view, w: {} }, was = before, fresh = [], gone = [], now = performance.now(); (d.wires || []).forEach(function (w) { if (laid[w.id]) is.w[ways(w)] = { w: w, r: laid[w.id].r0 }; }); before = is;
      if (calm || !was || !view || was.view !== view) { plugs = {}; return; }
      Object.keys(is.w).forEach(function (k) { if (!was.w[k]) fresh.push(is.w[k]); }); Object.keys(was.w).forEach(function (k) { if (!is.w[k]) gone.push(was.w[k]); });
      if (!fresh.length && !gone.length) return; if (fresh.length > 6 || gone.length > 6) { plugs = {}; return; }        // another design, not one wire
      gone.forEach(function (q) {
        if (q.w.id === broken) return;                        // it did not come out, it tore
        var to = fresh.filter(function (f) { return f.w.id === q.w.id; })[0], g = new THREE.Group(), hex = own(q.w), m = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.55, transparent: true });
        ghosts.add(g); g.userData.life = { w: q.w, r: q.r, m: m, t: now, a: !to || to.w.a.join() !== q.w.a.join(), b: !to || to.w.b.join() !== q.w.b.join(), parts: parts };
      });
      fresh.forEach(function (q) { var of = gone.filter(function (f) { return f.w.id === q.w.id; })[0]; plugs[q.w.id] = { t: now + (of ? OFF * 0.8 : 0), a: !of || of.w.a.join() !== q.w.a.join(), b: !of || of.w.b.join() !== q.w.b.join() }; });
    }
    function plugging(now) {
      var any = false;
      Object.keys(plugs).forEach(function (id) {
        var q = plugs[id], c = laid[id]; if (!c) { delete plugs[id]; return; } any = true;
        var u = (now - q.t) / IN; if (u < 0) { c.g.visible = false; return; } c.g.visible = true;
        var both = q.a && q.b, a = q.a ? 1 - soft(both ? u * 2 : u * 1.4) : 0, b = q.b ? 1 - soft(both ? u * 2 - 1 : u * 1.4) : 0;
        if (u >= 1) { delete plugs[id]; a = b = 0; }
        shape(c.g, c.w, pulled(c.r, out(c.r.a, a * OUT), out(c.r.b, b * OUT)), c.g.children[0].material, c.parts, c.dim);
      });
      ghosts.children.slice().forEach(function (g) {
        var q = g.userData.life, u = (now - q.t) / OFF; any = true; if (u >= 1) { while (g.children.length) { var c = g.children[0]; g.remove(c); if (c.userData.own) c.geometry.dispose(); } q.m.dispose(); ghosts.remove(g); return; }
        q.m.opacity = 1 - soft(u * 2 - 1); shape(g, q.w, pulled(q.r, q.a ? out(q.r.a, soft(u * 1.6) * OUT) : null, q.b ? out(q.r.b, soft(u * 1.6) * OUT) : null), q.m, q.parts);
      });
      return any;
    }
    function soft(u) { return u < 0 ? 0 : u > 1 ? 1 : u * u * (3 - 2 * u); }
    /* a wire that tore: two stubs that hang from their terminals */
    var stub = null;
    function torn(q, A, parts) {
      stub = null; if (!q) return; var i = (store.d.wires || []).map(function (w) { return w.id; }).indexOf(q.w.id), r = i >= 0 && E.route(store.d, A.G, q.w, i); if (!r) return;
      stub = { q: q, r: r, g: new THREE.Group(), parts: parts, still: false }; stub.g.userData.wire = q.w.id; cables.add(stub.g); hang(performance.now());
    }
    function hang(now) {
      if (!stub || stub.still) return false; var u = calm ? 1 : soft((now - stub.q.t) / 420), keep = 0.5 - 0.3 * u, w = stub.q.w, g = stub.g, m = mat(own(w)); stub.still = u >= 1;
      while (g.children.length) { var c = g.children[0]; g.remove(c); if (c.userData.own) c.geometry.dispose(); }
      [stub.r, { pts: stub.r.pts.slice().reverse(), a: stub.r.b }].forEach(function (r, k) {
        var p = pulled(r, null, null).pts, len = 0, at = [0], cutAt, l = [], j; for (j = 1; j < p.length; j++) at.push(len += Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1], p[j][2] - p[j - 1][2])); cutAt = Math.min(len * keep, 6 + (1 - u) * len * 0.5); var of = store.A.G[(k ? w.b : w.a)[0]].ez;       // the end hangs away from the parts, so that it is seen
        for (j = 1; j < p.length; j++) { var n = Math.max(1, Math.ceil((at[j] - at[j - 1]) / 0.8)); for (var h = 0; h < n; h++) { var s = at[j - 1] + (at[j] - at[j - 1]) * h / n, f = h / n; if (s > cutAt) break; l.push([0, 1, 2].map(function (i) { return p[j - 1][i] + (p[j][i] - p[j - 1][i]) * f + (2.6 * of[i] - (i === 1 ? 0.8 : 0)) * u * Math.pow(s / cutAt, 2); })); } }
        if (l.length < 2) return; var R = E.GAUGES[w.g].r, me = new THREE.Mesh(tube(l, R, 7), m), e = k ? w.b : w.a, last = l[l.length - 1], prev = l[l.length - 2]; me.userData.own = true; me.castShadow = true; g.add(me);
        ending(E.term(stub.parts[e[0]], e[1]).fit, w, r.a, m, g); along(geoSleeve, mat('#c9713a', 'metal'), last, [last[0] - prev[0], last[1] - prev[1], last[2] - prev[2]], 0, 0.7, R * 0.6, null, g);        // bare copper where it tore
      });
      return true;
    }

    /* how a wire looks now: its own colour, its voltage when switched on, or its turn in the assembly */
    function look(w, sim, order) {
      var own = E.COLORS[w.c] ? E.COLORS[w.c].hex : '#8b949b', W = store.wire;
      if (order) return order.cur === w.id ? mat(own, 'glow') : w.ok ? mat(own) : mat(own, 'dim');
      if (sim) { var v = sim.wires[w.id]; if (sim.dim && !sim.dim[w.id]) return mat(own, 'dim'); return v === '24' || v === 'mot' ? mat('#e8211a', 'volt') : v === 'sig' ? mat(own, 'glow') : v === '5' ? mat('#ff7a00', 'volt') : v === '0' ? mat('#2458c4', 'volt') : v === 'short' ? mat('#ffffff', 'glow') : mat(own, 'off'); }
      return W.sel === w.id || W.flash.indexOf(w.id) >= 0 ? mat(own, 'glow') : mat(own);
    }
    function draw() {
      empty(cables); empty(marks); empty(live); empty(flow); spots = []; routes = {}; beads = []; lit = []; laid = {};
      var A = store.A, W = store.wire, hands = store.hands && store.hands.on() ? store.hands : null;
      var lab = !hands && W.on && LAB.test(W.view) && store.wireScene ? store.wireScene() : null, dimmed = lab && lab.layer ? {} : null;
      var d = lab && lab.d || store.d;               // "Wire it alone" and "What if" show other wires between the same parts
      effects(lab && lab.fx, A); tails = {};
      if (!d.wires && !W.on) { if (store.dmm) store.dmm.sync(null); return; }
      if (dimmed) (d.wires || []).forEach(function (w) { if (lab.layers[w.id] && lab.layers[w.id][lab.layer]) dimmed[w.id] = 1; });
      var sim = lab ? (lab.look || dimmed ? { wires: lab.look || {}, dim: dimmed } : null) : !hands && W.on && W.view === 'power' ? E.power(d, W.sw) : null, order = !hands && W.on && W.view === 'build' ? { cur: W.cur } : null, parts = {};
      d.parts.forEach(function (p) { parts[p.id] = p; });
      (d.wires || []).forEach(function (w, i) {
        var r = E.route(d, A.G, w, i);
        if (!r) return;
        var r0 = r; r = pulled(r, shift(w.a), shift(w.b)); routes[w.id] = r;
        if (hands && !hands.wire(w.id)) return;     // built with the hands: only the wires that are already joined
        var m = look(w, sim, order), wait = lab && lab.wave && lab.wave.at[w.id] !== undefined ? lab.wave.t + lab.wave.at[w.id] : 0, then = m;
        if (lab && W.sel === w.id && lab.look) m = mat(own(w), 'glow');
        if (lab && lab.lost === w.id) m = mat('#ff3b30', 'glow');
        if (lab && lab.mark && lab.mark.indexOf(w.id) >= 0 && !(lab.fx && lab.fx.hot)) m = mat(own(w), 'glow');
        if (lab && lab.fx && lab.fx.hot && lab.fx.hot.indexOf(w.id) >= 0) m = mat('#7a1600', 'hot');
        if (lab && lab.burnt && lab.burnt.indexOf(w.id) >= 0) m = mat('#17120f', 'burnt');
        if (wait > performance.now()) m = look(w, { wires: lab.wave.look, dim: dimmed }, null); else wait = 0;
        var g = new THREE.Group(), dim = (order && order.cur !== w.id && !w.ok) || (dimmed && !dimmed[w.id]);
        g.userData.wire = w.id; shape(g, w, r, m, parts, dim); laid[w.id] = { g: g, w: w, r: r, r0: r0, parts: parts, dim: dim };
        if (W.sel === w.id && W.on && W.view === 'join') (w.via || []).forEach(function (q) { var pg = A.G[q.on]; if (pg && pg.c) { var c = new THREE.Mesh(geoDot, mat('#1f6feb', 'glow')); c.scale.setScalar(0.5); c.position.set(pg.c[0] + q.o[0], pg.c[1] + q.o[1], pg.c[2] + q.o[2]); g.add(c); } });
        cables.add(g);
        if (wait) lit.push({ g: g, from: m, to: then, at: wait });
        if (lab && lab.amps && !(dimmed && !dimmed[w.id])) arrows(w, r, lab, wait);
        if (order && order.cur === w.id) current(w, r, parts, own(w));
      });
      torn(lab && lab.torn, A, parts); changes(d, W.on && !hands && (lab || W.view === 'join') ? W.view : null, parts, lab && lab.torn && lab.torn.w.id); plugging(performance.now());
      if (W.on && (W.view === 'join' || (lab && lab.spots))) terminals(d, A, lab);
      if (lab) { [['r', '#e0222b'], ['b', '#2b2f34']].forEach(function (q) { if (lab[q[0]]) needle(lab[q[0]], q[1], q[0] === 'r' ? 1 : -1, A, parts, q[0]); }); flowing(); }
      if (store.dmm) store.dmm.sync(lab && lab.dmm || null, tails);
    }
    /* ---------- the current: small arrows that run along the wire, the way the current goes ---------- */
    function arrows(w, r, lab, wait) {
      var i = lab.amps[w.id], a = Math.abs(i); if (a < 1e-5) return;
      var cmd = lab.look[w.id] === 'sig' || (lab.look[w.id] === 'off' && a < 0.002), strong = a > 0.9 && !cmd, R = E.GAUGES[w.g].r, size = strong ? R * 2.1 : cmd ? Math.max(0.24, R * 3) : Math.max(0.27, Math.min(R * 2.4, 0.62));
      var len = 0, at = [0], p = r.pts; for (var k = 1; k < p.length; k++) { len += Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1], p[k][2] - p[k - 1][2]); at.push(len); }
      if (len < 1.5) return;
      var gap = strong ? 5.5 : cmd ? 3 : 4.2, n = Math.max(1, Math.round(len / gap));
      beads.push({ id: w.id, p: p, at: at, len: len, n: n, dir: i > 0 ? 1 : -1, size: size, speed: strong ? 13 : cmd ? 17 : 8, hex: strong ? 0xffd400 : cmd ? 0xffffff : 0x7fe7ff, from: wait });
    }
    var tips = null, only = null, X = new THREE.Vector3(), Yv = new THREE.Vector3(0, 1, 0), O = new THREE.Object3D(), tint = new THREE.Color();
    function flowing() {
      tips = null; var n = beads.reduce(function (s, b) { return s + b.n; }, 0); if (!n) return;
      tips = new THREE.InstancedMesh(geoTip, mats.tip || (mats.tip = new THREE.MeshBasicMaterial({ color: 0xffffff })), n); tips.frustumCulled = false; tips.raycast = function () { };
      var i = 0; beads.forEach(function (b) { for (var k = 0; k < b.n; k++) tips.setColorAt(i++, tint.setHex(b.hex)); }); flow.add(tips); move(performance.now());
    }
    function move(now) {
      var i = 0; beads.forEach(function (b) {
        for (var k = 0; k < b.n; k++) {
          var s = ((k / b.n + now / 1000 * b.speed / b.len) % 1) * b.len, q; if (b.dir < 0) s = b.len - s;
          var lo = 0, hi = b.at.length - 1; while (hi - lo > 1) { q = (lo + hi) >> 1; if (b.at[q] <= s) lo = q; else hi = q; }
          var A = b.p[lo], C = b.p[hi], f = (s - b.at[lo]) / Math.max(1e-6, b.at[hi] - b.at[lo]), z = b.from > now || (only && only !== b.id) ? 0 : b.size * Math.min(1, Math.min(s, b.len - s) / 0.8 + 0.15);
          O.position.set(A[0] + (C[0] - A[0]) * f, A[1] + (C[1] - A[1]) * f, A[2] + (C[2] - A[2]) * f);
          X.set(C[0] - A[0], C[1] - A[1], C[2] - A[2]).multiplyScalar(b.dir); if (X.lengthSq() < 1e-9) X.set(0, 1, 0); O.quaternion.setFromUnitVectors(Yv, X.normalize());
          O.scale.set(z, z, z); O.updateMatrix(); tips.setMatrixAt(i++, O.matrix);
        }
      });
      tips.instanceMatrix.needsUpdate = true;
    }
    /* called for every picture. true: something moved, and the picture has to be drawn again */
    function tick(now) {
      if (lit.length) lit = lit.filter(function (q) { if (now < q.at) return true; q.g.traverse(function (o) { if (o.material === q.from) o.material = q.to; }); return false; });
      if (tips && beads.length) move(now);
      if (fx) smoulder(now); var busy = plugging(now); if (hang(now)) busy = true;
      return !!(busy || lit.length || fx || (tips && beads.length));
    }
    /* ---------- "What if": sparks, smoke, a wire that glows and a fuse that melts ---------- */
    function puff() {
      if (puffTex) return puffTex; var c = document.createElement('canvas'), x, g; c.width = c.height = 64; x = c.getContext('2d'); g = x.createRadialGradient(32, 32, 2, 32, 32, 31);
      g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.5, 'rgba(255,255,255,.72)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
      return (puffTex = new THREE.CanvasTexture(c));
    }
    function sprite(hex, o, add) { var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff(), color: hex, transparent: true, opacity: o, depthTest: false, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending })); s.renderOrder = add ? 46 : 44; s.raycast = function () { }; fxG.add(s); return s; }
    function clearFx() { while (fxG.children.length) { var c = fxG.children[0]; fxG.remove(c); if (c.material) { if (c.material.map && c.material.map !== puffTex) c.material.map.dispose(); c.material.dispose(); } } fx = null; }
    /* in front of a part, on the side it faces */
    function front(A, id, by) { var g = A.G[id], b = g && !g.bad && g.box; if (!b) return null; var n = g.ez || [0, 0, 1], c = [0, 1, 2].map(function (k) { return (b.min[k] + b.max[k]) / 2 + n[k] * ((b.max[k] - b.min[k]) / 2 + (by || 0)); }); return { p: c, size: Math.max(2.4, Math.min(7, Math.hypot(b.max[0] - b.min[0], b.max[1] - b.min[1], b.max[2] - b.min[2]) * 0.6)) }; }
    function effects(f, A) {
      if (fx && f && fx.f === f) return; clearFx(); if (!f) return;
      fx = { f: f, smoke: [], spark: [] };
      (f.smoke || []).forEach(function (id) { var q = front(A, id, 0.6), i; if (q) for (i = 0; i < 16; i++) fx.smoke.push({ s: sprite(i % 3 ? 0x33363a : 0x7b8085, 0), q: q, i: i, big: 1 }); });
      (f.hot || []).slice(0, 5).forEach(function (id) { var r = routes0(id), i; if (r) for (i = 0; i < 5; i++) fx.smoke.push({ s: sprite(0x83878b, 0), q: { p: r[Math.floor((i + 0.5) / 5 * (r.length - 1))], size: 1.5 }, i: i * 2, big: 0.7 }); });
      (f.spark || []).concat(f.pop || []).concat(f.smoke || []).forEach(function (id) {
        var q = front(A, id, 0.8), i; if (!q) return; fx.spark.push({ s: sprite(0xfff2b0, 0, true), q: q, core: 1 });
        for (i = 0; i < 9; i++) { var a = i / 9 * 6.283 + 0.4; fx.spark.push({ s: sprite(0xffc23a, 0, true), q: q, v: [Math.cos(a) * (1 + i % 3 * 0.5), Math.sin(a) * (1 + i % 2 * 0.7) + 0.8, Math.sin(a * 2.3) * 0.7] }); }
      });
      (f.dead || []).concat(f.pop || []).forEach(function (id) { if (!f.end) return; var q = front(A, id, 1), t; if (!q) return; t = kit.textSprite('✘ ' + P.t((f.pop || []).indexOf(id) >= 0 ? L.popped : L.burned), 1, '#c62f37'); t.scale.multiplyScalar(0.42); t.position.set(q.p[0], q.p[1] + 3.4, q.p[2]); t.renderOrder = 48; t.raycast = function () { }; fxG.add(t); });
      if (calm) fx.calm = 1;
    }
    function routes0(id) { var d = store.d, i = -1; (d.wires || []).forEach(function (w, q) { if (w.id === id) i = q; }); var r = i >= 0 && E.route(d, store.A.G, d.wires[i], i); return r && r.pts; }
    function smoulder(now) {
      var t = (now - fx.f.t) / 1000, f = fx.f, hot = mats['#7a1600|hot'];
      if (hot) hot.emissiveIntensity = 0.35 + 0.75 * Math.min(1, Math.max(0, t) / 1.6) + (fx.calm ? 0 : 0.18 * Math.sin(t * 9));
      fx.smoke.forEach(function (m) {
        var life = 2.4, a = t - 0.2 - m.i * 0.15, u = a < 0 ? -1 : (a % life) / life, k = m.q.size * m.big, fade = f.end ? 0.55 : 1;
        if (u < 0) { m.s.material.opacity = 0; return; }
        m.s.position.set(m.q.p[0] + Math.sin(m.i * 2.1 + u * 3) * k * 0.34, m.q.p[1] + u * k * 2.6, m.q.p[2] + Math.cos(m.i * 1.7) * k * 0.24); m.s.scale.setScalar(k * (0.55 + u * 1.7)); m.s.material.opacity = fade * 0.9 * Math.min(1, u * 6) * (1 - u * u);
      });
      fx.spark.forEach(function (m) {
        if (f.end) { m.s.material.opacity = 0; return; } var u = (t % 0.9) / 0.42, on = t >= 0 && t < 1.8 && u < 1;
        if (!on) { m.s.material.opacity = 0; return; }
        if (m.core) { m.s.position.set(m.q.p[0], m.q.p[1], m.q.p[2]); m.s.scale.setScalar(m.q.size * (1.1 + 1.5 * u)); m.s.material.opacity = (fx.calm ? 0.35 : 0.95) * (1 - u); }
        else { m.s.position.set(m.q.p[0] + m.v[0] * u * m.q.size, m.q.p[1] + (m.v[1] * u - u * u * 1.4) * m.q.size, m.q.p[2] + m.v[2] * u * m.q.size); m.s.scale.setScalar(0.75); m.s.material.opacity = fx.calm ? 0 : 1 - u * 0.8; }
      });
    }
    var calm = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    /* a probe of the multimeter, with its point on the terminal */
    function needle(e, hex, side, A, parts, who) {
      var g = A.G[e[0]], at = g && !g.bad && spot(g, e[0], e[1]); if (!at) return;
      var x = E.term(parts[e[0]], e[1]), k = x.fit === 'pin' || x.fit === 'grove' ? 0.55 : 1, me = new THREE.Group(), out = g.ez, n = new THREE.Vector3(out[0], out[1], out[2]).addScaledVector(new THREE.Vector3(at.d[0], at.d[1], at.d[2]), -0.25).addScaledVector(new THREE.Vector3(0, 1, 0), 0.45).addScaledVector(new THREE.Vector3(g.ex[0], g.ex[1], g.ex[2]), 0.42 * side).normalize(), d = [n.x, n.y, n.z], col = mat(hex, 'volt');
      along(geoSleeve, mat('#d5dade', 'metal'), at.p, d, 0, 1.6 * k, 0.07 * k + 0.02, null, me); along(geoSleeve, col, at.p, d, 1.5 * k, 2.1 * k, 0.55 * k, null, me); along(geoSleeve, col, at.p, d, 2 * k, 7.5 * k, 0.36 * k, null, me);
      if (store.dmm) {                                // the lead is drawn by the multimeter itself (robot-meter.js), from its socket to the tail of the probe
        var q0 = [0, 1, 2].map(function (j) { return at.p[j] + d[j] * 7.5 * k; }); tails[who] = { tip: at.p, tail: q0, me: me }; along(geoSleeve, col, at.p, d, 7.4 * k, 8.3 * k, 0.2 * k, null, me);
        me.traverse(function (o) { o.raycast = function () { }; }); marks.add(me); return;
      }
      var p0 = new THREE.Vector3(at.p[0], at.p[1], at.p[2]), a = p0.clone().addScaledVector(n, 7.4 * k), b = p0.clone().addScaledVector(n, 11 * k), c = b.clone().add(new THREE.Vector3(n.x * 4, -9, n.z * 4 + side * 2).multiplyScalar(k)), pts = [];
      for (var i = 0; i <= 14; i++) { var t = i / 14, u = 1 - t; pts.push([0, 1, 2].map(function (j) { return u * u * a.getComponent(j) + 2 * u * t * b.getComponent(j) + t * t * c.getComponent(j); })); }
      var lead = new THREE.Mesh(tube(pts, 0.15 * k, 6), col); lead.userData.own = true; me.add(lead);
      me.traverse(function (o) { o.raycast = function () { }; }); marks.add(me);
    }
    function own(w) { return E.COLORS[w.c] ? E.COLORS[w.c].hex : '#8b949b'; }
    /* the wire being fitted now: seen through the parts in front of it, with a mark and a name at both ends */
    function current(w, r, parts, hex) {
      var gm = new THREE.MeshBasicMaterial({ color: w.c === 'black' || w.c === 'grey' ? '#1f6feb' : hex, transparent: true, opacity: 0.38, depthTest: false }), gh = new THREE.Mesh(tube(r.pts, E.GAUGES[w.g].r + 0.1, 6), gm);
      gh.userData.own = true; gh.userData.ownMat = true; gh.renderOrder = 30; marks.add(gh);
      [[w.a, r.a, 'A'], [w.b, r.b, 'B']].forEach(function (q, i) {
        var dot = new THREE.Mesh(geoDot, new THREE.MeshBasicMaterial({ color: 0x1f6feb, transparent: true, opacity: 0.55, depthTest: false }));
        dot.userData.ownMat = true; dot.position.set(q[1].p[0], q[1].p[1], q[1].p[2]); dot.scale.setScalar(E.term(parts[q[0][0]], q[0][1]).fit === 'pin' ? 0.32 : 0.62); dot.renderOrder = 36; marks.add(dot);
        var tag = kit.textSprite(P.t(i ? B('ב', 'B') : B('א', 'A')) + ': ' + P.t(E.termName(parts[q[0][0]], q[0][1])), 1, '#1f6feb');
        tag.scale.multiplyScalar(0.27); tag.position.set(q[1].p[0], q[1].p[1] - 1.9, q[1].p[2]); tag.renderOrder = 40; marks.add(tag);
      });
    }
    /* a dot on every terminal: orange must still be connected, green is connected, grey is optional */
    function terminals(d, A, lab) {
      var used = {}, need = {}, W = store.wire;
      (d.wires || []).forEach(function (w) { used[w.a.join('.')] = used[w.b.join('.')] = 1; });
      d.parts.forEach(function (p) {
        var k = E.kindOf(p), g = A.G[p.id];
        if (!k || !g || g.bad || !g.base) return;
        Object.keys(E.terms(p)).forEach(function (t) {
          var at = spot(g, p.id, t), x = E.term(p, t);
          if (!at) return;
          var small = x.fit === 'pin', u = used[p.id + '.' + t], must = !u && (x.want || x.sig || x.coil || k === 'motor');
          spots.push({ e: [p.id, t], p: at.p, r: (lab ? 1.3 : 1) * (small ? 0.13 : x.fit === 'lever' || x.fit === 'lead' ? 0.22 : 0.36), c: lab && lab.solo ? (is(W.from) ? 0x1f6feb : u ? 0x2ecc71 : 0xf4f6f8) : lab ? (is(lab.r) ? 0xe0222b : is(lab.b) ? 0x111418 : 0x35c3ff) : u ? 0x2ecc71 : must ? 0xff8a00 : 0xdfe5ea });
          function is(e) { return e && e[0] === p.id && e[1] === t; }
        });
      });
      if (!spots.length) return;
      var o = new THREE.Object3D(), c = new THREE.Color();
      [false, true].forEach(function (top) {
        var l = spots.filter(function (s) { return (!!lab && s.e[0] === store.sel) === top; }); if (!l.length) return;
        var im = new THREE.InstancedMesh(geoDot, new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: !top, transparent: top }), l.length); im.renderOrder = top ? 34 : 0; im.userData.ownMat = true;
        l.forEach(function (s, i) { o.position.set(s.p[0], s.p[1], s.p[2]); o.scale.setScalar(s.r); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.setHex(s.c)); });
        marks.add(im);
      });
    }
    /* the terminal nearest to the pointer on the screen, unless a part hides it */
    var v3 = new THREE.Vector3();
    function pick(e, el, cam, depth, touch) {
      var r = el.getBoundingClientRect(), best = null, bd = 99, cm = r.height / 2 / Math.tan(cam.fov * Math.PI / 360);
      spots.forEach(function (s) {
        v3.set(s.p[0], s.p[1], s.p[2]);
        var away = v3.distanceTo(cam.position); v3.project(cam);
        if (v3.z > 1) return;
        var x = r.left + (v3.x + 1) / 2 * r.width, y = r.top + (1 - v3.y) / 2 * r.height, dd = Math.hypot(x - e.clientX, y - e.clientY);
        /* the reach shrinks with the view, so that from afar the middle of a part still selects the part */
        var k = cm / away, reach = touch ? Math.max(9, Math.min(26, k * 0.9 + 5)) : Math.max(5, Math.min(15, k * 0.5 + 2));
        if (/^(meter|fault|solo)$/.test(store.wire.view) && s.e[0] !== store.sel && k < (touch || store.wire.view === 'solo' ? 17 : 8)) return;
        /* the dots of the chosen part are drawn over everything, so they can be tapped through whatever stands in front */
        if (dd < reach && dd < bd && (away < depth + 2.5 || (s.e[0] === store.sel && /^(meter|fault|solo)$/.test(store.wire.view)))) { bd = dd; best = s; }
      });
      return best;
    }
    function hitWire(ray) { var h = ray.intersectObjects(cables.children, true)[0], o = h && h.object; while (o && !o.userData.wire) o = o.parent; return o ? { id: o.userData.wire, dist: h.distance } : null; }
    /* what follows the pointer: the name of the terminal, and the wire being pulled */
    function hover(s, pt, zoom) {
      empty(live);
      var W = store.wire, d = store.d;
      if (W.from) {
        var pa = d.parts.filter(function (p) { return p.id === W.from[0]; })[0], at = pa && E.place(store.A.G[pa.id], W.from[1]);
        if (at) {
          var end = s ? s.p : pt, pts = [at.p, [at.p[0] + at.d[0], at.p[1] + at.d[1], at.p[2] + at.d[2]]].concat(W.via.map(function (q) { var g = store.A.G[q.on]; return [g.c[0] + q.o[0], g.c[1] + q.o[1], g.c[2] + q.o[2]]; }));
          if (end) pts.push(end);
          var me = new THREE.Mesh(tube(pts, 0.16, 6), mat(s ? '#2ecc71' : '#1f6feb', 'glow')); me.userData.own = true; live.add(me);
        }
      }
      if (s) {
        var ring = new THREE.Mesh(geoDot, new THREE.MeshBasicMaterial({ color: 0x1f6feb, transparent: true, opacity: 0.55, depthTest: false })); ring.position.set(s.p[0], s.p[1], s.p[2]); ring.scale.setScalar(s.r * 1.9); ring.renderOrder = 36; live.add(ring);
        var tag = kit.textSprite(P.t(E.endName(d, s.e))), k = Math.max(0.12, Math.min(1.1, zoom / 330)); tag.scale.multiplyScalar(k); tag.position.set(s.p[0], s.p[1] + 5.2 * k, s.p[2]); tag.renderOrder = 40; live.add(tag);
      }
    }
    return {
      group: G, tube: tube, draw: draw, ending: ending,
      /* the XT90 moves: only its own cables are made again. `end`: it stands, so the arrows of the current follow too */
      flex: function (end) {
        if (end) { draw(); return; }
        Object.keys(laid).forEach(function (id) { var c = laid[id], w = c.w, a = shift(w.a), b = shift(w.b); if (!store.pull && !c.flexed) return; if (!a && !b && !c.flexed) return; c.flexed = !!(a || b); c.r = routes[id] = pulled(c.r0, a, b); shape(c.g, w, c.r, c.g.children[0].material, c.parts, c.dim); });
      },
      /* the wires that are on show now, with their way: for robot-trace.js. only(id): the arrows of the current run in this wire alone */
      list: function () { return Object.keys(laid).map(function (id) { return { id: id, w: laid[id].w, r: laid[id].r }; }); }, only: function (id) { only = id; if (tips && beads.length) move(performance.now()); }, beads: function (id) { return beads.filter(function (b) { return b.id === id; }); }, tipGeo: geoTip, tick: tick, pick: pick, hitWire: hitWire, hover: hover, clearHover: function () { empty(live); },
      box: function (id) { var r = routes[id]; if (!r) return null; var lo = r.pts[0].slice(), hi = r.pts[0].slice(); r.pts.forEach(function (p) { for (var k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k]); hi[k] = Math.max(hi[k], p[k]); } }); return { lo: lo, hi: hi }; },
      dispose: function () { clearFx(); if (puffTex) puffTex.dispose(); empty(cables); empty(marks); empty(live); empty(flow); empty(ghosts); geoTip.dispose(); Object.keys(mats).forEach(function (k) { mats[k].dispose(); }); [geoSleeve, geoBox, geoDot, geoRing].forEach(function (g) { g.dispose(); }); }
    };
  };

  /* ================= the "Wiring" tab ================= */
  var L = {
    views: { join: B('חיבורים', 'Connect'), build: B('שלב אחרי שלב', 'Step by step'), code: B('תוכנית', 'Program'), home: B('⚡ מבינים את החשמל', '⚡ Understand the electricity') },
    popped: B('נשרף', 'melted'), burned: B('נשרף', 'burned'),
    allLabs: B('כל התרגולים', 'All the exercises'), toWire: B('חזרה לחיווט', 'Back to the wiring'),
    intro: B('כאן מחברים את האלקטרוניקה כמו במציאות: לכל רכיב יש את ההדקים האמיתיים שלו, וכל כבל מקבל עובי, צבע, אורך וסוג קצה.', 'Here the electronics are wired as in reality: every part has its real terminals, and every wire gets a size, a colour, a length and the right end.'),
    how: B('הניחו פלטה ועליה רכיבים מהקבוצה "אלקטרוניקה" בארגז. אחר כך לחצו על הדק אחד ועל הדק שני, ונוצר כבל. לחיצה על פרופיל או על פלטה באמצע הדרך מוסיפה קליפס שהכבל עובר דרכו.', 'Put a plate on the frame, and parts from the "Electronics" group on it. Then click one terminal and another, and a wire is made. A click on a profile or a plate on the way adds a clip the wire runs through.'),
    load: B('טענו את הרובוט המחווט לדוגמה', 'Load the wired example robot'), loadNote: B('הטעינה מחליפה את מה שעל הבמה. "בטלו" מחזיר אותו.', 'Loading replaces what is on the stage. "Undo" brings it back.'),
    from: B('מתחילים מ:', 'Starting from:'), pickB: B('עכשיו בחרו את ההדק השני, במודל או ברשימה.', 'Now choose the second terminal, on the model or in a list.'), cancel: B('ביטול', 'Cancel'), clips: B('קליפסים', 'clips'),
    terms: B('ההדקים של הרכיב', 'The terminals of this part'), wiresOf: B('הכבלים', 'The wires'), noWires: B('עדיין אין כבלים.', 'No wires yet.'),
    wire: B('כבל', 'Wire'), size: B('עובי', 'Size'), colour: B('צבע', 'Colour'), cut: B('לחתוך', 'Cut'), cm: B('ס"מ', 'cm'), del: B('מחקו כבל', 'Delete wire'), unclip: B('הסירו קליפסים', 'Remove clips'), show: B('הציגו', 'Show'), end: B('קצה', 'End'),
    checks: B('בדיקת החיווט', 'Wiring check'), good: B('החיווט שלם ואין בו טעויות.', 'The wiring is complete, with no mistakes.'), errs: B('טעויות', 'mistakes'), todo: B('עוד לא מחובר', 'not connected yet'), know: B('חשוב לדעת לפני שבונים', 'Know before building'), more: B('ועוד', 'and'), moreT: B('נוספים', 'more'),
    sw: { breaker: B('מפסק ראשי', 'Main breaker'), estop: B('לחצן חירום', 'Emergency stop'), go: B('שלט', 'Remote'), psu: B('ספק', 'Supply'), start: B('לחצן התנעה', 'Start button') }, press: B('לחצו', 'Press'), on: B('מופעל', 'On'), off: B('כבוי', 'Off'), pressed: B('לחוץ', 'Pressed'), free: B('משוחרר', 'Released'), fwd: B('קדימה', 'Forward'), stop: B('עצור', 'Stop'), back: B('אחורה', 'Back'),
    colors: B('אדום: 24V. כתום: 5V. כחול: מינוס. חוט אות נשאר בצבע שלו.', 'Red: 24 V. Orange: 5 V. Blue: minus. A signal wire keeps its own colour.'),
    st: { pico: B('Pico', 'Pico'), rx: B('מקלט', 'Receiver'), con: B('ממסר', 'Contactor'), rel: B('ממסר עזר', 'Helper relay'), held: B('מחזיק', 'Holding'), drop: B('למטה, מחכה להתנעה', 'Down, waiting for start'), up: B('יש מתח', 'Powered'), down: B('אין מתח', 'No power'), closed: B('סגור, המנועים מקבלים מתח', 'Closed: the motors have power'), open: B('פתוח, המנועים מנותקים', 'Open: the motors are cut off'), f: B('מסתובב קדימה', 'Turning forward'), b: B('מסתובב אחורה', 'Turning back'), s: B('עומד', 'Standing') },
    bad: B('אל תפעילו כך במציאות: יש טעות ששורפת רכיבים. ראו "חיבורים".', 'Do not switch this on in reality: there is a mistake that burns parts. See "Connect".'),
    jump: B('המנועים התחילו להסתובב ברגע שחזר המתח, כי הסטיק לא היה באמצע. במציאות זה מסוכן: מחזירים את הסטיק לאמצע לפני שמשחררים את הלחצן או מרימים את המפסק.', 'The motors started the moment power came back, because the stick was not in the middle. In reality this is dangerous: put the stick in the middle before releasing the button or raising the breaker.'),
    held: B('הבקר לא מפעיל את המנועים, כי הסטיק לא היה באמצע כשחזר המתח. החזירו אותו ל"עצור" ואז נסעו.', 'The driver does not run the motors, because the stick was not in the middle when power came back. Put it on "Stop" first, then drive.'),
    spinT: B('שני הצדדים מסתובבים בכיוונים הפוכים, ולכן הרובוט יסתובב במקום. החליפו בין שני החוטים של אחד המנועים.', 'The two sides turn opposite ways, so the robot would spin on the spot. Swap the two leads of one motor.'),
    dirNote: B('איזה כיוון הוא "קדימה" בודקים במציאות כשהגלגלים באוויר. אם שני הצדדים נוסעים אחורה, הופכים את הכיוון בתוכנית.', 'Which way is "forward" is tested in reality, with the wheels off the ground. If both sides run back, reverse it in the program.'),
    before: B('לפני שמתחילים', 'Before you start'), beforeL: [B('מקור הכוח מנותק: מחבר ה-XT90 פתוח, והכבלים שלו מתחברים אחרונים.', 'The power source is disconnected: the XT90 is open, and its cables go on last.'), B('המפסק הראשי למטה, לחצן החירום לחוץ, וכל הנתיכים מחוץ לבתים שלהם.', 'The main breaker is down, the emergency stop is pressed, and all the fuses are out of their holders.'), B('סמנו כל כבל בשני הקצוות במספר שלו.', 'Mark every wire at both ends with its number.')],
    ready: B('הכול מוכן, לכבל הראשון', 'All ready, first wire'), step: B('כבל', 'Wire'), of: B('מתוך', 'of'), done: B('חיברתי, לכבל הבא', 'Connected, next wire'), prev: B('הקודם', 'Previous'), next: B('דלגו', 'Skip'), undone: B('סמנו כלא מחובר', 'Mark as not connected'), cutTo: B('חתכו', 'Cut'), endA: B('קצה א', 'End A'), endB: B('קצה ב', 'End B'), to: B('אל', 'to'),
    test: B('בדיקה', 'Test'), testOf: B('לפני שממשיכים לשלב הבא', 'Before going on to the next stage'), p1: B('חוד אדום', 'Red probe'), p2: B('חוד שחור', 'Black probe'), what: B('מה עושים', 'What to do'), expect: B('מה צריך לצאת', 'What should come out'),
    pass: B('יצא כמו שצריך', 'As expected'), fail: B('יצא אחרת', 'Something else'), again: B('תיקנתי, עכשיו תקין', 'Fixed, it is right now'), later: B('דלגו לעת עתה', 'Skip for now'), fixIt: B('מה לבדוק', 'What to check'), liveH: B('הדלקה ראשונה, בדיקה אחרי בדיקה', 'First switch-on, test after test'), testsH: B('בדיקות', 'Tests'),
    tryIt: B('תרגלו קודם במולטימטר הווירטואלי', 'Practise on the virtual multimeter first'),
    goLive: B('להדלקה הראשונה', 'To the first switch-on'),
    allPass: B('כל הבדיקות עברו. אפשר לעבור לתוכנית 3 ולנסות נסיעה.', 'Every test passed. Go on to program 3 and try driving.'),
    label: B('הדפיסו מדבקות לכבלים', 'Print labels for the wires'), labelT: B('לכל כבל שתי מדבקות, אחת לכל קצה. מדפיסים על נייר מדבקות, או על נייר רגיל עם סלוטייפ.', 'Two labels for each wire, one for each end. Print on label paper, or on plain paper with clear tape.'),
    progT: B('מעתיקים לתוכנה Thonny, שומרים ב-Pico בשם main.py ומריצים. מתחילים בתוכנית 1.', 'Copy it into Thonny, save it on the Pico as main.py and run. Start with program 1.'),
    prog: [B('1. בדיקת השלט', '1. Test the remote'), B('2. מנוע אחד, לאט', '2. One motor, slowly'), B('3. נסיעה', '3. Drive')],
    progD: [B('מדפיסה את מצב הסטיקים והמתג. שום מנוע לא זז, ואפשר להריץ אותה כשה-Pico מחובר רק ל-USB ולמקלט.', 'Prints the sticks and the switch. No motor moves.'), B('עד 20% מהמהירות, רק כשהמתג חמוש והסטיק התחיל מהאמצע. הגלגלים באוויר.', 'Up to 20% of the speed, only with the switch armed and the stick starting in the middle. Wheels in the air.'), B('סטיק ימין: קדימה, אחורה, ימינה ושמאלה. מתחילים ב-40% מהמהירות.', 'Right stick: forward, back, right and left. Starts at 40% of the speed.')],
    copy: B('העתקה', 'Copy'), copied: B('הועתק', 'Copied'), dl: B('הורדת main.py', 'Download main.py'), noProg: B('אפשר לכתוב תוכנית אחרי שהחיווט הבא קיים:', 'The program can be written once these are wired:'),
    remoteH: B('בשלט', 'On the remote'), remoteL: [B('ערוץ 5 מוגדר למתג, למשל SwA. למעלה: כבוי. למטה: חמוש.', 'Channel 5 is set to a switch, such as SwA. Up: off. Down: armed.'), B('ב-Failsafe, ערוץ 5 במצב כבוי. כך כיבוי השלט עוצר את הרובוט.', 'In the failsafe menu channel 5 is off, so switching the remote off stops the robot.'), B('סטיק ימין הוא הנהיגה. הוא חוזר לאמצע לבד, וזה מה שעוצר כשעוזבים.', 'The right stick drives. It springs back to the middle, and that is what stops the robot when you let go.')],
    usb: B('מחברים USB רק כשהממיר מנותק מ-VSYS (פין 39), או כשיש שם דיודת שוטקי.', 'Connect USB only with the converter off VSYS (pin 39), or with a Schottky diode there.'),
    fin: B('כל הכבלים מחוברים', 'All the wires are connected'), finL: [B('עברו שוב על כל כבל מול הרשימה, ומשכו בעדינות כל חיבור.', 'Go over every wire against the list, and pull each joint gently.'), B('במולטימטר, במצב התנגדות: בין הפלוס למינוס של צד הרובוט ב-XT90 אין קצר.', 'With a multimeter on resistance: no short between plus and minus on the robot side of the XT90.'), B('הרימו את הרובוט כך שהגלגלים באוויר.', 'Raise the robot so the wheels are off the ground.'), B('הכניסו את הנתיכים, חברו את ה-XT90, הרימו את המפסק ובדקו 5V ביציאת הממיר לפני שמשחררים את לחצן החירום.', 'Put the fuses in, join the XT90, raise the breaker, and check for 5 V at the converter before releasing the emergency stop.'), B('סטיק באמצע, משחררים את לחצן החירום, ובודקים שלחיצה עליו עוצרת את המנועים.', 'With the stick in the middle, release the emergency stop, and check that pressing it stops the motors.'), B('תוך כדי נסיעה, כשהגלגלים באוויר, כבו את השלט. המנועים צריכים להיעצר.', 'While driving with the wheels in the air, switch the remote off. The motors must stop.'), B('זכרו שאין לרובוט בלם. במדרון הוא עלול להתגלגל גם אחרי עצירה.', 'Remember that the robot has no brake. On a slope it may roll even after a stop.')],
    qual: B('לפני הפעלה ראשונה, בקשו ממי שמוסמך לחשמל לבדוק את החיווט.', 'Before the first switch-on, have someone qualified in electrics check the wiring.'),
    reset: B('התחילו מהתחלה', 'Start over'), notReady: B('יש עדיין טעויות או חיבורים חסרים. סיימו אותם ב"חיבורים" לפני שבונים.', 'There are still mistakes or missing connections. Finish them in "Connect" before building.'),
    sheetH: B('חיווט', 'Wiring'), buyH: B('כבלים וקצוות להכין', 'Wire and ends to prepare'), pinsH: B('הפינים של ה-Pico, לתוכנית', 'The Pico pins, for the program'), pinW: B('פין', 'pin'), thru: B('כבלים שעוברים דרך פלטה צריכים חור עם גומיית הגנה.', 'Wires that pass through a plate need a hole with a rubber grommet.'),
    colN: B('מס\'', 'No.'), colW: B('כבל', 'Wire'), colA: B('מ-', 'From'), colB: B('אל', 'To'),
    model: B('הדגם והמידות', 'Model and sizes')
  };
  P.robotWireText = L;

  P.robotWirePanel = function (store, h) {
    var T = P.t, esc = P.esc, W = store.wire;
    var lab = P.robotLab(store, {
      lab: h.lab, saveLab: h.saveLab, render: h.render, wiring: h.wiring, top: h.top, plate: h.plate, focusWire: h.focusWire, focusPart: h.focusPart,
      terms: function (p) { return termButtons(p); }, old: function () { return powerHtml(); }, example: function () { return '<div class="rf-acts">' + btn('data-wact="load"', T(L.load), 'btn') + '</div><p class="muted" style="font-size:.85rem">' + T(L.loadNote) + '</p>'; },
      view: function (v) { setView(v); }
    });
    function setView(v) { W.view = v; h.top(); W.from = null; W.via = []; W.flash = []; lab.open(v); h.render(); }
    function measuring() { return W.view === 'meter' || W.view === 'fault'; }
    /* the wires that are on show: in "Wire it alone" the ones of the student */
    function wires() { return (lab.wires && lab.wires()) || store.d.wires || []; }
    W.later = {}; W.gate = true; W.go = false; W.prog = 1;            // tests put off for now, whether a test may stand before the next wire, and the program on show
    function btn(attr, label, cls) { return '<button type="button" class="' + (cls || 'btn ghost small') + '" ' + attr + '>' + label + '</button>'; }
    function part(id) { return store.d.parts.filter(function (p) { return p.id === id; })[0]; }
    function wireNo(id) { return (store.d.wires || []).map(function (w) { return w.id; }).indexOf(id) + 1; }
    function sw(c) { return '<i class="rw-dot" style="background:' + (E.COLORS[c] || E.COLORS.grey).hex + '"></i>'; }
    function len(w) { var r = E.route(store.d, store.A.G, w, wireNo(w.id) - 1); return r ? E.cutLen(r.len) : 0; }

    function termButtons(p) {
      var T0 = E.terms(p), used = {};
      wires().forEach(function (w) { [w.a, w.b].forEach(function (e) { if (e[0] === p.id) used[e[1]] = (used[e[1]] || 0) + 1; }); });
      function one(id) {
        var t = T0[id], me = measuring(), on = function (e) { return e && e[0] === p.id && e[1] === id; }, cur = on(W.from), must = !me && W.view !== 'solo' && !used[id] && (t.want || t.sig || t.coil || E.kindOf(p) === 'motor');
        return '<button type="button" class="rw-t' + (cur ? ' on' : '') + (me ? (on(W.lab.r) ? ' lb-r' : on(W.lab.b) ? ' lb-b' : '') : used[id] ? ' used' : must ? ' must' : '') + '" data-wterm="' + p.id + '|' + id + '">' + (t.pin ? '<small>' + t.pin + '</small> ' : '') + '<span dir="auto">' + esc(T(E.L2(t.n))) + '</span></button>';
      }
      if (E.kindOf(p) === 'pico') {                 // the two rows of the board, as it looks from above with the USB up
        var rows = '';
        for (var i = 1; i <= 20; i++) rows += one('P' + i) + one('P' + (41 - i));
        return '<div class="rw-pico" dir="ltr">' + rows + '</div>';
      }
      if (E.kindOf(p) === 'receiver') return '<div class="rw-rx" dir="ltr">' + ['IBUS', 'SENS', 'BVCC', 'CH1', 'CH2', 'CH3', 'CH4', 'CH5', 'CH6'].map(function (c) { return one(c + 'S') + one(c + 'P') + one(c + 'M'); }).join('') + '</div>';
      return '<div class="rw-ts">' + Object.keys(T0).map(one).join('') + '</div>';
    }
    function wireCard(w) {
      var no = wireNo(w.id);
      return '<div class="card rw-sel"><b>' + sw(w.c) + T(L.wire) + ' ' + no + '</b><p>' + esc(T(E.endName(store.d, w.a))) + ' <span aria-hidden="true">⇄</span> ' + esc(T(E.endName(store.d, w.b))) + '</p>' +
        '<div class="rf-f"><span>' + T(L.size) + '</span><span class="chips" style="margin:0">' + ['10', '14', '18', '24'].map(function (g) { return btn('data-wset="g|' + g + '"', '<span class="ltr">' + E.GAUGES[g].name + '</span>', 'chip' + (w.g === g ? ' on' : '')); }).join('') + '</span></div>' +
        '<div class="rf-f"><span>' + T(L.colour) + '</span><span class="rw-cols">' + Object.keys(E.COLORS).map(function (c) { return '<button type="button" class="rw-c' + (w.c === c ? ' on' : '') + '" data-wset="c|' + c + '" style="background:' + E.COLORS[c].hex + '" title="' + esc(T(E.COLORS[c].name)) + '" aria-label="' + esc(T(E.COLORS[c].name)) + '"></button>'; }).join('') + '</span></div>' +
        '<p class="muted">' + T(L.cut) + ' <b class="ltr">' + len(w) + '</b> ' + T(L.cm) + '</p><div class="rf-acts">' + (w.via ? btn('data-wact="unclip"', T(L.unclip)) : '') + btn('data-wact="del"', T(L.del)) + '</div></div>';
    }
    function checksHtml() {
      var list = store.A.elec, bad = list.filter(function (c) { return c.lvl === 'err' || c.lvl === 'warn'; }), todo = list.filter(function (c) { return c.lvl === 'todo'; }), info = list.filter(function (c) { return c.lvl === 'info'; });
      function li(c) { return '<li class="ck ' + (c.lvl === 'err' ? 'err' : c.lvl === 'warn' ? 'warn' : 'todo') + '"><span class="ck-dot"></span><span>' + esc(T(c.t)) + (c.ids.length || c.wires.length ? ' ' + btn('data-wchk="' + list.indexOf(c) + '"', T(L.show), 'btn ghost small rf-show') : '') + (c.why ? '<small class="muted rf-why">' + esc(T(c.why)) + '</small>' : '') + '</span></li>'; }
      var html = '<h3>' + T(L.checks) + (bad.length || todo.length ? ' <small class="muted">' + (bad.length ? bad.length + ' ' + T(L.errs) : '') + (bad.length && todo.length ? ' · ' : '') + (todo.length ? todo.length + ' ' + T(L.todo) : '') + '</small>' : '') + '</h3>';
      if (!bad.length && !todo.length) html += '<p class="expect" style="margin:0">' + T(L.good) + '</p>';
      else html += '<div class="card"><ul class="checks">' + bad.map(li).join('') + todo.slice(0, 8).map(li).join('') + '</ul>' + (todo.length > 8 ? '<p class="muted">' + T(L.more) + ' ' + (todo.length - 8) + ' ' + T(L.moreT) + '</p>' : '') + '</div>';
      if (info.length) html += '<h3>' + T(L.know) + '</h3><div class="card"><ul class="checks">' + info.map(li).join('') + '</ul></div>';
      return html;
    }
    function joinHtml() {
      var html = '', p = store.sel && part(store.sel), k = p && E.kindOf(p), ws = store.d.wires || [], w = W.sel && ws.filter(function (x) { return x.id === W.sel; })[0];
      if (W.from) html += '<div class="card rw-from"><b>' + T(L.from) + '</b> ' + esc(T(E.endName(store.d, W.from))) + (W.via.length ? ' · ' + W.via.length + ' ' + T(L.clips) : '') + '<p>' + T(L.pickB) + '</p>' + btn('data-wact="cancel"', T(L.cancel)) + '</div>';
      if (k) html += '<h3>' + esc(T(E.nameOf(store.d, p))) + '</h3>' + (E.KINDS[k].role ? '<p class="muted rf-role" style="margin-top:0">' + esc(T(E.KINDS[k].role)) + '</p>' : '') + termButtons(p);
      if (w) html += wireCard(w);
      if (!html) html = '<p class="muted">' + T(L.how) + '</p>';
      html += checksHtml() + '<h3>' + T(L.wiresOf) + (ws.length ? ' (' + ws.length + ')' : '') + '</h3>';
      html += ws.length ? '<ul class="rw-list">' + ws.map(function (x, i) { return '<li><button type="button" data-wsel="' + x.id + '"' + (x.id === W.sel ? ' class="on"' : '') + '>' + sw(x.c) + '<b>' + (i + 1) + '</b> <span>' + esc(T(E.endName(store.d, x.a))) + ' ⇄ ' + esc(T(E.endName(store.d, x.b))) + '</span></button></li>'; }).join('') + '</ul>' : '<p class="muted">' + T(L.noWires) + '</p>';
      return html;
    }
    function powerHtml() {
      var s = W.sw, r = E.power(store.d, s), kinds = {}; store.d.parts.forEach(function (p) { kinds[E.kindOf(p)] = p; }); s.coils = r.coils;
      var con = !!kinds.contactor && !!(r.coils || {})[kinds.contactor.id], ms = Object.keys(r.motors);
      function row(label, on, text) { return '<li class="ck ' + (on ? 'ok' : 'todo') + '"><span class="ck-dot"></span><span><b>' + label + '</b>: ' + text + '</span></li>'; }
      /* which way each side really moves: the motor on the left looks the other way */
      var way = ms.map(function (id) { var g = store.A.G[id]; return r.motors[id] * (g.out || 1); }), split = way.filter(Boolean).some(function (x) { return x !== way.filter(Boolean)[0]; });
      var hasCon = !!kinds.contactor;
      return (r.bad ? '<p class="callout">' + T(L.bad) + '</p>' : '') +
        '<div class="rw-sw"><div class="rf-f"><span>' + T(!kinds.breaker && kinds.psu ? L.sw.psu : L.sw.breaker) + '</span><span class="chips" style="margin:0">' + btn('data-wsw="breaker|0"', T(L.off), 'chip' + (!s.breaker ? ' on' : '')) + btn('data-wsw="breaker|1"', T(L.on), 'chip' + (s.breaker ? ' on' : '')) + '</span></div>' +
        '<div class="rf-f"><span>' + T(L.sw.estop) + '</span><span class="chips" style="margin:0">' + btn('data-wsw="estop|1"', T(L.pressed), 'chip' + (s.estop ? ' on rw-red' : '')) + btn('data-wsw="estop|0"', T(L.free), 'chip' + (!s.estop ? ' on' : '')) + '</span></div>' +
        (kinds.start ? '<div class="rf-f"><span>' + T(L.sw.start) + '</span><span class="chips" style="margin:0">' + btn('data-wsw="start|1"', T(L.press), 'chip rb-go') + '</span></div>' : '') +
        '<div class="rf-f"><span>' + T(L.sw.go) + '</span><span class="chips" style="margin:0">' + [['-1', L.back], ['0', L.stop], ['1', L.fwd]].map(function (q) { return btn('data-wsw="go|' + q[0] + '"', T(q[1]), 'chip' + (String(s.go) === q[0] ? ' on' : '')); }).join('') + '</span></div></div>' +
        '<div class="card"><ul class="checks">' + row(T(L.st.pico), r.pico, T(r.pico ? L.st.up : L.st.down)) + row(T(L.st.rx), r.rx, T(r.rx ? L.st.up : L.st.down)) + (hasCon ? row(T(L.st.con), con, T(con ? L.st.closed : L.st.open)) : '') + (kinds.relay ? row(T(L.st.rel), !!(r.coils || {})[kinds.relay.id], T((r.coils || {})[kinds.relay.id] ? L.st.held : L.st.drop)) : '') +
        ms.map(function (id, i) { return row(esc(T(E.nameOf(store.d, part(id)))), !!way[i], T(way[i] > 0 ? L.st.f : way[i] < 0 ? L.st.b : L.st.s)); }).join('') + '</ul></div>' + (W.jump && way.some(Boolean) ? '<p class="callout">' + T(L.jump) + '</p>' : W.jump ? '<p class="rw-note">' + T(L.held) + '</p>' : '') + (split ? '<p class="callout">' + T(L.spinT) + '</p>' : '') +
        '<p class="muted">' + T(L.colors) + '</p><p class="muted">' + T(L.dirNote) + '</p>';
    }
    function buildHtml() {
      var st = E.steps(store.d, store.A.G), n = st.length, done = st.filter(function (s) { return s.w.ok; }).length, open = store.A.elec.filter(function (c) { return c.lvl !== 'info'; }).length;
      if (!n) return '<p class="muted">' + T(L.noWires) + '</p>';
      var i = -1; st.forEach(function (s, q) { if (s.w.id === W.cur) i = q; });
      if (i < 0 && done < n) { st.some(function (s, q) { if (!s.w.ok) { i = q; return true; } return false; }); W.cur = st[i].w.id; }
      var bar = '<div class="rf-tour-bar"><i style="width:' + Math.round(done / n * 100) + '%"></i></div>', html = (open ? '<p class="callout">' + T(L.notReady) + '</p>' : '') + '<p><b class="ltr">' + done + '</b> ' + T(L.of) + ' <b class="ltr">' + n + '</b></p>' + bar;
      var ts = P.robotCode.tests(store.d), res = store.d.tests || {}, stages = {};
      st.forEach(function (s) { stages[s.stage] = (stages[s.stage] || 0) + (s.w.ok ? 0 : 1); });
      /* the tests of a stage come up as soon as all its wires, and those of the stages before it, are in */
      var due = ts.filter(function (t) { return !t.live && res[t.key] !== 1 && !W.later[t.key] && !Object.keys(stages).some(function (k) { return +k <= t.stage && stages[k]; }); })[0];
      if (!open && !due && done === n && W.go) due = ts.filter(function (t) { return t.live && res[t.key] !== 1 && !W.later[t.key]; })[0];
      function testCard(t) {
        var bad = res[t.key] === -1;
        return '<div class="card rw-step rb-test' + (bad ? ' bad' : '') + '"><small class="muted">' + T(t.live ? L.liveH : L.testOf) + '</small><h3>' + T(L.test) + ': <span>' + esc(T(P.robotCode.MODE[t.mode])) + '</span></h3>' +
          (t.mode === 'look' ? '<div class="rw-end"><small>' + T(L.what) + '</small><b>' + esc(T(t.a)) + '</b><span>' + esc(T(t.b)) + '</span></div>' : '<div class="rw-end"><small>' + T(L.p1) + '</small><b>' + esc(T(t.a)) + '</b></div><div class="rw-end"><small>' + T(L.p2) + '</small><b>' + esc(T(t.b)) + '</b></div>') +
          '<div class="rw-end rb-want"><small>' + T(L.expect) + '</small><b>' + esc(T(t.want)) + '</b></div>' + (bad ? '<p class="callout"><b>' + T(L.fixIt) + ':</b> ' + esc(T(t.bad)) + '</p>' : '') +
          '<div class="rf-acts">' + btn('data-wtest="' + t.key + '|1"', '✔ ' + T(bad ? L.again : L.pass), 'btn small') + (bad ? '' : btn('data-wtest="' + t.key + '|-1"', T(L.fail))) + btn('data-wtest="' + t.key + '|0"', T(L.later)) + (lab.can(t.key) ? btn('data-wreal="' + t.key + '"', '📟 ' + T(L.tryIt)) : '') + '</div></div>';
      }
      function testList() { return '<h3>' + T(L.testsH) + ' (' + ts.filter(function (t) { return res[t.key] === 1; }).length + '/' + ts.length + ')</h3><ul class="rw-list">' + ts.map(function (t) { return '<li><button type="button" data-wtest="' + t.key + '|2">' + (res[t.key] === 1 ? '<i class="rw-ok">✔</i>' : res[t.key] === -1 ? '<i class="rb-bad">✘</i>' : '<i class="rb-no"></i>') + '<span>' + esc(T(t.a)) + (T(t.b) ? ' ⇄ ' + esc(T(t.b)) : '') + '</span></button></li>'; }).join('') + '</ul>'; }
      var tools = '<div class="rf-acts">' + btn('data-wact="labels"', T(L.label)) + '</div><p class="muted" style="font-size:.85rem">' + T(L.labelT) + '</p>';
      if (due) due = testCard(due);
      function ul(a) { return '<ol class="rf-tips">' + a.map(function (x) { return '<li>' + esc(T(x)) + '</li>'; }).join('') + '</ol>'; }
      if (!done && !W.ready) return html + '<div class="card"><b>' + T(L.before) + '</b>' + ul(L.beforeL) + (P.robotFilms ? P.robotFilms.btns(['cables']) : '') + '</div><div class="rf-acts">' + btn('data-wact="ready"', T(L.ready), 'btn') + '</div>' + tools;
      if (due && (i < 0 || W.gate)) return html + due + testList() + tools;
      var passed = ts.length && ts.every(function (t) { return res[t.key] === 1; });
      /* the wires are in: what to do before power, then the live tests one by one, then driving */
      if (done === n && i < 0) return html + (passed ? '<p class="expect">' + T(L.allPass) + '</p><div class="rf-acts">' + btn('data-wview="code"', T(L.views.code), 'btn small') + '</div><p class="rw-note">' + T(L.finL[L.finL.length - 1]) + '</p>'
        : '<div class="card"><b>' + T(L.fin) + '</b>' + ul(ts.length ? [L.finL[0], L.finL[2]] : L.finL) + '<p><b>' + T(L.qual) + '</b></p>' + (ts.length ? '<div class="rf-acts">' + btn('data-wact="golive"', T(L.goLive), 'btn small') + '</div>' : '') + '</div>') + testList() + tools + btn('data-wact="reset"', T(L.reset));
      var s = st[i], w = s.w;
      html += '<div class="card rw-step"><small class="muted">' + esc(T(E.STAGES[s.stage])) + '</small><h3>' + sw(w.c) + T(L.step) + ' ' + s.no + '</h3><p class="rw-cut">' + T(L.cutTo) + ' <b class="ltr">' + s.len + '</b> ' + T(L.cm) + ', <span class="ltr">' + E.GAUGES[w.g].name + '</span>, ' + T(E.COLORS[w.c].name) + '</p>' +
        [[L.endA, s.a], [L.endB, s.b]].map(function (q) { return '<div class="rw-end"><small>' + T(q[0]) + '</small><b>' + esc(T(q[1].name)) + '</b><span>' + esc(q[1].fit ? T(q[1].fit) : '') + '</span></div>'; }).join('') +
        s.notes.map(function (n) { return '<p class="rw-note">' + esc(T(n)) + '</p>'; }).join('') +
        (P.robotFilms ? P.robotFilms.btns(P.robotFilms.ofAll([w.a, w.b].map(function (q) { return E.kindOf(P.robotDesign.find(store.d, q[0])) || ''; })), 3) : '') +
        '<div class="rf-acts">' + (w.ok ? btn('data-wact="undone"', T(L.undone)) : btn('data-wact="done"', '✔ ' + T(L.done), 'btn small')) + btn('data-wact="prev"', T(L.prev)) + btn('data-wact="next"', T(L.next)) + '</div></div>';
      var lastS = -1;
      html += '<ul class="rw-list">' + st.map(function (x) { var hd = x.stage !== lastS ? '<li class="rw-h">' + esc(T(E.STAGES[x.stage])) + '</li>' : ''; lastS = x.stage; return hd + '<li><button type="button" data-wstep="' + x.w.id + '"' + (x.w.id === W.cur ? ' class="on"' : '') + '>' + (x.w.ok ? '<i class="rw-ok">✔</i>' : sw(x.w.c)) + '<b>' + x.no + '</b> <span>' + esc(T(x.a.name)) + ' ⇄ ' + esc(T(x.b.name)) + '</span></button></li>'; }).join('') + '</ul>';
      return html + (done ? testList() : '') + tools;
    }
    function codeHtml() {
      var r = P.robotCode.program(store.d, store.A, W.prog, T), html = '<div class="chips rw-views">' + L.prog.map(function (x, i) { return btn('data-wprog="' + (i + 1) + '"', T(x), 'chip' + (W.prog === i + 1 ? ' on' : '')); }).join('') + '</div>';
      if (!r.text) return html + '<p class="callout">' + T(L.noProg) + '</p><ul class="rb-lines">' + r.missing.map(function (m) { return '<li>' + esc(T(m)) + '</li>'; }).join('') + '</ul>';
      return html + '<p>' + T(L.progD[W.prog - 1]) + '</p><div class="rf-acts">' + btn('data-wact="copy"', T(L.copy), 'btn small') + btn('data-wact="py"', T(L.dl)) + '</div><pre class="rb-code" dir="ltr" id="rb-code"><code>' + r.text.split('\n').map(function (l) { return /#/.test(l) ? esc(l.slice(0, l.indexOf('#'))) + '<i dir="auto">' + esc(l.slice(l.indexOf('#'))) + '</i>' : esc(l); }).join('\n') + '</code></pre>' +
        '<p class="muted">' + T(L.progT) + '</p><p class="rw-note">' + T(L.usb) + '</p><h3>' + T(L.remoteH) + '</h3><ul class="rb-lines">' + L.remoteL.map(function (x) { return '<li>' + T(x) + '</li>'; }).join('') + '</ul>';
    }
    /* two labels for every wire, to cut out */
    function printLabels() {
      var ls = P.robotCode.labels(store.d, store.A);
      h.print('<div class="rb-labels">' + ls.map(function (w) {
        return [[w.a, w.b], [w.b, w.a]].map(function (q) { return '<div class="rb-label"><i style="background:' + E.COLORS[w.c].hex + '"></i><b>' + w.no + '</b><span><strong>' + esc(T(q[0])) + '</strong><small>' + T(L.to) + ' ' + esc(T(q[1])) + '</small></span></div>'; }).join('');
      }).join('') + '</div>', 'A4 portrait');
    }
    function html() {
      if (!E.hasElec(store.d)) return '<p>' + T(L.intro) + '</p><p class="muted">' + T(L.how) + '</p><div class="rf-acts">' + btn('data-wact="load"', T(L.load), 'btn') + '</div><p class="muted" style="font-size:.85rem">' + T(L.loadNote) + '</p>' + (store.sel && part(store.sel) && E.kindOf(part(store.sel)) ? joinHtml() : '');
      if (lab.full()) return '<div class="lb-tabs">' + (W.view === 'home' ? '' : btn('data-wview="home" title="' + T(L.allLabs) + '"', '☰ ' + T(L.allLabs), 'lb-tab lb-all')) + '<b class="lb-name">' + lab.name(W.view) + '</b>' + lab.sound() + btn('data-wview="join" aria-label="' + T(L.toWire) + '" title="' + T(L.toWire) + '"', '↩', 'lb-tab lb-out') + '</div>' + lab.html(W.view);
      return '<div class="chips rw-views">' + Object.keys(L.views).map(function (v) { return btn('data-wview="' + v + '"', T(L.views[v]), 'chip' + (W.view === v || (v === 'home' && lab.has(W.view)) ? ' on' : '')); }).join('') + '</div>' + ({ join: joinHtml, build: buildHtml, code: codeHtml }[W.view] || function () { return lab.html(W.view); })();
    }

    function copyOld(t) { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) { /* the text can still be selected by hand */ } a.remove(); }
    /* ---------- what the clicks do ---------- */
    function begin(e) { W.from = e; W.via = []; W.sel = null; h.hint(L.pickB, true); h.render(); }
    function cancel() { W.from = null; W.via = []; h.hint(null); h.render(); }
    /* a terminal was chosen, on the model or in the list: the first end, or the second */
    function terminal(e) {
      if (measuring()) return lab.probe(e);
      if (W.view === 'solo') return lab.join(e);
      if (!W.from) return begin(e);
      if (W.from[0] === e[0] && W.from[1] === e[1]) return cancel();
      var no = E.joinError(store.d, W.from, e), from = W.from, via = W.via, id;
      if (no) return h.hint(no, false);
      W.from = null; W.via = [];
      store.edit(function (n) { id = E.addWire(n, from, e, { via: via }).id; });
      W.sel = id; h.hint(null); h.render();
    }
    function clip(partId, pt) { var g = store.A.G[partId]; if (!g || !g.c) return; W.via.push({ on: partId, o: [pt[0] - g.c[0], pt[1] - g.c[1], pt[2] - g.c[2]].map(function (v) { return Math.round(v * 100) / 100; }) }); h.render(); }
    function change(fn) { store.edit(function (n) { var w = (n.wires || []).filter(function (x) { return x.id === (W.view === 'build' ? W.cur : W.sel); })[0]; if (w) fn(w, n); }); }
    function goStep(by) { var st = E.steps(store.d, store.A.G), i = st.map(function (s) { return s.w.id; }).indexOf(W.cur); i = Math.max(0, Math.min(st.length - 1, i + by)); W.cur = st[i] && st[i].w.id; h.render(); h.card(); h.focusWire(W.cur); }
    function click(b) {
      var v;
      if (lab.click(b)) return true;
      if ((v = b.getAttribute('data-wreal'))) { lab.real(v); return true; }
      if ((v = b.getAttribute('data-wview'))) { setView(v); if (v === 'build' && W.cur && (W.ready || (store.d.wires || []).some(function (w) { return w.ok; }))) h.focusWire(W.cur); else h.plate(); return true; }
      if ((v = b.getAttribute('data-wterm'))) { terminal(v.split('|')); return true; }
      if ((v = b.getAttribute('data-wsel'))) { W.sel = W.sel === v ? null : v; store.sel = null; W.flash = []; h.render(); if (W.sel) h.focusWire(W.sel); return true; }
      if ((v = b.getAttribute('data-wprog'))) { W.prog = +v; h.render(); return true; }
      if ((v = b.getAttribute('data-wtest'))) {
        var tq = v.split('|'), tk = tq[0], tv = +tq[1], tt = P.robotCode.tests(store.d).filter(function (x) { return x.key === tk; })[0];
        if (tv === 0) W.later[tk] = 1; else { delete W.later[tk]; store.mark(function (n) { n.tests = n.tests || {}; if (tv === 2) delete n.tests[tk]; else n.tests[tk] = tv; if (!Object.keys(n.tests).length) delete n.tests; }); }
        if (tv === 2) { W.gate = true; Object.keys(W.later).forEach(function (k) { delete W.later[k]; }); W.cur = null; }
        h.render(); h.card(); if (tt && tt.ids[0] && tv) h.focusPart(tt.ids[0]); return true;
      }
      if ((v = b.getAttribute('data-wstep'))) { W.cur = v; W.gate = false; h.render(); h.focusWire(v); return true; }
      if ((v = b.getAttribute('data-wset'))) { var q = v.split('|'); change(function (w) { w[q[0]] = q[1]; }); return true; }
      if ((v = b.getAttribute('data-wsw'))) { var z = v.split('|'); var was = E.power(store.d, W.sw); W.sw.coils = was.coils; W.sw[z[0]] = z[0] === 'go' ? +z[1] : z[1] === '1'; var now = E.power(store.d, W.sw); W.sw.coils = now.coils; delete W.sw.start;
        if (!W.sw.go) W.sw.hold = false;
        W.jump = z[0] !== 'go' && !!W.sw.go && Object.keys(now.motors).some(function (m) { return now.motors[m] && !was.motors[m]; });
        if (W.jump) W.sw.hold = true;
        h.render(); return true; }
      if ((v = b.getAttribute('data-wchk'))) { var c = store.A.elec[+v]; if (c) { W.flash = c.wires.slice(); W.sel = c.wires.length === 1 ? c.wires[0] : null; if (c.ids.length) store.sel = c.ids[0]; h.render(); if (c.ids.length) h.focusPart(c.ids[0]); else if (c.wires[0]) h.focusWire(c.wires[0]); } return true; }
      if ((v = b.getAttribute('data-wact'))) {
        if (v === 'cancel') cancel();
        else if (v === 'labels') printLabels();
        else if (v === 'golive') { W.go = true; W.later = {}; W.cur = null; h.render(); }
        else if (v === 'py') h.file('main.py', P.robotCode.program(store.d, store.A, W.prog, T).text, 'text/x-python');
        else if (v === 'copy') { var txt = P.robotCode.program(store.d, store.A, W.prog, T).text, ok = function () { b.textContent = T(L.copied); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, function () { copyOld(txt); ok(); }); else { copyOld(txt); ok(); } }
        else if (v === 'ready') { W.ready = true; h.render(); h.card(); h.focusWire(W.cur); }
        else if (v === 'load') h.load();
        else if (v === 'del') { var id = W.sel; W.sel = null; store.edit(function (n) { n.wires = n.wires.filter(function (x) { return x.id !== id; }); }); }
        else if (v === 'unclip') change(function (w) { delete w.via; });
        else if (v === 'done') { change(function (w) { w.ok = 1; }); var st = E.steps(store.d, store.A.G), i = st.map(function (s) { return s.w.id; }).indexOf(W.cur), nx = st.slice(i + 1).concat(st.slice(0, i)).filter(function (s) { return !s.w.ok; })[0]; W.cur = nx ? nx.w.id : null; W.gate = true; h.render(); h.card(); if (nx) h.focusWire(W.cur); }
        else if (v === 'undone') change(function (w) { delete w.ok; });
        else if (v === 'prev') goStep(-1);
        else if (v === 'next') goStep(1);
        else if (v === 'reset') { store.edit(function (n) { n.wires.forEach(function (w) { delete w.ok; }); delete n.tests; }); W.cur = null; W.ready = W.go = false; W.later = {}; h.render(); h.plate(); }
        return true;
      }
      return false;
    }
    /* for the printed sheet: every wire, what to prepare, and the pins of the program */
    function sheet() {
      if (!(store.d.wires || []).length) return '';
      var st = E.steps(store.d, store.A.G), sh = E.shopping(store.d, store.A.G), last = -1, pins = E.pinMap(store.d);
      return '<h3>' + T(L.sheetH) + '</h3><table class="tbl rw-tbl"><thead><tr><th>' + T(L.colN) + '</th><th>' + T(L.colW) + '</th><th>' + T(L.colA) + '</th><th>' + T(L.colB) + '</th></tr></thead><tbody>' + st.map(function (s) {
        var hd = s.stage !== last ? '<tr><td colspan="4"><b>' + esc(T(E.STAGES[s.stage])) + '</b></td></tr>' : ''; last = s.stage;
        return hd + '<tr><td>☐ ' + s.no + '</td><td>' + T(E.COLORS[s.w.c].name) + ', <span class="ltr">' + E.GAUGES[s.w.g].name + '</span>, <span class="ltr">' + s.len + '</span> ' + T(L.cm) + '</td>' + [s.a, s.b].map(function (q) { return '<td>' + esc(T(q.name)) + '<br><small class="muted">' + esc(q.fit ? T(q.fit) : '') + '</small></td>'; }).join('') + '</tr>' + (s.notes.length ? '<tr><td></td><td colspan="3"><small>' + s.notes.map(function (n) { return esc(T(n)); }).join(' ') + '</small></td></tr>' : '');
      }).join('') + '</tbody></table><p class="muted">' + T(L.thru) + ' ' + T(L.qual) + '</p>' + buy(sh) +
        (pins.length ? '<h3>' + T(L.pinsH) + '</h3><table class="tbl"><tbody>' + pins.map(function (r) { return '<tr><td class="ltr"><b>GP' + r.io + '</b></td><td>' + T(L.pinW) + ' ' + r.pin + '</td><td>' + esc(T(r.to)) + '</td></tr>'; }).join('') + '</tbody></table>' : '');
    }
    function buy(sh) {
      sh = sh || E.shopping(store.d, store.A.G);
      return '<h3>' + T(L.buyH) + '</h3><table class="tbl"><tbody>' + Object.keys(sh.wire).sort().map(function (k) { var q = k.split('|'); return '<tr><td>' + sw(q[1]) + '<span class="ltr">' + E.GAUGES[q[0]].name + '</span>, ' + T(E.COLORS[q[1]].name) + '</td><td class="ltr">' + (Math.round(sh.wire[k]) / 100).toFixed(2) + ' m</td></tr>'; }).join('') +
        Object.keys(sh.ends).map(function (k) { var q = k.split('|'); return '<tr><td>' + esc(T(E.FITS[q[0]].name)) + (q[1] ? ' (<span class="ltr">' + E.GAUGES[q[1]].name + '</span>)' : '') + '</td><td class="ltr">' + sh.ends[k] + '</td></tr>'; }).join('') + '</tbody></table>';
    }
    return { lab: lab, view: function (v) { setView(v); h.plate(); }, html: html, click: click, terminal: terminal, clip: clip, cancel: cancel, sheet: sheet, buy: function () { return (store.d.wires || []).length ? buy() : ''; } };
  };
})(window.PICO);
