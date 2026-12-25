/* The robot workshop: "where does this wire go?". The pointer is on a wire, or a finger tapped it: that wire is bright from end to end, also where a part hides it,
   the two parts that it joins stay in full colour, everything else fades, and a name stands at each end.
   P.robotTrace(THREE, env)
     pick(e, hit, touch)  the wire near this point of the screen: { id, off: how many pixels away, away: how far from the camera }. hit: the first part under it, which hides what is behind it
     hover(id)            the wire under the mouse, or null. A wire that was tapped (store.wire.hi) stays until another one, or nothing, is tapped
     redo()               the model was drawn again. tick(now): true while something changes */
(function (P) {
  'use strict';
  var E = P.robotElec, B = function (he, en) { return { he: he, en: en }; };
  var L = { term: B('הדק', 'terminal'), wire: B('כבל', 'Wire') };

  P.robotTrace = function (THREE, env) {
    var store = env.store, el = env.el, wires = env.wires, cam = env.cam, G = new THREE.Group(), over = null, now = null, fade = 0, was = 0, lifted = {}, mats = [], box = null, tags = null, ends = null, tips = null, bead = [], sign = '';
    var veil = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { k: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false, vertexShader: 'void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'uniform float k; void main() { gl_FragColor = vec4(0.91, 0.94, 0.96, k); }' }));
    veil.frustumCulled = false; veil.renderOrder = 60; veil.raycast = none; G.visible = false; env.scene.add(G);
    var dotGeo = new THREE.SphereGeometry(1, 14, 10);
    function none() { }
    function own(w) { return E.COLORS[w.c] ? E.COLORS[w.c].hex : '#8b949b'; }

    /* ---------- the wire near a point of the screen ---------- */
    var M = new THREE.Matrix4(), V = new THREE.Vector4();
    function pick(e, hit, touch) {
      var r = el.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top, best = null, w2 = r.width / 2, h2 = r.height / 2, cm = h2 / Math.tan(cam.fov * Math.PI / 360);
      M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      wires.list().forEach(function (q) {
        var p = q.r.pts, x0, y0, z0, ok = false, R = E.GAUGES[q.w.g].r;
        for (var i = 0; i < p.length; i++) {
          V.set(p[i][0], p[i][1], p[i][2], 1).applyMatrix4(M); var z = V.w, x = (V.x / z + 1) * w2, y = (1 - V.y / z) * h2, good = z > 1;
          if (ok && good) {
            var dx = x - x0, dy = y - y0, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((mx - x0) * dx + (my - y0) * dy) / l)) : 0, d = Math.hypot(x0 + dx * t - mx, y0 + dy * t - my), away = z0 + (z - z0) * t;
            var px = Math.max(0, d - R * cm / away); d = px - (q.id === now ? 2.5 : 0);                       // the wire that is lit now keeps the light a little longer
            if ((!best || d < best.px) && (!hit || away < hit.distance + 1.6)) best = { id: q.id, px: d, off: px, away: away };
          }
          x0 = x; y0 = y; z0 = z; ok = good;
        }
      });
      return best && best.px < (touch ? 17 : 9) ? best : null;
    }

    /* ---------- drawing it ---------- */
    function lift(m) {                               // the same material, drawn after the veil
      if (lifted[m.uuid]) return lifted[m.uuid]; if (m.isShaderMaterial) return m;
      var c = m.clone(); c.transparent = true; if (m.opacity < 1) c.depthWrite = false; if (m.envMap) c.envMap = m.envMap; return (lifted[m.uuid] = c);
    }
    function again(mesh, order) {                    // the same mesh once more, over the veil. It moves with the first one, because they share one matrix
      var c = new THREE.Mesh(mesh.geometry, lift(mesh.material)); c.matrixAutoUpdate = false; c.matrixWorld = mesh.matrixWorld; c.updateMatrixWorld = none; c.renderOrder = order; c.raycast = none; c.frustumCulled = false;
      if (mesh.userData.line) c.renderOrder = order + 0.5;
      Object.defineProperty(c, 'visible', { get: function () { for (var o = mesh; o; o = o.parent) if (!o.visible) return false; return true; }, set: none });
      G.add(c);
    }
    function wipe() {
      while (G.children.length) { var c = G.children[0]; G.remove(c); if (c.userData.own) c.geometry.dispose(); if (c.isInstancedMesh) c.dispose(); }
      mats.forEach(function (m) { m.dispose(); }); mats = []; tips = null; bead = [];
    }
    function paint(o) { var m = new THREE.MeshBasicMaterial(o); m.transparent = true; mats.push(m); return m; }
    function cable(pts, R, m, order) { var me = new THREE.Mesh(wires.tube(pts, R, 9), m); me.userData.own = true; me.renderOrder = order; me.raycast = none; me.frustumCulled = false; G.add(me); return me; }
    function draw() {
      wipe(); var q = now && wires.list().filter(function (x) { return x.id === now; })[0];
      if (!q) { now = null; G.visible = false; fade = 0; wires.only(null); names(null); return; }
      var w = q.w, hex = own(w), cm = tall(), R = Math.max(E.GAUGES[w.g].r * 1.12, cm * 1.5), body = new THREE.MeshStandardMaterial({ color: hex, roughness: 0.5, transparent: true }); mats.push(body);
      body.emissive = new THREE.Color(hex); body.emissiveIntensity = 0.3;
      G.add(veil); G.visible = true;
      cable(q.r.pts, R + Math.max(0.05, cm * 1.4), paint({ color: 0x10161a, opacity: 0.5, depthTest: false }), 61); cable(q.r.pts, R, paint({ color: hex, opacity: 0.75, depthTest: false }), 62);
      [w.a, w.b].forEach(function (e, i) { var m = env.mesh(e[0]); if (!m || (i && w.a[0] === w.b[0])) return; m.traverse(function (o) { if (o.isMesh && !o.isInstancedMesh) again(o, 63); }); });
      cable(q.r.pts, R, body, 65); var tin = new THREE.Group(); [[w.a, q.r.a], [w.b, q.r.b]].forEach(function (x) { var p = store.d.parts.filter(function (y) { return y.id === x[0][0]; })[0], t = p && E.term(p, x[0][1]); if (t) wires.ending(t.fit, w, x[1], body, tin); });
      tin.children.slice().forEach(function (c) { c.material = lift(c.material); c.renderOrder = 65; c.raycast = none; G.add(c); });
      var dm = paint({ color: 0x1f6feb, opacity: 0.9, depthTest: false }); [q.r.a, q.r.b].forEach(function (x) { var s = new THREE.Mesh(dotGeo, dm); s.position.set(x.p[0], x.p[1], x.p[2]); s.scale.setScalar(Math.max(R * 1.25, cm * 4)); s.renderOrder = 67; s.raycast = none; G.add(s); });
      bead = wires.beads(now); if (bead.length) { tips = new THREE.InstancedMesh(wires.tipGeo, paint({ color: 0xffffff, depthTest: false }), bead[0].n); tips.renderOrder = 66; tips.frustumCulled = false; tips.raycast = none; var c = new THREE.Color(); for (var i = 0; i < bead[0].n; i++) tips.setColorAt(i, c.setHex(bead[0].hex)); G.add(tips); }
      wires.only(now); names(q); sign = '';
    }
    /* centimetres to one pixel, at the middle of the view */
    function tall() { return env.far() * 2 * Math.tan(cam.fov * Math.PI / 360) / Math.max(1, el.clientHeight); }

    /* ---------- the arrows of the current in this wire ---------- */
    var O = new THREE.Object3D(), Y = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3();
    function run(t) {
      var b = bead[0], big = Math.max(b.size, tall() * 4.5);
      for (var k = 0; k < b.n; k++) {
        var s = ((k / b.n + t / 1000 * b.speed / b.len) % 1) * b.len; if (b.dir < 0) s = b.len - s; var j = 1; while (j < b.at.length - 1 && b.at[j] < s) j++;
        var A = b.p[j - 1], C = b.p[j], f = (s - b.at[j - 1]) / Math.max(1e-6, b.at[j] - b.at[j - 1]), z = b.from > t ? 0 : big * Math.min(1, Math.min(s, b.len - s) / 0.8 + 0.15);
        O.position.set(A[0] + (C[0] - A[0]) * f, A[1] + (C[1] - A[1]) * f, A[2] + (C[2] - A[2]) * f); X.set(C[0] - A[0], C[1] - A[1], C[2] - A[2]).multiplyScalar(b.dir); if (X.lengthSq() < 1e-9) X.copy(Y); O.quaternion.setFromUnitVectors(Y, X.normalize()); O.scale.setScalar(z); O.updateMatrix(); tips.setMatrixAt(k, O.matrix);
      }
      tips.instanceMatrix.needsUpdate = true;
    }

    /* ---------- the names: they stay beside the two ends, and inside the part of the stage that no panel covers ---------- */
    function names(q) {
      if (!box) { if (!q) return; box = document.createElement('div'); box.className = 'lb-trace'; box.setAttribute('role', 'status'); box.innerHTML = '<p></p><p></p>'; tags = [box.children[0], box.children[1]]; el.parentElement.appendChild(box); }
      box.classList.toggle('on', !!q); ends = null; if (!q) return;
      var T = P.t, by = {}; store.d.parts.forEach(function (p) { by[p.id] = p; });
      [q.w.a, q.w.b].forEach(function (e, i) { var p = by[e[0]]; tags[i].innerHTML = '<b>' + P.esc(store.shortName(p) || T(E.nameOf(store.d, p))) + '</b><span>' + T(L.term) + ' <bdi>' + P.esc(T(E.termName(p, e[1]))) + '</bdi></span>'; tags[i].style.setProperty('--w', own(q.w)); });
      ends = [q.r.a.p, q.r.b.p].map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); });
    }
    var v = new THREE.Vector3();
    function stand() {
      if (!ends) return; var r = el.getBoundingClientRect(), f = env.free(), s = [cam.position.x, cam.position.y, cam.position.z, cam.quaternion.x, cam.quaternion.y, cam.quaternion.z, r.width, r.height, f.x, f.w, f.h].map(function (x) { return x.toFixed(2); }).join(); if (s === sign) return; sign = s;
      var lo = [(f.x - f.w + 1) / 2 * r.width + 6, (1 - f.y - f.h) / 2 * r.height + 6], hi = [(f.x + f.w + 1) / 2 * r.width - 6, (1 - f.y + f.h) / 2 * r.height - 6], at = ends.map(function (p) { v.copy(p).project(cam); return [(v.x + 1) / 2 * r.width, (1 - v.y) / 2 * r.height]; });
      var up = at[0][1] <= at[1][1] ? 0 : 1, q = tags.map(function (t, i) { var w = t.offsetWidth, h = t.offsetHeight, x = at[i][0] - w / 2, y = i === up ? at[i][1] - h - 14 : at[i][1] + 14, X0 = Math.max(lo[0], Math.min(hi[0] - w, x)), Y0 = Math.max(lo[1], Math.min(hi[1] - h, y)); return { x: X0, y: Y0, w: w, h: h, far: at[i][0] < lo[0] - 4 || at[i][0] > hi[0] + 4 || at[i][1] < lo[1] - 4 || at[i][1] > hi[1] + 4, a: at[i] }; });
      var a = q[up], b = q[1 - up]; if (a.x < b.x + b.w + 4 && b.x < a.x + a.w + 4 && a.y < b.y + b.h + 4 && b.y < a.y + a.h + 4) { var need = a.y + a.h + 6 - b.y; b.y += need; if (b.y + b.h > hi[1]) { a.y -= b.y + b.h - hi[1]; b.y = hi[1] - b.h; } }
      q.forEach(function (o, i) { var t = tags[i], turn = Math.atan2(o.a[1] - (o.y + o.h / 2), o.a[0] - (o.x + o.w / 2)); t.style.transform = 'translate(' + Math.round(o.x) + 'px,' + Math.round(o.y) + 'px)'; t.classList.toggle('far', o.far); t.style.setProperty('--turn', turn.toFixed(2) + 'rad'); t.style.setProperty('--out', Math.round(Math.min(o.w / 2 / Math.max(0.01, Math.abs(Math.cos(turn))), o.h / 2 / Math.max(0.01, Math.abs(Math.sin(turn)))) + 13) + 'px'); });          // an end outside the picture: an arrow points to it
    }

    function set() { var id = over || store.wire.hi || null; if (id === now) return; var had = now; now = id; draw(); if (!had) fade = 0; was = performance.now(); env.glow(); }
    return {
      pick: pick, hover: function (id) { if (over !== id) { over = id; set(); } }, id: function () { return now; },
      redo: function () { if (!store.wire.on || store.build.on) { over = null; store.wire.hi = null; } if (store.wire.hi && store.wire.hi !== store.wire.sel) store.wire.hi = null; now = over || store.wire.hi || null; if (now || G.visible) draw(); },
      tick: function (t) {
        if (!now) return false; var up = fade < 1; if (up) { fade = Math.min(1, fade + Math.min(60, t - was) / 140); was = t; veil.material.uniforms.k.value = 0.72 * fade; } if (tips) run(t); return up || !!tips;
      },
      names: stand,
      dispose: function () { wipe(); veil.geometry.dispose(); veil.material.dispose(); dotGeo.dispose(); Object.keys(lifted).forEach(function (k) { lifted[k].dispose(); }); if (box) box.remove(); box = null; },
      _: { G: G, tags: function () { return box && box.classList.contains('on') ? tags.map(function (t) { return t.textContent + (t.classList.contains('far') ? ' →' : ''); }) : []; } }
    };
  };
})(window.PICO);
