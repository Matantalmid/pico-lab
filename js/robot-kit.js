/* The free-build workshop: the 3D model of each part.
   kit.mesh(g) takes one resolved part (from robotDesign.analyse) and returns
   a THREE.Group in world coordinates. Geometries and materials are shared
   between parts, so rebuilding the whole scene after every edit is cheap.
   Turning parts list themselves in group.userData.spins. */
(function (P) {
  'use strict';
  var RB = P.robot, R = RB.R, BEAR_H = RB.BEAR_H, pd = RB.pd;

  P.robotKit = function (THREE) {
    var look = P.robotLook(THREE);                   // the lines on the edges, and the light that the metals reflect (js/robot-look.js)
    function M(color, metal, rough) { return look.adopt(new THREE.MeshStandardMaterial({ color: color, metalness: metal, roughness: rough, side: THREE.DoubleSide })); }
    var mat = {
      alu: M(0xc9ced3, 0.55, 0.42), slot: M(0x3a4247, 0.3, 0.7), steel: M(0xaab2b8, 0.8, 0.3), dark: M(0x2a3136, 0.5, 0.5),
      cast: M(0x2c4a5e, 0.35, 0.6), rubber: M(0x17191b, 0.0, 0.95), rim: M(0xbfc5ca, 0.7, 0.35), chain: M(0x6f777d, 0.8, 0.35),
      motor: M(0x1d2023, 0.4, 0.5), black: M(0x15171a, 0.1, 0.7), red: M(0xd9262c, 0.1, 0.5), yellow: M(0xf2c230, 0.1, 0.6),
      grey: M(0x7d868c, 0.2, 0.7), wood: M(0x9a7748, 0.0, 0.9), woodD: M(0x6e5332, 0.0, 0.9), green: M(0x3fb950, 0.0, 0.6), plastic: M(0x7f97a8, 0.05, 0.45), guard: M(0xf0b429, 0.25, 0.5), strap: M(0x23272b, 0.0, 0.95), brass: M(0xc9a24a, 0.7, 0.35)
    };
    if (THREE.sRGBEncoding) ['alu', 'steel', 'rim'].forEach(function (n) { mat[n].color.convertSRGBToLinear(); });
    mat.lit = new THREE.MeshBasicMaterial({ color: 0x3dff7a });
    mat.clear = new THREE.MeshStandardMaterial({ color: 0xbfe3f5, metalness: 0.0, roughness: 0.08, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false });
    /* the detailed models (js/robot-meshes.js, in mm): unpacked the first time each one is needed */
    var models = {}, modelMats = {}, creased = Math.cos(38 * Math.PI / 180);
    function bytes(b64) { var s = atob(b64), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a.buffer; }
    /* every corner gets the average direction of the faces around it, but only of those that meet at a soft angle: edges stay sharp */
    function unpack(b) {
      var p = new Int16Array(bytes(b.p)), ix = new Uint16Array(bytes(b.i)), n = ix.length, nf = n / 3, N = p.length / 3, w = new Float32Array(p.length), fn = new Float32Array(n), fl = new Float32Array(nf), at = new Uint32Array(N + 1), list = new Uint32Array(n), i, k, f;
      for (i = 0; i < p.length; i++) w[i] = p[i] * b.s / 10;                                    // mm to cm
      for (f = 0; f < nf; f++) {
        var a = f * 3, A = ix[a] * 3, B = ix[a + 1] * 3, C = ix[a + 2] * 3, ux = w[B] - w[A], uy = w[B + 1] - w[A + 1], uz = w[B + 2] - w[A + 2], wx = w[C] - w[A], wy = w[C + 1] - w[A + 1], wz = w[C + 2] - w[A + 2];
        fn[a] = uy * wz - uz * wy; fn[a + 1] = uz * wx - ux * wz; fn[a + 2] = ux * wy - uy * wx; fl[f] = Math.hypot(fn[a], fn[a + 1], fn[a + 2]) || 1;
      }
      for (i = 0; i < n; i++) at[ix[i] + 1]++;                                                 // the faces around every corner, one after the other in one list
      for (i = 0; i < N; i++) at[i + 1] += at[i];
      var fill = at.slice(); for (i = 0; i < n; i++) list[fill[ix[i]]++] = Math.floor(i / 3);
      var pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
      for (i = 0; i < n; i++) {
        f = Math.floor(i / 3); var o = f * 3, x = 0, y = 0, z = 0, v = ix[i];
        for (k = at[v]; k < at[v + 1]; k++) { var g = list[k], q = g * 3; if ((fn[o] * fn[q] + fn[o + 1] * fn[q + 1] + fn[o + 2] * fn[q + 2]) / fl[f] / fl[g] >= creased) { x += fn[q]; y += fn[q + 1]; z += fn[q + 2]; } }
        var ln = Math.hypot(x, y, z) || 1;
        pos[i * 3] = w[v * 3]; pos[i * 3 + 1] = w[v * 3 + 1]; pos[i * 3 + 2] = w[v * 3 + 2]; nor[i * 3] = x / ln; nor[i * 3 + 1] = y / ln; nor[i * 3 + 2] = z / ln;
      }
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.userData.topo = { p: w, ix: ix };
      return geo;
    }
    function modelMat(b) {
      var k = [b.c, b.m, b.r, b.o].join('|');
      if (!modelMats[k]) { modelMats[k] = look.adopt(new THREE.MeshStandardMaterial({ color: new THREE.Color(b.c), metalness: b.m, roughness: b.r, side: THREE.DoubleSide })); if (THREE.sRGBEncoding) modelMats[k].color.convertSRGBToLinear(); if (b.o) { modelMats[k].transparent = true; modelMats[k].opacity = b.o; } }
      return modelMats[k];
    }
    function model(id) {
      var src = P.robotMeshes && P.robotMeshes[id];
      if (!src) return null;
      return models[id] || (models[id] = src.map(function (b) { return { geo: unpack(b), mat: modelMat(b), print: b.f }; }));
    }
    /* the lines of a whole detailed model in one piece. Print on a label gets none */
    var inks = {};
    function ink(id, from, to) {
      var key = id + '|' + (from || 0) + '|' + (to || '');
      return inks[key] || (inks[key] = look.lines(model(id).slice(from || 0, to).filter(function (b) { return !b.print; }).map(function (b) { return b.geo; })));
    }
    /* the pieces of a detailed model that move, and the lines of the pieces in `list` alone (js/robot-move.js) */
    var MOVES = { breaker: { lever: [1] }, estop: { cap: [7, 8] }, xt90: { a: [0, 2] } };
    function inkOnly(id, list) { var key = id + '#' + list.join(); return inks[key] || (inks[key] = look.lines(model(id).filter(function (b, i) { return !b.print && list.indexOf(i) >= 0; }).map(function (b) { return b.geo; }))); }
    function inkOf(geo, hardOnly) { return geo.userData.ink || (geo.userData.ink = look.lines([geo], false, hardOnly)); }
    /* the section of an aluminium profile, 1 cm long: a T slot in every 4 cm (or 2 cm) of a side, a hole through the middle, and one in every corner of the 40 series */
    var bars = {};
    function bar(hy, hz, pitch) {
      var key = [hy, hz, pitch].join('|');
      if (bars[key]) return bars[key];
      var big = pitch > 3, k = pitch / 2, lip = big ? [[0, 0.41], [0.45, 0.41], [0.45, 1], [0.7, 1], [1.2, 0.5]] : [[0, 0.31], [0.2, 0.31], [0.2, 0.55], [0.36, 0.55], [0.62, 0.29]], r = big ? 0.15 : 0.1, out = [];
      [[1, 0, hy, hz], [0, 1, hz, hy], [-1, 0, hy, hz], [0, -1, hz, hy]].forEach(function (q) {      // the four sides, each from its first corner to the next one
        var nx = q[0], ny = q[1], tx = -ny, ty = nx, n = Math.round(2 * q[3] / pitch);
        function pt(dep, t) { out.push([nx * (q[2] - dep) + tx * t, ny * (q[2] - dep) + ty * t]); }
        for (var c = 0; c < n; c++) { var m = (c - (n - 1) / 2) * pitch; lip.forEach(function (l) { pt(l[0], m - l[1]); }); lip.slice().reverse().forEach(function (l) { pt(l[0], m + l[1]); }); }
        for (var a = 0; a <= 3; a++) { var w = a * Math.PI / 6; pt(r - r * Math.cos(w), q[3] - r + r * Math.sin(w)); }
      });
      var sh = new THREE.Shape(out.map(function (q) { return new THREE.Vector2(q[0], q[1]); })), ny0 = Math.round(2 * hy / pitch), nz0 = Math.round(2 * hz / pitch);
      function hole(x, y, d) { var h = new THREE.Path(); for (var i = 0; i < 12; i++) { var w = -i * Math.PI / 6; h[i ? 'lineTo' : 'moveTo'](x + d * Math.cos(w), y + d * Math.sin(w)); } h.closePath(); sh.holes.push(h); }
      for (var i = 0; i < ny0; i++) for (var j = 0; j < nz0; j++) hole((i - (ny0 - 1) / 2) * pitch, (j - (nz0 - 1) / 2) * pitch, big ? 0.34 : 0.21);
      if (big) [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (q) { hole(q[0] * (hy - k + 1.56), q[1] * (hz - k + 1.56), 0.25); });
      var g = new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false, steps: 1 }); g.translate(0, 0, -0.5);
      g.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)));      // the section lies in y and z, and the profile runs along x
      inkOf(g).userData.crowd = big ? 0.9 : 1.8;
      return (bars[key] = g);
    }

    var unitBox = new THREE.BoxGeometry(1, 1, 1), unitCyl = new THREE.CylinderGeometry(1, 1, 1, 24), hex = new THREE.CylinderGeometry(1, 1, 1, 6);
    var tri = new THREE.Shape(); tri.moveTo(0, 0); tri.lineTo(3.6, 0); tri.lineTo(0, 3.6); tri.lineTo(0, 0);
    var triGeo = new THREE.ExtrudeGeometry(tri, { depth: 3.4, bevelEnabled: false }); triGeo.translate(0, 0, -1.7);
    var tirePts = [[8.6, -6.2], [10.5, -6.9], [R - 2.2, -7.25], [R - 0.5, -6], [R, -3.5], [R, 3.5], [R - 0.5, 6], [R - 2.2, 7.25], [10.5, 6.9], [8.6, 6.2]].map(function (p) { return new THREE.Vector2(p[0], p[1]); });
    var tireGeo = new THREE.LatheGeometry(tirePts, 40); tireGeo.rotateX(Math.PI / 2);
    var knobGeo = new THREE.BoxGeometry(2.4, 1.3, 3.4), linkGeo = new THREE.BoxGeometry(1.05, 0.5, 0.9), toothGeo = new THREE.BoxGeometry(0.52, 0.22, 1.5), padGeo = new THREE.BoxGeometry(2.9, 0.8, 1), sprGeo = {};
    function sprocketGeo(n) {
      if (sprGeo[n]) return sprGeo[n];
      var rp = pd(n) / 2, tip = rp + 0.32, root = rp - 0.42, s = new THREE.Shape(), step = 2 * Math.PI / n;
      for (var i = 0; i < n; i++) {
        var a = i * step, pts = [[root, a - step * 0.30], [tip, a - step * 0.12], [tip, a + step * 0.12], [root, a + step * 0.30]];
        for (var k = 0; k < 4; k++) { var X = pts[k][0] * Math.cos(pts[k][1]), Y = pts[k][0] * Math.sin(pts[k][1]); if (i === 0 && k === 0) s.moveTo(X, Y); else s.lineTo(X, Y); }
      }
      s.closePath();
      var hole = new THREE.Path(); hole.absarc(0, 0, 1.0, 0, Math.PI * 2, true); s.holes.push(hole);
      if (n >= 20) for (var q = 0; q < 5; q++) { var lh = new THREE.Path(); lh.absarc((rp * 0.58) * Math.cos(q * 1.2566), (rp * 0.58) * Math.sin(q * 1.2566), rp * 0.17, 0, Math.PI * 2, true); s.holes.push(lh); }
      var g = new THREE.ExtrudeGeometry(s, { depth: 0.72, bevelEnabled: false, curveSegments: 12 }); g.translate(0, 0, -0.36);
      return (sprGeo[n] = g);
    }

    /* one material per colour the students choose, made the first time it is asked for */
    var tints = {};
    function tint(color) {
      var key = /^#[0-9a-f]{6}$/i.test(color || '') ? color.toLowerCase() : '#8a9aa6';
      return tints[key] || (tints[key] = M(parseInt(key.slice(1), 16), 0.1, 0.7));
    }
    /* a line of text that always faces the camera: a label, or the name of a part */
    function textSprite(text, opacity, back) {
      var cv = document.createElement('canvas'), cx = cv.getContext('2d'), font = '700 44px system-ui, sans-serif';
      cx.font = font;
      var w = Math.min(1024, Math.ceil(cx.measureText(text).width) + 44);
      cv.width = w; cv.height = 76;
      if (/[\u0590-\u05ff]/.test(text)) cx.direction = 'rtl';        // so that a number or a Latin letter inside a Hebrew name stays in its place
      cx.fillStyle = back || 'rgba(20,24,27,.88)'; cx.beginPath();
      if (cx.roundRect) cx.roundRect(2, 4, w - 4, 68, 16); else cx.rect(2, 4, w - 4, 68);
      cx.fill();
      cx.fillStyle = '#fff'; cx.font = font; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(text, w / 2, 40, w - 24);
      var tx = new THREE.CanvasTexture(cv); if (THREE.sRGBEncoding) tx.encoding = THREE.sRGBEncoding;
      var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: false, transparent: true, opacity: opacity || 1 }));
      sp.scale.set(w / 76 * 6.5, 6.5, 1); sp.renderOrder = 12;
      return sp;
    }

    function mesh(g, opts) {
      opts = opts || {};
      var grp = new THREE.Group(), p = g.part, spins = [];
      var over = opts.mat || (p && p.color && g.type !== 'shape' && g.type !== 'label' ? tint(p.color) : null);      // a part the student painted is drawn in one colour
      grp.userData.id = g.id; grp.userData.spins = spins;
      function m(name) { return over || mat[name]; }
      function put(geo, name, x, y, z, parent) { var me = new THREE.Mesh(geo, m(name)); me.position.set(x || 0, y || 0, z || 0); if (!opts.mat && name !== 'clear' && geo.type !== 'SphereGeometry') me.add(look.drawn(inkOf(geo), geo === unitBox || geo === unitCyl || geo === hex)); (parent || grp).add(me); return me; }
      function box(w, h, dp, name, x, y, z, parent) { var me = put(unitBox, name, x, y, z, parent); me.scale.set(w, h, dp); return me; }
      function cylY(r, len, name, x, y, z, parent, geo) { var me = put(geo || unitCyl, name, x, y, z, parent); me.scale.set(r, len, r); return me; }
      function cylZ(r, len, name, x, y, z, parent, geo) { var me = cylY(r, len, name, x, y, z, parent, geo); me.rotation.x = Math.PI / 2; return me; }
      function vec(k, s) { var v = new THREE.Vector3(); v.setComponent(k, s); return v; }
      /* stand the group at `o`, with its local y and z along the given world axes */
      function place(o, yk, ys, zk, zs) {
        var Y = vec(yk, ys), Z = vec(zk, zs), X = new THREE.Vector3().crossVectors(Y, Z);
        grp.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
        grp.position.set(o[0], o[1], o[2]);
        return zs;
      }
      function piece(n, to) { var q = new THREE.Group(); if (n === 'lit') q.visible = false; (grp.userData.move = grp.userData.move || {})[n] = q; (to || grp).add(q); return q; }
      /* put a detailed model into `parent`; false when there is none, and the simple shape is drawn instead */
      function detail(id, parent) {
        var md = model(id);
        if (!md) return false;
        var to = parent || grp, mv = MOVES[id], hang = {}, still = md.map(function (b, i) { return i; });
        if (mv) Object.keys(mv).forEach(function (n) { var q = piece(n, to); mv[n].forEach(function (i) { hang[i] = q; still.splice(still.indexOf(i), 1); }); if (!opts.mat) q.add(look.drawn(inkOnly(id, mv[n]))); });
        md.forEach(function (b, i) { (hang[i] || to).add(new THREE.Mesh(b.geo, over || b.mat)); });
        if (!opts.mat) to.add(look.drawn(mv ? inkOnly(id, still) : ink(id)));
        return true;
      }
      /* stand an electrical part in the frame that robot-design.js worked out for it */
      function stand() {
        var X = new THREE.Vector3().fromArray(g.ex), Y = new THREE.Vector3().fromArray(g.ey), Z = new THREE.Vector3().fromArray(g.ez);
        grp.scale.set(X.length(), Y.length(), Z.length());         // longer or shorter than 1 when the real part was measured and is not the catalogue size
        grp.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X.normalize(), Y.normalize(), Z.normalize()));
        grp.position.fromArray(g.base);
      }
      function spinner(sgn, body, ratio) { var s = new THREE.Group(); grp.add(s); spins.push({ obj: s, sgn: sgn, body: body, chain: ratio }); return s; }
      function sprocket(n, parent) {
        if (detail('sprocket' + n, parent)) return; put(sprocketGeo(n), 'dark', 0, 0, 0, parent); cylZ(1.9, 2.0, 'dark', 0, 0, 0, parent); }

      var t = g.type, c = g.c, s, i;
      if (t === 'profile') {
        place(c, (g.ax + 1) % 3, 1, (g.ax + 2) % 3, 1);
        var hy = g.h ? g.h[(g.ax + 1) % 3] : 2, hz = g.h ? g.h[(g.ax + 2) % 3] : 2, pitch = 2 * Math.min(hy, hz);
        if (g.cube) {                                // a corner cube: a solid block with a round hole on each face
          box(2 * hy, 2 * hy, 2 * hy, 'cast');
          [[0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0]].forEach(function (v) {
            var hl = cylY(hy * 0.35, 0.06, 'dark', v[0] * (hy + 0.01), v[1] * (hy + 0.01), v[2] * (hy + 0.01));
            if (v[0]) hl.rotation.z = Math.PI / 2; else if (v[2]) hl.rotation.x = Math.PI / 2;
          });
        } else {
          put(bar(hy, hz, pitch), 'alu').scale.x = g.len;
        }
      } else if (t === 'plate') {
        place(c, g.k, g.sg, g.t, 1);                 // local y away from the face, local z across, local x along
        box(g.h[g.a] * 2, 0.6, g.h[g.t] * 2, 'alu');
        [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (q2) { cylY(0.45, 0.2, 'steel', q2[0] * (g.h[g.a] - 1.2), 0.35, q2[1] * (g.h[g.t] - 1.2), null, hex); });
      } else if (t === 'caster' || t === 'steer') {
        place(c, 1, -1, g.a, 1);                     // local y points down
        var cr = (g.d || 100) / 20, ch = g.foot - (p.lift || 0);
        if (p.lift > 0) box(8, p.lift, 8, 'alu', 0, p.lift / 2, 0);
        var top = p.lift || 0;
        box(8, 0.4, 8, 'steel', 0, top + 0.2, 0);
        cylY(2.2, 1.2, 'steel', 0, top + 1, 0);
        box(0.4, ch - cr - 1.5, 3.2, 'steel', 0, top + 1.5 + (ch - cr - 1.5) / 2, 1.9); box(0.4, ch - cr - 1.5, 3.2, 'steel', 0, top + 1.5 + (ch - cr - 1.5) / 2, -1.9);
        cylZ(cr, 2.6, 'rubber', 0, top + ch - cr, 0); cylZ(cr * 0.5, 2.8, 'rim', 0, top + ch - cr, 0); cylZ(0.4, 4.2, 'steel', 0, top + ch - cr, 0);
        if (t === 'steer') {                         // a steered wheel: a kingpin, and an arm that a servo or an actuator pushes
          cylY(0.7, 2.4, 'dark', 0, top + 1.6, 0); box(9, 0.8, 1.4, 'red', 4.5, top + 2.2, 0); cylY(0.6, 1.2, 'steel', 9, top + 2.2, 0);
        }
      } else if (t === 'bracket') {
        var d1 = vec(g.d1.k, g.d1.sg), d2 = vec(g.d2.k, g.d2.sg), d3 = new THREE.Vector3().crossVectors(d1, d2);
        grp.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(d1, d2, d3)); grp.position.set(c[0], c[1], c[2]);
        if (g.sz && g.sz !== 1) grp.scale.setScalar(g.sz);
        if (detail('bracket')) return grp;          // its bolts are drawn with all the others (robot-builder.js)
        put(triGeo, 'grey');
        cylY(0.55, 0.5, 'steel', 1.9, 0.25, 0, null, hex);
        var b2 = cylY(0.55, 0.5, 'steel', 0.25, 1.9, 0, null, hex); b2.rotation.z = Math.PI / 2;
      } else if (t === 'bearing') {
        place(c, g.k, g.sg, g.axis, 1);            // local y points away from the profile, so the base is at -y
        if (g.bH && Math.abs(g.bH - BEAR_H) > 0.01) { grp.scale.setScalar(g.bH / BEAR_H); }      // UCP201 or UCP205: the same block, scaled
        if (p.lift > 0) box(12.7, p.lift, 3.8, 'alu', 0, -BEAR_H - p.lift / 2, 0);      // spacer plates
        if (detail('bearing')) return grp;
        box(12.7, 1.4, 3.8, 'cast', 0, -BEAR_H + 0.7, 0);
        box(6.4, BEAR_H, 3.4, 'cast', 0, -BEAR_H / 2, 0);
        cylZ(3.3, 3.2, 'cast'); cylZ(2.0, 3.5, 'steel');
        cylY(0.6, 0.8, 'steel', -4.8, -BEAR_H + 1.7, 0, null, hex); cylY(0.6, 0.8, 'steel', 4.8, -BEAR_H + 1.7, 0, null, hex);
      } else if (t === 'shaft') {
        place(c, (g.axis + 2) % 3, 1, g.axis, 1);
        s = spinner(1, g.id);
        cylZ(g.rad || 1, g.len, 'steel', 0, 0, 0, s);
        box(0.5 * (g.rad || 1), 0.25, g.len - 2, 'dark', 0, 0.95 * (g.rad || 1), 0, s);          // the keyway, so the turning shows
      } else if (t === 'sprocket') {
        place(c, (g.axis + 2) % 3, 1, g.axis, 1);
        if (g.pulley) {                             // a timing belt pulley: a toothed drum between two flanges
          var ps = spinner(1, g.body);
          cylZ(g.rp - 0.06, 2.2, 'alu', 0, 0, 0, ps); cylZ(g.rp + 0.35, 0.18, 'alu', 0, 0, 1.15, ps); cylZ(g.rp + 0.35, 0.18, 'alu', 0, 0, -1.15, ps);
          cylZ(1.6, 2.6, 'steel', 0, 0, 0, ps); box(0.3, g.rp * 1.6, 2.3, 'dark', 0, 0, 0, ps);
        } else sprocket(g.n, spinner(1, g.body));
      } else if (t === 'coupling') {               // a jaw coupling: two hubs and a rubber spider between them
        place(c, (g.axis + 2) % 3, 1, g.axis, g.out);
        s = spinner(1, g.motor);
        cylZ(2.0, 2.2, 'alu', 0, 0, -1.4, s); cylZ(2.0, 2.2, 'alu', 0, 0, 1.4, s);
        cylZ(2.05, 0.6, 'red', 0, 0, 0, s);
        for (i = 0; i < 3; i++) { var jw = box(1.2, 1.0, 1.1, 'alu', 1.4 * Math.cos(i * 2.094), 1.4 * Math.sin(i * 2.094), -0.25, s); jw.rotation.z = i * 2.094; }
        cylY(0.35, 0.8, 'dark', 0, 2.1, -1.6, s); cylY(0.35, 0.8, 'dark', 0, 2.1, 1.6, s);
      } else if (t === 'idler') {
        place(c, (g.axis + 2) % 3, 1, g.axis, 1);
        sprocket(12, spinner(1, null, g.chain));
        var arm = put(unitCyl, 'grey', c[0] + g.nv[0] * 3.2, c[1] + g.nv[1] * 3.2, c[2] + g.nv[2] * 3.2, opts.loose);
        arm.scale.set(0.45, 6.4, 0.45); arm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(g.nv[0], g.nv[1], g.nv[2]));
        if (!opts.loose) { grp.remove(arm); var holder = new THREE.Group(); holder.add(grp); holder.add(arm); holder.userData = grp.userData; return holder; }
      } else if (t === 'wheel') {
        place(c, (g.axis + 2) % 3, 1, g.axis, g.end);
        s = spinner(g.end, g.body);
        if (opts.bare && model('wheel')) { model('wheel').slice(0, 3).forEach(function (b) { s.add(new THREE.Mesh(b.geo, over || b.mat)); }); if (!opts.mat) s.add(look.drawn(ink('wheel', 0, 3))); }      // without its bolts, for a step where they are tightened one by one
        if (s.children.length || detail('wheel', s)) { s.scale.set(g.rad / 18, g.rad / 18, (g.fw || g.f) * RB.TIRE_W / 13.5); return grp; }      // the model is the real 145/70-6 tyre, 360 x 135 mm; other sizes are scaled from it
        if (g.f && g.f !== 1) s.scale.setScalar(g.f);         // 8, 10 or 16 inch: the same wheel, scaled
        put(tireGeo, 'rubber', 0, 0, 0, s);
        cylZ(8.8, 11.5, 'rim', 0, 0, 0, s); cylZ(6.2, 11.9, 'dark', 0, 0, 0, s);
        cylZ(4.6, 1.6, 'steel', 0, 0, 6.4, s); cylZ(2.2, 5, 'steel', 0, 0, -3.6, s);
        for (i = 0; i < 3; i++) cylZ(0.55, 0.8, 'dark', 3.1 * Math.cos(i * 2.094), 3.1 * Math.sin(i * 2.094), 7.3, s, hex);
        var kn = new THREE.InstancedMesh(knobGeo, m('rubber'), 44), dm = new THREE.Object3D();
        for (i = 0; i < 44; i++) {
          var a = i / 22 * Math.PI * 2 + (i >= 22 ? 0.143 : 0);
          dm.position.set((R + 0.35) * Math.cos(a), (R + 0.35) * Math.sin(a), i >= 22 ? 3.1 : -3.1); dm.rotation.set(0, 0, a + Math.PI / 2 + (i >= 22 ? 0.35 : -0.35)); dm.updateMatrix();
          kn.setMatrixAt(i, dm.matrix);
        }
        s.add(kn);
      } else if (t === 'motor') {
        place(c, g.k, g.sg, g.axis, g.out);        // local z is the way the shaft points
        var ms = g.ms || 1, zp = (g.pz - c[g.axis]) * g.out, z0 = Math.min(zp - 2, -7 * ms), z1 = Math.max(zp + 2, -2 * ms);
        if (!g.mounted) box(13 * ms, 0.6, z1 - z0, 'grey', 0, -5.2 * ms, (z0 + z1) / 2);       // a plain plate, until the real bracket is put under it
        if (p.lift > 0) box(11 * ms, p.lift, z1 - z0 - 1, 'alu', 0, -5.5 * ms - p.lift / 2, (z0 + z1) / 2);      // spacer plates under the motor
        var mg = new THREE.Group(); mg.scale.setScalar(ms); grp.add(mg);          // the same motor, larger or smaller
        if (ms === 1 && detail('motor', mg)) return grp;          // its lower lugs stand on the plate
        box(9.5, 9.5, 5, ms < 0.6 ? 'yellow' : 'motor', 0, 0, -4.5, mg);
        cylZ(4.9, 11, ms > 1.1 ? 'red' : 'motor', 0, 0, -12.5, mg); cylZ(5.05, 1.2, 'steel', 0, 0, -18.4, mg);
        cylZ(0.85, 4, 'steel', 0, 0, -0.5, mg);
      } else if (t === 'elec' || ((t === 'battery' || t === 'estop') && p.real)) {      // an electrical part: its model, or a plain box until there is one
        var ek = t === 'elec' ? p.kind : t, es = P.robotElec.KINDS[ek].size;
        stand();
        if (detail(ek)) { /* drawn */ }
        else if (ek === 'duo') {                     // the board, its row of power terminals, the two signal sockets and the cooling plate
          box(es[0], es[1], 0.2, 'green', 0, 0, 0.6);
          box(es[0] * 0.96, es[1] * 0.5, 0.5, 'dark', 0, 0.3, 0.95); for (i = 0; i < 11; i++) box(es[0] * 0.96, 0.14, 1.7, 'dark', 0, 0.3 + (i - 5) * es[1] * 0.048, 2.05);      // the cooling plate and its fins
          for (i = 0; i < 6; i++) { var tx = [-4.1, -2.9, -0.7, 0.7, 2.9, 4.1][i], ty = -es[1] / 2 + 0.7; box(1.1, 1.2, 1.6, 'cast', tx, ty, 1.4); cylZ(0.36, 0.1, 'steel', tx, ty + 0.12, 2.22); box(0.6, 0.09, 0.04, 'dark', tx, ty + 0.12, 2.28); box(0.7, 0.05, 0.75, 'dark', tx, ty - 0.6, 1.2); }
          [-1.9, 1.2].forEach(function (q0) { box(2.4, 0.8, 0.8, 'plastic', q0, 3.6, 1.1); for (i = 0; i < 4; i++) box(0.09, 0.09, 0.5, 'steel', q0 - 0.75 + i * 0.5, 3.6, 1.35); });
          [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (q0) { cylZ(0.28, 0.5, 'brass', q0[0] * (es[0] / 2 - 0.35), q0[1] * (es[1] / 2 - 0.35), 0.25, null, hex); cylZ(0.27, 0.16, 'steel', q0[0] * (es[0] / 2 - 0.35), q0[1] * (es[1] / 2 - 0.35), 0.78); });
        } else if (ek === 'start') {                 // the box of the button, its collar and a green cap
          box(es[0], es[1], 4.2, 'grey', 0, 0, 2.1); cylZ(1.45, 0.5, 'steel', 0, 0, 4.45); cylZ(1.15, 1.5, 'green', 0, 0, 5.15, piece('cap'));
        } else if (ek === 'relay') {                 // the socket, and the clear relay plugged into it
          box(es[0], es[1], 2.6, 'dark', 0, 0, 1.3); box(es[0] * 0.92, 2.9, 3.9, 'plastic', 0, 0, 4.5); box(es[0] * 0.5, 1.6, 0.1, 'yellow', 0, -0.25, 6.46); cylZ(0.17, 0.1, 'dark', 0, 1, 6.47); cylZ(0.19, 0.12, 'lit', 0, 1, 6.48, piece('lit'));      // the light says that the coil has power
          [-1, 1].forEach(function (q0) { for (i = -1; i <= 1; i++) cylZ(0.24, 0.2, 'steel', i * 0.7, q0 * 3.0, 2.65); });
        } else if (ek === 'psu') {                   // an enclosed desktop supply: a black brick with a light
          box(es[0], es[1], es[2], 'black', 0, 0, es[2] / 2); box(5.5, 3.6, 0.05, 'plastic', -2, 0, es[2] + 0.02); cylZ(0.2, 0.1, 'dark', 6.6, 2.3, es[2] + 0.03); cylZ(0.22, 0.12, 'lit', 6.6, 2.3, es[2] + 0.03, piece('lit'));
          box(2.6, 1.7, 0.16, 'dark', 6, 0, es[2] + 0.06); var rk = piece('rock'); rk.position.set(6, 0, es[2] + 0.12); box(2.1, 1.25, 0.5, 'red', 0, 0, 0.08, rk); box(0.09, 0.6, 0.03, 'alu', 0.6, 0, 0.34, rk);
        } else box(es[0], es[1], es[2], ek === 'battery' ? 'black' : 'grey', 0, 0, es[2] / 2);
      } else if (t === 'battery' || t === 'control') {
        place(c, g.k, g.sg, g.t, 1);
        var D = g.dims;
        if (t === 'battery') {
          box(D[0], D[1], D[2], 'black'); box(D[0] + 0.8, D[1] + 0.8, 2.4, 'motor');
          box(3, D[1] + 1.2, D[2] + 1.2, 'grey', -D[0] / 2 + 4, 0, 0); box(3, D[1] + 1.2, D[2] + 1.2, 'grey', D[0] / 2 - 4, 0, 0);
          box(3, 1.2, 2, 'yellow', 0, D[1] / 2 + 0.6, D[2] / 2 - 3);
        } else {
          box(D[0], D[1], D[2], 'grey'); box(D[0] + 0.6, 1, D[2] + 0.6, 'dark', 0, D[1] / 2, 0);
          box(5, 0.4, 3.5, 'black', 4, D[1] / 2 + 0.7, 0); put(new THREE.SphereGeometry(0.6, 10, 8), 'green', -6, D[1] / 2 + 0.6, 2);
          cylY(0.15, 9, 'black', -8, D[1] / 2 + 5, -3);
        }
      } else if (g.mesh) {                          // the motor bracket and the guard over its sprocket: the left one mirrors the right one
        grp.matrixAutoUpdate = true;
        var inn = new THREE.Group(), fx = new THREE.Matrix4().makeBasis(new THREE.Vector3().fromArray(g.ex), new THREE.Vector3().fromArray(g.ey), new THREE.Vector3().fromArray(g.ez)).setPosition(g.base[0], g.base[1], g.base[2]);
        inn.matrixAutoUpdate = false; inn.matrix.copy(fx); grp.add(inn);
        if (!detail(g.mesh, inn)) box(12, 0.6, 16, 'grey', 0, -5.2, -3, inn);
      } else if (g.panels) sheets(g);
      else if (t === 'estop') {
        place(c, g.k, g.sg, g.a, 1);
        cylY(2.4, 1.2, 'yellow', 0, -1.0, 0); cylY(1.9, 1.8, 'red', 0, 0.5, 0); cylY(2.3, 0.5, 'red', 0, 1.35, 0);
      } else if (t === 'deck') {
        grp.position.set(c[0], c[1], c[2]);
        box(p.lx, 0.8, p.lz, 'alu');
        var n = Math.max(0, Math.min(4, p.crates | 0)), cw = Math.min(36, p.lz / Math.max(1, n) - 3), cl = Math.min(46, p.lx - 6);
        for (i = 0; i < n; i++) {
          var cg = new THREE.Group();
          for (var k = 0; k < 3; k++) {
            box(cl, 5.4, 1, 'wood', 0, 3 + k * 6.6, cw / 2, cg); box(cl, 5.4, 1, 'wood', 0, 3 + k * 6.6, -cw / 2, cg);
            box(1, 5.4, cw, 'wood', cl / 2, 3 + k * 6.6, 0, cg); box(1, 5.4, cw, 'wood', -cl / 2, 3 + k * 6.6, 0, cg);
          }
          box(cl, 0.8, cw, 'woodD', 0, 0.4, 0, cg);
          cg.position.set(0, 0.4, (i - (n - 1) / 2) * (cw + 3));
          grp.add(cg);
        }
      } else if (t === 'shape') {                    // the student's own part: a box or a cylinder in the chosen colour
        grp.position.set(c[0], c[1], c[2]);
        var sm = new THREE.Mesh(p.kind === 'cyl' ? unitCyl : unitBox, opts.mat || tint(p.color));
        if (p.kind === 'grip') {                     // a gripper: a palm and two fingers, inside the size the student set
          var gs = p.s, gm = opts.mat || tint(p.color), pal = new THREE.Mesh(unitBox, gm), f1g = new THREE.Mesh(unitBox, gm), f2g = new THREE.Mesh(unitBox, gm);
          pal.scale.set(gs[0], gs[1] * 0.3, gs[2]); pal.position.y = -gs[1] * 0.35;
          f1g.scale.set(gs[0] * 0.18, gs[1] * 0.7, gs[2] * 0.8); f1g.position.set(-gs[0] * 0.41, gs[1] * 0.15, 0);
          f2g.scale.copy(f1g.scale); f2g.position.set(gs[0] * 0.41, gs[1] * 0.15, 0);
          grp.add(pal); grp.add(f1g); grp.add(f2g);
          sm = null;
        } else if (p.kind === 'arm') {               // an arm segment: a bar with a round joint at each end
          var am = opts.mat || tint(p.color), r0 = Math.min(p.s[0], p.s[2]) * 0.62, ab = new THREE.Mesh(unitBox, am);
          ab.scale.set(p.s[0], Math.max(0.2, p.s[1] - 2 * r0), p.s[2]); grp.add(ab);
          [-1, 1].forEach(function (e) { var jc = new THREE.Mesh(unitCyl, opts.mat || mat.dark); jc.scale.set(r0, p.s[2] * 1.15, r0); jc.rotation.x = Math.PI / 2; jc.position.y = e * (p.s[1] / 2 - r0); grp.add(jc); });
          sm = null;
        }
        if (!sm) { /* drawn above */ }
        else if (p.kind === 'cyl') { sm.scale.set(p.d / 2, p.len, p.d / 2); if (g.axis === 0) sm.rotation.z = Math.PI / 2; else if (g.axis === 2) sm.rotation.x = Math.PI / 2; }
        else sm.scale.set(p.s[0], p.s[1], p.s[2]);
        if (sm) grp.add(sm);
        if (sm && !opts.mat) sm.add(look.drawn(inkOf(sm.geometry), true));
        if (p.rot) grp.rotation.set(p.rot[0] * Math.PI / 180, p.rot[1] * Math.PI / 180, p.rot[2] * Math.PI / 180);       // turned at any angle
      } else if (t === 'brace') {                    // a diagonal profile, lying along its own direction, with a pivot joint at each end
        grp.position.set(c[0], c[1], c[2]);
        grp.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(g.dir[0], g.dir[1], g.dir[2]));
        put(bar(g.r, g.r, g.r * 2), 'alu').scale.x = g.len;
        [1, -1].forEach(function (e) {             // at each end, a joint plate on both sides, bolted through, reaching over onto the profile
          [1, -1].forEach(function (sd) { box(g.r * 3.2, g.r * 1.8, 0.3, 'grey', e * (g.len / 2 - g.r * 0.4), 0, sd * (g.r + 0.15)); });
          cylZ(0.4, g.r * 2 + 0.9, 'steel', e * (g.len / 2 - g.r * 1.1), 0, 0, null, hex);
        });
      } else if (t === 'label') {
        grp.position.set(c[0], c[1], c[2]);
        grp.add(textSprite(String(p.text || '').slice(0, 60) || '…', opts.mat ? 0.6 : 1));
      } else if (t === 'chain' || t === 'track') {       // a chain, a timing belt or a rubber track: one small piece per link, tooth or pad, laid along its path
        var fine = t === 'chain' && !g.isBelt && model('chain_inner') && model('chain_outer');
        if (fine) return links(g);
        var lk = t === 'track' ? padGeo : g.isBelt ? toothGeo : linkGeo, im = new THREE.InstancedMesh(lk, m(t === 'chain' && !g.isBelt ? 'chain' : 'rubber'), g.n), wide = t === 'track' ? g.width : 1, dummy = new THREE.Object3D(), mx = new THREE.Matrix4();
        var zv = vec(g.axis, 1), xv = new THREE.Vector3(), yv = new THREE.Vector3();
        var lay = function (off) {
          for (var q = 0; q < g.n; q++) {
            var pt = g.pt(off + q * g.belt.len / g.n);
            xv.set(0, 0, 0); xv.setComponent(g.i, Math.cos(pt.ang)); xv.setComponent(g.j, Math.sin(pt.ang));
            yv.crossVectors(zv, xv);
            dummy.position.set(pt.p[0], pt.p[1], pt.p[2]); dummy.quaternion.setFromRotationMatrix(mx.makeBasis(xv, yv, zv));
            dummy.scale.set(1, 1, t === 'track' ? wide : g.isBelt ? 1 : q % 2 ? 1 : 0.62); dummy.updateMatrix();
            im.setMatrixAt(q, dummy.matrix);
          }
          im.instanceMatrix.needsUpdate = true;
        };
        lay(0);
        grp.add(im);
        grp.userData.chain = { lay: lay, body: g.A.body, rp: g.A.rp };
      }
      return grp;

      /* sheet parts: every panel is its outline pushed out to its thickness, with the holes in it */
      function sheets(g) {
        g.panels.forEach(function (q) {
          if (opts.noStrap && (q.mat === 'strap' || q.mat === 'dark')) return;
          var sh = new THREE.Shape(q.out.map(function (a) { return new THREE.Vector2(a[0], a[1]); }));
          (q.holes || []).forEach(function (h) { var c = new THREE.Path(); if (h.length > 3) { c.moveTo(h[0] - h[2] / 2, h[1] - h[3] / 2); c.lineTo(h[0] + h[2] / 2, h[1] - h[3] / 2); c.lineTo(h[0] + h[2] / 2, h[1] + h[3] / 2); c.lineTo(h[0] - h[2] / 2, h[1] + h[3] / 2); } else c.absarc(h[0], h[1], h[2] / 2, 0, Math.PI * 2, true); sh.holes.push(c); });
          if (q.win) { var w = new THREE.Path(); w.moveTo(q.win[0], q.win[1]); w.lineTo(q.win[2], q.win[1]); w.lineTo(q.win[2], q.win[3]); w.lineTo(q.win[0], q.win[3]); sh.holes.push(w); }
          var ge = new THREE.ExtrudeGeometry(sh, { depth: q.t, bevelEnabled: false, curveSegments: 8 }), me = new THREE.Mesh(ge, m(q.mat));
          me.userData.own = true; me.matrixAutoUpdate = false;
          me.matrix.makeBasis(new THREE.Vector3().fromArray(q.u), new THREE.Vector3().fromArray(q.v), new THREE.Vector3().fromArray(q.n)).setPosition(q.o[0], q.o[1], q.o[2]);
          if (q.mat === 'clear') me.renderOrder = 4;
          if (!opts.mat) { var ln = look.lines([ge], true); ln.userData.crowd = 0.25; me.add(look.drawn(ln)); me.children[0].userData.own = true; }
          grp.add(me);
        });
        if (g.win) { var F = g.F, f = new THREE.Group(), wx = (g.win[0] + g.win[2]) / 2, wy = (g.win[1] + g.win[3]) / 2, ww = g.win[2] - g.win[0], wh = g.win[3] - g.win[1];      // the window over the breaker: a frame and a small clear door
          f.matrixAutoUpdate = false; f.matrix.makeBasis(new THREE.Vector3().fromArray(F.x), new THREE.Vector3().fromArray(F.y), new THREE.Vector3().fromArray(F.z)).setPosition(F.o[0], F.o[1], F.o[2]); grp.add(f);
          var zf = g.S.dep + 0.45; [[0, 1], [0, -1]].forEach(function (q) { box(ww + 1.6, 0.8, 0.6, 'grey', wx, wy + q[1] * (wh / 2 + 0.4), zf, f); }); [1, -1].forEach(function (q) { box(0.8, wh, 0.6, 'grey', wx + q * (ww / 2 + 0.4), wy, zf, f); }); }
        (g.glands || []).forEach(function (q) {     // a cable gland: a nut inside, and a round cap outside
          var gg = new THREE.Group(), y = new THREE.Vector3().fromArray(q.n); gg.position.fromArray(q.p); gg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), y); grp.add(gg);
          cylY(q.d * 0.72, 0.4, 'dark', 0, -0.2, 0, gg, hex); cylY(q.d * 0.72, 0.5, 'dark', 0, 0.55, 0, gg, hex); cylY(q.d * 0.6, 1.1, 'dark', 0, 1.2, 0, gg);
        });
      }
      /* a real roller chain: roller links and pin links in turn, one instanced mesh for each kind */
      function links(g) {
        var kinds = [model('chain_inner')[0], model('chain_outer')[0]], half = g.n / 2, ims = kinds.map(function (k) { var q = new THREE.InstancedMesh(k.geo, over || k.mat, Math.ceil(half)); grp.add(q); if (!opts.mat) grp.add(look.instanced(q, inkOf(k.geo, true))); return q; });
        var o = new THREE.Object3D(), mx = new THREE.Matrix4(), zv = vec(g.axis, 1), xv = new THREE.Vector3(), yv = new THREE.Vector3(), step = g.belt.len / g.n;
        function lay(off) {
          for (var q = 0; q < g.n; q++) {          // a link lies between two pins, so it is set from the places of both
            var a = g.pt(off + q * step).p, b = g.pt(off + (q + 1) * step).p;
            xv.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); yv.crossVectors(zv, xv);
            o.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); o.quaternion.setFromRotationMatrix(mx.makeBasis(xv, yv, zv)); o.updateMatrix();
            ims[q % 2].setMatrixAt(q >> 1, o.matrix);
          }
          ims.forEach(function (q) { q.instanceMatrix.needsUpdate = true; });
        }
        lay(0);
        /* show(m): only the first m links, while the chain is being put on */
        grp.userData.chain = { lay: lay, body: g.A.body, rp: g.A.rp, show: function (m) { ims[0].count = Math.ceil(m / 2); ims[1].count = Math.floor(m / 2); } };
        return grp;
      }
    }
    /* one bolt with the place under its head at the origin and its head up. A nut turns with it when it has one */
    var boltGeos = {};
    function boltGeo(mm, l) {
      var k = mm + l;
      if (boltGeos[k]) return boltGeos[k];
      var d = +mm.slice(1) / 10, src = model(l > 20 ? 'bolt25' : 'bolt16'), g;
      if (src && d === 0.8 && (l === 16 || l === 25)) g = src[0].geo;
      else {                                       // the same socket head bolt, in another size
        var pts = [[0, -l / 10], [d * 0.42, -l / 10], [d * 0.5, -l / 10 + d * 0.1], [d * 0.5, 0], [d * 0.75, 0], [d * 0.75, d * 0.9], [d * 0.66, d], [d * 0.43, d], [d * 0.43, d * 0.45], [0, d * 0.45]].map(function (q) { return new THREE.Vector2(Math.max(q[0], 0.0001), q[1]); });
        g = new THREE.LatheGeometry(pts, 14);
      }
      return (boltGeos[k] = g);
    }
    var boltMat = M(0x3b4046, 0.75, 0.35);
    /* many bolts at once: one instanced mesh for each size. `off` lifts them out of their holes (cm) */
    function bolts(list, off) {
      var by = {}, out = new THREE.Group(), o = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0);
      list.forEach(function (b) { var k = b.m + '|' + b.l; (by[k] = by[k] || []).push(b); });
      Object.keys(by).forEach(function (k) {
        var q = k.split('|'), im = new THREE.InstancedMesh(boltGeo(q[0], +q[1]), boltMat, by[k].length);
        by[k].forEach(function (b, i) { var n = new THREE.Vector3().fromArray(b.n); o.position.set(b.p[0] + b.n[0] * (off || 0), b.p[1] + b.n[1] * (off || 0), b.p[2] + b.n[2] * (off || 0)); o.quaternion.setFromUnitVectors(up, n); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
        im.castShadow = true; out.add(im); out.add(look.instanced(im, inkOf(im.geometry, true)));
      });
      return out;
    }
    function dispose() {
      look.dispose(); Object.keys(bars).forEach(function (k) { bars[k].dispose(); });
      Object.keys(boltGeos).forEach(function (k) { boltGeos[k].dispose(); }); boltMat.dispose();
      Object.keys(models).forEach(function (k) { models[k].forEach(function (b) { b.geo.dispose(); }); });
      Object.keys(modelMats).forEach(function (k) { modelMats[k].dispose(); });
      Object.keys(mat).forEach(function (k) { mat[k].dispose(); });
      [unitBox, unitCyl, hex, triGeo, tireGeo, knobGeo, linkGeo, toothGeo, padGeo].forEach(function (g) { g.dispose(); });
      Object.keys(sprGeo).forEach(function (k) { sprGeo[k].dispose(); });
      Object.keys(tints).forEach(function (k) { tints[k].dispose(); });
    }
    return { mesh: mesh, dispose: dispose, mat: mat, textSprite: textSprite, bolts: bolts, boltGeo: boltGeo, boltMat: boltMat, model: model, look: look, inkOf: inkOf };
  };
})(window.PICO);
