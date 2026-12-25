/* The robot workshop, "Build it with your hands": the 3D side.
   The robot stands on a workbench in a room. In every action (js/robot-play-plan.js) the student does with a mouse or a
   finger what is done with the real part: drags it to its glowing place, slides it along a shaft against a ruler,
   sweeps over bolts to tighten them, pulls a chain round its sprockets, joins two terminals with a wire.
   This file owns the parts in motion; everything that is already in place is drawn by js/robot-builder.js, which asks
   here what to show (vis, bolt, wire, drilled, opts) and passes on the pointer (down, move, up). */
(function (P) {
  'use strict';
  var D = P.robotDesign, E = P.robotElec, M = P.robotBuild;

  /* ---------- the room: a workbench with a cutting mat, a pegboard with tools, shelves and a window ---------- */
  P.robotShop = function (THREE) {
    var G = new THREE.Group(), FLOOR = -82, H = 330, RX = 430, RZ = 360;
    function S(color, rough, metal) { return new THREE.MeshStandardMaterial({ color: color, roughness: rough === undefined ? 0.9 : rough, metalness: metal || 0 }); }
    function mesh(geo, mat, x, y, z, parent) { var m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); (parent || G).add(m); return m; }
    var cube = new THREE.BoxGeometry(1, 1, 1);
    function box(w, h, d, mat, x, y, z, parent) { var m = mesh(cube, mat, x, y, z, parent); m.scale.set(w, h, d); m.receiveShadow = true; return m; }
    function tex(w, h, draw, rx, ry) { var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); var t = new THREE.CanvasTexture(c); if (THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding; if (rx) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); } t.anisotropy = 4; return t; }
    var seed = 5; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    var wood = tex(1024, 768, function (x, w, h) {
      for (var i = 0; i < 6; i++) {
        var y = i * h / 6, l = 63 + rnd() * 7; x.fillStyle = 'hsl(' + (30 + rnd() * 4) + ',' + (40 + rnd() * 8) + '%,' + l + '%)'; x.fillRect(0, y, w, h / 6);
        for (var k = 0; k < 26; k++) { x.strokeStyle = 'rgba(96,58,20,' + (0.05 + rnd() * 0.1) + ')'; x.lineWidth = 0.6 + rnd() * 1.6; var y0 = y + rnd() * h / 6; x.beginPath(); x.moveTo(0, y0); x.bezierCurveTo(w * 0.3, y0 + rnd() * 10 - 5, w * 0.6, y0 + rnd() * 10 - 5, w, y0 + rnd() * 6 - 3); x.stroke(); }
        x.fillStyle = 'rgba(60,34,10,.45)'; x.fillRect(0, y, w, 1.6);
      }
    });
    var mat = tex(1024, 768, function (x, w, h) {
      x.fillStyle = '#2f7a63'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(255,255,255,.16)'; x.lineWidth = 1; var s = w / 120, i;
      for (i = 0; i <= 120; i += 5) { x.globalAlpha = i % 10 ? 0.5 : 1; x.beginPath(); x.moveTo(i * s, 0); x.lineTo(i * s, h); x.stroke(); if (i <= 90) { x.beginPath(); x.moveTo(0, i * s); x.lineTo(w, i * s); x.stroke(); } }
      x.globalAlpha = 1; x.strokeStyle = 'rgba(255,255,255,.55)'; x.lineWidth = 3; x.strokeRect(10, 10, w - 20, h - 20);
    });
    /* the bench: its top is the zero height of the model */
    var topM = new THREE.MeshStandardMaterial({ map: wood, roughness: 0.72 }), edge = S(0xb98a52), leg = S(0x3f4a54, 0.6, 0.3);
    var top = mesh(new THREE.PlaneGeometry(330, 250), topM, 0, -0.06, 0); top.rotation.x = -Math.PI / 2; top.receiveShadow = true;
    box(330, 5, 250, edge, 0, -2.6, 0);
    var mt = mesh(new THREE.PlaneGeometry(120, 90), new THREE.MeshStandardMaterial({ map: mat, roughness: 0.9 }), 0, 0.02, 0); mt.rotation.x = -Math.PI / 2; mt.receiveShadow = true;
    [-1, 1].forEach(function (a) { [-1, 1].forEach(function (b) { box(9, 77, 9, leg, a * 152, -43.5, b * 112); }); box(8, 8, 216, leg, a * 152, -70, 0); });
    box(300, 3, 216, S(0xa67c4a), 0, -58, 0);
    /* the floor and four walls. A wall is seen only from inside, so the camera can stand behind it */
    var fl = mesh(new THREE.PlaneGeometry(RX * 2, RZ * 2), new THREE.MeshStandardMaterial({ map: tex(512, 512, function (x, w, h) { x.fillStyle = '#a7adb0'; x.fillRect(0, 0, w, h); for (var i = 0; i < 2600; i++) { x.fillStyle = 'rgba(' + (rnd() > 0.5 ? '255,255,255' : '40,46,50') + ',' + rnd() * 0.09 + ')'; x.fillRect(rnd() * w, rnd() * h, 2, 2); } x.strokeStyle = 'rgba(60,66,70,.35)'; x.lineWidth = 3; x.strokeRect(0, 0, w, h); }, 5, 4), roughness: 0.95 }), 0, FLOOR, 0); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true;
    function wall(w, x, z, ry, color) { var g = new THREE.Group(); g.position.set(x, FLOOR, z); g.rotation.y = ry; G.add(g); var m = mesh(new THREE.PlaneGeometry(w, H), S(color, 1), 0, H / 2, 0, g); m.receiveShadow = true; mesh(new THREE.PlaneGeometry(w, 34), S(0x5f7482, 1), 0, 17, 0.4, g); return g; }
    var back = wall(RX * 2, 0, -RZ, 0, 0xe9e4d8), front = wall(RX * 2, 0, RZ, Math.PI, 0xe9e4d8), left = wall(RZ * 2, -RX, 0, Math.PI / 2, 0xe2ddd0), right = wall(RZ * 2, RX, 0, -Math.PI / 2, 0xe2ddd0);
    /* a pegboard with tools on two of the walls */
    var peg = tex(512, 256, function (x, w, h) { x.fillStyle = '#d9b98a'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(70,44,18,.55)'; for (var i = 8; i < w; i += 16) for (var j = 8; j < h; j += 16) { x.beginPath(); x.arc(i, j, 1.7, 0, 7); x.fill(); } });
    var steel = S(0x9aa3aa, 0.35, 0.7), red = S(0xc43d34, 0.6), blue = S(0x2f6fb0, 0.6), yel = S(0xe2ab2a, 0.6), dark = S(0x2c3238, 0.7), cyl = new THREE.CylinderGeometry(1, 1, 1, 14);
    function rod(r, l, m, x, y, z, rz, p) { var c = mesh(cyl, m, x, y, z, p); c.scale.set(r, l, r); c.rotation.z = rz || 0; return c; }
    [back, front].forEach(function (g) {
      var b = mesh(new THREE.PlaneGeometry(330, 130), new THREE.MeshStandardMaterial({ map: peg, roughness: 1 }), 0, 185, 1.2, g); b.receiveShadow = true;
      [['r', -140], ['b', -112], ['y', -84]].forEach(function (q) { var m = { r: red, b: blue, y: yel }[q[0]]; rod(3.4, 22, m, q[1], 218, 4, 0, g); rod(1.1, 30, steel, q[1], 192, 4, 0, g); });      // screwdrivers
      for (var i = 0; i < 6; i++) { rod(1 + i * 0.12, 30 + i * 5, dark, -40 + i * 11, 196, 4, 0, g); rod(1 + i * 0.12, 10, dark, -36 + i * 11, 212 + i * 2.5, 4, Math.PI / 2, g); }      // hex keys
      box(7, 52, 3, steel, 62, 196, 4, g); box(17, 9, 4, steel, 62, 224, 4, g); box(5, 9, 5, S(0xe9e4d8), 62, 230, 4, g);      // a spanner
      rod(2, 46, S(0x9b6a3a), 100, 190, 4, 0, g); box(30, 11, 9, dark, 100, 216, 4, g);      // a hammer
      box(26, 22, 10, yel, 140, 212, 5, g); box(9, 26, 9, dark, 134, 190, 5, g); rod(1.4, 18, steel, 161, 214, 5, Math.PI / 2, g);      // a drill
    });
    /* shelves with boxes, and a window */
    [left, right].forEach(function (g, q) {
      for (var i = 0; i < 3; i++) { box(230, 3, 30, S(0xb98a52), -150, 96 + i * 56, 16, g); for (var k = 0; k < 7; k++) { var hh = 18 + rnd() * 22; box(24, hh, 24, [blue, red, yel, S(0x8fa3ad), S(0x9b7b52)][Math.floor(rnd() * 5)], -248 + k * 32, 97.5 + i * 56 + hh / 2, 16, g); } }
      var w = mesh(new THREE.PlaneGeometry(170, 120), new THREE.MeshBasicMaterial({ map: tex(16, 256, function (x, a, h) { var gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fc6ee'); gr.addColorStop(0.62, '#dff1fb'); gr.addColorStop(0.64, '#9dbb7c'); gr.addColorStop(1, '#7d9f5c'); x.fillStyle = gr; x.fillRect(0, 0, a, h); }) }), 130, 200, 1, g); void w; void q;
      var fr = S(0xf7f5ef); box(182, 7, 4, fr, 130, 262, 2, g); box(182, 7, 6, fr, 130, 138, 3, g); [-88, 0, 88].forEach(function (x) { box(6, 124, 4, fr, 130 + x, 200, 2, g); });
    });
    /* small boxes with bolts and nuts at the far corners of the bench */
    [[-146, -100], [-120, -100], [120, -100], [146, -100], [-146, 100], [146, 100]].forEach(function (q, i) {
      var g = new THREE.Group(), m = [blue, red, yel, blue, yel, red][i]; g.position.set(q[0], 0, q[1]); G.add(g);
      box(22, 1, 18, m, 0, 0.5, 0, g); box(22, 9, 1, m, 0, 4.5, 9, g); box(22, 9, 1, m, 0, 4.5, -9, g); box(1, 9, 18, m, 11, 4.5, 0, g); box(1, 9, 18, m, -11, 4.5, 0, g);
      for (var k = 0; k < 16; k++) { var c = rod(0.75, 1, steel, (rnd() - 0.5) * 18, 2.5 + rnd() * 3, (rnd() - 0.5) * 14, rnd() * 3, g); c.rotation.x = rnd() * 3; }
    });
    return G;
  };

  /* ---------- sounds: short, made on the spot, and off with one button ---------- */
  function Sound() {
    var ac = null, on = true;
    function start() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = false; } } if (ac && ac.state === 'suspended') ac.resume(); return ac; }
    function tone(f, ms, type, vol, to, at) {
      var a = start(); if (!a || !on) return;
      var o = a.createOscillator(), g = a.createGain(), t = a.currentTime + (at || 0);
      o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + ms / 1000);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.12, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
      o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + ms / 1000 + 0.03);
    }
    function noise(ms, freq, vol, at) {
      var a = start(); if (!a || !on) return;
      var n = Math.floor(a.sampleRate * ms / 1000), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0), i; for (i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
      var s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 1.4; g.gain.value = vol; s.connect(f); f.connect(g); g.connect(a.destination); s.start(a.currentTime + (at || 0));
    }
    return {
      set: function (v) { on = v; }, wake: start,
      grab: function () { tone(520, 45, 'triangle', 0.05); }, near: function () { tone(880, 40, 'triangle', 0.06); },
      put: function () { tone(150, 110, 'sine', 0.3, 70); noise(60, 900, 0.25); }, ratchet: function () { for (var i = 0; i < 4; i++) noise(16, 2600, 0.3, i * 0.055); tone(300, 60, 'triangle', 0.06, 420, 0.2); },
      tie: function () { noise(120, 3400, 0.2); }, drill: function () { tone(190, 150, 'sawtooth', 0.05, 260); noise(140, 1800, 0.14); }, link: function () { noise(12, 3000, 0.14); }, pen: function () { noise(90, 4200, 0.08); },
      wire: function () { tone(620, 70, 'triangle', 0.1); tone(930, 110, 'triangle', 0.1, 0, 0.07); }, no: function () { tone(210, 130, 'triangle', 0.09, 160); },
      good: function () { tone(660, 110, 'triangle', 0.11); tone(880, 190, 'triangle', 0.12, 0, 0.1); }, fanfare: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 260, 'triangle', 0.13, 0, i * 0.13); }); }
    };
  }

  /* ---------- the engine ---------- */
  P.robotPlay = function (THREE, env) {
    var V3 = THREE.Vector3, scene = env.scene, cam = env.cam, C = env.C, kit = env.kit, store = env.store, el = env.el;
    var G = new THREE.Group(), props = new THREE.Group(), snd = Sound(), calm = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    scene.add(G); scene.add(props); G.visible = props.visible = false;
    var over = document.createElement('div'); over.className = 'rp-over'; over.hidden = true; el.parentNode.appendChild(over);
    var on = false, PL = null, S = null, a = null, si = 0, ai = 0, R = null, W = new THREE.Matrix4(), Wi = new THREE.Matrix4(), fx = [], tell = function () {}, placed = {}, tight = {}, wires = {}, holes = {}, bare = {}, noStrap = {}, idle = 0, touchy = false, grabbed = null, paused = false, spinId = null, spinT = 0;
    var ghostMat = new THREE.MeshBasicMaterial({ color: 0x27c46b, transparent: true, opacity: 0.34, depthWrite: false, side: THREE.DoubleSide }), glowMat = new THREE.MeshBasicMaterial({ color: 0x27c46b, transparent: true, opacity: 0.5, depthTest: false, depthWrite: false });
    var edges = new THREE.LineBasicMaterial({ color: 0x0f9d58, transparent: true, opacity: 0.9, depthTest: false }), edgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1));
    var woodM = new THREE.MeshStandardMaterial({ color: 0xc79a62, roughness: 0.9 }), viceM = new THREE.MeshStandardMaterial({ color: 0x2f6fb0, roughness: 0.6 }), steelM = new THREE.MeshStandardMaterial({ color: 0xaab2b8, metalness: 0.7, roughness: 0.35 }), blackM = new THREE.MeshStandardMaterial({ color: 0x1b1e21, roughness: 0.8 }), cube = new THREE.BoxGeometry(1, 1, 1), hexGeo = new THREE.CylinderGeometry(1, 1, 1, 6);
    function ringTex(color, tick) {
      var c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 96;
      x.lineWidth = 9; x.strokeStyle = color; x.fillStyle = tick ? color : 'rgba(255,255,255,.28)'; x.beginPath(); x.arc(48, 48, 36, 0, 7); x.fill(); x.stroke();
      if (tick) { x.strokeStyle = '#fff'; x.lineWidth = 11; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(31, 49); x.lineTo(44, 62); x.lineTo(66, 35); x.stroke(); }
      var t = new THREE.CanvasTexture(c); if (THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding; return t;
    }
    var ringT = ringTex('#ff8a00'), okT = ringTex('#1f9d57', true);
    function sprite(t, s) { var q = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true })); q.scale.set(s, s, 1); q.renderOrder = 60; return q; }

    /* ---------- small helpers ---------- */
    function v3(p) { return new V3(p[0], p[1], p[2]); }
    function world(p) { return v3(p).applyMatrix4(W); }
    function wdir(d) { return v3(d).transformDirection(W); }
    function px(v) { var q = v.clone().project(cam), r = el.getBoundingClientRect(); return { x: r.left + (q.x + 1) / 2 * r.width, y: r.top + (1 - q.y) / 2 * r.height, z: q.z }; }
    function far(e, v) { var q = px(v); return q.z > 1 ? 1e9 : Math.hypot(e.clientX - q.x, e.clientY - q.y); }
    function reach(m, t) { return touchy ? t : m; }
    function geoOf(id) { return store.A.G[id]; }
    function clear(g) { while (g.children.length) { var c = g.children[0]; g.remove(c); c.traverse(function (o) { if (o.isInstancedMesh && o.dispose) o.dispose(); if (o.userData.own && o.geometry) o.geometry.dispose(); if (o.isSprite && !o.userData.keep) o.material.dispose(); if (o.userData.ownMat) o.material.dispose(); }); } }
    /* an effect that runs for some time. k goes from 0 to 1 */
    function run(ms, fn, end, wait) { fx.push({ t: performance.now() + (wait || 0), ms: calm ? Math.min(ms, 120) : ms, fn: fn, end: end }); env.dirty(); }
    function ease(k) { return 1 - Math.pow(1 - k, 3); }
    function boxW(ids) {                              // the box round some parts, where they are to stand
      var lo = new V3(1e9, 1e9, 1e9), hi = new V3(-1e9, -1e9, -1e9), any = false;
      ids.forEach(function (id) { var g = geoOf(id), b = g && !g.bad && env.boxFor(g); if (!b) return; any = true; for (var i = 0; i < 8; i++) { var q = world([i & 1 ? b.max[0] : b.min[0], i & 2 ? b.max[1] : b.min[1], i & 4 ? b.max[2] : b.min[2]]); lo.min(q); hi.max(q); } });
      return any ? { lo: lo, hi: hi } : null;
    }
    function tip(cls, html) { var d = document.createElement('div'); d.className = 'rp-tip ' + (cls || ''); d.innerHTML = html || ''; over.appendChild(d); return d; }
    function pin(d, v, dy, mid) { var q = px(v), r = el.getBoundingClientRect(), x = q.x - r.left, w = mid ? d.offsetWidth : 0; if (mid) x = Math.max(8, Math.min(r.width - w - 8, x - w / 2)); else if (/rp-end/.test(d.className)) { if (!d._w) d._w = d.scrollWidth ? [].reduce.call(d.children, function (n, c) { return n + c.offsetWidth; }, 0) : 0; w = d._w / 2 + 8; if (r.width > 2 * w) x = Math.max(w, Math.min(r.width - w, x)); } d.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(q.y - r.top + (dy || 0)) + 'px)'; d.style.visibility = q.z > 1 ? 'hidden' : ''; }
    function buzz(ms) { if (touchy && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { /* ignore */ } }

    /* ---------- parts in the hand ---------- */
    /* some parts as one solid thing that can stand away from its place: `delta` is how far, q0 how it is turned out there */
    function mover(ids, o) {
      var hold = new THREE.Group(), wrap = new THREE.Group(), gh = new THREE.Group(), b = boxW(ids), c = b.lo.clone().add(b.hi).multiplyScalar(0.5), size = b.hi.clone().sub(b.lo);
      hold.matrixAutoUpdate = wrap.matrixAutoUpdate = gh.matrixAutoUpdate = false; wrap.matrix.copy(W); gh.matrix.copy(W); hold.add(wrap);
      ids.forEach(function (id) { var g = geoOf(id); if (!g || g.bad) return; wrap.add(kit.mesh(g, opts(id))); if (!o || !o.noGhost) gh.add(kit.mesh(g, { mat: ghostMat })); });
      wrap.traverse(function (q) { if (q.isMesh && !q.userData.line) { q.castShadow = true; } });
      var line = new THREE.LineSegments(edgeGeo, edges); line.position.copy(c); line.scale.set(size.x + 0.6, size.y + 0.6, size.z + 0.6); line.renderOrder = 40; if (!o || !o.noGhost) { G.add(gh); if (ids.length < 3) G.add(line); }
      G.add(hold);
      var m = { ids: ids, hold: hold, ghost: gh, line: line, c: c, size: size, box: b, delta: new V3(), d0: 1, q0: new THREE.Quaternion() }, q = new THREE.Quaternion(), t1 = new THREE.Matrix4(), t2 = new THREE.Matrix4(), id1 = new THREE.Quaternion();
      m.pose = function (d) {
        m.delta.copy(d); var k = Math.min(1, Math.max(0, 1.12 - d.length() / m.d0 * 1.25)); q.copy(m.q0).slerp(id1, k * k * (3 - 2 * k));
        t1.makeRotationFromQuaternion(q); t2.makeTranslation(-c.x, -c.y, -c.z); t1.multiply(t2); hold.matrix.makeTranslation(c.x + d.x, c.y + d.y, c.z + d.z).multiply(t1); hold.matrixWorldNeedsUpdate = true; env.dirty();
      };
      m.start = function (d, q0) { m.d0 = Math.max(1, d.length()); if (q0) m.q0.copy(q0); m.pose(d); };
      m.at = function () { return c.clone().add(m.delta); };
      m.off = function () { [hold, gh, line].forEach(function (x) { if (x.parent) x.parent.remove(x); }); hold.traverse(function (x) { if (x.userData.own && x.geometry) x.geometry.dispose(); }); gh.traverse(function (x) { if (x.userData.own && x.geometry) x.geometry.dispose(); }); };
      return m;
    }
    /* is the pointer on it? The box it fills on the screen, and a margin for a finger */
    function onBox(e, box, delta, pad) {
      var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (var i = 0; i < 8; i++) { var q = px(new V3(i & 1 ? box.hi.x : box.lo.x, i & 2 ? box.hi.y : box.lo.y, i & 4 ? box.hi.z : box.lo.z).add(delta)); if (q.z > 1) return false; x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y0 = Math.min(y0, q.y); y1 = Math.max(y1, q.y); }
      return e.clientX > x0 - pad && e.clientX < x1 + pad && e.clientY > y0 - pad && e.clientY < y1 + pad;
    }
    function hits(e, m) {
      env.aim(e);
      if (env.ray.intersectObject(m.hold, true).length) return true;
      var c = m.at(), d = far(e, c); if (d < reach(30, 48)) return true;
      if (m.size.length() > 60) return false;         // a long part: only where it really is
      return onBox(e, m.box, m.delta, reach(8, 16));
    }
    /* where a part waits: on the bench, on the side the camera looks from. Small parts wait in the hand, close to their place */
    function wait(m, dir, right, o) {
      var g = m.ids.length === 1 && geoOf(m.ids[0]), d = new V3(), big = m.size.length() > 22, q0 = null, half = m.size.clone().multiplyScalar(0.5);
      if (S.table === 'plate' && !(g && g.type === 'cover')) {      // next to the plate, on the mat, and not on top of the other parts
        var pl = boxW([S.tid]), fr = Math.abs(dir.x) * half.x + Math.abs(dir.z) * half.z; d.copy(dir).multiplyScalar((dir.x * dir.x > 0.5 ? (dir.x > 0 ? pl.hi.x : -pl.lo.x) : dir.z > 0 ? pl.hi.z : -pl.lo.z) - m.c.dot(dir) + fr + 4); d.y = half.y + 0.3 - m.c.y; return { d: d };
      }
      if (!big) { d.copy(dir).multiplyScalar(17).addScaledVector(right, m.c.dot(right) > 0 ? -5 : 5); d.y = Math.max(-m.c.y + half.y + 0.5, o && o.up ? 7 : -5); return { d: d }; }
      if (g && g.type === 'profile' && !g.cube) {     // a beam lies in front of you
        var ax = wdir(D.AXN.map(function (n, k) { return k === g.ax ? 1 : 0; })), to = ax.dot(right) >= 0 ? right.clone() : right.clone().negate(); q0 = new THREE.Quaternion().setFromUnitVectors(ax, to); half.set(Math.abs(to.x) * g.len / 2 + 2, 2, Math.abs(to.z) * g.len / 2 + 2);
      }
      var lim = -1e9, lat = Math.max(-26, Math.min(26, m.c.x * right.x + m.c.z * right.z)), wide = Math.abs(right.x) * half.x + Math.abs(right.z) * half.z + 3;
      Object.keys(placed).forEach(function (id) {     // only what stands in the way of this place on the bench
        var b = boxW([id]); if (!b || b.lo.y > 2 * half.y + 14) return; var l0 = 1e9, l1 = -1e9, f = -1e9;
        for (var i = 0; i < 4; i++) { var x = i & 1 ? b.hi.x : b.lo.x, z = i & 2 ? b.hi.z : b.lo.z, l = x * right.x + z * right.z; l0 = Math.min(l0, l); l1 = Math.max(l1, l); f = Math.max(f, x * dir.x + z * dir.z); }
        if (l1 > lat - wide && l0 < lat + wide) lim = Math.max(lim, f);
      });
      lim = Math.max(lim, m.c.x * dir.x + m.c.z * dir.z + 8);
      var out = lim + Math.abs(dir.x) * half.x + Math.abs(dir.z) * half.z + 5;
      d.copy(dir).multiplyScalar(out).addScaledVector(right, lat); d.y = half.y + 0.2; d.sub(m.c); return { d: d, q: q0 };
    }

    /* a small part waits next to its place on the screen: below it, or beside it when the bench is in the way */
    function aside(c, size, s) {
      var st = Math.sin(s.th), ct = Math.cos(s.th), sp = Math.sin(s.ph), cp = Math.cos(s.ph), v = new V3(sp * st, cp, sp * ct), up = new V3(-cp * st, sp, -cp * ct), r = new V3(ct, 0, -st), L = Math.max(13, size.length() * 1.1);
      var o = up.clone().multiplyScalar(-L).addScaledVector(v, 5); if (c.y + o.y - size.y / 2 > 1) return o;
      return r.multiplyScalar(c.dot(r) > 0 ? -L : L).addScaledVector(v, 5).addScaledVector(up, 3);
    }

    /* ---------- the camera ---------- */
    function dirs(th) { return { dir: new V3(Math.sin(th), 0, Math.cos(th)), right: new V3(Math.cos(th), 0, -Math.sin(th)) }; }
    function look(lo, hi, th, ph, rMin, ms, tight0) { var b = [lo, hi].map(function (v) { return [v.x, v.y, v.z]; }), K = tight0 || 0.86, v = env.fitTo(b[0], b[1], th, ph, (rMin || 62) / K); v.r *= K; v.t = v.t.map(function (x, k) { var c = (b[0][k] + b[1][k]) / 2; return c + (x - c) * K; }); C.animateTo(v, ms === undefined ? 620 : ms); return v; }
    function nearTh(th) { return th; }
    /* from which side a part is put on */
    function side(ids) {
      if (S.table === 'plate') return { th: 0, ph: 0.62 };
      if (S.table === 'shaft') { var sh = S.acts[0]; return { th: sh.sg > 0 ? -Math.PI / 2 : Math.PI / 2, ph: 1.0 }; }
      var b = boxW(ids), c = b.lo.clone().add(b.hi).multiplyScalar(0.5), g = geoOf(ids[0]), k = g.type === 'tray' ? 0 : g.k, sg = g.type === 'tray' ? 1 : g.sg, low = c.y < 34;
      if (g.type === 'cover') { k = geoOf(g.host).k; sg = geoOf(g.host).sg; }
      if (g.type === 'battery') { k = 0; sg = 1; }
      if (k === 0) return { th: sg > 0 ? Math.PI / 2 - 0.45 : -Math.PI / 2 + 0.45, ph: 1.12 };
      if (k === 2) return { th: sg > 0 ? 0.42 : Math.PI - 0.42, ph: 1.12 };
      return { th: c.z < -2 ? Math.PI - 0.62 : 0.62, ph: low ? 1.2 : 1.08 };
    }
    /* the best place to see some points from: facing them, with nothing in the way, and not far from where we are */
    function bestView(pts, only) {
      var best = null, orb = C.orb, boxes = Object.keys(placed).map(function (id) { var g = geoOf(id); return g && !g.bad && g.box && !g.soft && g.type !== 'deck' ? { id: id, b: boxW([id]) } : null; }).filter(Boolean), th0 = orb.th;
      for (var i = 0; i < 16; i++) [0.5, 0.85, 1.15, 1.42].forEach(function (ph) {
        var th = i / 16 * 2 * Math.PI, d = new V3(Math.sin(ph) * Math.sin(th), Math.cos(ph), Math.sin(ph) * Math.cos(th)), sc = 0, seen = 0;
        pts.forEach(function (p) {
          var f = p.n.dot(d); if (f < 0.12 && !(p.n.y < -0.9 && ph > 1.3)) return;
          var o = p.p.clone().addScaledVector(p.n, 1.4), blocked = boxes.some(function (q) { return q.id !== p.of && ray01(o, d, q.b); });
          if (!blocked) { seen++; sc += 1 + 0.35 * Math.max(0, f); } else sc += 0.12;
        });
        /* seen apart from each other, and not one behind the other */
        if (pts.length > 1 && pts.length < 13) { var sep = 1, v = new V3(); pts.forEach(function (p, x) { for (var y = 0; y < x; y++) { v.copy(p.p).sub(pts[y].p); var l = v.length() || 1; v.addScaledVector(d, -v.dot(d)); sep = Math.min(sep, v.length() / l); } }); sc += pts.length * 0.4 * Math.min(1, sep * 1.6); }
        var turn = Math.abs(Math.atan2(Math.sin(th - th0), Math.cos(th - th0)));
        sc -= pts.length * (0.1 * turn / Math.PI + 0.12 * Math.abs(ph - 1.05)) + (turn > 2.4 ? 0.1 : 0);
        if (!best || sc > best.sc) best = { sc: sc, th: th, ph: ph, seen: seen };
      });
      return best;
    }
    function ray01(o, d, b) {
      var t0 = 0, t1 = 160; for (var k = 0; k < 3; k++) { var O = o.getComponent(k), X = d.getComponent(k), lo = b.lo.getComponent(k) + 0.25, hi = b.hi.getComponent(k) - 0.25; if (Math.abs(X) < 1e-6) { if (O < lo || O > hi) return false; continue; } var x = (lo - O) / X, y = (hi - O) / X; if (x > y) { var z = x; x = y; y = z; } t0 = Math.max(t0, x); t1 = Math.min(t1, y); if (t0 > t1) return false; }
      return true;
    }

    /* ---------- what the builder shows ---------- */
    function opts(id) { var o = {}; if (bare[id]) o.bare = true; if (noStrap[id]) o.noStrap = true; return o; }
    function vis() { var v = {}; Object.keys(placed).forEach(function (id) { v[id] = 1; }); return v; }
    function place(ids) { ids.forEach(function (id) { placed[id] = 1; }); env.refresh(); dress(); }
    /* wood blocks under the frame until it has wheels or feet, the vice that holds a shaft, the laths under a plate */
    function dress() {
      clear(props); var ids = Object.keys(placed);
      function box(w, h, d, m, x, y, z) { var q = new THREE.Mesh(cube, m); q.scale.set(w, h, d); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; props.add(q); }
      if (S.table === 'shaft') {
        var s = S.acts[0], g = geoOf(S.tid), c = world(g.c), z0 = c.getComponent(s.axis) - s.sg * s.len / 2, p = c.clone();
        p.setComponent(s.axis, z0 - s.sg * 0.8); var w = s.axis === 2;
        box(w ? 7 : 3.4, c.y - 1, w ? 3.4 : 7, viceM, p.x, (c.y - 1) / 2, p.z); box(w ? 13 : 9, 1.6, w ? 9 : 13, viceM, p.x, 0.8, p.z);
        [-1, 1].forEach(function (q) { box(w ? 1.6 : 3.4, 4.4, w ? 3.4 : 1.6, steelM, p.x + (w ? q * 1.85 : 0), c.y + 0.4, p.z + (w ? 0 : q * 1.85)); });
        ruler(s, c); return;
      }
      if (S.table === 'plate') { var b = boxW([S.tid]); [-1, 1].forEach(function (q) { box(3, b.lo.y - 0.05, b.hi.z - b.lo.z - 3, woodM, (b.lo.x + b.hi.x) / 2 + q * (b.hi.x - b.lo.x) * 0.36, b.lo.y / 2, (b.lo.z + b.hi.z) / 2); }); return; }
      var low = 1e9, feet = false; ids.forEach(function (id) { var g = geoOf(id); if (!g || g.bad || !g.box) return; if (g.box.min[1] < 1) feet = true; if (g.type === 'profile' && g.ax !== 1) low = Math.min(low, g.box.min[1]); });
      if (feet || low > 200) return;
      ids.forEach(function (id) { var g = geoOf(id); if (!g || g.type !== 'profile' || g.ax === 1 || g.len < 30 || g.box.min[1] > low + 1) return; [-1, 1].forEach(function (q) { var p = g.c.slice(); p[g.ax] += q * Math.min(10, g.len * 0.18); var h = g.box.min[1]; box(g.ax === 0 ? 8 : 3.8, h, g.ax === 0 ? 3.8 : 8, woodM, p[0], h / 2, p[2]); }); });
    }
    /* a steel ruler on the bench, from the inner end of the shaft. It reads left to right, whichever side the shaft is for */
    function ruler(s, c) {
      var L = Math.ceil(s.len) + 1, cv = document.createElement('canvas'), x = cv.getContext('2d'), k = 40, i; cv.width = L * k; cv.height = 130;
      x.fillStyle = '#e6eaed'; x.fillRect(0, 0, cv.width, 130); x.fillStyle = x.strokeStyle = '#15181b'; x.font = '700 27px system-ui, sans-serif'; x.textAlign = 'center';
      for (i = 0; i <= (L - 0.5) * 10; i++) { var h = i % 10 === 0 ? 52 : i % 5 === 0 ? 38 : 24; x.fillRect(i * k / 10 + 1, 0, i % 10 ? 2 : 4, h); if (i % 10 === 0 && i && i < (L - 0.7) * 10) x.fillText(String(i / 10), i * k / 10 + 2, 92); }
      var t = new THREE.CanvasTexture(cv); if (THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
      var me = new THREE.Mesh(new THREE.PlaneGeometry(L, 3.25), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, metalness: 0.1 })); me.userData.own = me.userData.ownMat = true; me.receiveShadow = true;
      var sd = side([S.tid]), d = dirs(sd.th), z0 = c.getComponent(s.axis) - s.sg * s.len / 2, p = c.clone(); p.setComponent(s.axis, z0 + s.sg * L / 2); p.addScaledVector(d.dir, 9); p.y = 0.25;
      me.position.copy(p); me.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(d.right, d.dir.clone().negate(), new V3(0, 1, 0))); props.add(me);
    }

    /* ---------- the actions ---------- */
    function done() {                                 // this action is finished: the next one, or the next step
      if (!R || R.over) return; R.over = true; grabbed = null;
      var last = ai >= S.acts.length - 1; tell('act', { left: S.acts.length - 1 - ai });
      if (last) { finishStep(); return; }
      run(1, function () {}, function () { ai++; begin(); }, 140);
    }
    function finishStep() {
      var key = S.key; store.mark(function (n) { (n.play = n.play || {})[key] = 1; });
      snd.good(); tell('step'); paused = true;
      run(1, function () {}, function () { paused = false; if (!on) return; if (si < PL.steps.length - 1) enter(si + 1); else end(); }, 950);
    }
    function end() { a = null; if (R && R.off) R.off(); R = null; clear(G); over.innerHTML = ''; S = { key: 'end', base: PL.end, acts: [], stage: 7 }; W.identity(); Wi.identity(); env.table(null); placed = {}; PL.end.forEach(function (id) { placed[id] = 1; }); tight = PL.tight; wires = PL.wires; holes = PL.holes; bare = {}; noStrap = {}; env.refresh(); dress(); snd.fanfare(); var b = boxW(PL.end); look(b.lo, b.hi, 0.75, 1.12, 160); tell('end'); }

    var KIND = {
      place: function () { return carry([a.id], a); },
      move: function () { return carry(a.ids, a); },
      many: many, slide: slide, bolts: screws, wrap: wrap, drill: drill, tag: tags, wire: wire, check: check
    };
    function begin() {
      if (R && R.off) R.off();
      clear(G); over.innerHTML = ''; fx = []; a = S.acts[ai]; R = null; idle = performance.now(); grabbed = null;
      R = KIND[a.t](); R.t = a.t; tell('begin'); env.dirty();
    }
    function enter(i, act) {
      if (R && R.off) R.off(); R = null; fx = []; clear(G); over.innerHTML = ''; paused = false; spinId = null;
      si = Math.max(0, Math.min(PL.steps.length - 1, i)); S = PL.steps[si]; ai = 0;
      placed = {}; S.base.forEach(function (id) { placed[id] = 1; }); tight = copy(S.pre.tight); wires = copy(S.pre.wires); holes = copy(S.pre.holes); bare = {}; noStrap = {};
      S.acts.forEach(function (q) { if (q.t === 'bolts' && q.sort === 'strap') { var t = store.d.parts.filter(function (x) { return x.type === 'tray' && x.on.id === q.list[0].of; })[0]; if (t) noStrap[t.id] = 1; } });
      store.d.parts.forEach(function (p) { if (p.type === 'tray' && !S.base.concat(S.adds).some(function (id) { return id === p.on.id; })) noStrap[p.id] = 1; });
      S.acts.forEach(function (q) { if (q.t === 'bolts') q.list.forEach(function (b) { if (b.own) bare[b.of] = 1; }); });
      table(); env.table(S.table ? W : null); env.refresh(); dress();
      if (S.opens && !act) { a = null; overview(); tell('open'); return; }
      begin();
    }
    /* the first look at a new stage: the robot so far */
    function overview() { var ids = Object.keys(placed), b = ids.length && boxW(ids); if (S.stage === 0) b = { lo: new V3(-70, 0, -40), hi: new V3(70, 6, 40) }; if (!b) b = { lo: new V3(-34, 0, -40), hi: new V3(34, 40, 40) }; if (S.table) b = boxW([S.tid]); var s = S.stage === 0 ? { th: 0.35, ph: 0.8 } : side(S.table ? [S.tid] : S.acts[0].id ? [S.acts[0].id] : ids.length ? [ids[0]] : [S.adds[0]]); look(b.lo, b.hi, s.th, s.ph, 120, 700); }
    function copy(o) { var r = {}; Object.keys(o || {}).forEach(function (k) { r[k] = o[k]; }); return r; }
    /* what is built on the bench and not on the frame: a shaft held in a vice, a plate that lies flat */
    function table() {
      W.identity();
      if (S.table === 'shaft') { var g = geoOf(S.tid); W.makeTranslation(-g.c[0], 12 - g.c[1], -g.c[2]); }
      if (S.table === 'plate') {
        var p = geoOf(S.tid), V = M.plateView(p), o = V.back(V.w / 2, V.h / 2), u = v3(V.back(V.w / 2 + 10, V.h / 2)).sub(v3(o)), up = v3(V.back(V.w / 2, V.h / 2 + 10)).sub(v3(o)), n = new V3().setComponent(p.k, p.sg);
        var B0 = new THREE.Matrix4().makeBasis(u, up, n), B1 = new THREE.Matrix4().makeBasis(new V3(1, 0, 0), new V3(0, 0, -1), new V3(0, 1, 0));
        W.copy(B1).multiply(B0.clone().transpose()); W.premultiply(new THREE.Matrix4().makeTranslation(0, 3, 0)).multiply(new THREE.Matrix4().makeTranslation(-p.c[0], -p.c[1], -p.c[2]));
      }
      Wi.copy(W).invert();
    }

    /* drag something to its glowing place */
    function carry(ids, act) {
      var m = mover(ids), s = side(ids), d = dirs(s.th), w = wait(m, d.dir, d.right, act), near = false, g0 = null;
      m.start(w.d, w.q);
      var lo = m.box.lo.clone(), hi = m.box.hi.clone(), at = m.at(), hs = m.size.clone().multiplyScalar(0.5); if (w.q) { hs.applyQuaternion(w.q); hs.set(Math.abs(hs.x), Math.abs(hs.y), Math.abs(hs.z)); } lo.min(at.clone().sub(hs)); hi.max(at.clone().add(hs));
      if (m.size.length() < 40 && S.table !== 'plate') { lo.addScalar(-6); hi.addScalar(6); }
      if (S.table === 'plate') { var pb = boxW([S.tid]); lo.min(pb.lo); hi.max(pb.hi); }
      look(lo, hi, s.th, s.ph, 70, 620, S.table ? 0.9 : 0.74);
      function fly(ms) { grabbed = null; var from = m.delta.clone(), v = new V3(); R.flying = true; run(ms, function (k) { m.pose(v.copy(from).multiplyScalar(1 - ease(k))); }, land); }
      function land() { m.off(); snd.put(); buzz(12); place(ids); flash(m.c, m.size); done(); }
      return {
        mv: m, hand: function () { return R.flying ? null : [m.at(), m.c]; },
        down: function (e) {
          if (R.flying) return false;
          var obj = hits(e, m), dG = far(e, m.c), dO = far(e, m.at());
          if (!obj && (dG < reach(34, 52) || onBox(e, m.box, new V3(), 4)) || (obj && dG < dO * 0.5)) return { tap: function () { snd.grab(); fly(620); } };
          if (!obj) return false;
          var toward = m.delta.clone().negate(), view = new V3(); cam.getWorldDirection(view); if (toward.lengthSq() > 0.01) toward.normalize(); else toward.set(0, 0, 0);
          var n = view.clone().addScaledVector(toward, -view.dot(toward)); if (n.length() < 0.22) n.copy(view); n.normalize();
          var plane = new THREE.Plane().setFromNormalAndCoplanarPoint(n, m.at()), p0 = new V3(); env.aim(e); if (!env.ray.ray.intersectPlane(plane, p0)) return false;
          g0 = { d: m.delta.clone(), p: p0, plane: plane }; near = false; snd.grab();
          return {
            move: function (e2) {
              var p = new V3(); env.aim(e2); if (!env.ray.ray.intersectPlane(g0.plane, p)) return;
              var nd = g0.d.clone().add(p.sub(g0.p)); if (m.box.lo.y + nd.y < 0 && m.box.lo.y >= 0) nd.y = -m.box.lo.y;
              if (nd.length() > m.d0 * 2.2) nd.setLength(m.d0 * 2.2);
              var c = m.c.clone().add(nd), a1 = px(c), b1 = px(m.c), close = Math.hypot(a1.x - b1.x, a1.y - b1.y) < reach(40, 54) || nd.length() < 2.5;
              if (close !== near) { near = close; if (close) { snd.near(); buzz(6); } ghostMat.opacity = close ? 0.6 : 0.34; }
              m.pose(close ? nd.multiplyScalar(0.12) : nd);
            },
            up: function (e2, moved) {
              ghostMat.opacity = 0.34;
              if (near) return fly(130);
              if (!moved) { tell('nudge', { he: 'גררו אותי אל המקום הזוהר', en: 'Drag me to the glowing place' }); snd.near(); var y = m.delta.clone(), v = new V3(); run(420, function (k) { m.pose(v.copy(y).add(new V3(0, Math.sin(k * Math.PI) * 4, 0))); }); return; }
              snd.no(); tell('nudge', { he: 'כמעט. קרבו אותו אל המקום הזוהר, והוא ייצמד לבד', en: 'Almost. Bring it closer to the glowing place, and it snaps in by itself' });
              var from = m.delta.clone(), v2 = new V3(); R.flying = true; run(380, function (k) { m.pose(v2.copy(from).lerp(w.d, ease(k))); }, function () { R.flying = false; idle = performance.now() - 1200; });
            }
          };
        },
        demo: function () { if (!R.flying) fly(calm ? 200 : 900); },
        off: m.off
      };
    }
    /* a soft green flash where something was put */
    function flash(c, size) { var q = sprite(ringT, 1); q.material.color.set(0x27c46b); q.position.copy(c); G.add(q); var s0 = Math.min(26, Math.max(7, size.length() * 0.4)); run(420, function (k) { q.scale.setScalar(s0 * (0.6 + k)); q.material.opacity = (1 - k) * 0.8; }, function () { if (q.parent) G.remove(q); }); }

    /* a few identical parts: each can go on any of the glowing places */
    function many() {
      var left = a.ids.slice(), n = left.length, m = null, ghosts = {}, cur = null, near = null, s, flying = false;
      left.forEach(function (id) { var gm = mover([id]); gm.hold.visible = false; ghosts[id] = gm; });
      var pts = left.map(function (id) { return { p: ghosts[id].c, n: outN(id), of: id }; }), bv = bestView(pts); s = { th: bv.th, ph: Math.min(1.35, bv.ph) };
      var lo = new V3(1e9, 1e9, 1e9), hi = lo.clone().negate(); left.forEach(function (id) { lo.min(ghosts[id].box.lo); hi.max(ghosts[id].box.hi); }); left.forEach(function (id) { var w = aside(ghosts[id].c, ghosts[id].size, s), h = ghosts[id].size.length() / 2; lo.min(ghosts[id].c.clone().add(w).addScalar(-h)); hi.max(ghosts[id].c.clone().add(w).addScalar(h)); });
      lo.addScalar(-3); hi.addScalar(3); look(lo, hi, s.th, s.ph, 74);
      function outN(id) { var g = geoOf(id), v = new V3(); if (g.d1) { v.setComponent(g.d1.k, g.d1.sg); var u = new V3(); u.setComponent(g.d2.k, g.d2.sg); v.add(u).normalize(); } else v.set(0, 1, 0); return v; }
      function take(id, delta) { if (m) m.off(); cur = id; m = mover([id], { noGhost: true }); var w = { d: aside(m.c, m.size, s) }; m.start(w.d); m.wait = w.d; if (delta) { m.d0 = Math.max(m.d0, delta.length()); m.pose(delta); } tell('count', { k: n - left.length, n: n }); }
      function fly(ms, end) { var from = m.delta.clone(), v = new V3(), mm = m, id = cur; flying = true; grabbed = null; run(ms, function (k) { mm.pose(v.copy(from).multiplyScalar(1 - ease(k))); }, function () { flying = false; mm.off(); m = null; ghosts[id].off(); left.splice(left.indexOf(id), 1); snd.put(); buzz(12); place([id]); flash(mm.c, mm.size); tell('count', { k: n - left.length, n: n }); if (left.length) take(left[0]); else done(); if (end) end(); }); }
      run(1, function () {}, function () { if (left.length && !m) take(left[0]); }, 60);
      return {
        hand: function () { return m && !flying ? [m.at(), m.c] : null; },
        down: function (e) {
          if (!m || flying) return false;
          var best = null, bd = reach(34, 50); left.forEach(function (id) { var q = far(e, ghosts[id].c); if (q < bd) { bd = q; best = id; } });
          if (hits(e, m) && far(e, m.at()) < bd + 12) {
            var view = new V3(); cam.getWorldDirection(view); var plane = new THREE.Plane(), p0 = new V3(), d0 = m.delta.clone(); snd.grab();
            plane.setFromNormalAndCoplanarPoint(view, m.at()); env.aim(e); if (!env.ray.ray.intersectPlane(plane, p0)) return false;
            return {
              move: function (e2) {
                var p = new V3(); env.aim(e2); if (!env.ray.ray.intersectPlane(plane, p)) return; var at = m.c.clone().add(d0).add(p.sub(p0)), hit = null, hd = reach(38, 52), q = px(at);
                left.forEach(function (id) { var b = px(ghosts[id].c), f = Math.hypot(b.x - q.x, b.y - q.y); if (f < hd) { hd = f; hit = id; } });
                if (hit !== near) { near = hit; if (hit) { snd.near(); buzz(6); } }
                if (hit && hit !== cur) { var c0 = m.c.clone(); take(hit, at.clone().sub(ghosts[hit].c)); d0.add(c0).sub(m.c); }
                m.pose(hit ? new V3() : at.sub(m.c));
              },
              up: function (e2, moved) { if (near) { near = null; return fly(90); } if (!moved) tell('nudge', { he: 'גררו אותי אל אחת הפינות הזוהרות', en: 'Drag me to one of the glowing corners' }); var from = m.delta.clone(), v = new V3(), mm = m; run(300, function (k) { if (mm === m) mm.pose(v.copy(from).lerp(mm.wait, ease(k))); }); }
            };
          }
          if (best) return { tap: function () { if (best !== cur) take(best); snd.grab(); fly(420); } };
          return false;
        },
        demo: function () { (function next() { if (!on || !left.length || !m) return; fly(calm ? 120 : 420, function () { if (left.length) next(); }); })(); },
        off: function () { if (m) m.off(); Object.keys(ghosts).forEach(function (k) { ghosts[k].off(); }); }
      };
    }

    /* slide a part along a shaft, to its distance from the end */
    function slide() {
      var m = mover([a.id]), u = new V3().setComponent(a.axis, a.sg), s0 = a.motor ? 9 : a.len - a.at + 7, s = s0, near = false, sd = side([a.id]), lab = tip('rp-cm'), mark = null, flying = false;
      if (a.motor) { var mc = m.c.z; sd = { th: a.axis === 2 ? (a.sg > 0 ? 0.55 : Math.PI - 0.55) : a.sg > 0 ? Math.PI / 2 : -Math.PI / 2, ph: 1.05 }; void mc; }
      m.start(u.clone().multiplyScalar(s0));
      var b = { lo: m.box.lo.clone(), hi: m.box.hi.clone() }; if (!a.motor) { var sb = boxW([S.tid]); b.lo.min(sb.lo); b.hi.max(sb.hi); b.lo.y = 0; var fr = dirs(sd.th).dir.multiplyScalar(11); b.lo.min(sb.lo.clone().add(fr)); b.hi.max(sb.hi.clone().add(fr)); } b.lo.min(m.box.lo.clone().addScaledVector(u, s0)); b.hi.max(m.box.hi.clone().addScaledVector(u, s0)); look(b.lo, b.hi, sd.th, sd.ph, 58);
      if (!a.motor) { mark = new THREE.Mesh(cube, glowMat); var c = m.c.clone().addScaledVector(dirs(sd.th).dir, 9); mark.position.set(c.x, 0.45, c.z); mark.scale.set(a.axis === 2 ? 3.6 : 0.4, 0.15, a.axis === 2 ? 0.4 : 3.6); mark.renderOrder = 45; G.add(mark); }
      function show() {
        m.pose(u.clone().multiplyScalar(s));
        lab.innerHTML = a.motor ? '' : (a.at + s <= a.len ? '<b>' + (Math.round(Math.max(0, a.at + s) * 10) / 10).toFixed(1) + '</b> <span>' + P.t({ he: 'ס"מ', en: 'cm' }) + '</span>' : '') + (Math.abs(s) > 0.5 ? '<i>' + P.t({ he: 'צריך ', en: 'needs ' }) + (Math.round(a.at * 10) / 10).toFixed(1) + (a.at + s <= a.len ? '' : ' ' + P.t({ he: 'ס"מ', en: 'cm' })) + '</i>' : '<i class="ok">✔</i>'); lab.hidden = !!a.motor;
        lab.classList.toggle('ok', Math.abs(s) <= 0.5);
      }
      show();
      function fly(ms) { var f = s; flying = true; grabbed = null; run(ms, function (k) { s = f * (1 - ease(k)); show(); }, function () { m.off(); snd.put(); buzz(12); place([a.id]); flash(m.c, m.size); done(); }); }
      function param(e) { env.aim(e); var o = m.c, w = o.clone().sub(env.ray.ray.origin), r = env.ray.ray.direction, bb = u.dot(r), dd = u.dot(w), ee = r.dot(w), den = 1 - bb * bb; return den < 1e-4 ? null : (bb * ee - dd) / den; }
      return {
        hand: function () { return flying ? null : [m.at(), m.c]; },
        frame: function () { pin(lab, m.at().add(new V3(0, m.size.y / 2 + 1.5, 0)), -14, true); },
        down: function (e) {
          if (flying) return false;
          if (!hits(e, m)) return far(e, m.c) < reach(30, 46) ? { tap: function () { snd.grab(); fly(600); } } : false;
          var t0 = param(e), f = s; if (t0 === null) return false; snd.grab();
          return {
            move: function (e2) { var t = param(e2); if (t === null) return; var q = Math.max(a.motor ? -0.2 : -Math.min(a.at - 0.5, 4), Math.min(s0 + 3, f + t - t0)), c1 = Math.abs(q) < (a.motor ? 1.4 : 0.55); if (c1 !== near) { near = c1; if (c1) { snd.near(); buzz(6); } } s = near ? 0 : q; show(); },
            up: function (e2, moved) { if (near) return fly(60); if (!moved) return tell('nudge', { he: 'גררו אותי לאורך הציר', en: 'Drag me along the shaft' }); tell('nudge', a.motor ? { he: 'עוד קצת, עד הסוף', en: 'A little more, all the way' } : { he: 'הסרגל מראה ' + (a.at + s).toFixed(1) + '. צריך ' + a.at.toFixed(1), en: 'The ruler says ' + (a.at + s).toFixed(1) + '. It needs ' + a.at.toFixed(1) }); }
          };
        },
        demo: function () { if (!flying) fly(calm ? 200 : 900); }, off: m.off
      };
    }

    /* bolts, small screws, cable ties, the master link of a chain and the buckle of a strap: press each one, or sweep over them */
    function screws() {
      var list = a.list.map(function (b) { return { b: b, p: world(b.p), n: wdir(b.n), of: b.of }; }), n = list.length, k = 0, sort = a.sort || 'bolt', wait0 = 0;
      list.forEach(function (q) {
        q.ring = sprite(ringT, 1); q.ring.position.copy(q.p).addScaledVector(q.n, 1); G.add(q.ring);
        if (sort === 'bolt' || sort === 'set') { q.me = new THREE.Mesh(kit.boltGeo(q.b.m, q.b.l), kit.boltMat); q.me.quaternion.setFromUnitVectors(new V3(0, 1, 0), q.n); q.lift = Math.max(0.9, q.b.l / 10 * 0.9); q.me.position.copy(q.p).addScaledVector(q.n, q.lift); q.me.castShadow = true; G.add(q.me); }
        if (sort === 'tie') { q.me = new THREE.Group(); q.me.add(env.tie(q.b.tie, W)); q.lift = 2.2; q.me.position.copy(q.n).multiplyScalar(q.lift); G.add(q.me); }
      });
      view(true);
      function view(first) {
        var rest = list.filter(function (q) { return !q.done; }); if (!rest.length) return;
        var bv = S.table ? side([S.tid]) : bestView(rest), use = rest;
        if (!S.table && bv.seen && bv.seen < rest.length) { var d = new V3(Math.sin(bv.ph) * Math.sin(bv.th), Math.cos(bv.ph), Math.sin(bv.ph) * Math.cos(bv.th)); use = rest.filter(function (q) { return q.n.dot(d) > 0.1; }); if (!use.length) use = rest; }
        var lo = new V3(1e9, 1e9, 1e9), hi = lo.clone().negate(); use.forEach(function (q) { lo.min(q.p); hi.max(q.p); }); var pad = sort === 'bolt' && !S.table ? 9 : 6; lo.addScalar(-pad); hi.addScalar(pad); look(lo, hi, bv.th, bv.ph, S.table ? 46 : 58, first ? 620 : 480);
      }
      function turn(q, ms, wait) {
        if (q.done) return; q.done = true;
        var key = null, side0 = new V3(1, 0, 0); if (Math.abs(q.n.x) > 0.8) side0.set(0, 0, 1);
        run(ms, function (t) {
          var e = ease(t);
          if (q.me && q.b.m) {
            q.me.position.copy(q.p).addScaledVector(q.n, q.lift * (1 - e)); q.me.quaternion.setFromUnitVectors(new V3(0, 1, 0), q.n).multiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), e * 14));
            if (!key) { key = hexKey(q.b); G.add(key); } key.position.copy(q.me.position); key.quaternion.copy(q.me.quaternion); key.visible = t < 0.97;
          } else if (q.me) q.me.position.copy(q.n).multiplyScalar(q.lift * (1 - e));
          if (sort === 'link' && R0.chain) R0.chain(t); q.ring.material.opacity = 1 - e * 0.7;
        }, function () {
          if (key) G.remove(key); k++; tight[q.b.id] = 1; buzz(10); snd[sort === 'tie' || sort === 'strap' ? 'tie' : sort === 'link' ? 'link' : 'ratchet']();
          q.ring.material.map = okT; q.ring.material.opacity = 1; tell('count', { k: k, n: n }); run(620, function (t) { q.ring.material.opacity = 1 - t * t; }, function () { q.ring.visible = false; });
          if (k === n) return finish();
          var rest = list.filter(function (x) { return !x.done; });
          if (rest.length && !rest.some(seen)) view();
        }, wait);
      }
      function finish() {
        list.forEach(function (q) { if (q.b.own) delete bare[q.b.of]; if (q.sort === 'strap') delete noStrap[q.of]; });
        if (sort === 'strap') { noStrap = {}; }
        if (sort !== 'link') { env.refresh(); dress(); }
        if (a.after === 'spin') { spinId = a.spin; spinT = 0; run(1500, function (t) { spinT = t; env.spin(spinId, t); }, function () { spinId = null; done(); }); } else run(1, function () {}, done, 260);
      }
      /* on the screen, and facing the camera */
      function seen(q) { var r = el.getBoundingClientRect(), c = px(q.p), f = env.free(); return c.z < 1 && Math.abs((c.x - r.left) / r.width * 2 - 1 - f.x) < f.w && Math.abs(1 - (c.y - r.top) / r.height * 2 - f.y) < f.h && q.n.dot(cam.position.clone().sub(q.p).normalize()) > 0.05; }
      function pick(e, r) { var best = null, bd = r; list.forEach(function (q) { if (q.done) return; var d = far(e, q.p.clone().addScaledVector(q.n, 0.8)); if (d < bd) { bd = d; best = q; } }); return best; }
      var R0 = {
        hand: function () { var rest = list.filter(function (x) { return !x.done; }), q = rest.filter(seen)[0] || rest[0]; return q ? [q.p.clone().addScaledVector(q.n, 1), null] : null; },
        frame: function (now) { list.forEach(function (q) { if (q.done && k < n && q.ring.material.map === okT) return; var z = q.ring.position.distanceTo(cam.position), s = z * (touchy ? 0.046 : 0.031) * (q.done ? 1 : 1 + 0.12 * Math.sin(now / 170)); q.ring.scale.set(s, s, 1); }); },
        down: function (e) {
          var q = pick(e, reach(26, 38)); if (!q) return false;
          turn(q, 340, 0);
          return { move: function (e2) { var x = pick(e2, reach(24, 34)); if (x) turn(x, 340, 0); }, up: function () {} };
        },
        demo: function () { var i = 0; list.forEach(function (q) { if (!q.done) turn(q, 380, i++ * 130); }); }
      };
      if (sort === 'link') { var ids = [a.list[0].of], g = geoOf(ids[0]), cm = kit.mesh(g), w = new THREE.Group(); w.matrixAutoUpdate = false; w.matrix.copy(W); w.add(cm); G.add(w); cm.userData.chain.show && cm.userData.chain.show(g.n - 1); delete placed[ids[0]]; env.refresh(); R0.chain = function (t) { if (t > 0.6 && cm.userData.chain.show) { cm.userData.chain.show(g.n); placed[ids[0]] = 1; } }; var od = done; void od; R0.off = function () { if (!placed[ids[0]]) { placed[ids[0]] = 1; } }; finish = (function (f) { return function () { placed[ids[0]] = 1; env.refresh(); G.remove(w); f(); }; })(finish); }
      return R0;
    }
    function hexKey(b) {
      var g = new THREE.Group(), r = Math.max(0.12, (b.key || 5) / 20 * 1.15), s = +b.m.slice(1) / 10; function bar(l, x, y, rz) { var m = new THREE.Mesh(hexGeo, steelM); m.scale.set(r, l, r); m.position.set(x, y, 0); m.rotation.z = rz; g.add(m); }
      bar(3 + s * 5, 0, s + (3 + s * 5) / 2 - 0.3, 0); bar(5 + s * 9, (5 + s * 9) / 2 - r, s + 3 + s * 5 - 0.3, Math.PI / 2); return g;
    }

    /* pull a chain round its sprockets */
    function wrap() {
      var g = geoOf(a.id), cm = kit.mesh(g), w = new THREE.Group(), n = g.n, step = g.belt.len / n, pts = [], m = 1, flying = false, i; w.matrixAutoUpdate = false; w.matrix.copy(W); w.add(cm); G.add(w);
      var full = cm.userData.chain, show = full.show || function (q) { cm.children[0].count = q; }; show(m);
      for (i = 0; i <= n; i++) pts.push(world(g.pt(i * step).p));
      /* the way it goes: a row of orange beads, one for every link that is still missing */
      var path = new THREE.InstancedMesh(new THREE.SphereGeometry(0.3, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff8a00, depthTest: false, transparent: true, opacity: 0.8 }), n + 1), dm = new THREE.Object3D(); path.userData.own = path.userData.ownMat = true; path.renderOrder = 42; G.add(path);
      function beads() { for (var q = 0; q <= n; q++) { dm.position.copy(pts[q]); dm.scale.setScalar(q <= m || q % 2 ? 0.0001 : 1); dm.updateMatrix(); path.setMatrixAt(q, dm.matrix); } path.instanceMatrix.needsUpdate = true; } beads();
      var lead = sprite(ringT, 3); G.add(lead);
      var bx = boxW([g.A.id, g.B.id]), sg = pts[0].getComponent(g.axis), th = g.axis === 2 ? (g.c[2] >= -0.5 ? 0.3 : Math.PI - 0.3) : g.axis === 0 ? Math.PI / 2 : 0.6; void sg; look(bx.lo.clone().addScalar(-5), bx.hi.clone().addScalar(5), th, 1.2, 60);
      ghostWalls(true);
      function set(q) { if (q <= m) return; if (Math.floor(q / 3) !== Math.floor(m / 3)) { snd.link(); buzz(4); } m = Math.min(n, q); show(m); beads(); tell('count', { k: Math.round(m / n * 100), n: 100, pct: true }); env.dirty(); if (m >= n - 2) finish(); }
      function finish() { if (flying === 'end') return; flying = 'end'; grabbed = null; show(n); lead.visible = path.visible = false; run(1, function () {}, function () { ghostWalls(false); placed[a.id] = 1; if (a.id && geoOf(a.id).isBelt) snd.put(); env.refresh(); done(); }, 200); }
      return {
        hand: function () { return flying ? null : [pts[m], pts[Math.min(n, m + Math.round(n * 0.3))], pts.slice(m, Math.min(n, m + Math.round(n * 0.3)))]; },
        frame: function (now) { lead.position.copy(pts[Math.min(n, m)]); var s = lead.position.distanceTo(cam.position) * (touchy ? 0.07 : 0.05) * (1 + 0.1 * Math.sin(now / 170)); lead.scale.set(s, s, 1); },
        down: function (e) {
          if (flying) return false;
          if (far(e, pts[m]) > reach(46, 70)) return false; snd.grab();
          return { move: function (e2) { if (flying) return; var bd = reach(52, 74), b = m; for (var j = m; j <= Math.min(n, m + 16); j++) { var d = far(e2, pts[j]); if (d < bd) { bd = d; b = j; } } set(b); }, up: function (e2, moved) { if (!flying && !moved) tell('nudge', { he: 'אחזו בעיגול הכתום ומשכו אותו לאורך הקו המקווקו', en: 'Hold the orange ring and pull it along the dashed line' }); } };
        },
        demo: function () { if (flying) return; flying = true; var m0 = m; run(calm ? 200 : 1500, function (k) { m = Math.max(m, Math.round(m0 + (n - m0) * k)); show(m); beads(); lead.position.copy(pts[m]); }, function () { flying = false; finish(); }); },
        off: function () { ghostWalls(false); }
      };
    }
    /* the beams in front of a chain turn to glass while it is put on */
    function ghostWalls(v) { env.glass(v ? store.d.parts.filter(function (p) { return placed[p.id] && (p.type === 'profile' || p.type === 'bracket' || p.type === 'bearing' || p.type === 'mount' || p.type === 'wheel'); }).map(function (p) { return p.id; }) : null); }

    /* drill the holes of a plate */
    function drill() {
      var H = M.holes(store.d, store.A, a.plate), g = geoOf(a.plate), list = [], k = 0, n, dark = new THREE.MeshBasicMaterial({ color: 0x15181b }), up = wdir([0, 1, 2].map(function (q) { return q === g.k ? g.sg : 0; }));
      function at(x, y) { var p = H.view.back(x, y); p[g.k] = g.c[g.k] + g.sg * 0.32; return world(p); }
      H.holes.forEach(function (h) { list.push({ p: at(h.x, h.y), w: h.d / 10, h: 0 }); }); H.slots.forEach(function (h) { list.push({ p: at(h.x, h.y), w: h.w / 10, h: h.h / 10 }); });
      n = list.length; list.forEach(function (q) { q.r = sprite(ringT, 1.5); q.r.position.copy(q.p); q.r.material.opacity = 0.85; G.add(q.r); });
      var bit = new THREE.Group(); var yelM = new THREE.MeshStandardMaterial({ color: 0xe2ab2a, roughness: 0.55 }), round = new THREE.CylinderGeometry(1, 1, 1, 18), spinner = new THREE.Group(); bit.add(spinner);
      [[0.18, 3.4, 1.7, steelM], [0.62, 1.5, 4.1, blackM], [0.8, 0.9, 5.2, steelM]].forEach(function (q) { var m = new THREE.Mesh(q[0] < 0.3 ? hexGeo : round, q[3]); m.scale.set(q[0], q[1], q[0]); m.position.y = q[2]; m.castShadow = true; spinner.add(m); });
      [[1.25, 5.4, 8.3, yelM], [1.05, 0.7, 11.3, blackM]].forEach(function (q) { var m = new THREE.Mesh(round, q[3]); m.scale.set(q[0], q[1], q[0]); m.position.y = q[2]; m.castShadow = true; bit.add(m); });
      [[1.5, 1.7, 6.2, 9.6, 0, 4, blackM], [2, 3, 2.6, 9.6, 0, 7.8, yelM]].forEach(function (q) { var m = new THREE.Mesh(cube, q[6]); m.scale.set(q[0], q[1], q[2]); m.position.set(q[4], q[3], q[5]); m.castShadow = true; bit.add(m); }); bit.quaternion.setFromUnitVectors(new V3(0, 1, 0), up); bit.scale.setScalar(0.8); bit.position.copy(list[0].p).addScaledVector(up, 3); G.add(bit);
      var b = boxW([a.plate]); look(b.lo, b.hi, 0, 0.5, 60);
      function make(q, wait) {
        if (q.done) return; q.done = true; var from = bit.position.clone();
        run(150, function (t) { bit.position.lerpVectors(from, q.p, Math.min(1, t * 1.6)); if (t < 0.6) bit.position.addScaledVector(up, 1.2 * (1 - t)); spinner.rotation.y += 0.7; }, function () {
          var m = new THREE.Mesh(q.h ? cube : hexGeo, dark); if (q.h) m.scale.set(q.w, 0.08, q.h); else m.scale.set(q.w / 2, 0.08, q.w / 2); m.position.copy(q.p); G.add(m); q.r.visible = false; k++; snd.drill(); buzz(8); tell('count', { k: k, n: n });
          if (k === n) run(1, function () {}, function () { holes[a.plate] = 1; env.refresh(); done(); }, 220);
        }, wait || 0);
      }
      function pick(e, r) { list.forEach(function (q) { if (!q.done && far(e, q.p) < r) make(q); }); }
      return {
        hand: function () { var q = list.filter(function (x) { return !x.done; }); return q.length ? [q[0].p, q[Math.min(q.length - 1, 4)].p] : null; },
        frame: function () { var z = bit.position.distanceTo(cam.position) * (touchy ? 0.021 : 0.022); list.forEach(function (q) { if (!q.done) q.r.scale.set(z, z, 1); }); },
        down: function (e) { if (!onBox(e, b, new V3(), 0)) return false; pick(e, reach(20, 30)); return { move: function (e2) { pick(e2, reach(18, 26)); }, up: function () {} }; },
        demo: function () { var i = 0; list.forEach(function (q) { if (!q.done) make(q, i++ * 45); }); }
      };
    }

    /* write a number on every profile */
    function tags() {
      var ids = a.ids.slice().map(function (id, i) { return { id: id, no: a.labels[i], len: geoOf(id).len || 4 }; }).sort(function (x, y) { return y.len - x.len; }), n = ids.length, k = 0, rows = Math.ceil(n / 2), lo = new V3(1e9, 0, 1e9), hi = new V3(-1e9, 4, -1e9);
      ids.forEach(function (q, i) {
        var g = geoOf(q.id), col = i % 2, z = (Math.floor(i / 2) - (rows - 1) / 2) * 7.4, x = (col ? 1 : -1) * 42, w = new THREE.Group(), m = kit.mesh(g), ax = new V3().setComponent(g.ax, 1);
        w.quaternion.setFromUnitVectors(ax, new V3(1, 0, 0)); w.position.copy(v3(g.c).applyQuaternion(w.quaternion).negate()).add(new V3(x, 2.05, z)); w.add(m); w.traverse(function (o) { if (o.isMesh && !o.userData.line) { o.castShadow = true; } }); G.add(w);
        q.c = new V3(x, 4.2, z); q.half = q.len / 2; q.ring = sprite(ringT, 3); q.ring.position.copy(q.c); G.add(q.ring); lo.min(new V3(x - q.half, 0, z - 3)); hi.max(new V3(x + q.half, 4, z + 3));
      });
      look(lo, hi, 0.0, 0.62, 90);
      function mark(q, wait) {
        if (q.done) return; q.done = true;
        run(120, function () {}, function () {
          q.ring.visible = false; k++; snd.pen(); buzz(6); tell('count', { k: k, n: n });
          var cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.width = cv.height = 96; x.fillStyle = '#ffe14d'; x.beginPath(); if (x.roundRect) x.roundRect(6, 10, 84, 76, 12); else x.rect(6, 10, 84, 76); x.fill(); x.fillStyle = '#15181b'; x.font = '800 58px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(q.no, 48, 51);
          var t = new THREE.CanvasTexture(cv); if (THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding; var me = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), new THREE.MeshBasicMaterial({ map: t, transparent: true })); me.userData.own = me.userData.ownMat = true; me.rotation.x = -Math.PI / 2; me.position.copy(q.c); me.position.y = 4.16; G.add(me);
          run(160, function (z) { me.scale.setScalar(0.5 + 0.5 * z + 0.25 * Math.sin(z * Math.PI)); });
          if (k === n) run(1, function () {}, done, 420);
        }, wait || 0);
      }
      function pick(e) { ids.forEach(function (q) { if (q.done) return; if (far(e, q.c) < reach(30, 40)) return mark(q); var a1 = px(q.c.clone().add(new V3(-q.half, 0, 0))), b1 = px(q.c.clone().add(new V3(q.half, 0, 0))), dx = b1.x - a1.x, dy = b1.y - a1.y, l = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((e.clientX - a1.x) * dx + (e.clientY - a1.y) * dy) / l)); if (Math.hypot(e.clientX - a1.x - t * dx, e.clientY - a1.y - t * dy) < reach(11, 15)) mark(q); }); }
      return {
        hand: function () { var q = ids.filter(function (x) { return !x.done; }); return q.length ? [q[0].c, q[Math.min(q.length - 1, 6)].c] : null; },
        frame: function (now) { var s = cam.position.length() * (touchy ? 0.04 : 0.028) * (1 + 0.1 * Math.sin(now / 170)); ids.forEach(function (q) { if (!q.done) q.ring.scale.set(s, s, 1); }); },
        down: function (e) { var k0 = k + ids.filter(function (q) { return q.done; }).length; pick(e); var hit = ids.filter(function (q) { return q.done; }).length + k > k0; if (!hit && !onBox(e, { lo: lo, hi: hi }, new V3(), 10)) return false; return { move: pick, up: function () {} }; },
        demo: function () { var i = 0; ids.forEach(function (q) { if (!q.done) mark(q, i++ * 90); }); }
      };
    }

    /* join two terminals */
    function wire() {
      var w = store.d.wires.filter(function (q) { return q.id === a.w; })[0], ends = a.ends.map(function (q) { return E.place(geoOf(q[0]), q[1]); }), P2 = ends.map(function (q) { return world(q.p); }), route = env.path(a.w), flying = false, first = -1, hex = E.COLORS[a.c].hex, rub = null;
      var labs = [0, 1].map(function (i) { var d = tip('rp-end e' + i, '<b></b><span></span>'); d.querySelector('span').textContent = P.t(a.names[i]); d.querySelector('b').textContent = String(i + 1); return d; });
      var rings = P2.map(function (p, i) { var q = sprite(ringT, 1); q.position.copy(p); G.add(q); if (i) q.material.opacity = 0.75; return q; });
      var b = env.wireBox(a.w); if (b) env.focusWire(a.w);
      over.style.setProperty('--wire', hex);
      function touch(i) { first = i; snd.grab(); labs[i].classList.add('on'); labs[1 - i].classList.add('go'); tell('nudge', { he: 'עכשיו על ההדק השני', en: 'Now the second terminal' }); }
      function join() {
        if (flying) return; flying = true; grabbed = null; if (rub) { G.remove(rub); rub.geometry.dispose(); rub = null; }
        var pts = route.pts.slice(); if (first === 1) pts.reverse();
        var geo = env.tube(pts, E.GAUGES[a.g].r, 7), n = geo.index.count, me = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: hex, roughness: 0.55 })); me.userData.own = me.userData.ownMat = true; me.castShadow = true; geo.setDrawRange(0, 0); G.add(me);
        labs.forEach(function (d) { d.classList.add('ok'); }); rings.forEach(function (q) { q.material.map = okT; });
        run(calm ? 160 : 620, function (k) { geo.setDrawRange(0, Math.floor(n * ease(k) / 42) * 42); }, function () { snd.wire(); buzz(12); wires[a.w] = 1; env.wires(); run(1, function () {}, done, 160); });
      }
      return {
        hand: function () { return flying ? null : first < 0 ? [P2[0], null] : [P2[1 - first], null]; },
        frame: function (now) {
          var gap = px(P2[0]).y - px(P2[1]).y; pin(labs[0], P2[0], gap >= 0 ? 34 : -34); pin(labs[1], P2[1], gap >= 0 ? -34 : 34);
          rings.forEach(function (q, i) { var s = q.position.distanceTo(cam.position) * (touchy ? 0.056 : 0.04) * (flying ? 1 : 1 + 0.12 * Math.sin(now / 170 + i)); q.scale.set(s, s, 1); });
        },
        down: function (e) {
          if (flying) return false;
          var d = [far(e, P2[0]), far(e, P2[1])], r = reach(30, 44), i = d[0] < d[1] ? 0 : 1; [0, 1].forEach(function (q) { var bx = labs[q].lastChild.getBoundingClientRect(); if (e.clientX > bx.left && e.clientX < bx.right && e.clientY > bx.top && e.clientY < bx.bottom) { i = q; d[q] = 0; } });
          if (d[i] > r) return first >= 0 ? { tap: function () { snd.no(); tell('nudge', { he: 'לא כאן. ההדק השני הוא זה שזוהר', en: 'Not here. The second terminal is the glowing one' }); } } : false;
          if (first >= 0 && i !== first) { join(); return { move: function () {}, up: function () {} }; }
          touch(i);
          return {
            move: function (e2) {                      // the wire follows the finger until it reaches the other terminal
              if (flying) return; if (far(e2, P2[1 - first]) < r) return join();
              var view = new V3(), p = new V3(); cam.getWorldDirection(view); env.aim(e2); if (!env.ray.ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(view, P2[first]), p)) return;
              if (rub) { G.remove(rub); rub.geometry.dispose(); } var mid = P2[first].clone().add(p).multiplyScalar(0.5); mid.y -= P2[first].distanceTo(p) * 0.18; var cv = new THREE.QuadraticBezierCurve3(P2[first], mid, p);
              rub = new THREE.Mesh(new THREE.TubeGeometry(cv, 18, E.GAUGES[a.g].r + 0.05, 6), new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.85, depthTest: false })); rub.userData.ownMat = true; rub.renderOrder = 50; G.add(rub); env.dirty();
            },
            up: function () { if (rub && !flying) { G.remove(rub); rub.geometry.dispose(); rub = null; env.dirty(); } }
          };
        },
        demo: function () { if (first < 0) first = 0; join(); }
      };
    }

    /* two equal diagonals: the corners are square */
    function check() {
      var q = a.diag, lo = new V3(1e9, 1e9, 1e9), hi = lo.clone().negate();
      q.lines.forEach(function (l, i) {
        var p = l.map(world), g = new THREE.TubeGeometry(new THREE.LineCurve3(p[0], p[1]), 1, 0.45, 8), me = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: i ? 0x1f6feb : 0xff8a00, depthTest: false, transparent: true, opacity: 0.9 })); me.userData.own = me.userData.ownMat = true; me.renderOrder = 44; g.setDrawRange(0, 0); G.add(me); p.forEach(function (v) { lo.min(v); hi.max(v); });
        var n = g.index.count, d = tip('rp-cm ok', '<b>' + (Math.round(q.len * 10) / 10).toFixed(1) + '</b> <span>' + P.t({ he: 'ס"מ', en: 'cm' }) + '</span>'); d.style.opacity = 0; q['t' + i] = [d, p[0].clone().lerp(p[1], i ? 0.32 : 0.68)];
        run(700, function (k) { g.setDrawRange(0, Math.floor(n * k / 3) * 3); }, function () { d.style.opacity = 1; snd.near(); }, 500 + i * 700);
      });
      var flat = Math.abs(hi.z - lo.z) < 1; look(lo, hi, flat ? (lo.z >= -0.5 ? 0.25 : Math.PI - 0.25) : Math.PI / 2 - 0.25, 1.25, 90);
      return { frame: function () { [0, 1].forEach(function (i) { pin(q['t' + i][0], q['t' + i][1], 0, true); }); }, down: function () { return false; }, demo: done, ask: true };
    }

    /* ---------- pointer, from js/robot-builder.js ---------- */
    function down(e) {
      touchy = e.pointerType === 'touch'; snd.wake(); idle = performance.now();
      if (!on || !R || paused || R.over || !R.down) return false;
      var h = R.down(e); if (!h) return false;
      grabbed = h; h.x = e.clientX; h.y = e.clientY; h.moved = false; env.dirty(); return true;
    }
    function move(e) { if (!grabbed) return; idle = performance.now(); if (Math.hypot(e.clientX - grabbed.x, e.clientY - grabbed.y) > 6) grabbed.moved = true; if (grabbed.moved && grabbed.move) grabbed.move(e); env.dirty(); }
    function up(e) { var h = grabbed; grabbed = null; idle = performance.now(); if (!h) return; if (h.tap) { if (!h.moved) h.tap(e); } else if (h.up) h.up(e, h.moved); env.dirty(); }
    function cancel() { var h = grabbed; grabbed = null; if (h && h.up) h.up(null, true); }

    /* a hand that shows what to do, when nothing happened for a while */
    var hand = document.createElement('div'); hand.className = 'rp-hand'; hand.textContent = '👆'; hand.hidden = true; el.parentNode.appendChild(hand);
    function showHand(now) {
      var h = on && R && !R.over && !paused && !grabbed && R.hand && now - idle > (R.told ? 6500 : 1500) && R.hand();
      if (!h) { hand.hidden = true; return false; }
      var k = ((now - idle) % 2400) / 2400, r = el.getBoundingClientRect(), p, t = Math.min(1, Math.max(0, (k - 0.2) / 0.5)); t = t * t * (3 - 2 * t);
      if (h[2] && h[2].length) p = px(h[2][Math.min(h[2].length - 1, Math.floor(t * h[2].length))]); else if (h[1]) { var A = px(h[0]), Z = px(h[1]); p = { x: A.x + (Z.x - A.x) * t, y: A.y + (Z.y - A.y) * t, z: A.z }; } else p = px(h[0]);
      hand.hidden = p.z > 1; hand.style.transform = 'translate(' + Math.round(p.x - r.left - 12) + 'px,' + Math.round(p.y - r.top - 2) + 'px) scale(' + (h[1] ? (k < 0.2 ? 1.25 - k : 1.05) : 1 + 0.18 * Math.abs(Math.sin(k * Math.PI * 2))) + ')'; hand.style.opacity = h[1] ? Math.min(1, Math.min(k / 0.12, (1 - k) / 0.12)) : 1;
      return true;
    }
    function tick(now) {
      if (!on) return false;
      var busy = false, glow = false, list = fx; fx = [];
      list.forEach(function (f) { if (now < f.t) { fx.push(f); busy = true; return; } var k = Math.min(1, (now - f.t) / f.ms); f.fn(k); busy = true; if (k < 1) fx.push(f); else if (f.end) f.end(); });
      if (R && R.frame) { R.frame(now); busy = true; }
      if (R && !R.over && R.ghosting !== false) { var pulse = 0.72 + 0.28 * Math.sin(now / 260); edges.opacity = pulse; glow = true; }
      showHand(now);
      return busy || (glow && 'glow');          // only the marks glow: the picture is drawn again, but nothing moved and the shadows stay
    }

    return {
      on: function () { return on; },
      vis: vis, opts: opts, bolt: function (id) { return !!tight[id]; }, tie: function (of) { return Object.keys(tight).some(function (k) { return k.indexOf(of + ':tie') === 0; }); }, wire: function (id) { return !!wires[id]; }, drilled: function (id) { return !!holes[id]; },
      down: down, move: move, up: up, cancel: cancel, tick: tick, busy: function () { return !!grabbed; },
      sound: function (v) { snd.set(v); },
      start: function (cb, i) {
        tell = cb || tell; PL = P.robotPlayPlan(store.d, store.A); on = true; G.visible = props.visible = true; over.hidden = false;
        var done0 = store.d.play || {}, first = 0; if (i === undefined) { PL.steps.some(function (s, q) { first = q; return !done0[s.key]; }); if (PL.steps.every(function (s) { return done0[s.key]; })) first = 0; } else first = i;
        enter(first);
      },
      stop: function () { on = false; if (R && R.off) R.off(); R = null; fx = []; clear(G); clear(props); G.visible = props.visible = false; over.hidden = hand.hidden = true; over.innerHTML = ''; env.table(null); env.glass(null); },
      go: function (i) { enter(i); }, begin: function () { begin(); }, demo: function () { if (R && !R.over && R.demo) { R.told = true; idle = performance.now(); R.demo(); } }, ok: function () { if (R && a && a.t === 'check') done(); },
      /* the whole step at once, as if it was done by hand */
      skip: function () { if (!S || paused || S.key === 'end') return; if (R && R.off) R.off(); R = { over: true }; fx = []; clear(G); over.innerHTML = ''; env.glass(null); S.adds.forEach(function (id) { placed[id] = 1; }); S.acts.forEach(function (q) { if (q.t === 'bolts') q.list.forEach(function (b) { tight[b.id] = 1; }); if (q.t === 'wire') wires[q.w] = 1; if (q.t === 'drill') holes[q.plate] = 1; if (q.t === 'slide') placed[q.id] = 1; }); bare = {}; if (S.acts.some(function (q) { return q.sort === 'strap'; })) noStrap = {}; env.refresh(); dress(); finishStep(); },
      look: function () { if (a) { var k = ai; ai = k; begin(); } },
      redo: function () { enter(si, true); },
      state: function () { return { plan: PL, step: S, act: a, i: si, k: ai, end: S && S.key === 'end' }; },
      _dbg: { R: function () { return R; }, G: G, px: px, paused: function () { return paused; }, busy: function () { return fx.length; } }
    };
  };
})(window.PICO);
