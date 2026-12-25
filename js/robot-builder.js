/* The free-build workshop: the 3D editor.
   It draws the design held by `store`, and turns the pointer into edits:
   - with a tool active, a ghost of the new part follows the pointer and
     turns green where it may be placed, red where it may not;
   - with a part selected, arrows appear only along the directions that
     part can really move, and dragging one moves it;
   - anything else rotates, pans or zooms the camera.
   Every edit goes through store, which asks robotDesign whether it is allowed. */
(function (P) {
  'use strict';
  var D = P.robotDesign, RB = P.robot;
  var AXC = [0xe5484d, 0x30a46c, 0x3e63dd];

  P.robotBuilder = function (THREE, host, store) {
    host.innerHTML = '';
    var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    if (THREE.sRGBEncoding) renderer.outputEncoding = THREE.sRGBEncoding;
    host.appendChild(renderer.domElement);
    var el = renderer.domElement, scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(38, 1, 2, 14000), kit = P.robotKit(THREE);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; kit.look.light(renderer);
    scene.fog = new THREE.Fog(0xdcebf3, 1500, 5600);
    scene.add(new THREE.HemisphereLight(0xeaf4ff, 0x8a7a5a, 0.62));
    var sun = new THREE.DirectionalLight(0xfff4dd, 0.72); sun.position.set(190, 340, 250); scene.add(sun);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0012; sun.shadow.normalBias = 0.6;
    var sc = sun.shadow.camera; sc.left = -300; sc.right = 300; sc.top = 300; sc.bottom = -300; sc.near = 10; sc.far = 1100; sc.updateProjectionMatrix();
    var fill = new THREE.DirectionalLight(0xffffff, 0.2); fill.position.set(-160, 80, -120); scene.add(fill);

    /* ---------- the place: a work pad in a field, crop rows, a barn, trees, hills and sky ---------- */
    var PAD = 220, bed = new THREE.Group(), fieldG = new THREE.Group(), shopG = null; scene.add(fieldG);
    (function () {
      function S(color) { return new THREE.MeshStandardMaterial({ color: color, roughness: 1 }); }
      function add(geo, mat, x, y, z, parent) { var m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); (parent || fieldG).add(m); return m; }
      function flat(w, d, mat, y) { var m = add(new THREE.PlaneGeometry(w, d), mat, 0, y, 0); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; return m; }
      var rnd = (function (s) { return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })(7919);
      /* sky: a gradient dome, a sun and a few clouds */
      var cv = document.createElement('canvas'), cx = cv.getContext('2d'), gr;
      cv.width = 8; cv.height = 512; gr = cx.createLinearGradient(0, 0, 0, 512);
      [[0, '#2f78c8'], [0.3, '#6fb0e6'], [0.46, '#c4e2f5'], [0.5, '#eaf5fa'], [0.503, '#b4c08f'], [1, '#8f9a6c']].forEach(function (q) { gr.addColorStop(q[0], q[1]); });
      cx.fillStyle = gr; cx.fillRect(0, 0, 8, 512);
      var skyTex = new THREE.CanvasTexture(cv);
      if (THREE.sRGBEncoding) skyTex.encoding = THREE.sRGBEncoding;
      add(new THREE.SphereGeometry(6500, 32, 24), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false }), 0, 0, 0).renderOrder = -10;
      add(new THREE.SphereGeometry(210, 20, 14), new THREE.MeshBasicMaterial({ color: 0xfff6cf, fog: false }), 2500, 4500, 3300);
      var cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, transparent: true, opacity: 0.92 }), puff = new THREE.SphereGeometry(1, 12, 9);
      for (var ci = 0; ci < 11; ci++) {
        var ca = ci / 11 * Math.PI * 2 + rnd(), cr = 3000 + rnd() * 1800, cg = new THREE.Group();
        for (var cj = 0; cj < 4; cj++) { var pf = add(puff, cloudMat, (cj - 1.5) * 190 + rnd() * 60, rnd() * 40, rnd() * 120, cg); pf.scale.set(200 + rnd() * 120, 70 + rnd() * 50, 150 + rnd() * 80); }
        cg.position.set(Math.cos(ca) * cr, 1300 + rnd() * 700, Math.sin(ca) * cr); fieldG.add(cg);
      }
      /* ground: meadow, a ploughed field, and the packed-earth pad the robot is built on */
      flat(16000, 16000, S(0x86a85c), -1.2);
      flat(2500, 1900, S(0x8c6a45), -0.8);
      flat(PAD * 2 + 14, PAD * 2 + 14, S(0xa98d5c), -0.4);          // flat sheets, so that looking up from below the floor still shows the robot
      flat(PAD * 2, PAD * 2, S(0xd0b27c), -0.06);
      var grid = new THREE.GridHelper(PAD * 2, PAD * 2 / 5, 0x8a6f3c, 0xb5935a); grid.position.y = 0.02; grid.material.transparent = true; grid.material.opacity = 0.5; fieldG.add(grid);
      fieldG.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-PAD, 0.06, 0), new THREE.Vector3(PAD, 0.06, 0)]), new THREE.LineBasicMaterial({ color: 0xff4d6d })));
      /* crop rows across the field; the middle row is the bed the robot drives over */
      var soil = S(0x6b4a2c), leafGeo = new THREE.IcosahedronGeometry(1, 0), leafMat = S(0xffffff), moundGeo = new THREE.BoxGeometry(1, 1, 1), zs = [], dm = new THREE.Object3D(), col = new THREE.Color(), n = 0, zi;
      for (zi = 4; zi <= 12; zi++) { zs.push(zi * 70 - 10); zs.push(-(zi * 70 - 10)); }
      var plants = new THREE.InstancedMesh(leafGeo, leafMat, zs.length * 96);
      zs.forEach(function (z) {
        var m = add(moundGeo, soil, 0, 2, z); m.scale.set(2400, 6, 26); m.receiveShadow = true;
        for (var q = 0; q < 96; q++) {
          var sz = 7 + rnd() * 5;
          dm.position.set(-1190 + q * 25 + rnd() * 6, 5 + sz * 0.6, z + (rnd() - 0.5) * 6); dm.scale.set(sz, sz * (0.8 + rnd() * 0.5), sz); dm.rotation.y = rnd() * 3; dm.updateMatrix();
          plants.setMatrixAt(n, dm.matrix); plants.setColorAt(n, col.setHSL(0.29 + rnd() * 0.06, 0.5, 0.26 + rnd() * 0.1)); n++;
        }
      });
      fieldG.add(plants);
      var bedMound = add(moundGeo, soil, 0, 3.5, 0, bed); bedMound.scale.set(2400, 7, 22); bedMound.receiveShadow = true;
      var bedPlants = new THREE.InstancedMesh(new THREE.ConeGeometry(5, 13, 7), S(0x2f7d3a), 110);
      for (zi = 0; zi < 110; zi++) { dm.position.set(-1190 + zi * 21.8, 13.5, (zi % 2) * 2 - 1); dm.scale.set(1, 1, 1); dm.rotation.y = 0; dm.updateMatrix(); bedPlants.setMatrixAt(zi, dm.matrix); }
      bedPlants.castShadow = true; bed.add(bedPlants);
      var tunnel = add(new THREE.BoxGeometry(360, D.BED.h, D.BED.w), new THREE.MeshBasicMaterial({ color: 0x3fb950, transparent: true, opacity: 0.13, depthWrite: false }), 0, D.BED.h / 2, 0, bed);
      tunnel.renderOrder = 5; fieldG.add(bed);
      /* a fence around the field */
      var wood = S(0x8a6a44), posts = new THREE.InstancedMesh(new THREE.BoxGeometry(7, 70, 7), wood, 120), pn = 0;
      [[-1250, -950, 1, 0, 2500], [-1250, 950, 1, 0, 2500], [-1250, -950, 0, 1, 1900], [1250, -950, 0, 1, 1900]].forEach(function (f) {
        for (var q = 0; q <= f[4]; q += 100) { dm.position.set(f[0] + f[2] * q, 33, f[1] + f[3] * q); dm.scale.set(1, 1, 1); dm.rotation.y = 0; dm.updateMatrix(); if (pn < 120) posts.setMatrixAt(pn++, dm.matrix); }
        [28, 52].forEach(function (h) { var r = add(moundGeo, wood, f[0] + f[2] * f[4] / 2, h, f[1] + f[3] * f[4] / 2); r.scale.set(f[2] ? f[4] : 3, 6, f[3] ? f[4] : 3); });
      });
      posts.count = pn; fieldG.add(posts);
      /* a barn with a silo, a greenhouse, trees, far hills */
      var barn = new THREE.Group(), red = S(0xa8402f), roofM = S(0x5a4a44), white = S(0xf1ece2);
      add(new THREE.BoxGeometry(420, 230, 300), red, 0, 115, 0, barn);
      var roof = add(new THREE.CylinderGeometry(190, 190, 440, 3), roofM, 0, 325, 0, barn); roof.rotation.z = Math.PI / 2; roof.rotation.x = -Math.PI / 2; roof.scale.set(1, 1, 0.92);
      add(new THREE.BoxGeometry(110, 150, 6), white, 0, 75, 152, barn);
      add(new THREE.CylinderGeometry(70, 70, 380, 20), S(0xb9bfc4), 320, 190, -40, barn);
      add(new THREE.SphereGeometry(70, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), S(0x9aa1a6), 320, 380, -40, barn);
      barn.position.set(-1500, 0, -1350); barn.rotation.y = 0.5; fieldG.add(barn);
      var gh = add(new THREE.CylinderGeometry(160, 160, 640, 24, 1, true, 0, Math.PI), new THREE.MeshStandardMaterial({ color: 0xe9f3f1, roughness: 0.4, transparent: true, opacity: 0.6, side: THREE.DoubleSide }), 1500, 0, -1300);
      gh.rotation.z = Math.PI / 2; gh.rotation.y = 0.3;
      var trunkGeo = new THREE.CylinderGeometry(9, 13, 130, 7), crownGeo = new THREE.IcosahedronGeometry(1, 1), trunkM = S(0x6a4a2e), crowns = [S(0x3d7a3a), S(0x4c8f45), S(0x2f6b34)];
      [[-1400, 300], [-1480, 620], [-1380, 1050], [-900, 1150], [-300, 1200], [420, 1130], [1050, 1180], [1420, 760], [1500, 200], [1440, -420], [800, -1250], [200, -1320], [-500, -1300], [-2000, -300], [2100, 900], [1900, -1500], [-2300, 1400]].forEach(function (t) {
        var s = 0.9 + rnd() * 0.9, g = new THREE.Group();
        add(trunkGeo, trunkM, 0, 65, 0, g);
        var c1 = add(crownGeo, crowns[Math.floor(rnd() * 3)], 0, 190, 0, g); c1.scale.set(95, 85, 95);
        var c2 = add(crownGeo, crowns[Math.floor(rnd() * 3)], 30, 255, -15, g); c2.scale.set(65, 60, 65);
        g.position.set(t[0], 0, t[1]); g.scale.setScalar(s); g.rotation.y = rnd() * 6; fieldG.add(g);
      });
      var hillGeo = new THREE.SphereGeometry(1, 24, 12), hills = [S(0x7fa37a), S(0x8fb08a), S(0x9dbba0)];
      for (var hi = 0; hi < 14; hi++) {
        var ha = hi / 14 * Math.PI * 2 + rnd() * 0.3, hr = 3900 + rnd() * 1300, h = add(hillGeo, hills[hi % 3], Math.cos(ha) * hr, -40, Math.sin(ha) * hr);
        h.scale.set(1100 + rnd() * 900, 380 + rnd() * 420, 1100 + rnd() * 900);
      }
    })();

    /* the workshop: a bench in a room, for the "Build it" tab. Made the first time it is needed */
    var inside = false;
    function setting() {
      inside = !!(store.build.on || (play && play.on()) || (store.d.meta && store.d.meta.place === 'bench' && !store.d.parts.some(function (p) { return p.type === 'wheel' || p.type === 'track'; }))) && !!P.robotShop;      // the test stand is a bench thing, so it always stands there
      if (inside && !shopG) { shopG = P.robotShop(THREE); scene.add(shopG); }
      if (shopG) shopG.visible = inside;
      fieldG.visible = !inside; host.classList.toggle('rb-inside', inside);
      C.limit(inside ? 1.5 : 2.3, inside ? 560 : 1200, inside ? -70 : 0);
    }
    var partsG = new THREE.Group(), ghostG = new THREE.Group(), marksG = new THREE.Group(), handlesG = new THREE.Group(), measureG = new THREE.Group();
    var dmm = P.robotMeter ? P.robotMeter(THREE, { kit: kit, store: store, el: el, cam: cam }) : null; store.dmm = dmm;      // the multimeter at the side of the screen
    var wires = P.robotWires(THREE, kit, store); scene.add(wires.group); wires.group.matrixAutoUpdate = false;
    scene.add(partsG); scene.add(ghostG); scene.add(marksG); scene.add(handlesG); scene.add(measureG);
    /* the switches that move, and the wire under the pointer */
    function meshOf(id) { return byId[id]; }
    var mover = P.robotMove ? P.robotMove(THREE, { scene: scene, store: store, kit: kit, el: el, mesh: meshOf, free: function () { return freeArea(); }, outline: outline, dirty: function () { dirty = true; }, flex: function (end) { wires.flex(end); if (trace && trace.id()) trace.redo(); },
      tags: function (fn) { marksG.children.forEach(function (o) { if (o.isSprite) fn(o); }); if (trace) fn(trace._.G); } }) : null;
    var trace = P.robotTrace ? P.robotTrace(THREE, { scene: scene, store: store, el: el, cam: cam, wires: wires, mesh: meshOf, free: function () { return freeArea(); }, far: function () { return orb.r; }, glow: function () { glow = true; } }) : null;
    store.moved = function (kind, text, near) { if (mover) mover.show(kind, text, near); }; store.pressed = function () { if (mover) mover.press(); };
    var ghostOk = new THREE.MeshBasicMaterial({ color: 0x2ecc71, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });
    var ghostBad = new THREE.MeshBasicMaterial({ color: 0xe5484d, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });
    var edgeGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), coneGeo = new THREE.ConeGeometry(1.5, 4.2, 14), cubeGeo = new THREE.BoxGeometry(3, 3, 3);
    var selMat = new THREE.LineBasicMaterial({ color: 0x1f6feb, depthTest: false }), badMat = new THREE.LineBasicMaterial({ color: 0xe5484d, depthTest: false }), pickMat = new THREE.LineBasicMaterial({ color: 0xf2c230, depthTest: false });
    var handleMats = AXC.map(function (c) { return new THREE.MeshBasicMaterial({ color: c, depthTest: false, transparent: true, opacity: 0.95 }); });
    var stretchMat = new THREE.MeshBasicMaterial({ color: 0xf2994a, depthTest: false, transparent: true, opacity: 0.95 });

    var arcMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, depthTest: false }), rotGeos = [];
    var play = null, api = null, dirty = true, turned = false, glow = false, theta = 0, focusIds = [], chainFirst = null, measurePts = [], handles = [], byId = {}, touchy = false, hoverId = null;
    /* marks that come and go without redrawing the design: the part under the pointer, and the part that blocks a move */
    var hoverG = new THREE.Group(), blockG = new THREE.Group();
    scene.add(hoverG); scene.add(blockG);
    var hoverMat = new THREE.LineBasicMaterial({ color: 0xffffff, depthTest: false, transparent: true, opacity: 0.75 }), groupMat = new THREE.LineBasicMaterial({ color: 0x8ab4ff, depthTest: false, transparent: true, opacity: 0.8 });
    function hScale() { var hs = Math.max(0.7, Math.min(3, orb.r / 260)) * (touchy ? 1.6 : 1); handles.forEach(function (m) { if (!m.userData.fix) m.scale.setScalar(hs); }); }   // a finger needs bigger arrows than a mouse
    /* empty a group. Most geometries are shared (robot-kit.js); what a part made for itself is released here */
    function clear(group) {
      while (group.children.length) {
        var ch = group.children[0];
        group.remove(ch);
        ch.traverse(function (o) {
          if (o.isInstancedMesh && o.dispose) o.dispose();
          else if (o.isSprite) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
          else if (o.geometry && (o.userData.own || o.geometry.type === 'SphereGeometry')) o.geometry.dispose();
        });
      }
    }

    /* a person 175 cm tall beside the robot, for a sense of size. Not a part of the design */
    var person = new THREE.Group();
    (function () {
      var body = new THREE.MeshStandardMaterial({ color: 0x5b7c99, roughness: 0.9, transparent: true, opacity: 0.88 });
      function limb(geo, x, y, z) { var m = new THREE.Mesh(geo, body); m.position.set(x, y, z); m.castShadow = true; person.add(m); }
      limb(new THREE.SphereGeometry(11, 16, 12), 0, 164, 0);
      limb(new THREE.CylinderGeometry(4, 5, 8, 10), 0, 150, 0);
      limb(new THREE.BoxGeometry(22, 56, 40), 0, 119, 0);
      [-1, 1].forEach(function (s) {
        limb(new THREE.CylinderGeometry(4.5, 3.8, 62, 10), 0, 114, s * 25);
        limb(new THREE.CylinderGeometry(7, 5, 91, 10), 0, 45.5, s * 10);
      });
      scene.add(person);
    })();
    function designBox() {
      var lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], any = false;
      store.d.parts.forEach(function (p) { var g = store.A.G[p.id]; if (g && g.box) { any = true; for (var k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], g.box.min[k]); hi[k] = Math.max(hi[k], g.box.max[k]); } } });
      return any ? { lo: lo, hi: hi } : null;
    }
    function placePerson() {
      var b = designBox();
      person.visible = !!store.person;
      person.position.set(b ? (b.lo[0] + b.hi[0]) / 2 : 0, 0, b ? b.hi[2] + 45 : 110);
    }

    /* ---------- drawing the design ---------- */
    function boxFor(g, A) {
      if (g.box) return g.box;
      if (g.type === 'chain') { var a = g.A.box, b = g.B.box; return { min: a.min.map(function (v, k) { return Math.min(v, b.min[k]); }), max: a.max.map(function (v, k) { return Math.max(v, b.max[k]); }) }; }
      if (g.c) return { min: g.c.map(function (v) { return v - 3; }), max: g.c.map(function (v) { return v + 3; }) };
      return null;
    }
    function outline(g, material, group) {
      var b = boxFor(g, store.A);
      if (!b) return;
      var l = new THREE.LineSegments(edgeGeo, material);
      l.position.set((b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2);
      l.scale.set(b.max[0] - b.min[0] + 0.5, b.max[1] - b.min[1] + 0.5, b.max[2] - b.min[2] + 0.5);
      l.renderOrder = 20; (group || marksG).add(l);
    }
    /* the holes and the cable tie slots that the parts need in their plate, on both faces of it */
    var laterMat = new THREE.LineBasicMaterial({ color: 0x5b6b78, transparent: true, opacity: 0.45 });       // the frames of what is not built yet
    var holeGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 14), holeMat = new THREE.MeshBasicMaterial({ color: 0x15181b }), slotGeo = new THREE.BoxGeometry(1, 1, 1);
    function drawHoles(A, only, drilled) {
      if (!P.robotBuild || P.robotElec.fast) return;
      store.d.parts.forEach(function (p) {
        var g = A.G[p.id];
        if (p.type !== 'plate' || !g || g.bad || (only && !only[p.id]) || (drilled && !drilled(p.id))) return;
        var H = P.robotBuild.holes(store.d, A, p.id), n = new THREE.Vector3().setComponent(g.k, 1), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n), o = new THREE.Object3D();
        function lay(geo, list, size) {
          if (!list.length) return;
          var im = new THREE.InstancedMesh(geo, holeMat, list.length);
          list.forEach(function (h, i) { var c = H.view.back(h.x, h.y); o.position.set(c[0], c[1], c[2]); size(h); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
          marksG.add(im);
        }
        o.quaternion.copy(q);
        lay(holeGeo, H.holes, function (h) { o.scale.set(h.d / 10, 0.62, h.d / 10); });
        o.quaternion.set(0, 0, 0, 1);
        lay(slotGeo, H.slots, function (h) { var s = [0, 0, 0], up = g.a === 1 ? g.a : g.t; s[g.k] = 0.62; s[up] = h.h / 10; s[3 - up - g.k] = h.w / 10; o.scale.set(s[0], s[1], s[2]); });
      });
    }
    /* every bolt that holds a part on show. `skip` leaves some out (robot-play.js: those that are not tightened yet) */
    var boltsG = new THREE.Group(); scene.add(boltsG);
    function drawBolts(A) {
      clear(boltsG);
      var v = store.build.vis, hands = play && play.on();
      if (!A.bolts || P.robotElec.fast) return;
      var l = A.bolts.filter(function (b) { return byId[b.of] && !b.own && !b.inside && (hands ? play.bolt(b.id) : !v || v[b.of]); });
      if (l.length) boltsG.add(kit.bolts(l));
      if (P.robotBuild) P.robotBuild.ties(store.d, A).forEach(function (t) { if (byId[t.of] && (!hands || play.tie(t.of))) boltsG.add(tieMesh(t)); });
    }
    /* a cable tie: over the part, and down on both sides of it */
    var tieMat = new THREE.MeshStandardMaterial({ color: 0x1b1e21, roughness: 0.6 }), tieGeo = new THREE.BoxGeometry(1, 1, 1);
    function tieMesh(t, W) {
      var g = new THREE.Group();
      g.matrixAutoUpdate = false; g.matrix.makeBasis(new THREE.Vector3().fromArray(t.x), new THREE.Vector3().fromArray(t.y), new THREE.Vector3().fromArray(t.z)).setPosition(t.c[0], t.c[1], t.c[2]); if (W) g.matrix.premultiply(W);
      function bar(w, h, d, x, y, z) { var m = new THREE.Mesh(tieGeo, tieMat); m.scale.set(w, h, d); m.position.set(x, y, z); m.castShadow = true; g.add(m); }
      bar(0.42, t.len, 0.12, 0, 0, t.h); bar(0.42, 0.12, t.h, 0, t.len / 2, t.h / 2); bar(0.42, 0.12, t.h, 0, -t.len / 2, t.h / 2); bar(0.62, 0.55, 0.4, 0, t.len / 2 - 0.4, t.h + 0.12);
      return g;
    }
    /* a red frame on what stands in the way of a move or of a new part */
    function showBlock(ids) {
      if (!blockG.children.length && !(ids && ids.length)) return;
      clear(blockG);
      (ids || []).forEach(function (id) { var g = store.A.G[id]; if (g && !g.bad && id !== store.sel) outline(g, badMat, blockG); });
      dirty = true;
    }
    function refresh() {
      var A = store.A;
      clear(partsG); byId = {};
      var hands = play && play.on(), stepV = hands ? play.vis() : store.build.vis, later = [];
      store.d.parts.forEach(function (p) {
        var g = A.G[p.id];
        if (!g || g.bad) return;
        if (stepV && !stepV[p.id]) { if (store.build.all && p.type !== 'label' && !hands) later.push(g); return; }      // building step by step: only what is already in place, and the part of this step
        if (p.type === 'cover' && p.kind === 'lid' && store.wire.on && !hands) return;      // the box is open while wiring
        if (p.type === 'deck' && store.wire.on && !hands) return;            // the deck and crates stand aside while wiring, so the electronics are seen from above too
        var m = kit.mesh(g, hands ? play.opts(p.id) : null);
        m.traverse(function (o) { if (o.isMesh && !o.userData.line) { o.castShadow = true; o.receiveShadow = true; } });
        m.updateMatrix(); m.userData.rest = m.matrix.clone();      // where it stands when no joint has moved it
        byId[p.id] = m; partsG.add(m);
      });
      applyJoints(); if (mover) mover.sync();
      drawBolts(A);
      wires.draw(); if (trace) trace.redo(); wires.group.visible = hands || !store.build.on;
      clear(marksG);
      drawHoles(A, stepV, hands ? play.drilled : null);
      later.forEach(function (g) { outline(g, laterMat); });
      if (hands) { clear(blockG); clear(hoverG); clear(handlesG); handles = []; hoverId = null; setting(); person.visible = false; bed.visible = false; glassy(); scene.updateMatrixWorld(true); dirty = true; return; }
      if (stepV) Object.keys(stepV).forEach(function (id) { if (stepV[id] === 2 && A.G[id] && !A.G[id].bad) outline(A.G[id], pickMat); });
      /* the number written on every profile */
      if (store.build.nums) Object.keys(store.build.nums).forEach(function (id) {
        var g = A.G[id];
        if (!g || g.bad || (stepV && !stepV[id])) return;
        var tag = kit.textSprite(store.build.nums[id], 1, stepV && stepV[id] === 2 ? '#1f6feb' : null), k = Math.max(0.35, Math.min(1, orb.r / 380));
        tag.scale.multiplyScalar(0.8 * k); tag.position.set(g.c[0], g.c[1], g.c[2]); tag.renderOrder = 41; if (tag.material) tag.material.depthTest = false; marksG.add(tag);
      });
      focusIds.forEach(function (id) { if (A.G[id] && !A.G[id].bad && id !== store.sel) outline(A.G[id], badMat); });
      if (chainFirst && A.G[chainFirst] && !A.G[chainFirst].bad) outline(A.G[chainFirst], pickMat);
      var sg = store.sel && A.G[store.sel];
      if (sg && !sg.bad) outline(sg, selMat);
      /* the profiles bolted to the selected one move with it: show them */
      if (sg && !sg.bad && sg.type === 'profile') D.carried(store.d, A, store.sel).forEach(function (id) { if (id !== store.sel && A.G[id] && !A.G[id].bad) outline(A.G[id], groupMat); });
      /* the joint of the selected part: a dot at its pivot and a line along its axis */
      if (sg && !sg.bad && sg.part.joint) {
        var jf = D.jointFrame(sg, sg.part.joint), ja = jf.piv.slice(), jb = jf.piv.slice(), jdot = new THREE.Mesh(new THREE.SphereGeometry(1.3, 12, 10), pivotMat);
        ja[jf.k] -= 14; jb[jf.k] += 14;
        jdot.position.set(jf.piv[0], jf.piv[1], jf.piv[2]); jdot.renderOrder = 33; marksG.add(jdot);
        var jline = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(ja[0], ja[1], ja[2]), new THREE.Vector3(jb[0], jb[1], jb[2])]), pivotLine);
        jline.renderOrder = 33; marksG.add(jline);
      }
      /* the names the students gave their parts, written above them */
      store.d.parts.forEach(function (p) {       // a small name above every electrical part; outside the wiring tab, only for the ones on a plate that were given a name
        if (store.wire.on && !stepV && p.type === 'battery') return;          // it hangs behind the plate, and its name would seem to belong to the part in front of it
        if (stepV ? stepV[p.id] !== 2 : !store.wire.on && (p.type !== 'elec' || !p.name)) return;
        var g = A.G[p.id], b = store.names && P.robotElec.kindOf(p) && p.type !== 'motor' && g && !g.bad && boxFor(g, A);
        if (!b) return;
        var tag = kit.textSprite(String(store.shortName(p)).slice(0, 40), 0.86);
        tag.scale.multiplyScalar(0.21); tag.position.set((b.min[0] + b.max[0]) / 2, b.max[1] + 0.9, (b.min[2] + b.max[2]) / 2); if (g.k !== 1 && g.sg) tag.position.setComponent(g.k, g.sg > 0 ? b.max[g.k] : b.min[g.k]);
        marksG.add(tag);
      });
      if (store.names && !store.wire.on && !store.build.on) store.d.parts.forEach(function (p) {
        var g = A.G[p.id], b = p.name && p.type !== 'elec' && g && !g.bad && boxFor(g, A);
        if (!b) return;
        var tag = kit.textSprite(String(p.name).slice(0, 40));
        tag.position.set((b.min[0] + b.max[0]) / 2, b.max[1] + 6, (b.min[2] + b.max[2]) / 2);
        marksG.add(tag);
      });
      clear(blockG); clear(hoverG); hoverId = null;
      setting(); placePerson(); if (inside) person.visible = false;
      buildHandles(sg && !sg.bad ? sg : null);
      hScale();
      bed.visible = !!store.bed && !inside;
      scene.updateMatrixWorld(true);                 // so the very next pointer event hits the new meshes
      if (store.run || rig || store.motorDir) spin();
      dirty = true;
    }

    /* ---------- joints: parts that turn or slide, and everything that hangs on them ----------
       Each part's mesh is moved from where it stands (`rest`) by the joints above it in the chain of parents.
       While the motors run the joints sweep their whole range; otherwise they hold the pose set in the panel. */
    var pivotMat = new THREE.MeshBasicMaterial({ color: 0xff8a00, depthTest: false }), pivotLine = new THREE.LineBasicMaterial({ color: 0xff8a00, depthTest: false });
    var jointT = 0, posed = false, tmpA = new THREE.Matrix4(), tmpB = new THREE.Matrix4();
    function jointValue(p) {
      var j = p.joint, lo = +j.lo || 0, hi = +j.hi || 0;
      if (store.run || rig) return lo + (hi - lo) * (0.5 - 0.5 * Math.cos(jointT * 1.3));
      var v = store.pose && store.pose[p.id];
      return v === undefined ? 0 : Math.max(Math.min(lo, 0), Math.min(Math.max(hi, 0), v));
    }
    function applyJoints() {
      var A = store.A, parts = store.d.parts, byPart = {}, M = {}, any = false;
      parts.forEach(function (p) { byPart[p.id] = p; if (p.joint && p.p && byId[p.id]) any = true; });
      if (!any) {
        if (posed) { Object.keys(byId).forEach(function (id) { var m = byId[id]; m.matrix.copy(m.userData.rest); m.matrixWorldNeedsUpdate = true; }); posed = false; }
        return;
      }
      function mat(id) {
        if (M[id]) return M[id];
        var p = byPart[id], m = (M[id] = new THREE.Matrix4());       // identity while resolving, so a loop of parents cannot hang
        if (!p) return m;
        var up = D.parents(p).filter(function (q) { return byPart[q]; })[0];
        if (up) m.copy(mat(up));
        var g = A.G[id];
        if (p.joint && p.p && g && !g.bad) {
          var f = D.jointFrame(g, p.joint), v = jointValue(p), ax = new THREE.Vector3();
          ax.setComponent(f.k, 1);
          if (p.joint.t === 'slide') tmpA.makeTranslation(ax.x * v, ax.y * v, ax.z * v);
          else tmpA.makeTranslation(f.piv[0], f.piv[1], f.piv[2]).multiply(tmpB.makeRotationAxis(ax, v * Math.PI / 180)).multiply(tmpB.makeTranslation(-f.piv[0], -f.piv[1], -f.piv[2]));
          m.multiply(tmpA);
        }
        return m;
      }
      parts.forEach(function (p) {
        var mesh = byId[p.id];
        if (!mesh) return;
        mesh.matrixAutoUpdate = false;
        mesh.matrix.multiplyMatrices(mat(p.id), mesh.userData.rest); mesh.matrixWorldNeedsUpdate = true;
      });
      posed = true; dirty = true;
    }

    /* ---------- a drive on the pad: what the wheels and the motors really do ----------
       The speed of each side comes from the drive train. Two sides on separate motors can turn on the spot;
       all the wheels on one motor can only go straight; one driven side alone goes round in a circle. */
    var rig = null, sideT = { '-1': 0, '1': 0 };
    function driveStart(plan) {
      var b = designBox();
      rig = { plan: plan, x: 0, z: 0, yaw: 0, c: b ? [(b.lo[0] + b.hi[0]) / 2, (b.lo[2] + b.hi[2]) / 2] : [0, 0], phase: 0, gone: 0, turned: 0, dir: 1 };
      sideT['-1'] = sideT['1'] = 0;
      partsG.matrixAutoUpdate = false;
      C.animateTo({ t: [rig.c[0] + 75, 40, rig.c[1]], r: Math.max(orb.r, 520) });      // step back, to see the whole run
    }
    /* turn the steered wheels about their kingpins */
    function steerAt(a) {
      store.d.parts.forEach(function (p) {
        var m = byId[p.id], g = store.A.G[p.id];
        if (p.type !== 'steer' || !m || !g || g.bad) return;
        m.matrixAutoUpdate = false;
        m.matrix.makeTranslation(g.c[0], 0, g.c[2]).multiply(tmpB.makeRotationY(a)).multiply(tmpA.makeTranslation(-g.c[0], 0, -g.c[2])).multiply(m.userData.rest);
        m.matrixWorldNeedsUpdate = true;
      });
    }
    function driveStop() {
      if (rig && rig.plan.mode === 'steer') steerAt(0);
      rig = null;
      wires.group.matrix.identity(); wires.group.matrixWorldNeedsUpdate = true; boltsG.matrix.identity(); boltsG.matrixWorldNeedsUpdate = true;
      partsG.matrixAutoUpdate = true; partsG.position.set(0, 0, 0); partsG.rotation.set(0, 0, 0); partsG.updateMatrix();
      dirty = true;
    }
    function driveStep(dt) {
      var pl = rig.plan, cl = 1, cr = 1;
      if (pl.mode === 'turn') { if (rig.phase === 1) { cl = -1; cr = 1; } }
      else if (pl.mode === 'straight') { cl = cr = rig.dir; }
      var vl = pl.left * cl, vr = pl.right * cr, v = (vl + vr) / 2, w = pl.track > 1 ? (vr - vl) / pl.track : 0;
      if (pl.mode === 'steer') {                    // steered wheels: the robot follows a circle of radius base / tan(angle), one way and then the other: a figure of eight
        rig.t = (rig.t || 0) + dt;
        var dl = pl.max * Math.PI / 180 * Math.min(1, rig.t / 0.8) * (rig.phase ? -1 : 1);
        if (rig.turned >= 2 * Math.PI) { rig.phase = rig.phase ? 0 : 1; rig.turned = 0; rig.t = 0; }
        w = v * Math.tan(dl) / pl.base * pl.sgn;
        rig.dl = dl;
      }
      rig.yaw += w * dt; rig.x += v * Math.cos(rig.yaw) * dt; rig.z -= v * Math.sin(rig.yaw) * dt;
      rig.gone += Math.abs(v) * dt; rig.turned += Math.abs(w) * dt;
      if (pl.mode === 'turn') {
        if (rig.phase === 0 && rig.gone >= 150) { rig.phase = 1; rig.turned = 0; }
        else if (rig.phase === 1 && rig.turned >= Math.PI) { rig.phase = 0; rig.gone = 0; }
      } else if (pl.mode === 'straight' && rig.gone >= 150) { rig.dir = -rig.dir; rig.gone = 0; }
      sideT['-1'] += dt * 7.854 * cl; sideT['1'] += dt * 7.854 * cr;       // the motor shaft at its real speed, so the wheels roll and do not slide
      partsG.matrix.makeTranslation(rig.c[0] + rig.x, 0, rig.c[1] + rig.z).multiply(tmpB.makeRotationY(rig.yaw)).multiply(tmpA.makeTranslation(-rig.c[0], 0, -rig.c[1]));
      partsG.matrixWorldNeedsUpdate = true;
      wires.group.matrix.copy(partsG.matrix); wires.group.matrixWorldNeedsUpdate = true;
      boltsG.matrixAutoUpdate = false; boltsG.matrix.copy(partsG.matrix); boltsG.matrixWorldNeedsUpdate = true;
    }

    /* ---------- arrows on the selected part: only the ways it can really move ---------- */
    function buildHandles(g) {
      clear(handlesG); handles = [];
      rotGeos.forEach(function (q) { q.dispose(); }); rotGeos = [];
      if (!g || store.tool || store.build.on || (store.wire.on && (store.wire.view !== 'join' || store.wire.from))) return;
      var p = g.part, b = boxFor(g, store.A), c = [(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2];
      /* a curved double arrow: click it for a quarter turn about axis k */
      function turner(k) {
        var i = (k + 1) % 3, j = (k + 2) % 3, rad = Math.hypot(b.max[i] - b.min[i], b.max[j] - b.min[j]) / 2 + 7, a0 = 0.42, a1 = 1.15, grp = new THREE.Group();
        var thin = new THREE.TorusGeometry(rad, Math.max(0.6, Math.min(2.4, orb.r / 330)), 8, 18, a1 - a0), fat = new THREE.TorusGeometry(rad, 4, 6, 12, a1 - a0);
        rotGeos.push(thin); rotGeos.push(fat);
        grp.position.set(c[0], c[1], c[2]);
        if (k === 0) grp.rotation.y = Math.PI / 2; else if (k === 1) grp.rotation.x = -Math.PI / 2;
        [[thin, handleMats[k]], [fat, arcMat]].forEach(function (q) { var m = new THREE.Mesh(q[0], q[1]); m.rotation.z = a0; m.renderOrder = 30; m.userData.fix = true; m.userData.h = { kind: 'rot', k: k }; grp.add(m); handles.push(m); });
        [[a1, 0], [a0, Math.PI]].forEach(function (q) {
          var m = new THREE.Mesh(coneGeo, handleMats[k]);
          m.position.set(rad * Math.cos(q[0]), rad * Math.sin(q[0]), 0); m.rotation.z = q[0] + q[1];
          m.renderOrder = 31; m.userData.h = { kind: 'rot', k: k }; grp.add(m); handles.push(m);
        });
        handlesG.add(grp);
      }
      if (g.type === 'profile' || g.type === 'shape') [0, 1, 2].forEach(turner); else if (g.type === 'deck') turner(1); else if (D.SLOT[g.type]) turner(g.a);
      function arrows(k, kind, field) {
        var half = (b.max[k] - b.min[k]) / 2 + 5;
        [1, -1].forEach(function (sgn) {
          var m = new THREE.Mesh(coneGeo, handleMats[k]), pos = c.slice();
          pos[k] += sgn * half; m.position.set(pos[0], pos[1], pos[2]);
          if (k === 0) m.rotation.z = -sgn * Math.PI / 2; else if (k === 2) m.rotation.x = sgn * Math.PI / 2; else if (sgn < 0) m.rotation.x = Math.PI;
          m.renderOrder = 30; m.userData.h = { k: k, kind: kind, field: field, o: c };
          handlesG.add(m); handles.push(m);
        });
      }
      if (g.type === 'profile') {
        [0, 1, 2].forEach(function (k) { arrows(k, 'move'); });
        if (!g.cube) [1, -1].forEach(function (end) {
          var m = new THREE.Mesh(cubeGeo, stretchMat), pos = g.c.slice();
          pos[g.ax] += end * (g.len / 2 + 2.5); m.position.set(pos[0], pos[1], pos[2]);
          m.renderOrder = 30; m.userData.h = { k: g.ax, kind: 'stretch', end: end, o: pos };
          handlesG.add(m); handles.push(m);
        });
      } else if (g.type === 'deck') { arrows(0, 'move'); arrows(2, 'move'); }
      else if (g.type === 'shape' || g.type === 'label' || (g.type === 'brace' && !g.joined)) [0, 1, 2].forEach(function (k) { arrows(k, 'move'); });
      if (g.type === 'brace' && !g.joined) [1, 2].forEach(turner);      // swing it round, or tilt it (a joined diagonal follows its profiles)
      else if (D.SLOT[g.type]) {
        arrows(g.a, 's');
        if (g.type === 'motor') arrows(g.axis, 'prop', 'u');
        if (g.type === 'battery' || g.type === 'control' || g.type === 'plate' || g.type === 'elec' || (g.type === 'estop' && p.real)) arrows(g.t, 'prop', 'v');
      } else if ((g.type === 'shaft' && !g.coup) || (g.type === 'sprocket' && store.A.G[g.body].type === 'shaft')) arrows(g.axis, 's');
    }
    function applyHandle(h, delta) {                 // one step of a drag, tried on a copy of the design as it was when the drag began
      var id = store.sel;
      return store.dragTo(function (n, A0) {
        var p = D.find(n, id), v = [0, 0, 0];
        if (h.kind === 'move') {
          var ids = D.carried(n, A0, id);
          v[h.k] = delta;
          D.moveProfiles(n, ids, D.snapDelta(A0, ids, v));
        } else if (h.kind === 'stretch') {
          var by = D.snap(h.end * delta);
          if (p.len + by < 4) by = 4 - p.len;
          D.stretch(n, id, h.end, by);
        } else {
          var step = D.snap(delta), g0 = A0.G[id];
          if (p.type === 'sprocket' || (p.type === 'motor' && h.kind === 'prop')) {        // fall into the plane of a nearby sprocket
            var body = p.type === 'sprocket' ? A0.G[p.on.id] : g0;
            step = D.alignPlane(A0, body, g0.c[g0.axis] + step) - g0.c[g0.axis];
          }
          if (h.kind === 's') p.on.s = Math.round(D.slideSnap(A0, id, p.on.s + step) * 1000) / 1000;
          else p[h.field] = Math.round(((p[h.field] || 0) + step) * 1000) / 1000;
        }
      });
    }

    /* ---------- camera ---------- */
    /* the orbit camera (robot-cam.js): it glides to a new view, and remembers the last one */
    var C = P.robotCam(THREE, cam, { target: [0, 36, 0], th: 0.9, ph: 1.18, r: 300, key: 'pico.robot.cam.free', onMove: function (k) { if (store.note) store.note(k); }, onPlace: function () { turned = true; hScale(); if (store.camMoved) store.camMoved(orb.th, orb.ph); } });
    var target = C.target, orb = C.orb, VIEWS = P.robotCam.VIEWS;
    function placeCam() { C.place(); }
    /* the part of the canvas that no panel covers: its centre and size, as fractions of the canvas */
    function freeArea() {
      var r = el.getBoundingClientRect(), a = { l: r.left, r: r.right, t: r.top, b: r.bottom };
      document.querySelectorAll(play && play.on() ? '.rp-card, .rp-head' : '.rf-parts, .rf-drawer, .rf-top, .lb-meterbox').forEach(function (e) {
        var q = e.getBoundingClientRect();
        if (e.hidden || q.width < 4 || q.height < 4 || q.right <= a.l || q.left >= a.r || q.bottom <= a.t || q.top >= a.b) return;
        var w = a.r - a.l, h = a.b - a.t, cut = [(q.right - a.l) * h, (a.r - q.left) * h, (q.bottom - a.t) * w, (a.b - q.top) * w], m = Math.min.apply(null, cut);      // cut off the side it takes least from
        if (m === cut[0]) a.l = q.right; else if (m === cut[1]) a.r = q.left; else if (m === cut[2]) a.t = q.bottom; else a.b = q.top;
      });
      if (a.r - a.l < r.width * 0.2 || a.b - a.t < r.height * 0.2) return { x: 0, y: 0, w: 1, h: 1 };
      return { x: ((a.l + a.r) / 2 - r.left) / r.width * 2 - 1, y: 1 - ((a.t + a.b) / 2 - r.top) / r.height * 2, w: (a.r - a.l) / r.width, h: (a.b - a.t) / r.height };
    }
    /* the view that shows a box inside that free part, from the given side */
    function fitTo(lo, hi, th, ph, rMin) {
      var f = freeArea(), out = [Math.sin(ph) * Math.sin(th), Math.cos(ph), Math.sin(ph) * Math.cos(th)], right = [Math.cos(th), 0, -Math.sin(th)];
      var up = [out[1] * right[2] - out[2] * right[1], out[2] * right[0] - out[0] * right[2], out[0] * right[1] - out[1] * right[0]], half = [0, 1, 2].map(function (k) { return (hi[k] - lo[k]) / 2; });
      function ext(v) { return Math.abs(v[0]) * half[0] + Math.abs(v[1]) * half[1] + Math.abs(v[2]) * half[2]; }
      var tan = Math.tan(cam.fov * Math.PI / 360), r = Math.max(rMin, ext(right) / (0.84 * f.w * tan * cam.aspect) + ext(out), ext(up) / (0.8 * f.h * tan) + ext(out));
      return { t: [0, 1, 2].map(function (k) { return (lo[k] + hi[k]) / 2 - right[k] * f.x * r * tan * cam.aspect - up[k] * f.y * r * tan; }), th: th, ph: ph, r: r };
    }
    function FACEV(g) { return g.k !== undefined && g.k !== 1 && VIEWS[g.k === 0 ? (g.sg > 0 ? 'front' : 'back') : g.sg > 0 ? 'right' : 'left']; }
    function fitView() {
      var b = designBox();
      if (b && store.person) {                        // the person is part of the picture when shown
        var px = person.position.x, pz = person.position.z;
        b = { lo: [Math.min(b.lo[0], px - 12), 0, Math.min(b.lo[2], pz - 30)], hi: [Math.max(b.hi[0], px + 12), Math.max(b.hi[1], 175), Math.max(b.hi[2], pz + 30)] };
      }
      return b ? C.boxView(b.lo, b.hi) : { t: [0, 20, 0], r: 220 };
    }
    function setView(name) {
      var v = VIEWS[name === 'side' ? 'right' : name] || VIEWS.iso, s = fitView();
      s.th = v[0]; s.ph = v[1]; C.animateTo(s);
    }
    /* bring parts to the middle of the view. `quiet` leaves out the red frames, which are for "show me the problem" */
    function focus(ids, quiet) {
      focusIds = quiet ? [] : ids || [];
      var g = ids && ids.length && store.A.G[ids[0]], b = g && !g.bad && boxFor(g, store.A);
      if (b) C.animateTo({ t: [(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2], r: Math.min(orb.r, Math.max(90, Math.hypot(b.max[0] - b.min[0], b.max[1] - b.min[1], b.max[2] - b.min[2]) * 2.2 + 50)) });
      refresh();
    }

    /* ---------- what the pointer is on ---------- */
    var ray = new THREE.Raycaster(), groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), tmp = new THREE.Vector3();
    function aim(e) {
      var r = el.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), cam);
    }
    function hitPart() {
      var first = null, got = null;
      ray.intersectObjects(partsG.children, true).some(function (hit) {
        var o = hit.object;
        while (o && !o.userData.id) o = o.parent;
        if (!o) return false;
        var g = store.A.G[o.userData.id], h = { id: o.userData.id, pt: [hit.point.x, hit.point.y, hit.point.z] };
        if (!first) { first = got = h; return !(g && g.type === 'cover' && g.kind === 'lid'); }
        if (h.id === first.id) return false;
        if (g && g.type === 'elec') got = h;           // through the clear lid: the component behind it
        return true;
      });
      if (got) return got;
      return ray.ray.intersectPlane(groundPlane, tmp) && Math.max(Math.abs(tmp.x), Math.abs(tmp.z)) < PAD ? { id: null, pt: [tmp.x, 0, tmp.z] } : null;
    }
    function hitHandle() { var h = ray.intersectObjects(handles, false)[0]; return h ? h.object.userData.h : null; }
    function alongAxis(h) {                           // where on the handle's axis the pointer ray passes closest
      var dir = new THREE.Vector3(); dir.setComponent(h.k, 1);
      var o = new THREE.Vector3(h.o[0], h.o[1], h.o[2]), w = o.clone().sub(ray.ray.origin), b = dir.dot(ray.ray.direction), dd = dir.dot(w), e = ray.ray.direction.dot(w), den = 1 - b * b;
      return den < 1e-4 ? null : (b * e - dd) / den;
    }

    /* ---------- the ghost of a part about to be placed ---------- */
    var lastTry = null, braceFirst = null;
    /* the parts joined by two clicks, and what each end must be */
    var LINK = { chain: { msg: D.MSG.needSprocket }, belt: { msg: D.MSG.needPulley }, track: { msg: D.MSG.needWheel } };
    function linkEnd(type, g) {
      if (!g || g.bad) return false;
      if (type === 'track') return g.type === 'wheel';
      return g.type === 'sprocket' && !!g.pulley === (type === 'belt');
    }
    function showGhost(e) {
      clear(ghostG); lastTry = null;
      var t = store.tool;
      if (!t || t.type === 'measure') return;
      aim(e);
      var hit = hitPart();
      if (!hit) { store.hint(null); dirty = true; return; }
      if (LINK[t.type]) {                          // a chain, a belt or a track: no ghost, only whether this part can take one end
        var g = hit.id && store.A.G[hit.id];
        store.hint(linkEnd(t.type, g) ? null : LINK[t.type].msg, false);
        dirty = true; return;
      }
      if (t.type === 'brace') return braceGhost(hit);
      var res = store.tryAdd(t.type, hit, t.opts);
      lastTry = res;
      if (res.newId && res.A.G[res.newId] && !res.A.G[res.newId].bad) ghostG.add(kit.mesh(res.A.G[res.newId], { mat: res.ok ? ghostOk : ghostBad }));
      store.hint(res.ok ? null : res.t, res.ok);
      showBlock(res.ok ? null : res.ids);
      dirty = true;
    }
    /* ---------- a diagonal between two profiles ----------
       The first click picks a place on a profile. From then on a ghost of the diagonal stretches from that place
       to the pointer: green over another profile where it fits, red where it does not. The second click sets it. */
    function braceProfile(hit) { var g = hit && hit.id && store.A.G[hit.id]; return g && !g.bad && g.type === 'profile' && !g.cube ? g : null; }
    function looseBrace(a, b, mat) {               // a ghost between two points, for when the pointer is not on a profile
      var v = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], len = Math.hypot(v[0], v[1], v[2]);
      if (len < 1) return;
      ghostG.add(kit.mesh({ type: 'brace', part: {}, c: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], dir: v.map(function (x) { return x / len; }), len: len, r: store.tool.opts.sec === '2020' ? 1 : 2 }, { mat: mat }));
    }
    function spotDot(p, group) { var dot = new THREE.Mesh(new THREE.SphereGeometry(1.4, 12, 10), pivotMat); dot.position.set(p[0], p[1], p[2]); dot.renderOrder = 35; group.add(dot); }
    /* what an end snapped to, said in the hint line */
    function spotWhy(w) {
      if (w === 'mid') return { he: 'נצמד לאמצע הפרופיל.', en: 'Snapped to the middle of the profile.' };
      if (w === 'end') return { he: 'נצמד לקצה הפרופיל.', en: 'Snapped to the end of the profile.' };
      if (w === 'meet') return { he: 'נצמד למקום שבו פרופיל אחר פוגש אותו.', en: 'Snapped to where another profile meets it.' };
      if (w) return { he: 'נצמד לזווית של ' + w + '°.', en: 'Snapped to ' + w + '°.' };
      return { he: 'לחצו כדי לקבוע את הקצה הראשון.', en: 'Click to set the first end.' };
    }
    function braceGhost(hit) {
      var g = braceProfile(hit);
      if (!braceFirst) {                           // before the first click: where the end would go on this profile
        if (g) { outline(g, pickMat, ghostG); var s0 = D.braceSpot(store.A.G, g, hit.pt), p0 = g.c.slice(); p0[g.ax] += s0.s; spotDot(p0, ghostG); store.hint(spotWhy(s0.why), true); }
        else store.hint(D.MSG.braceFirst, false);
        dirty = true; return;
      }
      var res = g ? store.tryAdd('brace', hit, store.tool.opts) : null, ng = res && res.newId && res.A.G[res.newId];
      if (ng && !ng.bad) ghostG.add(kit.mesh(ng, { mat: res.ok ? ghostOk : ghostBad }));
      else looseBrace(braceFirst.pt, hit.pt, ghostBad);
      if (res && res.ok && ng && !ng.bad) {          // length, the angle with the second profile, and what the end snapped to
        var sp2 = D.braceSpot(store.A.G, g, hit.pt, braceFirst.pt), ax = [0, 0, 0]; ax[g.ax] = 1;
        var ang = Math.round(Math.acos(Math.min(1, Math.abs(ng.dir[0] * ax[0] + ng.dir[1] * ax[1] + ng.dir[2] * ax[2]))) * 180 / Math.PI);
        store.hint({ he: 'אורך ' + (Math.round(ng.len * 10) / 10) + ' ס"מ, זווית ' + ang + '° עם הפרופיל.' + (sp2.why ? ' ' + spotWhy(sp2.why).he : ''), en: 'Length ' + (Math.round(ng.len * 10) / 10) + ' cm, ' + ang + '° to the profile.' + (sp2.why ? ' ' + spotWhy(sp2.why).en : '') }, true);
      } else store.hint(res ? res.t : D.MSG.braceTwo, false);
      showBlock(res && !res.ok ? res.ids : null);
      dirty = true;
    }
    function braceClick(hit, e) {
      var g = braceProfile(hit), t = store.tool;
      if (!braceFirst) {
        if (!g) { if (!hit) return store.toolDone(); return store.hint(D.MSG.braceFirst, false); }
        var sp = D.braceSpot(store.A.G, g, hit.pt), cp = g.c.slice();
        cp[g.ax] += sp.s;                           // the end sits on the centre line of the profile
        braceFirst = { id: sp.id, s: sp.s, pt: cp };
        t.opts.a = { id: sp.id, s: sp.s };
        clear(measureG); spotDot(cp, measureG);
        store.hint(null); return refresh();
      }
      if (!hit) { braceFirst = null; delete t.opts.a; clear(measureG); clear(ghostG); return store.toolDone(); }
      if (!g) return store.hint(D.MSG.braceTwo, false);      // the first end stays, so another place can be tried
      var res = store.tryAdd('brace', hit, t.opts), keep = res.ok && !!e.shiftKey;
      if (!res.ok) return store.hint(res.t, false);
      braceFirst = null; delete t.opts.a; clear(measureG); clear(ghostG);
      store.apply(res, keep ? null : res.newId);
      if (!keep) store.toolDone();
      return true;
    }
    function clickTool(e) {
      var t = store.tool;
      aim(e);
      var hit = hitPart();
      if (t.type === 'measure') {
        if (!hit) return;
        if (measurePts.length >= 2) measurePts = [];
        measurePts.push(hit.pt); drawMeasure(); return;
      }
      if (t.type === 'brace') return braceClick(hit, e);
      /* one part per click: after placing it, or after a click where it cannot go, the hand is empty again */
      if (!hit) { clear(ghostG); return store.toolDone(); }
      if (LINK[t.type]) {                          // two clicks: the first end, then the second
        var g = hit.id && store.A.G[hit.id];
        if (g && g.type === 'sprocket' && t.type === 'track') g = null;
        if (!linkEnd(t.type, g)) { var half = chainFirst; chainFirst = null; return store.toolDone(half ? LINK[t.type].msg : null); }
        if (!chainFirst) { chainFirst = g.id; store.hint(null); return refresh(); }
        if (chainFirst === g.id) { chainFirst = null; return refresh(); }
        var first = chainFirst;
        chainFirst = null;
        var rc = store.addLink(t.type, first, g.id);
        return store.toolDone(rc.ok ? null : rc.t);
      }
      var res = store.tryAdd(t.type, hit, t.opts), keep = res.ok && !!e.shiftKey;      // with Shift held the part stays in hand, for the next one
      clear(ghostG);
      if (res.ok) store.apply(res, keep ? null : res.newId);
      if (keep) return true;
      store.toolDone(res.ok ? null : res.t);
      return res.ok;
    }
    function sprite(text) {
      var c = document.createElement('canvas'), g = c.getContext('2d');
      c.width = 256; c.height = 80;
      g.fillStyle = 'rgba(20,24,27,.9)'; g.beginPath();
      if (g.roundRect) g.roundRect(4, 8, 248, 64, 16); else g.rect(4, 8, 248, 64);
      g.fill();
      g.fillStyle = '#fff'; g.font = '700 38px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 42);
      var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
      s.scale.set(24, 7.5, 1); s.renderOrder = 40;
      return s;
    }
    function drawMeasure() {
      clear(measureG);
      measurePts.forEach(function (p) { var m = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 10), handleMats[0]); m.position.set(p[0], p[1], p[2]); m.renderOrder = 35; measureG.add(m); });
      if (measurePts.length === 2) {
        var a = measurePts[0], b = measurePts[1];
        var line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(a[0], a[1], a[2]), new THREE.Vector3(b[0], b[1], b[2])]), new THREE.LineBasicMaterial({ color: 0xff4d6d, depthTest: false }));
        line.renderOrder = 34; measureG.add(line);
        var s = sprite((Math.round(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * 10) / 10) + ' cm');
        s.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 4, (a[2] + b[2]) / 2); measureG.add(s);
        store.measured([Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), Math.abs(a[2] - b[2])]);
      }
      dirty = true;
    }

    /* ---------- pointer ---------- */
    var ptrs = {}, moved = 0, pinch = 0, drag = null, downAt = [0, 0];
    el.style.touchAction = 'none';
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    el.addEventListener('mousedown', function (e) { if (e.button === 1) e.preventDefault(); });      // no browser auto-scroll on the wheel press
    el.addEventListener('auxclick', function (e) { if (e.button === 1) e.preventDefault(); });
    el.addEventListener('pointerdown', function (e) {
      ptrs[e.pointerId] = [e.clientX, e.clientY]; moved = 0; downAt = [e.clientX, e.clientY];
      try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      if (touchy !== (e.pointerType === 'touch')) { touchy = e.pointerType === 'touch'; hScale(); dirty = true; }
      if (Object.keys(ptrs).length > 1) { if (drag && drag.mode === 'play') play.cancel(); if (drag && drag.live) { flushDrag(); store.dragEnd(); } drag = { mode: 'pinch' }; return; }
      /* the right button turns the view, the pressed wheel (or Shift) moves it. The left button is for parts, and on anything
         else it turns the view too, once the pointer has really moved (`lazy`), so a plain click still selects. One finger on a touch screen turns the view */
      drag = { mode: e.button === 1 || (e.shiftKey && e.button !== 2) ? 'pan' : 'orbit', lazy: e.button === 0 && e.pointerType !== 'touch' };
      if (e.button === 1) e.preventDefault();
      if (play && play.on()) { if (e.button === 0 && play.down(e)) drag = { mode: 'play' }; return; }
      if (store.tool || e.button !== 0) return;
      aim(e);
      if (store.wire.on && spotAt(e)) return;           // a terminal: the click is handled when the button is released
      var h = hitHandle();
      if (h && h.kind === 'rot') { drag = { mode: 'rot', h: h }; return; }
      if (h) { var t0 = alongAxis(h); if (t0 !== null) { drag = { mode: 'handle', h: h, t0: t0 }; store.dragStart(); drag.live = true; } return; }
      var hit = hitPart(), g = hit && hit.id && store.A.G[hit.id];
      if (g && hit.id === store.sel && (g.type === 'profile' || g.type === 'deck' || g.type === 'shape' || g.type === 'label' || (g.type === 'brace' && !g.joined))) drag = { mode: 'plane', y: hit.pt[1], p0: hit.pt, plane: new THREE.Plane(new THREE.Vector3(0, 1, 0), -hit.pt[1]) };
      else if (g && hit.id === store.sel && g.type === 'elec') { tmp.set(0, 0, 0).setComponent(g.k, 1); drag = { mode: 'plane', face: g, p0: hit.pt, plane: new THREE.Plane(tmp.clone(), -hit.pt[g.k]) }; }      // an electrical part slides on the face that holds it
    });
    el.addEventListener('pointermove', function (e) {
      var p = ptrs[e.pointerId], at = { clientX: e.clientX, clientY: e.clientY };
      if (!p) { if (play && play.on()) return; if (store.tool) ghostPend = at; else hoverPend = at; return; }      // drawn once per frame, however many moves arrive
      var dx = e.clientX - p[0], dy = e.clientY - p[1], ids = Object.keys(ptrs);
      moved = Math.max(moved, Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]));     // how far from where the press began, so a shaky click still counts as a click
      ptrs[e.pointerId] = [e.clientX, e.clientY];
      if (ids.length === 2) {
        var a = ptrs[ids[0]], b = ptrs[ids[1]], dist = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pinch) C.zoomAt(null, pinch / dist);
        pinch = dist; C.pan(dx / 2, dy / 2); return;
      }
      if (!drag) return;
      if (drag.mode === 'play') play.move(e);
      else if (drag.mode === 'handle') drag.pend = at;
      else if (drag.mode === 'plane') { if (moved >= 5) drag.pend = at; }
      else if (drag.mode === 'pan') C.pan(dx, dy);
      else if (drag.mode === 'orbit' && (!drag.lazy || moved >= 5)) C.orbit(dx, dy);
    });
    /* one step of dragging a part: the last place the pointer reached, tried once per frame */
    function told(res) { store.hint(res.ok ? null : res.t, res.ok); showBlock(res.ok ? null : res.ids); }
    function flushDrag() {
      if (!drag || !drag.pend) return;
      var at = drag.pend;
      drag.pend = null; aim(at);
      if (drag.mode === 'handle') {
        var t = alongAxis(drag.h);
        if (t !== null) told(applyHandle(drag.h, t - drag.t0));
      } else if (drag.mode === 'plane') {
        if (!drag.live) { store.dragStart(); drag.live = true; }
        if (ray.ray.intersectPlane(drag.plane, tmp)) {
          var id = store.sel, v = [tmp.x - drag.p0[0], 0, tmp.z - drag.p0[2]];
          if (drag.face) {
            var fa = drag.face, da = tmp.getComponent(fa.a) - drag.p0[fa.a], dt = tmp.getComponent(fa.t) - drag.p0[fa.t];
            told(store.dragTo(function (n) { var q = D.find(n, id); q.on.s = Math.round((q.on.s + da) * 2) / 2; q.v = Math.round(((q.v || 0) + dt) * 2) / 2; }));
            return;
          }
          told(store.dragTo(function (n, A0) { var set = D.carried(n, A0, id); D.moveProfiles(n, set, D.snapDelta(A0, set, v)); }));
        }
      }
    }
    /* a light frame on the part under the pointer, and a cursor that says what a press will do */
    var ghostPend = null, hoverPend = null, spotLast = false;
    /* the terminal under the pointer, in the wiring tab */
    function spotAt(e, hit) {
      if (!store.wire.on || !/^(join|meter|fault|solo)$/.test(store.wire.view)) return null;
      if (hit === undefined) hit = ray.intersectObjects(partsG.children, true)[0];
      return wires.pick(e, el, cam, hit ? hit.distance : Infinity, touchy);
    }
    /* a click in the wiring tab: a terminal, a clip on the frame while a wire is being pulled, or a wire */
    function wireClick(e) {
      var W = store.wire, s = spotAt(e), hit, g, hw;
      if (s) { wires.clearHover(); store.wire.hi = null; store.wireTerminal(s.e); return true; }
      if (W.from && W.view !== 'solo') {
        hit = hitPart(); g = hit && hit.id && store.A.G[hit.id];
        if (g && (g.type === 'profile' || g.type === 'plate')) {
          var f = D.faceAt(g, hit.pt), q = hit.pt.slice(); q[f.k] += f.sg * 0.5;
          store.wireClip(hit.id, q);
        }
        return true;
      }
      hit = ray.intersectObjects(partsG.children, true)[0];
      if (tracing()) { hw = near(e, hit, touchy); if (!hw) { if (store.wire.hi) store.wire.hi = store.wire.sel = null; return false; } store.wirePick(hw.id); store.wire.hi = store.wire.sel; trace.redo(); dirty = true; return true; }
      hw = wires.hitWire(ray);
      if (hw && (!hit || hw.dist < hit.distance)) { store.wirePick(hw.id); return true; }
      return false;
    }
    /* the views where a wire lights up from end to end. On an electrical part only a wire that is really under the pointer counts, so that the part can still be chosen */
    function tracing() { return !!trace && store.wire.on && !store.build.on && /^(join|power|meter|fault|solo|what|run)$/.test(store.wire.view); }
    function near(e, hit, touch) {
      var q = trace.pick(e, hit, touch), o = hit && hit.object; if (!q) return null; while (o && !o.userData.id) o = o.parent;
      var g = o && store.A.G[o.userData.id]; return g && P.robotElec.kindOf(g.part) && (q.off > 0.6 || q.away > hit.distance) ? null : q;
    }
    function doHover(at) {
      aim(at);
      if (store.wire.on) {
        var h0 = ray.intersectObjects(partsG.children, true)[0] || null, sp = spotAt(at, h0), wi = !sp && !store.wire.from && tracing() ? near(at, h0) : null, ph = sp || wi ? null : hitPart();
        if (trace) trace.hover(wi ? wi.id : null);
        if (wi) { el.style.cursor = 'pointer'; if (spotLast) { wires.clearHover(); spotLast = false; } if (hoverId) { hoverId = null; clear(hoverG); } dirty = true; return; }
        if (sp || store.wire.from || spotLast) { wires.hover(sp, ph && ph.pt, orb.r); dirty = true; }
        spotLast = !!sp || !!store.wire.from;
        if (sp) { el.style.cursor = 'crosshair'; if (hoverId) { hoverId = null; clear(hoverG); } return; }
      }
      var h = hitHandle(), hit = h ? null : hitPart(), id = (hit && hit.id) || null;
      el.style.cursor = h ? 'grab' : id ? 'pointer' : '';
      if (id === hoverId) return;
      hoverId = id; clear(hoverG);
      if (id && id !== store.sel && store.A.G[id] && !store.A.G[id].bad) outline(store.A.G[id], hoverMat, hoverG);
      dirty = true;
    }
    function up(e) {
      var had = ptrs[e.pointerId];
      delete ptrs[e.pointerId]; pinch = 0;
      if (!had) return;
      if (play && play.on()) { if (drag && drag.mode === 'play') play.up(e); drag = null; return; }
      flushDrag(); showBlock(null);
      if (drag && drag.live) { store.dragEnd(); store.hint(null); }
      else if (drag && drag.mode === 'rot') { if (moved < 10) store.rotate(drag.h.k, e.shiftKey ? -1 : 1); }
      else if (moved < 8 && (!drag || drag.mode !== 'pinch') && e.button === 0) {
        if (rig) { /* nothing is picked while the robot drives */ }
        else if (store.picking) { aim(e); var ph = hitPart(); store.pickDone(ph && ph.id ? ph.id : null); }      // choosing the part another part is attached to
        else if (store.tool) clickTool(e);
        else if (store.wire.on && (aim(e), wireClick(e))) { /* done in the wiring tab */ }
        else { aim(e); var hit = hitPart(); focusIds = []; store.select(hit && hit.id ? hit.id : null); }
      }
      drag = null;
    }
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', function (e) { delete ptrs[e.pointerId]; pinch = 0; if (drag && drag.mode === 'play') play.cancel(); if (drag && drag.live) store.dragEnd(); drag = null; showBlock(null); });
    el.addEventListener('pointerleave', function () {
      ghostPend = hoverPend = null; if (trace) trace.hover(null);
      if (store.tool) { clear(ghostG); dirty = true; }
      if (hoverId) { hoverId = null; clear(hoverG); dirty = true; }
      showBlock(null); el.style.cursor = '';
    });
    /* the wheel zooms towards what is under the pointer: a part, or the ground */
    el.addEventListener('wheel', function (e) {
      e.preventDefault(); aim(e);
      var hit = hitPart();
      C.zoomAt(hit ? new THREE.Vector3(hit.pt[0], hit.pt[1], hit.pt[2]) : null, e.deltaY > 0 ? 1.1 : 0.9);
    }, { passive: false });
    /* a double click brings the part to the middle of the view; on the ground it shows the whole robot */
    el.addEventListener('dblclick', function (e) {
      if (store.tool || (play && play.on())) return;
      aim(e);
      var hit = hitPart();
      if (hit && hit.id) focus([hit.id], true); else C.animateTo(fitView());
    });
    el.tabIndex = 0;
    if (store.label) el.setAttribute('aria-label', store.label);

    /* ---------- turning ---------- */
    function spin() {
      var A = store.A, bodies = A.drive.bodies;
      /* switched on in the wiring tab: every train turns the way its own motor is wired */
      function ratio(body) { var b = bodies[body], r = b && b.rpm ? b.rpm / RB.MOTOR_RPM : 0; return store.motorDir ? r * (b && b.motor && A.G[b.motor] ? (store.motorPhase ? (store.motorPhase[b.motor] || 0) / (theta || 1) : store.motorDir[b.motor] || 0) * (A.G[b.motor].out || 1) : 0) : r; }
      Object.keys(byId).forEach(function (id) {
        var m = byId[id], gg = A.G[id], zc = gg && gg.c ? gg.c[2] : gg && gg.A && gg.A.c ? gg.A.c[2] : 0;
        var th = rig ? sideT[zc >= 0 ? '1' : '-1'] : theta;       // on a drive each side of the robot turns at its own pace
        m.userData.spins.forEach(function (s) {
          var r = s.body ? ratio(s.body) : 0;
          if (s.chain) { var cg = A.G[s.chain]; r = cg && !cg.bad ? -ratio(cg.A.body) * cg.A.rp / A.G[id].rp : 0; }
          s.obj.rotation.z = -th * r * s.sgn;
        });
        if (m.userData.chain) m.userData.chain.lay(th * ratio(m.userData.chain.body) * m.userData.chain.rp);
      });
    }

    function size() {
      var w = host.clientWidth, h = host.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false); kit.look.size(h * renderer.getPixelRatio(), renderer.getPixelRatio()); cam.aspect = w / h; cam.updateProjectionMatrix(); dirty = true;
    }
    if (window.ResizeObserver) new ResizeObserver(size).observe(host); else window.addEventListener('resize', size);

    /* one picture. The shadows are worked out again only when something moved, not when the student only looks around.
       A weak device gets fewer pixels first, and after that no lines while the view moves; they come back when it rests */
    var tired = 0, weak = 0, went = false, bare = false;
    function paint(gap) {
      var go = dirty || turned || glow;
      if (!go && !bare) { went = false; return; }
      if (went && go) { tired = gap > 62 ? tired + 1 : Math.max(0, tired - 1); if (tired > 24 && weak < 2) { weak++; tired = 0; if (weak === 1) { renderer.setPixelRatio(Math.max(1, renderer.getPixelRatio() * 0.7)); size(); } } }
      if (weak > 1 && turned !== bare) { bare = turned; kit.look.show(!bare); }
      if (dirty) renderer.shadowMap.needsUpdate = true;
      if (mover) mover.render(renderer);
      renderer.render(scene, cam); if (trace) trace.names(); if (dmm) dmm.render(renderer); dirty = turned = glow = false; went = go;
    }

    var last = performance.now();
    function frame(now) {
      if (!host.isConnected) { if (P.robotSound) P.robotSound.quiet(); if (mover) mover.dispose(); if (trace) trace.dispose(); if (dmm) dmm.dispose(); wires.dispose(); kit.dispose(); renderer.dispose(); return; }       // the page was left
      var gap = now - last, dt = Math.min(0.05, gap / 1000); last = now;
      if (rig) { jointT += dt; driveStep(dt); spin(); applyJoints(); if (rig.dl !== undefined) steerAt(rig.dl); dirty = true; }
      else if (store.motorDir) {
        theta += dt * 3.2;
        if (store.motorPhase) Object.keys(store.motorDir).forEach(function (m) { store.motorPhase[m] = (store.motorPhase[m] || 0) + dt * 3.2 * store.motorDir[m]; });        // a speed that changes: every motor keeps its own angle
        spin(); dirty = true;
      }
      else if (store.run) { jointT += dt; theta += dt * 3.2; spin(); applyJoints(); dirty = true; }
      if (P.robotSound) P.robotSound.frame(store.wire.on ? store.motorDir : null, store.wireLab && store.wireLab.stall());
      C.tick(now);
      flushDrag();
      if (mover && mover.tick(now)) dirty = true;
      if (trace && trace.tick(now)) glow = true;
      if (wires.tick(now)) glow = true;                 // the current runs in the wires
      if (dmm && dmm.tick(now)) glow = true;
      var t = play && play.tick(now); if (t === 'glow') glow = true; else if (t) dirty = true;
      if (ghostPend) { var ga = ghostPend; ghostPend = null; if (store.tool) showGhost(ga); }
      if (hoverPend) { var ha = hoverPend; hoverPend = null; if (!store.tool && !rig && !Object.keys(ptrs).length) doHover(ha); }
      paint(gap);
      requestAnimationFrame(frame);
    }
    /* ---------- building with the hands (robot-play.js) ---------- */
    var glassIds = null, glassMat = new THREE.MeshStandardMaterial({ color: 0xc9d6de, transparent: true, opacity: 0.22, depthWrite: false, roughness: 0.4 });
    function glassy() { if (!glassIds) return; glassIds.forEach(function (id) { var m = byId[id]; if (m) m.traverse(function (o) { if (o.isMesh && !o.userData.line) { o.material = glassMat; o.castShadow = false; } }); }); }
    if (P.robotPlay) play = P.robotPlay(THREE, {
      scene: scene, cam: cam, C: C, kit: kit, store: store, el: el, aim: aim, ray: ray, fitTo: fitTo, free: freeArea, tie: tieMesh, tube: wires.tube, wires: wires.draw,
      boxFor: function (g) { return boxFor(g, store.A); }, refresh: function () { refresh(); }, dirty: function () { dirty = true; },
      /* what is on the bench stands somewhere else than in the model */
      table: function (W) { [partsG, boltsG, marksG, wires.group].forEach(function (g) { g.matrixAutoUpdate = false; if (W) g.matrix.copy(W); else g.matrix.identity(); g.matrixWorldNeedsUpdate = true; if (!W && g !== wires.group) g.matrixAutoUpdate = true; }); },
      glass: function (ids) { var had = glassIds; glassIds = ids; boltsG.visible = !ids; if (ids) glassy(); else if (had) refresh(); dirty = true; },
      path: function (id) { var i = -1; store.d.wires.forEach(function (w, q) { if (w.id === id) i = q; }); return P.robotElec.route(store.d, store.A.G, store.d.wires[i], i); },
      wireBox: function (id) { return wires.box(id); }, focusWire: function (id) { api.focusWire(id); },
      /* turn one shaft once, and whatever hangs on it through the chains that are already on */
      spin: function (id, t) {
        var r = {}, grew = true, ang = (t < 0.5 ? 2 * t * t : 1 - Math.pow(2 - 2 * t, 2) / 2) * 2 * Math.PI, A = store.A; r[id] = 1;
        while (grew) { grew = false; store.d.parts.forEach(function (p) { var g = p.type === 'chain' && byId[p.id] && A.G[p.id]; if (!g || g.bad) return; if (r[g.A.body] !== undefined && r[g.B.body] === undefined) { r[g.B.body] = r[g.A.body] * g.A.rp / g.B.rp; grew = true; } else if (r[g.B.body] !== undefined && r[g.A.body] === undefined) { r[g.A.body] = r[g.B.body] * g.B.rp / g.A.rp; grew = true; } }); }
        Object.keys(byId).forEach(function (k) { var m = byId[k]; m.userData.spins.forEach(function (s) { if (s.body && r[s.body]) s.obj.rotation.z = -ang * r[s.body] * s.sgn; }); if (m.userData.chain && r[m.userData.chain.body]) m.userData.chain.lay(ang * r[m.userData.chain.body] * m.userData.chain.rp); });
        dirty = true;
      }
    });
    store.hands = play;
    size(); refresh();
    if (!C.restore()) C.jump(fitView());
    requestAnimationFrame(frame);

    api = {
      wiring: function () { if (mover) mover.sync(); wires.draw(); if (trace) trace.redo(); dirty = true; }, mover: mover, trace: trace,
      refresh: refresh, setView: setView, play: play, focus: function (ids) { focus(ids); }, fit: function () { C.animateTo(fitView()); },
      /* the selected part to the middle of the view, or the whole robot when nothing is selected */
      focusSel: function () { if (store.sel && store.A.G[store.sel]) focus([store.sel], true); else C.animateTo(fitView()); },
      look: function (f) {                             // a face of the view cube
        if (f === 'py') C.animateTo({ ph: VIEWS.top[1] }); else if (f === 'ny') C.animateTo({ ph: VIEWS.under[1] });
        else { var v = VIEWS[{ px: 'front', nx: 'back', pz: 'right', nz: 'left' }[f]]; C.animateTo({ th: v[0], ph: v[1] }); }
      },
      /* bring a wire to the middle of the view, seen from the side its terminals face */
      focusWire: function (id) {
        var b = wires.box(id), w = ((store.wireLab && store.wireLab.wires()) || store.d.wires || []).filter(function (x) { return x.id === id; })[0];
        if (!b || !w) return;
        var g = [w.a, w.b].map(function (e) { return store.A.G[e[0]]; }), on = g.filter(function (x) { return x && x.part.type === 'elec' && x.k !== 1; })[0], v = on && FACEV(on), both = g[0].part.on && g[1].part.on && g[0].part.on.id === g[1].part.on.id;
        C.animateTo(fitTo(b.lo, b.hi, v ? v[0] + (both ? 0.18 : 0.55) : orb.th, v ? v[1] - (both ? 0.08 : 0.4) : orb.ph, 44));
      },
      /* look at the electronics plate square on */
      facePart: function (id) {
        var g = store.A.G[id], b = g && !g.bad && g.box, v = g && FACEV(g);
        if (!b) return;
        return C.animateTo(fitTo(b.min, b.max, v ? v[0] + 0.22 : orb.th, v ? v[1] - 0.1 : orb.ph, 50));
      },
      focusPart: function (id) { focus([id], true); },
      /* the part of a building step, with some of what it sits on around it; `near`: the step is done on the table, so only its own parts matter */
      focusStep: function (ids, near) {
        var lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], any = false;
        ids.forEach(function (id) { var g = store.A.G[id], b = g && !g.bad && boxFor(g, store.A); if (!b) return; any = true; for (var k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], b.min[k]); hi[k] = Math.max(hi[k], b.max[k]); } });
        if (!any) return;
        /* from the side of the robot the part is on; a part on an upright face is seen from the side it faces */
        var g0 = ids.length < 40 && store.A.G[ids[0]], v = g0 && !g0.bad && g0.type !== 'profile' && FACEV(g0), left = (lo[2] + hi[2]) / 2 < -1;
        C.animateTo(fitTo(lo, hi, v ? v[0] + 0.4 : left ? Math.PI - 0.62 : 0.62, v ? v[1] - 0.2 : Math.min(orb.ph, 1.25), near ? 70 : 150));
      },
      zoom: function (f) { C.zoomBy(f); },
      /* where a part is on the screen (page pixels), for the tour's "show me"; null when it is not in front of the camera */
      toScreen: function (id) {
        var g = store.A.G[id], b = g && !g.bad && boxFor(g, store.A);
        if (!b) return null;
        var v = new THREE.Vector3((b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2).project(cam), r = el.getBoundingClientRect();
        return v.z > 1 ? null : { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
      },
      /* start a drive on the pad with this plan (the speed of each side), or stop it with no plan */
      drive: function (plan) { if (plan) driveStart(plan); else if (rig) driveStop(); },
      /* the pose sliders of the panel moved: put the joints where they say */
      pose: function () { applyJoints(); scene.updateMatrixWorld(true); dirty = true; },
      screenAxes: C.screenAxes,
      over: function (x, y) { return document.elementFromPoint(x, y) === el; },
      ghostAt: showGhost, dropAt: clickTool, clearGhost: function () { clear(ghostG); dirty = true; },
      chainPicked: function () { return chainFirst || (braceFirst ? 'brace' : null); },
      toolChanged: function () { chainFirst = null; measurePts = []; braceFirst = null; if (store.tool && store.tool.opts) delete store.tool.opts.a; clear(ghostG); clear(measureG); refresh(); },
      snapshot: function () { kit.look.show(true); renderer.shadowMap.needsUpdate = true; renderer.render(scene, cam); return el.toDataURL('image/png'); },
      /* a small picture of the view, for the list of saved designs */
      thumb: function () {
        renderer.shadowMap.needsUpdate = true; renderer.render(scene, cam);
        var c = document.createElement('canvas');
        c.width = 220; c.height = Math.max(1, Math.round(220 * el.height / (el.width || 1)));
        c.getContext('2d').drawImage(el, 0, 0, c.width, c.height);
        return c.toDataURL('image/jpeg', 0.7);
      },
      _free: freeArea, _dbg: { renderer: renderer, kit: kit, scene: scene, cam: cam, orb: orb, target: target, place: placeCam, el: el, byId: function () { return byId; } }
    };
    return api;
  };
})(window.PICO);
