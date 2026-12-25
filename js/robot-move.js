/* The robot workshop: the switches that move. The lever of the breaker, the cap of the emergency stop and of the start button, the two halves of the XT90,
   the switch of the supply, and the small light of the relay. robot-kit.js hangs every moving piece on a group of its own (userData.move).
   P.robotMove(THREE, env)
     sync()             after every change: where the pieces should stand, from store.wireLab.stand(). They go there by themselves, one picture after the other
     show(kind, text)   the student moved this switch: a round close-up of it beside the model, for two seconds, and a yellow frame around the part.
                        A third value, { at, from, tall, ms }, looks at something beside it: the wire that tore
     press()            the start button is pushed and let go
     tick(now)          'move': a piece moved. render(renderer): the close-up, before the picture itself
   store.pull is how far the XT90 is open now: the cables of that half follow it (robot-wire.js) */
(function (P) {
  'use strict';
  var E = P.robotElec;
  function soft(u) { return u < 0 ? 0 : u > 1 ? 1 : u * u * (3 - 2 * u); }
  /* rest: where it stands outside the exercises. aim(s): 0..1. ms: how long it takes there and back. put(m, k, u): k the place, u how far through the move.
     look: what the close-up looks at, from where (x, y, z of the part) and how much of it is seen, in cm */
  var KINDS = {
    breaker: { rest: 1, aim: function (s) { return s.breaker ? 1 : 0; }, ms: [260, 260], look: { at: [0, -0.6, 6], from: [0.95, 0.1, 1], tall: 7.5 },
      put: function (m, k) { var a = (1 - k) * 1.08, c = Math.cos(a), n = Math.sin(a), y = -0.8, z = 6.1; m.lever.rotation.x = a; m.lever.position.set(0, y - y * c + z * n, z - y * n - z * c); } },         // it turns about its own axle
    estop: { rest: 0, aim: function (s) { return s.estop ? 1 : 0; }, ms: [150, 420], look: { at: [0, 0.1, 4.4], from: [1, 0.35, 0.85], tall: 8 },
      put: function (m, k, u, up) { m.cap.position.z = -0.43 * k; m.cap.rotation.z = up ? -0.75 * Math.sin(Math.PI * u) : 0; m.cap.position.x = 0.1 * Math.sin(m.cap.rotation.z); m.cap.position.y = 0.1 - 0.1 * Math.cos(m.cap.rotation.z); } },      // released by a twist
    start: { rest: 0, aim: function (s) { return s.start ? 1 : 0; }, ms: [130, 180], look: { at: [0, 0, 4.4], from: [1, 0.35, 0.85], tall: 8 }, put: function (m, k) { m.cap.position.z = -0.6 * k; } },
    psu: { rest: 1, aim: function (s) { return s.breaker ? 1 : 0; }, ms: [140, 140], look: { at: [6, 0, 3.6], from: [0.5, -0.8, 1.1], tall: 8 }, put: function (m, k) { m.rock.rotation.y = 0.24 - 0.48 * k; m.lit.visible = k > 0.5; } },
    xt90: { rest: 0, aim: function (s) { return s.off ? 1 : 0; }, ms: [520, 520], look: { at: [-1.2, 0, 0.6], from: [0.15, -0.45, 1], tall: 13 }, put: function (m, k) { var v = open(k); m.a.position.set(v[0], v[1], v[2]); } },
    relay: { rest: 0, aim: function (s) { return s.coils || 0; }, ms: [60, 60], put: function (m, k) { m.lit.visible = k > 0.5; } }
  };
  /* the half of the battery comes straight out, and only then lifts off the plate */
  function open(k) { return [-2.7 * k, 0, 1.1 * soft((k - 0.45) / 0.55)]; }

  P.robotMove = function (THREE, env) {
    var store = env.store, el = env.el, calm = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    var st = {}, view = null, pushed = 0, lens = null, box = null, cv = null, cx = null, cam = new THREE.PerspectiveCamera(26, 1, 1, 14000), size = 0;
    var hot = new THREE.Group(), hotMat = new THREE.LineBasicMaterial({ color: 0xf2c230, depthTest: false }); env.scene.add(hot);
    function each(fn) { store.d.parts.forEach(function (p) { var k = E.kindOf(p), m = env.mesh(p.id), mv = m && m.userData.move; if (KINDS[k] && mv) fn(p.id, KINDS[k], mv, k); }); }
    function put(id, K, mv, o) { K.put(mv, o.k, o.u, o.to < o.from); if (K === KINDS.xt90) pull(id, o.k); }
    function pull(id, k) {
      var g = store.A.G[id], v = open(k); if (!g || g.bad || k < 0.001) { if (store.pull && store.pull.id === id) store.pull = null; return; }
      store.pull = { id: id, t: { AP: 1, AM: 1 }, v: [0, 1, 2].map(function (i) { return g.ex[i] * v[0] + g.ey[i] * v[1] + g.ez[i] * v[2]; }) };
    }
    function sync() {
      var s = store.wireLab && store.wireLab.stand ? store.wireLab.stand() : null, now = performance.now(), snap = calm || !s || s.view !== view, seen = {}; view = s ? s.view : null;
      each(function (id, K, mv, k) {
        var o = st[id] || (st[id] = { k: K.rest, from: K.rest, to: K.rest, u: 1, t: 0 }), to = !s ? K.rest : k === 'relay' ? (s.coils[id] ? 1 : 0) : K.aim(s); seen[id] = 1;
        if (k === 'start' && pushed && !to && now - pushed < 420) { if (!o.pulse) { o.pulse = pushed; o.u = 0; } }
        else if (to !== o.to) { if (snap) { o.k = o.from = o.to = to; o.u = 1; } else { o.from = o.k; o.to = to; o.u = 0; o.t = now; } }
        put(id, K, mv, o);
      });
      Object.keys(st).forEach(function (id) { if (!seen[id]) { delete st[id]; if (store.pull && store.pull.id === id) store.pull = null; } });
    }
    function tick(now) {
      var any = false, wires = false;
      each(function (id, K, mv, k) {
        var o = st[id]; if (!o || (o.u >= 1 && !o.pulse)) return; any = true;
        if (o.pulse) { o.u = Math.min(1, (now - o.pulse) / 420); o.k = soft(o.u < 0.4 ? o.u / 0.3 : (1 - o.u) / 0.45); if (o.u >= 1) { o.pulse = 0; o.k = o.from = o.to = 0; } }
        else { o.u = Math.min(1, (now - o.t) / K.ms[o.to > o.from ? 0 : 1]); o.k = o.from + (o.to - o.from) * soft(o.u); }
        put(id, K, mv, o); if (k === 'xt90') wires = o.u >= 1 ? 'end' : 'on';
      });
      if (wires) env.flex(wires === 'end');
      if (lens && now > lens.end) hide();
      return any ? 'move' : '';
    }

    /* ---------- the close-up ---------- */
    function hide() { if (!lens) return; lens = null; if (box) box.classList.remove('on'); while (hot.children.length) hot.remove(hot.children[0]); env.dirty(); }
    function show(kind, text, near) {
      var p = store.d.parts.filter(function (q) { return E.kindOf(q) === kind; })[0], g = p && store.A.G[p.id], K = KINDS[kind]; if (!g || g.bad || !K || !K.look) return; var L = near || K.look;
      if (!box) { box = document.createElement('div'); box.className = 'lb-lens'; box.innerHTML = '<canvas></canvas><b></b>'; box.setAttribute('aria-hidden', 'true'); cv = box.firstChild; cx = cv.getContext('2d'); el.parentElement.appendChild(box); }
      box.lastChild.textContent = text; hide(); lens = { id: p.id, K: K, end: performance.now() + (L.ms || 2600) }; place(); box.classList.add('on'); env.outline(g, hotMat, hot);
      var x = new THREE.Vector3().fromArray(g.ex).normalize(), y = new THREE.Vector3().fromArray(g.ey).normalize(), z = new THREE.Vector3().fromArray(g.ez).normalize();
      var at = new THREE.Vector3().fromArray(g.base).addScaledVector(new THREE.Vector3().fromArray(g.ex), L.at[0]).addScaledVector(new THREE.Vector3().fromArray(g.ey), L.at[1]).addScaledVector(new THREE.Vector3().fromArray(g.ez), L.at[2]);
      var dir = x.multiplyScalar(L.from[0]).add(y.multiplyScalar(L.from[1])).add(z.multiplyScalar(L.from[2])).normalize(), far = L.tall / 2 / Math.tan(13 * Math.PI / 180);
      cam.position.copy(at).addScaledVector(dir, far); cam.up.set(0, 1, 0); if (Math.abs(dir.y) > 0.93) cam.up.set(0, 0, 1); cam.lookAt(at); cam.near = Math.max(1, far - L.tall * 0.75); cam.updateProjectionMatrix(); cam.updateMatrixWorld();      // what stands between the camera and the switch is not drawn
      env.dirty();
    }
    /* in the corner of the part of the stage that no panel covers */
    function place() { var a = env.free(), r = el.getBoundingClientRect(), left = (a.x - a.w + 1) / 2 * r.width, top = (1 - a.y - a.h) / 2 * r.height; size = Math.round(Math.min(210, Math.max(118, Math.min(a.w * r.width * 0.34, a.h * r.height * 0.42)))); box.style.width = size + 'px'; box.style.left = Math.round(left + 12) + 'px'; box.style.top = Math.round(top + 12) + 'px'; }
    function render(renderer) {
      if (!lens) return;
      var q = renderer.getPixelRatio(), n = Math.round(size * q), H = el.height, tags = [];
      if (cv.width !== n) cv.width = cv.height = n;
      env.tags(function (o) { if (o.visible) { o.visible = false; tags.push(o); } }); hot.visible = false;
      env.kit.look.size(n, q); renderer.setScissorTest(true); renderer.setScissor(0, 0, size, size); renderer.setViewport(0, 0, size, size);
      renderer.render(env.scene, cam); cx.drawImage(el, 0, H - n, n, n, 0, 0, n, n);
      renderer.setScissorTest(false); renderer.setViewport(0, 0, el.width / q, H / q); env.kit.look.size(H, q); hot.visible = true; tags.forEach(function (o) { o.visible = true; });
    }
    return {
      sync: sync, tick: tick, show: show, render: render, press: function () { pushed = performance.now(); }, hide: hide,
      dispose: function () { lens = null; if (box) box.remove(); box = null; hotMat.dispose(); },
      _: { state: function () { var o = {}; each(function (id, K, mv, k) { o[k] = Math.round(st[id].k * 100) / 100; }); return o; }, lens: function () { return lens && box.lastChild.textContent; } }
    };
  };
  /* how long after the tap the contact really moves: the sound and the current wait for it (robot-lab.js) */
  P.robotMove.late = function (k, on) { if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 0; return k === 'off' ? (on ? 120 : 430) : k === 'breaker' ? 170 : k === 'estop' ? (on ? 110 : 260) : k === 'start' ? 90 : 0; };
})(window.PICO);
