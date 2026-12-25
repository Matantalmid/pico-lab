/* The robot workshop: the multimeter as a real thing, at the side of the screen. A body in a rubber holster, a screen,
   a dial that turns, three sockets, and a red and a black lead that reach the probes on the robot.
   It stands in a small scene of its own, drawn over the robot, where one unit is one pixel: so it stays in its corner while the student looks around.
   P.robotMeter(THREE, o)   o: { kit, store, el, cam, tube... } of robot-builder.js
   - sync(s, tails)  s: what the exercise says (null: no meter now), tails: the ends of the probes that stand on terminals (robot-wire.js)
   - tick(now)       true while something moves, so the picture is drawn again
   - render(r)       after the robot itself was drawn
   The measuring is in robot-volt.js, and what a turn of the dial does is in robot-lab.js (`dial`, `grab`). */
(function (P) {
  'use strict';
  /* the places of the dial, clockwise from the top, in degrees */
  var DIAL = [['off', -100], ['ac', -60], ['volt', -20], ['ohm', 20], ['beep', 60], ['amp', 100]], AT = {}; DIAL.forEach(function (q) { AT[q[0]] = q[1]; });
  /* the model, in cm. The middle of the body is 0,0 and its face is at z = 0 */
  var BW = 8.4, BH = 17, DY = -1.75, DR = 1.7, LR = 2.72, LCDY = 5.15, JY = -6.35, JX = { amp: -2.45, b: 0, r: 2.45 }, REST = { r: -5.15, b: -6.35 }, LEN = 9.6, WIDE = 11.6, UNDER = 2.1;      // UNDER: the room below the body, where the leads turn
  var SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abfgcd', '-': 'g', O: 'abcdef', L: 'fed', E: 'afged', r: 'eg', ' ': '' };

  P.robotMeter = function (THREE, o) {
    var store = o.store, el = o.el, scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(16, 1, 1, 9000), G = new THREE.Group(), own = [], tex = [];
    var on = false, st = null, built = false, W = 0, H = 0, k = 20, kGoal = 20, k0 = 20, at = { x: 0, y: 0 }, big = false, box = null, last = '', prev = 0, moved = true;
    var turn = { a: -20, goal: -20 }, lean = { x: 0, y: 0, gx: 0, gy: 0 }, dial, led, lcd, spot, hit = {}, probes = {}, grab = null, tails = {}, area = null;
    var calm = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    scene.add(G);

    function col(hex) { var c = new THREE.Color(hex); return THREE.sRGBEncoding ? c.convertSRGBToLinear() : c; }
    function mat(hex, rough, metal, x) { var m = o.kit.look.adopt(new THREE.MeshStandardMaterial(Object.assign({ color: col(hex), roughness: rough, metalness: metal || 0 }, x || {}))); own.push(m); return m; }
    function geo(g) { own.push(g); return g; }
    function mesh(g, m, x, y, z, parent) { var me = new THREE.Mesh(g, m); me.position.set(x || 0, y || 0, z || 0); (parent || G).add(me); return me; }
    function canvas(w, h, draw) { var c = document.createElement('canvas'); c.width = w; c.height = h; var t = new THREE.CanvasTexture(c); if (THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; tex.push(t); draw(c.getContext('2d'), w, h); return t; }

    /* ---------- the shapes ---------- */
    /* a rounded plate whose long sides curve in a little, so that it sits in the hand */
    function plate(w, h, r, waist, path) {
      var s = path || new THREE.Shape(), a = w / 2, b = h / 2;
      s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.bezierCurveTo(a - waist, -b * 0.35, a - waist, b * 0.3, a, b - r); s.quadraticCurveTo(a, b, a - r, b);
      s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.bezierCurveTo(-a + waist, b * 0.3, -a + waist, -b * 0.35, -a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b);
      return s;
    }
    function slab(shape, depth, bevel, seg) { return geo(new THREE.ExtrudeGeometry(shape, { depth: depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: seg || 4, curveSegments: 14 })); }
    /* a flat picture on a plate: the corners of the picture are the corners of the w × h around it */
    function print(shape, w, h, texture, z, x, y, extra) {
      var g = geo(new THREE.ShapeGeometry(shape, 14)), p = g.attributes.position, uv = g.attributes.uv, i;
      for (i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
      var m = new THREE.MeshStandardMaterial(Object.assign({ map: texture, roughness: 0.62, metalness: 0 }, extra || {})); own.push(m); return mesh(g, m, x, y, z);
    }
    function lathe(pts, seg) { var g = geo(new THREE.LatheGeometry(pts.map(function (q) { return new THREE.Vector2(q[0], q[1]); }), seg || 40)); return g; }

    /* ---------- what is printed on the face ---------- */
    function face(c, w, h) {
      var u = w / (BW - 1.05), cx = w / 2, cy = h / 2; function X(x) { return cx + x * u; } function Y(y) { return cy - y * u; }
      var g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#343b42'); g.addColorStop(0.5, '#282e34'); g.addColorStop(1, '#1f2429'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      function text(s, x, y, size, color, weight, sp) { c.fillStyle = color; c.font = (weight || 700) + ' ' + size * u + 'px "Segoe UI", Roboto, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; if (c.letterSpacing !== undefined) c.letterSpacing = (sp || 0) * u + 'px'; c.fillText(s, X(x), Y(y)); if (c.letterSpacing !== undefined) c.letterSpacing = '0px'; }
      text('PICO LAB', -1.72, 7.32, 0.5, '#ffffff', 800, 0.06); text('DIGITAL MULTIMETER', 1.55, 7.3, 0.27, '#aab4bd', 600, 0.03);
      /* a ring around the dial, and a tick at every place of it */
      c.lineWidth = 0.05 * u; c.strokeStyle = '#6d7882'; c.beginPath(); c.arc(X(0), Y(DY), (DR + 0.36) * u, (-90 - 112) * Math.PI / 180, (-90 + 112) * Math.PI / 180); c.stroke();
      DIAL.forEach(function (q) {
        var a = q[1] * Math.PI / 180, s = Math.sin(a), n = Math.cos(a), x = s * LR, y = DY + n * LR, ink = { off: '#ffffff', ac: '#ff8d7d', volt: '#ffd23e', ohm: '#8ce0a0', beep: '#8ce0a0', amp: '#ff8d7d' }[q[0]];
        c.strokeStyle = ink; c.lineWidth = 0.1 * u; c.beginPath(); c.moveTo(X(s * (DR + 0.14)), Y(DY + n * (DR + 0.14))); c.lineTo(X(s * (DR + 0.42)), Y(DY + n * (DR + 0.42))); c.stroke();
        if (q[0] === 'off') text('OFF', x - 0.08, y, 0.5, ink, 800);
        else if (q[0] === 'ohm') text('Ω', x, y + 0.02, 0.72, ink, 800);
        else if (q[0] === 'beep') wave(c, X(x - 0.28), Y(y), 0.36 * u, ink);
        else { text(q[0] === 'amp' ? 'A' : 'V', x - 0.24, y, 0.66, ink, 800); if (q[0] === 'ac') sine(c, X(x + 0.3), Y(y), 0.26 * u, ink); else bars(c, X(x + 0.3), Y(y), 0.27 * u, ink); }
      });
      /* the sockets */
      text('10A', JX.amp, JY + 1.12, 0.42, '#ff8d7d', 800); text('COM', JX.b, JY + 1.12, 0.42, '#ffffff', 800); text('V Ω', JX.r - 0.22, JY + 1.12, 0.42, '#ffd23e', 800); wave(c, X(JX.r + 0.5), Y(JY + 1.12), 0.2 * u, '#ffd23e');
      text('600V CAT III', JX.amp + 0.05, JY - 1.02, 0.23, '#9aa5ae', 600, 0.02);
      c.strokeStyle = '#ffd23e'; c.lineWidth = 0.05 * u; c.lineJoin = 'round'; c.beginPath(); c.moveTo(X(-1.23), Y(JY + 0.52)); c.lineTo(X(-0.95), Y(JY + 0.02)); c.lineTo(X(-1.51), Y(JY + 0.02)); c.closePath(); c.stroke(); text('!', -1.23, JY + 0.2, 0.34, '#ffd23e', 800);
    }
    function wave(c, x, y, r, ink) { c.fillStyle = c.strokeStyle = ink; c.beginPath(); c.arc(x, y, r * 0.2, 0, 7); c.fill(); c.lineWidth = r * 0.24; c.lineCap = 'round'; [0.62, 1.12, 1.62].forEach(function (q) { c.beginPath(); c.arc(x, y, r * q, -0.72, 0.72); c.stroke(); }); c.lineCap = 'butt'; }
    function sine(c, x, y, r, ink) { c.strokeStyle = ink; c.lineWidth = r * 0.34; c.lineCap = 'round'; c.beginPath(); for (var i = 0; i <= 20; i++) c[i ? 'lineTo' : 'moveTo'](x - r + i / 10 * r, y - Math.sin(i / 20 * 6.283) * r * 0.55); c.stroke(); c.lineCap = 'butt'; }
    function bars(c, x, y, r, ink) { c.fillStyle = ink; c.fillRect(x - r, y - r * 0.5, r * 2, r * 0.32); [0, 1, 2].forEach(function (i) { c.fillRect(x - r + i * r * 0.76, y + r * 0.24, r * 0.48, r * 0.32); }); }

    /* ---------- the screen ---------- */
    function screen(c, w, h, s) {
      var off = !s || s.mode === 'off', g = c.createLinearGradient(0, 0, w, h), ink = '#141b10';
      if (off) { g.addColorStop(0, '#97a18f'); g.addColorStop(1, '#828c7b'); } else if (s.err) { g.addColorStop(0, '#f6c3ae'); g.addColorStop(1, '#e7977d'); } else { g.addColorStop(0, '#d9e6cb'); g.addColorStop(1, '#bccdb0'); }
      c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = g; c.fillRect(0, 0, w, h); if (off) return;
      function t(txt, x, y, size, al) { c.fillStyle = ink; c.font = '700 ' + size + 'px "Segoe UI", Roboto, Arial, sans-serif'; c.textAlign = al || 'left'; c.textBaseline = 'alphabetic'; c.fillText(txt, x, y); }
      t('AUTO', 26, 46, 30); if (s.mode === 'beep') wave(c, 150, 35, 17, ink);
      c.strokeStyle = ink; c.lineWidth = 4; c.strokeRect(w - 78, 22, 44, 23); c.fillStyle = ink; c.fillRect(w - 34, 28, 6, 11); c.fillRect(w - 73, 27, 24, 13);
      /* four figures and a point, leaning a little. The parts that are not lit can still be seen, as on a real screen */
      var x0 = 88, y0 = 74, cw = 96, dw = 70, dh = 134, th = 17, chars = [], dot = -1, txt = String(s.txt);
      txt.split('').forEach(function (q) { if (q === '.') dot = chars.length - 1; else chars.push(q); }); var minus = chars[0] === '-'; if (minus) { chars.shift(); dot--; }
      while (chars.length < 4) { chars.unshift(' '); dot = dot < 0 ? dot : dot + 1; } if (/[OEr]/.test(txt)) chars = (' ' + chars.join('').trim() + '   ').slice(0, 4).split('');
      function bar(x1, y1, x2, y2, lit) { var a = Math.atan2(y2 - y1, x2 - x1), l = Math.hypot(x2 - x1, y2 - y1) - 5, q = th / 2; c.save(); c.translate((x1 + x2) / 2, (y1 + y2) / 2); c.rotate(a); c.fillStyle = lit ? ink : 'rgba(20,27,16,.05)'; c.beginPath(); c.moveTo(-l / 2, 0); c.lineTo(-l / 2 + q, -q); c.lineTo(l / 2 - q, -q); c.lineTo(l / 2, 0); c.lineTo(l / 2 - q, q); c.lineTo(-l / 2 + q, q); c.closePath(); c.fill(); c.restore(); }
      c.setTransform(1, 0, -0.09, 1, 18, 0);
      bar(x0 - 58, y0 + dh / 2, x0 - 22, y0 + dh / 2, minus);
      chars.forEach(function (q, i) {
        var x = x0 + i * cw, m = y0 + dh / 2, e = x + dw, b = y0 + dh, lit = SEG[q] || ''; function L(n) { return lit.indexOf(n) >= 0; }
        bar(x, y0, e, y0, L('a')); bar(e, y0, e, m, L('b')); bar(e, m, e, b, L('c')); bar(x, b, e, b, L('d')); bar(x, m, x, b, L('e')); bar(x, y0, x, m, L('f')); bar(x, m, e, m, L('g'));
        if (i < 3) { c.fillStyle = i === dot ? ink : 'rgba(20,27,16,.05)'; c.fillRect(e + 7, b - 8, 16, 16); }
      });
      c.setTransform(1, 0, 0, 1, 0, 0);
      if (s.unit) t(s.unit, w - 26, y0 + dh + 8, s.unit.length > 1 ? 54 : 66, 'right');
      if (/^(volt|ac|amp)$/.test(s.mode)) t(s.mode === 'ac' ? 'AC' : 'DC', w - 26, y0 + 40, 34, 'right');
      /* the small scale along the bottom: how much of 40 V */
      var v = s.mode === 'volt' && !s.err ? Math.min(1, Math.abs(s.v || 0) / 40) : 0; for (var i = 0; i <= 40; i++) { c.fillStyle = v > 0 && i / 40 <= v ? ink : 'rgba(20,27,16,.16)'; c.fillRect(30 + i * 11.6, h - (i % 10 ? 32 : 40), 6, i % 10 ? 16 : 24); }
    }

    /* ---------- the parts ---------- */
    function build() {
      built = true;
      scene.add(new THREE.HemisphereLight(0xffffff, 0x767c84, 0.62)); var sun = new THREE.DirectionalLight(0xffffff, 0.95), rim = new THREE.DirectionalLight(0xdfeaff, 0.4); sun.position.set(-5, 8, 11); rim.position.set(9, -1, 3); scene.add(sun); scene.add(rim);
      var rubber = mat('#f0641e', 0.72), dark = mat('#20252a', 0.6), black = mat('#121416', 0.55), grey = mat('#59626b', 0.75), steel = mat('#c9d0d6', 0.28, 0.85), red = mat('#d3202a', 0.5), ink = mat('#1b1e21', 0.5), white = mat('#ffffff', 0.5);
      /* the holster: a frame around the body, with a lip in front, and ribs for the fingers */
      var ring = plate(BW, BH, 1.35, 0.3); ring.holes.push(plate(BW - 1.1, BH - 1.1, 0.95, 0.3, new THREE.Path())); mesh(slab(ring, 2.9, 0.26, 5), rubber, 0, 0, -3.0);
      mesh(slab(plate(BW - 0.4, BH - 0.4, 1.2, 0.3), 0.5, 0.2), rubber, 0, 0, -3.35); mesh(slab(plate(BW - 1.0, BH - 1.0, 0.98, 0.3), 2.5, 0.1, 2), dark, 0, 0, -2.62);
      var rib = slab(plate(0.3, 0.3, 0.12, 0), 2.0, 0.06, 2); [-1, 1].forEach(function (s) { for (var i = 0; i < 6; i++) mesh(rib, rubber, s * (BW / 2 - 0.24), 2.1 - i * 0.62, -2.6); });
      [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(function (q) { var b = mesh(slab(plate(1.5, 1.5, 0.6, 0), 2.7, 0.2, 3), rubber, q[0] * (BW / 2 - 0.68), q[1] * (BH / 2 - 0.68), -2.88); b.scale.z = 0.98; });
      print(plate(BW - 1.2, BH - 1.2, 0.9, 0.3), BW - 1.05, BH - 1.05, canvas(736, Math.round(736 * (BH - 1.05) / (BW - 1.05)), face), 0.015, 0, 0);
      /* the screen, sunk a little into a shiny black frame */
      mesh(slab(plate(6.5, 3.55, 0.45, 0), 0.16, 0.08, 3), mat('#0c0e10', 0.22, 0.1), 0, LCDY, 0.0);
      lcd = canvas(560, 260, function () { }); var lm = new THREE.MeshBasicMaterial({ map: lcd }); own.push(lm); var lp = mesh(geo(new THREE.PlaneGeometry(5.75, 2.67)), lm, 0, LCDY, 0.262); lcd.me = lp;
      var glass = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.1, depthWrite: false }); own.push(glass); o.kit.look.adopt(glass); glass.envMapIntensity = 1.4; mesh(geo(new THREE.PlaneGeometry(6.1, 3.1)), glass, 0, LCDY, 0.29);
      var shine = canvas(256, 128, function (c, w, h) { var g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, 'rgba(255,255,255,.34)'); g.addColorStop(0.36, 'rgba(255,255,255,.1)'); g.addColorStop(0.365, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
      var sm = new THREE.MeshBasicMaterial({ map: shine, transparent: true, depthWrite: false }); own.push(sm); mesh(geo(new THREE.PlaneGeometry(6.1, 3.1)), sm, 0, LCDY, 0.3);
      /* three rubber keys, and the small light of the beep */
      ['HOLD', 'RANGE', 'LIGHT'].forEach(function (n, i) {
        var x = -2.2 + i * 1.75; mesh(slab(plate(1.42, 0.62, 0.3, 0), 0.2, 0.09, 3), grey, x, 2.72, 0.0);
        var t = canvas(192, 84, function (c, w, h) { c.fillStyle = '#ffffff'; c.font = '700 40px "Segoe UI", Roboto, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(n, w / 2, h / 2 + 2); }), m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }); own.push(m); mesh(geo(new THREE.PlaneGeometry(1.42, 0.62)), m, x, 2.72, 0.3);
      });
      led = new THREE.MeshStandardMaterial({ color: col('#25402c'), emissive: col('#2dff63'), emissiveIntensity: 0, roughness: 0.25 }); own.push(led); mesh(geo(new THREE.SphereGeometry(0.17, 18, 12)), led, 2.85, 2.72, 0.06);
      /* the dial: a disc with a grooved rim, and a bar to hold it by. The white line shows where it stands */
      dial = new THREE.Group(); dial.position.set(0, DY, 0.02); G.add(dial);
      var disc = lathe([[0, 0.62], [DR - 0.42, 0.62], [DR - 0.2, 0.54], [DR - 0.1, 0.36], [DR, 0.1], [DR, 0]], 56); disc.rotateX(Math.PI / 2); mesh(disc, black, 0, 0, 0, dial);
      var notch = geo(new THREE.CylinderGeometry(0.075, 0.095, 0.4, 8)); notch.rotateX(Math.PI / 2); for (var i = 0; i < 36; i++) { var a = i / 36 * 6.2832; mesh(notch, black, Math.cos(a) * (DR - 0.05), Math.sin(a) * (DR - 0.05), 0.2, dial); }
      mesh(slab(plate(1.0, 3.05, 0.42, 0.16), 0.5, 0.17, 4), grey, 0, 0, 0.62, dial); mesh(slab(plate(0.2, 1.25, 0.09, 0), 0.03, 0.01, 1), white, 0, 0.76, 1.29, dial);
      var tip = new THREE.Shape(); tip.moveTo(-0.22, DR - 0.36); tip.lineTo(0.22, DR - 0.36); tip.lineTo(0, DR - 0.04); mesh(slab(tip, 0.05, 0.01, 1), white, 0, 0, 0.42, dial);
      var sp = new THREE.MeshBasicMaterial({ color: col('#ffffff') }); own.push(sp); spot = mesh(geo(new THREE.RingGeometry(0.62, 0.7, 40)), sp, 0, 0, 0.03);
      /* the sockets, and the two plugs that sit in them */
      [['amp', red], ['b', black], ['r', red]].forEach(function (q) { var x = JX[q[0]], r = geo(new THREE.TorusGeometry(0.56, 0.12, 10, 32)); mesh(r, q[1], x, JY, 0.06); var h = geo(new THREE.CircleGeometry(0.5, 28)); mesh(h, mat('#050607', 0.9), x, JY, 0.03); if (q[0] === 'amp') { var p = geo(new THREE.TorusGeometry(0.2, 0.05, 8, 20)); mesh(p, steel, x, JY, 0.05); } });
      [['r', red], ['b', ink]].forEach(function (q) {
        var x = JX[q[0]], a = geo(new THREE.CylinderGeometry(0.5, 0.47, 1.15, 24)); a.rotateX(Math.PI / 2); mesh(a, q[1], x, JY, 0.62); mesh(geo(new THREE.SphereGeometry(0.5, 24, 16)), q[1], x, JY, 1.18);
        mesh(lathe([[0, 0], [0.24, 0], [0.27, 0.9], [0.43, 1.5], [0.48, 2.3], [0.48, 2.6], [0, 2.6]], 24), q[1], x, JY - 2.6, 1.1); for (var i = 0; i < 4; i++) { var t = geo(new THREE.TorusGeometry(0.27 + i * 0.012, 0.055, 6, 20)); t.rotateX(Math.PI / 2); mesh(t, q[1], x, JY - 2.45 + i * 0.24, 1.1); }
        /* a probe: from its tail at 0 to its tip at LEN */
        var pr = new THREE.Group(); scene.add(pr); mesh(lathe([[0, 0], [0.22, 0], [0.25, 0.9], [0.4, 1.3], [0.45, 2.6], [0.4, 5.2], [0.44, 6.7], [0.66, 6.9], [0.66, 7.15], [0.34, 7.3], [0.24, 7.9], [0, 7.9]], 26), q[1], 0, 0, 0, pr); mesh(lathe([[0, LEN], [0.03, LEN - 0.02], [0.1, LEN - 0.4], [0.1, 7.8], [0, 7.8]], 14), steel, 0, 0, 0, pr);
        for (i = 0; i < 5; i++) { t = geo(new THREE.TorusGeometry(0.425, 0.045, 6, 24)); t.rotateX(Math.PI / 2); mesh(t, q[1], 0, 5.3 + i * 0.26, 0, pr); }
        var hb = mesh(geo(new THREE.BoxGeometry(1.5, LEN + 0.8, 1.2)), new THREE.MeshBasicMaterial({ visible: false }), 0, LEN / 2, 0, pr); hb.userData.hit = q[0]; hit[q[0]] = hb;
        probes[q[0]] = { me: pr, lead: lead(mat(q[0] === 'r' ? '#d3202a' : '#22262a', 0.55)), key: null, t: 1, from: null, cur: null, F: new THREE.Vector3(), M: new THREE.Vector3(), E: new THREE.Vector3() };
      });
      /* where a finger or the mouse can hold it */
      var none = new THREE.MeshBasicMaterial({ visible: false }); own.push(none); hit.body = mesh(geo(new THREE.BoxGeometry(BW, BH, 3.4)), none, 0, 0, -1.6); hit.body.userData.hit = 'body'; hit.dial = mesh(geo(new THREE.CircleGeometry(LR + 0.62, 32)), none, 0, DY, 1.35); hit.dial.userData.hit = 'dial';
      /* a soft shadow on whatever is behind */
      var sh = canvas(128, 192, function (c, w, h) { c.save(); c.scale(1, h / w); var g = c.createRadialGradient(w / 2, w / 2, w * 0.2, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(0.55, 'rgba(0,0,0,.3)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); c.restore(); }), shm = new THREE.MeshBasicMaterial({ map: sh, transparent: true, depthWrite: false }); own.push(shm); mesh(geo(new THREE.PlaneGeometry(BW * 1.72, BH * 1.36)), shm, 0.5, -0.8, -4).renderOrder = -5;
      fuse(G); fuse(dial); fuse(probes.r.me); fuse(probes.b.me);
    }

    /* pieces of one material become one piece: a phone draws the whole meter in a few strokes */
    function fuse(g) {
      var by = new Map(); g.children.slice().forEach(function (me) { var m = me.material; if (!me.isMesh || me.userData.hit || m.map || m.transparent || !m.isMeshStandardMaterial) return; if (!by.has(m)) by.set(m, []); by.get(m).push(me); });
      by.forEach(function (l, m) {
        if (l.length < 2) return; var gs = l.map(function (me) { me.updateMatrix(); var q = me.geometry.index ? me.geometry.toNonIndexed() : me.geometry.clone(); return q.applyMatrix4(me.matrix); }), n = gs.reduce(function (a, q) { return a + q.attributes.position.count; }, 0), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), at0 = 0;
        gs.forEach(function (q) { pos.set(q.attributes.position.array, at0); nor.set(q.attributes.normal.array, at0); at0 += q.attributes.position.array.length; });
        var out = geo(new THREE.BufferGeometry()); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); l.forEach(function (me) { g.remove(me); }); g.add(new THREE.Mesh(out, m));
      });
    }

    /* ---------- a lead: a soft tube that is bent again in its place ---------- */
    function lead(m) {
      var N = 46, S = 9, g = geo(new THREE.BufferGeometry()), pos = new Float32Array(N * S * 3), nor = new Float32Array(N * S * 3), ix = [], i, j;
      for (i = 0; i < N - 1; i++) for (j = 0; j < S; j++) { var a = i * S + j, b = i * S + (j + 1) % S; ix.push(a, b, a + S, b, b + S, a + S); }
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(ix);
      var me = new THREE.Mesh(g, m), q = [], t = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3(); me.frustumCulled = false; scene.add(me); for (i = 0; i < N; i++) q.push(new THREE.Vector3());
      var way = new THREE.CatmullRomCurve3([], false, 'centripetal');
      return { me: me, bend: function (pts, r0, r1) {
        way.points = pts; way.updateArcLengths(); for (i = 0; i < N; i++) way.getPointAt(i / (N - 1), q[i]);
        u.set(0, 0, 1);
        for (i = 0; i < N; i++) {
          t.subVectors(q[Math.min(N - 1, i + 1)], q[Math.max(0, i - 1)]).normalize(); u.addScaledVector(t, -u.dot(t)); if (u.lengthSq() < 1e-6) u.set(t.y, -t.x, 0.01); u.normalize(); v.crossVectors(t, u); var r = r0 + (r1 - r0) * i / (N - 1);
          for (j = 0; j < S; j++) { var f = j / S * 6.28318, cs = Math.cos(f), sn = Math.sin(f), o3 = (i * S + j) * 3, x = u.x * cs + v.x * sn, y = u.y * cs + v.y * sn, z = u.z * cs + v.z * sn; nor[o3] = x; nor[o3 + 1] = y; nor[o3 + 2] = z; pos[o3] = q[i].x + x * r; pos[o3 + 1] = q[i].y + y * r; pos[o3 + 2] = q[i].z + z * r; }
        }
        g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
      } };
    }

    /* ---------- its place on the screen: the corner that the panel leaves free ---------- */
    function place(jump) {
      if (!on) return; W = el.clientWidth; H = el.clientHeight; if (!W || !H) return;
      var r = el.getBoundingClientRect(), a = { l: 0, r: W, t: 0, b: H }, d = document.querySelector('.rf-drawer'), q = d && !d.hidden && d.getBoundingClientRect();
      if (q && q.width > 4 && q.height > 4) { if (q.width > W * 0.8) a.b = Math.max(H * 0.3, q.top - r.top); else a.l = Math.min(W * 0.7, q.right - r.left); }
      var w = a.r - a.l, h = a.b - a.t, small = w < 520 || h < 420, pad = small ? 6 : 16;
      area = a; k0 = Math.min(h * (small ? 0.72 : 0.66) / (BH + UNDER), w * (small ? 0.4 : 0.36) / WIDE, 27); kGoal = big ? Math.min((h - pad) * 0.96 / (BH + UNDER), (w - 2 * pad) / WIDE, 40) : k0; if (jump || calm) k = kGoal;
      at = { r: a.r - pad, b: a.b - pad, small: small };
      cam.aspect = W / H; cam.position.z = H / 2 / Math.tan(cam.fov * Math.PI / 360); cam.near = Math.max(1, cam.position.z - 1500); cam.far = cam.position.z + 1500; cam.updateProjectionMatrix(); moved = true;
      /* the camera of the robot goes round it: freeArea() of robot-builder.js cuts this box off */
      if (!box) { box = document.createElement('div'); box.className = 'lb-meterbox'; el.parentElement.appendChild(box); }
      box.style.cssText = 'left:' + Math.round(at.r - WIDE * k0) + 'px;top:' + Math.round(at.b - (BH + UNDER) * k0) + 'px;width:' + Math.round(WIDE * k0 + pad) + 'px;height:' + Math.round((BH + UNDER) * k0 + pad) + 'px';
    }
    function show(v) {
      if (v === on) return; on = v; if (v && !built) build(); if (v) { place(true); turn.a = turn.goal; Object.keys(probes).forEach(function (q) { probes[q].key = null; probes[q].t = 1; probes[q].cur = null; }); setTimeout(function () { place(); }, 320); } else { if (box) { box.remove(); box = null; } grab = null; big = false; el.style.cursor = ''; } moved = true;
    }
    function sync(s, t) {
      show(!!s); st = s; tails = t || {}; if (!s) return; turn.goal = AT[s.mode]; place();
      var id = [s.mode, s.txt, s.unit, s.err, s.on].join('|'); if (id !== last) { last = id; screen(lcd.image.getContext('2d'), lcd.image.width, lcd.image.height, s); lcd.needsUpdate = true; led.emissiveIntensity = s.on ? 1.6 : 0; }
      ['r', 'b'].forEach(function (q) { var p = probes[q], e = s[q] && tails[q] ? s[q].join('.') : ''; if (e !== p.key) { p.from = p.cur; p.t = p.key === null || calm || !p.cur ? 1 : 0; p.key = e; } });
      moved = true;
    }

    /* ---------- every picture ---------- */
    var v3 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3(), seen = '';
    function pixel(p) { v3.set(p[0], p[1], p[2]).project(o.cam); var f = v3.z > 1 ? -1 : 1; return [Math.max(-1.6, Math.min(1.6, v3.x * f)) * W / 2, Math.max(-1.6, Math.min(1.6, v3.y * f)) * H / 2]; }
    /* a probe on the screen: where its tail is, which way its tip points, and how many pixels it is long */
    function rest(q) { var hot = st.act === q && !st[q]; v3.set(REST[q], -5.6 + (hot ? 1.5 : 0), -0.4); G.localToWorld(v3); return { x: v3.x, y: v3.y, z: v3.z, a: 1.5708 + (q === 'r' ? -0.05 : 0.04), s: k * 0.94 }; }
    function stuck(q) { var t = tails[q], a = pixel(t.tail), b = pixel(t.tip), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; v3.set(t.tail[0], t.tail[1], t.tail[2]).applyMatrix4(o.cam.matrixWorldInverse); return { x: a[0], y: a[1], z: 0, a: Math.atan2(b[1] - a[1], b[0] - a[0]), s: Math.max(3, l / LEN), px: H / 2 / Math.tan(o.cam.fov * Math.PI / 360) / Math.max(5, -v3.z) }; }      // px: pixels to a centimetre, there on the robot
    function mix(a, b, u) { var da = b.a - a.a; while (da > 3.1416) da -= 6.2832; while (da < -3.1416) da += 6.2832; return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, z: a.z + (b.z - a.z) * u + Math.sin(u * 3.1416) * 60, a: a.a + da * u, s: a.s + (b.s - a.s) * u }; }
    function near(o1, key, goal, dt, rate) { var d = goal - o1[key]; if (Math.abs(d) < 0.0005 * Math.max(1, Math.abs(goal))) { if (d) { o1[key] = goal; return true; } return false; } o1[key] += d * (calm ? 1 : Math.min(1, dt * rate)); return true; }
    var K = { k: 20 };
    function tick(now) {
      if (!on || !st) return false; var dt = Math.min(0.06, (now - prev) / 1000), go = moved; prev = now; moved = false;
      if (el.clientWidth !== W || el.clientHeight !== H) { place(true); go = true; }
      K.k = k; if (near(K, 'k', kGoal, dt, 11)) go = true; k = K.k;
      if (near(turn, 'a', grab && grab.what === 'dial' && grab.moved ? grab.angle : turn.goal, dt, 17)) go = true;
      if (near(lean, 'x', lean.gx, dt, 10)) go = true; if (near(lean, 'y', lean.gy, dt, 10)) go = true;
      var m = o.cam.matrixWorldInverse.elements, sig = m[0].toFixed(5) + m[1].toFixed(5) + m[2].toFixed(5) + m[12].toFixed(3) + m[13].toFixed(3) + m[14].toFixed(3) + o.cam.projectionMatrix.elements[0].toFixed(4); if (sig !== seen) { seen = sig; if (st.r || st.b) go = true; }
      ['r', 'b'].forEach(function (q) { var p = probes[q]; if (p.t < 1) { p.t = Math.min(1, p.t + dt / 0.42); go = true; } if (tails[q]) tails[q].me.visible = p.t >= 1; });
      if (!go) return false;
      G.scale.setScalar(k); G.position.set(at.r - BW / 2 * k - W / 2, H / 2 - (at.b - (BH / 2 + UNDER) * k), 0); G.rotation.set(-0.1 + lean.x, -0.2 + lean.y, 0); G.updateMatrixWorld(true);
      dial.rotation.z = -turn.a * Math.PI / 180; var a = AT[st.mode] * Math.PI / 180; spot.position.set(Math.sin(a) * LR + (st.mode === 'beep' ? 0.02 : 0), DY + Math.cos(a) * LR, 0.03);
      ['r', 'b'].forEach(function (q) {
        var p = probes[q], home = !p.key, goal = home ? rest(q) : stuck(q), u = p.t < 1 && p.from ? 1 - Math.pow(1 - p.t, 3) : 1, c = u < 1 ? mix(p.from, goal, u) : goal; p.cur = c;
        p.me.visible = home || u < 1; dir.set(Math.cos(c.a), Math.sin(c.a), 0); p.me.position.set(c.x, c.y, c.z + (home ? 0 : 30)); p.me.quaternion.setFromUnitVectors(up, dir); p.me.scale.setScalar(c.s);
        /* the lead leaves the plug downwards, hangs, and comes to the tail from behind */
        A.set(JX[q], JY - 2.6, 1.1); G.localToWorld(A); D.set(c.x, c.y, c.z + (home ? 0 : 10)); var far = A.distanceTo(D), r1 = home || u < 1 ? c.s * 0.2 : Math.max(1.6, Math.min(k * 0.2, c.px * 0.18));
        /* down from the plug, under the body, up beside it, and then to the probe with a little sag */
        B.set(JX[q] - 0.75, -BH / 2 - (q === 'r' ? 1.75 : 1.3), 1); G.localToWorld(B); C.set(-BW / 2 - (q === 'r' ? 0.5 : 1.1), -BH / 2 - (q === 'r' ? 0.95 : 0.6), 0.2); G.localToWorld(C);
        var back = home ? 1.5 * k : Math.max(1.6 * c.s, Math.min(far * 0.14, 70)), F = p.F, M = p.M, E = p.E; F.copy(D).addScaledVector(dir, -back);
        /* a probe that points away from the meter: the lead goes on a little, falls, and only then turns back */
        E.copy(F).addScaledVector(dir, -back * 0.45); E.y -= back * 0.95; E.x += (C.x > F.x ? 1 : -1) * back * 0.25; M.addVectors(C, E).multiplyScalar(0.5); M.y -= Math.min(60, C.distanceTo(E) * 0.13);
        p.lead.bend(home && u >= 1 ? [A, B, C, F, D] : [A, B, C, M, E, F, D], k * 0.19, r1);
      });
      return true;
    }
    function render(r) { if (!on || !st) return; r.autoClear = false; r.clearDepth(); r.render(scene, cam); r.autoClear = true; }

    /* ---------- the hand: a turn of the dial, a tap that brings the meter near, a probe that is picked up ---------- */
    var ray = new THREE.Raycaster(), nd = new THREE.Vector2();
    function under(e) {
      if (!on || !st) return null; var r = el.getBoundingClientRect(); nd.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(nd, cam);
      var l = [hit.dial, hit.body]; ['r', 'b'].forEach(function (q) { if (probes[q].me.visible && probes[q].t >= 1) l.unshift(hit[q]); }); l.forEach(function (m) { m.updateMatrixWorld(); });
      var h = ray.intersectObjects(l)[0]; return h ? { what: h.object.userData.hit, p: G.worldToLocal(h.point.clone()) } : null;
    }
    function angle(p) { return Math.atan2(p.x, p.y - DY) * 180 / Math.PI; }
    function spin(e) { var r = el.getBoundingClientRect(), c = new THREE.Vector3(0, DY, 0.6); G.localToWorld(c); c.project(cam); return Math.atan2(e.clientX - r.left - (c.x + 1) / 2 * r.width, (1 - c.y) / 2 * r.height - (e.clientY - r.top)) * 180 / Math.PI; }
    function nearest(a) { return DIAL.slice().sort(function (x, y) { return Math.abs(x[1] - a) - Math.abs(y[1] - a); })[0][0]; }
    function set(m) { if (m !== st.mode && store.wireLab && store.wireLab.dial) store.wireLab.dial(m); }
    function down(e) {
      if (e.button) return; var h = under(e); if (!h) return; e.stopPropagation(); e.preventDefault(); grab = { id: e.pointerId, what: h.what, x: e.clientX, y: e.clientY, p: h.p, a: spin(e), from: turn.goal, angle: turn.goal, moved: false }; try { el.setPointerCapture(e.pointerId); } catch (x) { /* an old browser */ }
      el.style.cursor = 'grabbing';
    }
    function move(e) {
      if (!grab) { if (e.pointerType === 'mouse' && on && !e.buttons) { var h = under(e); if (h) { el.style.cursor = h.what === 'dial' ? 'grab' : 'pointer'; box.hot = true; e.stopPropagation(); } else if (box && box.hot) { box.hot = false; el.style.cursor = ''; } } return; }
      if (e.pointerId !== grab.id) return; e.stopPropagation(); e.preventDefault(); var dx = e.clientX - grab.x, dy = e.clientY - grab.y; if (!grab.moved && Math.hypot(dx, dy) < 6) return; grab.moved = true;
      if (grab.what === 'dial') { var a = spin(e) - grab.a; while (a > 180) a -= 360; while (a < -180) a += 360; grab.angle = Math.max(-112, Math.min(112, grab.from + a)); set(nearest(grab.angle)); } else { lean.gy = Math.max(-0.95, Math.min(1.1, dx * 0.008)); lean.gx = Math.max(-0.6, Math.min(0.7, dy * 0.006)); }
      moved = true;
    }
    function lift(e) {
      if (!grab || e.pointerId !== grab.id) return; e.stopPropagation(); var g = grab; grab = null; el.style.cursor = ''; lean.gx = lean.gy = 0; moved = true; if (g.moved || e.type !== 'pointerup') return;
      if (g.what === 'r' || g.what === 'b') { if (store.wireLab && store.wireLab.grab) store.wireLab.grab(g.what); }
      else if (g.what === 'dial') { var p = g.p, r = Math.hypot(p.x, p.y - DY), i; if (r < 0.7) { i = DIAL.map(function (q) { return q[0]; }).indexOf(st.mode); set(DIAL[(i + 1) % DIAL.length][0]); } else set(nearest(angle(p))); }
      else { big = !big; place(); }
    }
    var host = el.parentElement; host.addEventListener('pointerdown', down, true); host.addEventListener('pointermove', move, true); host.addEventListener('pointerup', lift, true); host.addEventListener('pointercancel', lift, true);

    return {
      sync: sync, tick: tick, render: render, place: place,
      dispose: function () { if (box) box.remove(); own.forEach(function (x) { x.dispose(); }); tex.forEach(function (t) { t.dispose(); }); },
      _: { state: function () { return { on: on, big: big, k: k, turn: turn.a, at: at, probes: probes, st: st }; }, spot: function (x, y, z) { var v = new THREE.Vector3(x, y, z || 0); G.localToWorld(v); v.project(cam); var r = el.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; }, AT: AT, DY: DY, LR: LR }
    };
  };
})(window.PICO);
