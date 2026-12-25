/* The robot workshop: how the parts look. A dark line on every edge and along
   the outline of every round part, as in a CAD drawing, and a soft studio light
   that the metals reflect. The shapes themselves come from robot-kit.js.
   - lines(geos)     one line geometry for a list of shapes, made once
   - drawn(...)      the mesh that draws it; instanced(im) for many copies
   - light(renderer) the studio light; adopt(material) lets a metal reflect it
   - size(h, ratio)  the height of the picture in real pixels, and pixels to a CSS pixel */
(function (P) {
  'use strict';

  P.robotLook = function (THREE) {
    var HARD = Math.cos(38 * Math.PI / 180), SOFT = Math.cos(1.2 * Math.PI / 180), FAINT = Math.cos(5 * Math.PI / 180), made = [], pbr = [], env = null;

    /* ---------- the edges of a shape ---------- */
    /* the corners of a shape, each place once, and the three corners of every face */
    function weld(geo) {
      if (geo.userData.topo) return geo.userData.topo;
      var a = geo.attributes.position, src = geo.index, n = src ? src.count : a.count, at = new Map(), p = [], ix = new Uint32Array(n);
      for (var i = 0; i < n; i++) {
        var q = src ? src.getX(i) : i, x = a.getX(q), y = a.getY(q), z = a.getZ(q), k = Math.round(x * 2000) + ',' + Math.round(y * 2000) + ',' + Math.round(z * 2000), v = at.get(k);
        if (v === undefined) { v = p.length / 3; at.set(k, v); p.push(x, y, z); }
        ix[i] = v;
      }
      return { p: p, ix: ix };
    }
    /* a sharp edge is always drawn. An edge inside a round face is drawn only while it is on the outline: one of its two faces looks at the student and the other one away */
    function lines(geos, once, hardOnly) {
      var S = [], area = 0, len = 0, i, k, total = geos.reduce(function (n, g) { return n + g.attributes.position.count; }, 0), soft = hardOnly ? HARD : total > 40000 ? FAINT : SOFT;      // a very fine shape keeps only the edges that can be seen
      geos.forEach(function (geo) {
        var t = weld(geo), p = t.p, ix = t.ix, nf = ix.length / 3, N = p.length / 3, fn = new Float32Array(nf * 3), seen = new Map();
        for (var f = 0; f < nf; f++) {
          var a = ix[f * 3] * 3, b = ix[f * 3 + 1] * 3, c = ix[f * 3 + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], wx = p[c] - p[a], wy = p[c + 1] - p[a + 1], wz = p[c + 2] - p[a + 2];
          var x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx, l = Math.hypot(x, y, z);
          area += l / 2; if (l < 1e-12) continue;
          fn[f * 3] = x / l; fn[f * 3 + 1] = y / l; fn[f * 3 + 2] = z / l;
          for (k = 0; k < 3; k++) {
            var e0 = ix[f * 3 + k], e1 = ix[f * 3 + (k + 1) % 3]; if (e0 === e1) continue;
            var key = e0 < e1 ? e0 * N + e1 : e1 * N + e0, g = seen.get(key);
            if (g === undefined) { seen.set(key, f); continue; }
            if (g < 0) continue;
            seen.set(key, -1);
            var d = fn[f * 3] * fn[g * 3] + fn[f * 3 + 1] * fn[g * 3 + 1] + fn[f * 3 + 2] * fn[g * 3 + 2];
            if (d > soft) continue;
            var A = e0 * 3, B = e1 * 3, hard = d < HARD;
            if (hard) len += Math.hypot(p[A] - p[B], p[A + 1] - p[B + 1], p[A + 2] - p[B + 2]);
            S.push([p[A], p[A + 1], p[A + 2], p[B], p[B + 1], p[B + 2], hard ? null : [fn[f * 3], fn[f * 3 + 1], fn[f * 3 + 2], fn[g * 3], fn[g * 3 + 1], fn[g * 3 + 2]]]);
          }
        }
      });
      var n = S.length, pa = new Float32Array(n * 12), pb = new Float32Array(n * 12), n1 = new Int8Array(n * 16), n2 = new Int8Array(n * 16), id = n * 4 > 65535 ? new Uint32Array(n * 6) : new Uint16Array(n * 6);
      for (i = 0; i < n; i++) {
        var s = S[i];
        for (k = 0; k < 4; k++) {
          var o = i * 12 + k * 3, r = i * 16 + k * 4;
          pa[o] = s[0]; pa[o + 1] = s[1]; pa[o + 2] = s[2]; pb[o] = s[3]; pb[o + 1] = s[4]; pb[o + 2] = s[5];
          if (s[6]) for (var c1 = 0; c1 < 3; c1++) { n1[r + c1] = Math.round(s[6][c1] * 127); n2[r + c1] = Math.round(s[6][3 + c1] * 127); }
          n1[r + 3] = k & 1 ? 127 : -127; n2[r + 3] = k & 2 ? 127 : -127;
        }
        id.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3], i * 6);
      }
      var out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.BufferAttribute(pa, 3)); out.setAttribute('far', new THREE.BufferAttribute(pb, 3));
      out.setAttribute('n1', new THREE.BufferAttribute(n1, 4, true)); out.setAttribute('n2', new THREE.BufferAttribute(n2, 4, true)); out.setIndex(new THREE.BufferAttribute(id, 1));
      out.userData.crowd = area ? len / area : 0;      // how much line there is on every bit of the surface: a crowded part gets fainter lines from far away
      if (!once) made.push(out);                       // `once`: whoever asked for it throws it away too
      return out;
    }

    /* ---------- drawing them: a thin ribbon that always faces the student ---------- */
    var shared = { h: { value: 800 }, w: { value: 1 }, ink: { value: new THREE.Color(0x0f1316) } };
    var mats = {};
    function mat(crowd) {
      var key = crowd === null ? 'unit' : crowd.toFixed(2);
      if (mats[key]) return mats[key];
      var m = new THREE.ShaderMaterial({
        uniforms: { h: shared.h, w: shared.w, ink: shared.ink, crowd: { value: crowd === null ? -1 : crowd } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
        vertexShader: 'attribute vec3 far; attribute vec4 n1; attribute vec4 n2; uniform float h, w, crowd; varying float vA, vS;\n' +
          'void main() {\n' +
          '  mat4 M = modelMatrix;\n #ifdef USE_INSTANCING\n  M = modelMatrix * instanceMatrix;\n #endif\n' +
          '  mat4 V = viewMatrix * M; vec4 A = V * vec4(position, 1.0), B = V * vec4(far, 1.0); vec3 mid = (A.xyz + B.xyz) * 0.5;\n' +
          '  gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vA = 0.0; vS = 0.0;\n' +
          '  vec3 c0 = V[0].xyz, c1 = V[1].xyz, c2 = V[2].xyz; float s0 = length(c0), s1 = length(c1), s2 = length(c2);\n' +
          '  if (dot(n1.xyz, n1.xyz) > 0.1) {\n' +
          '    vec3 a = c0 / s0 * n1.x / s0 + c1 / s1 * n1.y / s1 + c2 / s2 * n1.z / s2, b = c0 / s0 * n2.x / s0 + c1 / s1 * n2.y / s1 + c2 / s2 * n2.z / s2;\n' +
          '    if (dot(a, mid) * dot(b, mid) > 0.0) return;\n  }\n' +
          '  if (A.z > -2.1 && B.z > -2.1) return;\n' +
          '  if (A.z > -2.1) A = mix(B, A, (B.z + 2.1) / (B.z - A.z)); else if (B.z > -2.1) B = mix(A, B, (A.z + 2.1) / (A.z - B.z));\n' +
          '  float px = projectionMatrix[1][1] * h * 0.5, near = px / max(2.0, -mid.z);\n' +                       // pixels to a centimetre here
          '  float mean = s0 + s1 + s2 - max(s0, max(s1, s2)) - min(s0, min(s1, s2)), full = (crowd < 0.0 ? 3.0 / mean : crowd / s1) * w / near;\n' +
          '  vA = clamp(0.27 / max(full, 0.001), 0.0, 1.0); if (vA < 0.06) { vA = 0.0; return; }\n' +
          '  float pull = 0.02 + 0.7 * w / near; A.xyz *= 1.0 + pull / min(-2.2, A.z); B.xyz *= 1.0 + pull / min(-2.2, B.z);\n' +
          '  vec4 a4 = projectionMatrix * A, b4 = projectionMatrix * B; float asp = projectionMatrix[1][1] / projectionMatrix[0][0];\n' +
          '  vec2 a2 = a4.xy / a4.w * vec2(asp, 1.0), b2 = b4.xy / b4.w * vec2(asp, 1.0), t = b2 - a2; float L = length(t); t = L > 1e-6 ? t / L : vec2(1.0, 0.0);\n' +
          '  float end = n2.w > 0.0 ? 1.0 : -1.0, side = n1.w > 0.0 ? 1.0 : -1.0, half_ = w * 0.5 + 0.5; vec4 q = end > 0.0 ? b4 : a4;\n' +
          '  vec2 off = (vec2(-t.y, t.x) * side * half_ + t * end * w * 0.35) * 2.0 / h; off.x /= asp;\n' +
          '  q.xy += off * q.w; gl_Position = q; vS = side * half_;\n}',
        fragmentShader: 'uniform vec3 ink; uniform float w; varying float vA, vS; void main() { float k = clamp(w * 0.5 + 0.5 - abs(vS), 0.0, 1.0); if (vA * k < 0.02) discard; gl_FragColor = vec4(ink, vA * k * 0.86); }'
      });
      return (mats[key] = m);
    }
    function none() { }
    function dress(me) { me.userData.line = true; me.raycast = none; me.castShadow = me.receiveShadow = false; return me; }
    /* `unit`: a box or a cylinder one centimetre across, stretched to its size by the mesh that it hangs on */
    function drawn(geo, unit) { return dress(new THREE.Mesh(geo, mat(unit ? null : geo.userData.crowd))); }
    /* the lines of many copies follow the same places, and are as many as the copies */
    function instanced(im, geo) {
      var me = dress(new THREE.InstancedMesh(geo, mat(geo.userData.crowd), 1));
      me.instanceMatrix = im.instanceMatrix; me.frustumCulled = im.frustumCulled;
      Object.defineProperty(me, 'count', { get: function () { return im.count; }, set: none });
      return me;
    }

    /* ---------- the studio light ---------- */
    function light(renderer) {
      var room = new THREE.Scene(), box = new THREE.BoxGeometry(1, 1, 1), all = [];
      function wall(k, x, y, z, a, b, c) { var m = new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k * 1.02), side: THREE.DoubleSide }), me = new THREE.Mesh(box, m); all.push(m); me.position.set(x, y, z); me.scale.set(a, b, c); room.add(me); }
      wall(0.62, 0, 0, 0, 40, 24, 40); wall(0.34, 0, -11.5, 0, 39, 0.4, 39);                                                          // the walls, and a darker floor
      wall(1.35, 0, 11.4, 0, 16, 0.4, 16); wall(2.2, 19, 4, 4, 0.4, 11, 13); wall(1.7, -19, 3, -5, 0.4, 9, 15); wall(1.5, 4, 3, 19, 14, 9, 0.4);      // a wide lamp above, and three softer ones around
      wall(0.12, -8, 0, -19, 5, 20, 0.4); wall(0.12, 12, -2, -19, 3, 18, 0.4);                                                         // two dark strips, so that round metal has something to show
      try {
        var gen = new THREE.PMREMGenerator(renderer), rt = gen.fromScene(room, 0.045, 0.1, 100); gen.dispose(); env = rt;
        pbr.forEach(function (m) { m.envMap = rt.texture; m.needsUpdate = true; });
      } catch (e) { /* the parts are drawn without it */ }
      box.dispose(); all.forEach(function (m) { m.dispose(); });
    }
    /* a dull surface gets only a little of it, or its colour would fade */
    function adopt(m) { m.envMapIntensity = m.metalness > 0.3 ? 0.5 : 0.14; if (env) m.envMap = env.texture; pbr.push(m); return m; }

    return {
      lines: lines, drawn: drawn, instanced: instanced, light: light, adopt: adopt,
      size: function (h, ratio) { shared.h.value = h; shared.w.value = Math.max(1.1, 1.2 * ratio); },
      show: function (on) { Object.keys(mats).forEach(function (k) { mats[k].visible = on; }); },
      dispose: function () { made.forEach(function (g) { g.dispose(); }); Object.keys(mats).forEach(function (k) { mats[k].dispose(); }); if (env) env.dispose(); }
    };
  };
})(window.PICO);
