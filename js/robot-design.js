/* The free-build workshop: the rules, with no drawing in this file.
   A design is { v, seq, parts: [...] }. There are two kinds of part:
   - free parts (profile, deck) carry their own position;
   - every other part hangs on another part through `on` (or `a`/`b`) and
     gets its position from it, so moving a parent carries its children.
   analyse(design) resolves every position and returns what is wrong:
   `blocks` (cannot exist in reality: the edit is refused) and `issues`
   (allowed while building, but the robot is not finished).
   Everything is axis-aligned and in centimetres. x = forward, y = up, z = across. */
(function (P) {
  'use strict';
  var RB = P.robot, RE = P.robotElec, RS = P.robotSheet, B = function (he, en) { return { he: he, en: en }; };
  var R = RB.R, PITCH = RB.PITCH, BEAR_H = RB.BEAR_H, pd = RB.pd;
  var AXI = { x: 0, y: 1, z: 2 }, AXN = ['x', 'y', 'z'], EPS = 0.06, LEG = 3.6;
  var BOXES = { battery: [25, 17, 20], control: [24, 15, 12] };     // along the profile, out from the face, across
  var MARGIN = { bearing: 6.35, motor: 5, battery: 2, control: 2, estop: 2.4, caster: 4, plate: 0, steer: 5, elec: 0.5 };
  var SLOT = { bearing: 1, motor: 1, battery: 1, control: 1, estop: 1, caster: 1, plate: 1, steer: 1, elec: 1 };      // elec: the electrical parts of robot-elec.js, each with its `kind`
  var KG = { profile: 0.016, bracket: 0.06, bearing: 0.7, shaft: 0.0247, wheel: 3.6, motor: 2.3, battery: 6.5, control: 1.5, estop: 0.1, coupling: 0.3, chain: 0.007, idler: 0.2, deck: 0.0006 };

  /* ---------- the choices a part can come in ---------- */
  /* profile sections: half the narrow side, half the wide side (cm), and kg per cm */
  var SECS = { '2020': { h: [1, 1], kg: 0.005 }, '2040': { h: [1, 2], kg: 0.009 }, '4040': { h: [2, 2], kg: 0.016 }, '4080': { h: [2, 4], kg: 0.029 } };
  /* wheels by rim size in inches: the radius follows the 12 inch wheel of the example robot */
  var WHEELS = [8, 10, 12, 14, 16];         // 14: the outside of a real 145/70-6 tyre
  /* swivel casters: wheel diameter in mm -> mounting height in cm */
  var CASTERS = { 75: { h: 10.5, kg: 0.35 }, 100: { h: 13, kg: 0.5 }, 125: { h: 16, kg: 0.75 }, 200: { h: 24.5, kg: 1.6 } };
  /* motors: speed at the output shaft, power, weight, and size compared with the MY1016Z */
  var MOTORS = {
    my1016: { name: B('MY1016Z, 24V, 250W, 75 סל"ד', 'MY1016Z, 24 V, 250 W, 75 rpm'), rpm: 75, w: 250, kg: 2.3, s: 1, v: 24 },
    fast: { name: B('מנוע מהיר, 24V, 250W, 150 סל"ד', 'Fast motor, 24 V, 250 W, 150 rpm'), rpm: 150, w: 250, kg: 2.3, s: 1, v: 24 },
    strong: { name: B('מנוע חזק, 24V, 500W, 90 סל"ד', 'Strong motor, 24 V, 500 W, 90 rpm'), rpm: 90, w: 500, kg: 3.8, s: 1.2, v: 24 },
    small: { name: B('מנוע קטן JGB37-520, 12V, 100 סל"ד', 'Small JGB37-520 motor, 12 V, 100 rpm'), rpm: 100, w: 5, kg: 0.2, s: 0.4, v: 12 }
  };
  /* pillow block bearings by bore (mm): shaft centre above the mounting face (cm), and a scale for the drawing */
  var BEARS = { 12: { name: 'UCP201', h: 3.02, kg: 0.55 }, 20: { name: 'UCP204', h: 3.33, kg: 0.7 }, 25: { name: 'UCP205', h: 3.65, kg: 0.85 } };
  function boreOf(p) { return BEARS[p.dia] ? +p.dia : 20; }
  /* HTD 5M timing belts: 5 mm a tooth. A pulley's pitch radius follows from its tooth count */
  var BELT_PITCH = 0.5;
  function pulleyR(n) { return n * BELT_PITCH / (2 * Math.PI); }
  /* a rubber track over two wheels: how thick it is, and its weight per cm */
  var TRACK_T = 0.8;
  function secOf(p) { return SECS[p.sec] ? p.sec : '4040'; }
  function motorOf(p) { return MOTORS[p.model] || MOTORS.my1016; }
  function wheelR(p) { return R * (WHEELS.indexOf(p.d) >= 0 ? p.d : 12) / 12; }
  function wheelW(p) { return p.d === 14 ? 13.5 : RB.TIRE_W * wheelR(p) / R; }      // the real 145/70-6 tyre is 135 mm wide
  /* the half sizes of a profile's box. A rectangular section stands with its wide side along `wide`
     (by default upright, or along x when the profile itself is upright). A corner cube is a cube. */
  function profH(p) {
    var s = SECS[secOf(p)].h, k = AXI[p.ax], h = [s[0], s[0], s[0]];
    if (p.cube) return h;
    if (s[1] !== s[0]) h[p.wide && AXI[p.wide] !== k ? AXI[p.wide] : (k === 1 ? 0 : 1)] = s[1];
    h[k] = p.len / 2;
    return h;
  }

  /* the size of a battery bought for the robot: the data sheet and the shop page of the same battery disagree, so both are here */
  var BATS = { data: [21.3, 13.8, 22.9], page: [19.2, 16.2, 17.1] };
  function unit(k, s) { var v = [0, 0, 0]; v[k] = s; return v; }
  function cross3(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  /* an electrical part on a face: `size` is its model's x, y, z (z out of the face), turned by quarter turns.
     Returns its box, and the frame its terminals and its drawing are placed in */
  function elecGeo(s, size, turn, v) {
    var q = ((turn || 0) % 4 + 4) % 4, ez = unit(s.k, s.sg), ey = unit(s.t, 1), ex = cross3(ey, ez), b = s.b.slice(), h = [0, 0, 0], c;
    for (var i = 0; i < q; i++) { var ox = ex; ex = ey; ey = [-ox[0], -ox[1], -ox[2]]; }
    b[s.t] += v || 0;
    h[s.a] = size[q % 2 ? 1 : 0] / 2; h[s.t] = size[q % 2 ? 0 : 1] / 2; h[s.k] = size[2] / 2;
    c = b.slice(); c[s.k] += s.sg * size[2] / 2;
    return { c: c, a: s.a, k: s.k, sg: s.sg, t: s.t, base: b, ex: ex, ey: ey, ez: ez, h: h, box: boxOf(c, h) };
  }
  /* a battery always stands upright, whatever face holds it */
  /* a part that was measured in reality: its model is stretched to the real size, together with the places of its terminals */
  function toReal(g, f) {
    if (!f) return g;
    function by(u, k) { return u.map(function (z) { return z * k; }); }
    g.ex = by(g.ex, f[0]); g.ey = by(g.ey, f[1]); g.ez = by(g.ez, f[2]);
    return g;
  }
  /* the size of a part in cm: as measured (design.meas, in mm), else as in the catalogue; and the stretch between them */
  function realSize(d, kind, size) {
    var m = d.meas && d.meas[kind], base = RE.KINDS[kind].size, out = (size || base).slice();
    if (m) ['l', 'w', 'h'].forEach(function (k, i) { if (m[k] > 0) out[i] = m[k] / 10; });
    var f = out.map(function (v, i) { return v / base[i]; });
    return { size: out, f: f.every(function (v) { return Math.abs(v - 1) < 1e-6; }) ? null : f };
  }
  function uprightGeo(s, size, turn, v) {
    var b = s.b.slice(), h = [0, 0, 0], lat = s.k === 1 ? (s.a === 1 ? 0 : s.a) : 2 - s.k, dep = 2 - lat, c;
    b[s.t] += v || 0;
    h[1] = size[2] / 2; h[lat] = size[turn % 2 ? 1 : 0] / 2; h[dep] = size[turn % 2 ? 0 : 1] / 2;
    c = b.slice(); c[s.k] += s.sg * h[s.k];
    var ez = [0, 1, 0], ex = unit(turn % 2 ? dep : lat, 1), ey = cross3(ez, ex), base = c.slice(); base[1] -= h[1];
    return { c: c, a: s.a, k: s.k, sg: s.sg, t: s.t, base: base, ex: ex, ey: ey, ez: ez, h: h, box: boxOf(c, h) };
  }

  var NAMES = {
    profile: B('פרופיל', 'profile'), bracket: B('זווית', 'bracket'), bearing: B('מיסב', 'bearing'), shaft: B('ציר', 'shaft'),
    sprocket: B('גלגל שיניים', 'sprocket'), wheel: B('גלגל', 'wheel'), motor: B('מנוע', 'motor'), chain: B('שרשרת', 'chain'),
    idler: B('גלגל מתיחה', 'idler'), battery: B('מצבר', 'battery'), control: B('קופסת בקרה', 'control box'), estop: B('לחצן חירום', 'emergency stop'), deck: B('משטח', 'deck'), coupling: B('מצמד', 'coupling'),
    plate: B('פלטה', 'plate'), caster: B('גלגל מסתובב', 'caster'), shape: B('חלק חופשי', 'free part'), label: B('תווית', 'label'), brace: B('פרופיל אלכסוני', 'diagonal profile'),
    track: B('זחל', 'track'), mount: B('תושבת מנוע', 'motor bracket'), tray: B('מגש מצבר', 'battery tray'), guard: B('מגן שרשרת', 'chain guard'), cover: B('מכסה אלקטרוניקה', 'electronics cover'), steer: B('גלגל היגוי', 'steered wheel'), elec: B('רכיב חשמלי', 'electrical part')
  };
  var KINDN = {
    'guard-top': B('מגן לגלגל השיניים של המנוע', 'guard over the motor sprocket'), 'guard-low': B('מגן שרשרת תחתון', 'lower chain guard'), 'guard-lid': B('מגן שרשרת עליון', 'upper chain guard'),
    'cover-base': B('פס מעברי כבלים', 'cable entry strip'), 'cover-lid': B('מכסה שקוף', 'clear cover')
  };
  /* a free part ("shape") is a box or a cylinder of any size, colour, name and weight, for whatever the parts box
     does not have: a tool, a tank, a cover, a sensor. It stands where it is put and does not block other parts.
     Half sizes of its box, or null when a size is out of range */
  function shapeH(p) {
    function ok(v) { return v >= 0.2 && v <= 300; }
    if (p.kind === 'cyl') {
      if (!ok(p.d) || !ok(p.len)) return null;
      var h = [p.d / 2, p.d / 2, p.d / 2];
      h[AXI[p.ax] === undefined ? 1 : AXI[p.ax]] = p.len / 2;
      return h;
    }
    return p.s && p.s.length === 3 && p.s.every(ok) ? [p.s[0] / 2, p.s[1] / 2, p.s[2] / 2] : null;
  }

  /* ---------- turning at any angle ----------
     Only two kinds of part leave the right angles: a free part, which keeps `rot`, its turn about x, y and z in
     degrees (applied in that order, like THREE's default Euler order), and a brace, a diagonal profile that
     keeps `yaw` and `pitch`. Everything else in the workshop stays axis-aligned. */
  var RAD = Math.PI / 180;
  function rotM(k, deg) {
    var c = Math.cos(deg * RAD), s = Math.sin(deg * RAD);
    return k === 0 ? [[1, 0, 0], [0, c, -s], [0, s, c]] : k === 1 ? [[c, 0, s], [0, 1, 0], [-s, 0, c]] : [[c, -s, 0], [s, c, 0], [0, 0, 1]];
  }
  function mulM(a, b) { return [0, 1, 2].map(function (i) { return [0, 1, 2].map(function (j) { return a[i][0] * b[0][j] + a[i][1] * b[1][j] + a[i][2] * b[2][j]; }); }); }
  function eulerM(r) { return mulM(mulM(rotM(0, r[0]), rotM(1, r[1])), rotM(2, r[2])); }
  function mEuler(m) {
    var y = Math.asin(Math.max(-1, Math.min(1, m[0][2]))), x, z;
    if (Math.abs(m[0][2]) < 0.9999999) { x = Math.atan2(-m[1][2], m[2][2]); z = Math.atan2(-m[0][1], m[0][0]); } else { x = Math.atan2(m[2][1], m[1][1]); z = 0; }
    return [x, y, z].map(function (v) { return Math.round(v / RAD * 100) / 100 || 0; });
  }
  function hasRot(p) { return !!(p.rot && (p.rot[0] || p.rot[1] || p.rot[2])); }
  /* the half sizes of the upright box around a turned box */
  function turnedH(h, rot) {
    var m = eulerM(rot);
    return [0, 1, 2].map(function (i) { return Math.abs(m[i][0]) * h[0] + Math.abs(m[i][1]) * h[1] + Math.abs(m[i][2]) * h[2]; });
  }
  /* a brace: its direction from yaw (about the upright axis, from x towards z) and pitch (up from level) */
  function braceDir(p) {
    var cp = Math.cos((p.pitch || 0) * RAD);
    return [cp * Math.cos((p.yaw || 0) * RAD), Math.sin((p.pitch || 0) * RAD), cp * Math.sin((p.yaw || 0) * RAD)];
  }
  function setBraceDir(p, v) {
    var len = Math.hypot(v[0], v[1], v[2]) || 1;
    p.pitch = Math.round(Math.asin(Math.max(-1, Math.min(1, v[1] / len))) / RAD * 100) / 100 || 0;
    p.yaw = Math.round(Math.atan2(v[2], v[0]) / RAD * 100) / 100 || 0;
  }
  function braceR(p) { return SECS[p.sec === '2020' ? '2020' : '4040'].h[0]; }
  /* where an end of a joined diagonal is: on face `f` of profile g, `s` from its middle along it. Null when off the profile */
  function braceEnd(g, e) {
    if (!e) return null;
    if (typeof e.f !== 'string') {                  // on the centre line of the profile: the diagonal lies in the plane of the frame
      if (Math.abs(+e.s || 0) > g.len / 2 + 1e-6) return null;
      var cl = g.c.slice(); cl[g.ax] += +e.s || 0;
      return cl;
    }
    var f = face(e.f), c = g.c.slice(), s = +e.s || 0;
    if (f.k === g.ax) s = 0; else if (Math.abs(s) > g.len / 2 + 1e-6) return null;
    c[g.ax] += s; c[f.k] += f.sg * g.h[f.k];
    return c;
  }
  /* where the line of a diagonal leaves a profile's box, going from `from` towards `to`: there it is cut, flush with the profile */
  function exitAt(box, from, to) {
    var d = [to[0] - from[0], to[1] - from[1], to[2] - from[2]], t = 1;
    for (var k = 0; k < 3; k++) if (Math.abs(d[k]) > 1e-9) t = Math.min(t, ((d[k] > 0 ? box.max[k] : box.min[k]) - from[k]) / d[k]);
    t = Math.max(0, t);
    return [from[0] + d[0] * t, from[1] + d[1] * t, from[2] + d[2] * t];
  }
  /* the place for an end of a diagonal on profile g, near the pointer. It snaps, within 3 cm, to the middle and the ends of the
     profile, to where other profiles meet it, and, for the second end (`from` = the first end), to angles of 30, 45 and 60
     degrees with the profile. Returns { id, s, why } with why = what it snapped to */
  function braceSpot(G, g, pt, from) {
    var raw = pt[g.ax] - g.c[g.ax], half = g.len / 2, cands = [[0, 'mid'], [half - 2, 'end'], [-half + 2, 'end']];
    Object.keys(G || {}).forEach(function (id) {
      var o = G[id];
      if (id === g.id || o.bad || o.type !== 'profile' || !overlap(o.box, g.box, -0.1)) return;
      cands.push([o.c[g.ax] - g.c[g.ax], 'meet']);
    });
    if (from) {                                     // the angle with this profile: tan(angle) = distance off its line / distance along it
      var w = [g.c[0] - from[0], g.c[1] - from[1], g.c[2] - from[2]], a = w[g.ax], off = Math.sqrt(Math.max(0, w[0] * w[0] + w[1] * w[1] + w[2] * w[2] - a * a));
      if (off > 1) [30, 45, 60].forEach(function (deg) { var along = off / Math.tan(deg * RAD); cands.push([along - a, deg]); cands.push([-along - a, deg]); });
    }
    var best = snap(raw), why = null, bd = 3;
    cands.forEach(function (c) { if (Math.abs(c[0]) <= half + 1e-6 && Math.abs(c[0] - raw) < bd) { bd = Math.abs(c[0] - raw); best = Math.round(c[0] * 100) / 100; why = c[1]; } });
    return { id: g.id, s: Math.max(-half, Math.min(half, best)), why: why };
  }
  var MSG = {
    noParent: B('החלק שאליו היה מחובר החלק הזה כבר לא קיים.', 'The part this was attached to no longer exists.'),
    endFace: B('החלק הזה מתחבר רק לפאה עם חריץ, ולא לקצה של הפרופיל.', 'This mounts on a slotted face, not on the end of the profile.'),
    offProfile: B('החלק חורג מקצה הפרופיל.', 'The part runs past the end of the profile.'),
    shaftOut: B('הציר יצא מהמיסב שאמור להחזיק אותו.', 'The shaft has left the bearing that holds it.'),
    sprOut: B('גלגל השיניים חורג מקצה הציר.', 'The sprocket runs past the end of the shaft.'),
    teeth: B('מספר השיניים חייב להיות בין 9 ל-45.', 'The tooth count must be between 9 and 45.'),
    noJoint: B('זווית מתחברת רק בפינה שבין שני פרופילים שנוגעים זה בזה.', 'A bracket only fits in the corner between two touching profiles.'),
    plane: B('שני גלגלי השיניים אינם באותו מישור, ושרשרת לא יכולה להתעקם הצידה.', 'The two sprockets are not in the same plane. A chain does not bend sideways.'),
    sameShaft: B('שני גלגלי השיניים יושבים על אותו ציר.', 'Both sprockets sit on the same shaft.'),
    tooClose: B('גלגלי השיניים קרובים מדי, והשיניים שלהם נוגעות זו בזו.', 'The sprockets are too close: their teeth touch.'),
    sprBusy: B('על כל גלגל שיניים יכולה לשבת רק שרשרת אחת.', 'One sprocket carries only one chain.'),
    ground: B('החלק יורד אל מתחת לקרקע.', 'The part goes below the ground.'),
    size: B('המידה הזו אינה מותרת.', 'That size is not allowed.'),
    needProfile: B('החלק הזה מתחבר לפאה של פרופיל.', 'This part mounts on the face of a profile.'),
    needBearing: B('ציר צריך להיות מושחל דרך מיסב.', 'A shaft slides through a bearing.'),
    bearingFull: B('במיסב הזה כבר יש ציר.', 'This bearing already has a shaft.'),
    needShaft: B('גלגל שיניים חייב לשבת על ציר, או על ציר של מנוע.', 'A sprocket must sit on a shaft, or on a motor shaft.'),
    wheelShaft: B('גלגל מורכב על הקצה של ציר.', 'A wheel mounts on the end of a shaft.'),
    profFree: B('הניחו את הפרופיל על הקרקע או על פרופיל אחר.', 'Put a profile on the ground or on another profile.'),
    deckTop: B('משטח מניחים על הפאה העליונה של פרופיל.', 'A deck goes on the top face of a profile.'),
    needChain: B('גלגל מתיחה מתחבר לשרשרת.', 'An idler goes on a chain.'),
    needSprocket: B('שרשרת מחברת שני גלגלי שיניים.', 'A chain joins two sprockets.'),
    hasChildren: B('יש חלקים שמחוברים לפרופיל הזה. הסירו אותם לפני שאתם מסובבים אותו.', 'Parts are attached to this profile. Remove them before turning it.'),
    rotTied: B('אי אפשר לסובב את החלק, כי הוא קשור לחלק שנשאר במקומו (שרשרת, זווית או ציר).', 'Cannot turn this: a part that turns is tied to a part that stays (a chain, a bracket or a shaft).'),
    needCoupling: B('מצמד מחבר ציר של מנוע לציר אחר. לחצו על מנוע ועל ציר.', 'A coupling joins a motor shaft to another shaft: click a motor and a shaft.'),
    coupAxis: B('הציר והמנוע אינם פונים לאותו כיוון, ומצמד מחבר רק צירים שנמצאים על אותו קו.', 'The shaft and the motor do not point the same way. A coupling only joins shafts on one line.'),
    coupSide: B('הציר נמצא מאחורי המנוע. הפכו את כיוון המנוע ("הפוך כיוון"), או העבירו אותו לצד השני.', 'The shaft is behind the motor. Flip the motor ("Flip direction"), or move it to the other side.'),
    coupFar: B('הציר רחוק מדי מהמנוע, כי המנוע יכול לזוז לכל היותר 15 ס"מ לאורך הציר שלו. קרבו אותם זה לזה.', 'The shaft is too far from the motor: the motor moves at most 15 cm along its shaft. Bring them closer.'),
    coupAlign: B('הציר של המנוע והציר השני כבר אינם על אותו קו, ולכן המצמד לא מחזיק.', 'The motor shaft and the shaft are no longer on one line, so the coupling does not hold.'),
    coupGap: B('קצה הציר יצא מהמצמד.', 'The end of the shaft has left the coupling.'),
    motorBusy: B('על הציר של המנוע כבר יש גלגל שיניים או מצמד.', 'The motor shaft already carries a sprocket or a coupling.'),
    coupFull: B('במצמד הזה כבר יש ציר.', 'This coupling already holds a shaft.'),
    coupNoMotor: B('אין מנוע שאפשר ליישר מול הציר הזה. גררו את המצמד אל אחד המנועים.', 'No motor can be lined up with this shaft. Drag the coupling onto a motor.'),
    shaftBusy: B('הקצה הזה של הציר כבר מחובר למצמד.', 'This end of the shaft is already coupled.'),
    rotDeck: B('המשטח תמיד נשאר אופקי, ולכן אפשר לסובב אותו רק סביב הציר האנכי.', 'A deck stays level. It only turns about the upright axis.'),
    plateFace: B('על פלטה מרכיבים חלקים רק בצד החיצוני שלה, לא בצד שצמוד לפרופיל ולא בשוליים.', 'Parts mount on the outer face of a plate, not on the side against the profile or on its edges.'),
    plateOn: B('פלטה מתחברת לפאה של פרופיל.', 'A plate mounts on the face of a profile.'),
    casterDown: B('גלגל מסתובב מתחבר רק לפאה התחתונה של פרופיל או של פלטה.', 'A caster mounts only on the bottom face of a profile or a plate.'),
    bore: B('הקדח של המיסב לא מתאים לקוטר של הציר. כל המיסבים של ציר אחד חייבים להיות באותו קוטר.', 'The bearing bore does not fit the shaft diameter. All the bearings of one shaft must have the same bore.'),
    pulleyTeeth: B('לגלגל רצועה יש בין 12 ל-72 שיניים.', 'A belt pulley has between 12 and 72 teeth.'),
    beltMix: B('רצועה עוברת רק על גלגלי רצועה, ושרשרת רק על גלגלי שיניים של שרשרת.', 'A belt runs only on belt pulleys, and a chain only on chain sprockets.'),
    needPulley: B('רצועה מחברת שני גלגלי רצועה.', 'A belt joins two belt pulleys.'),
    needWheel: B('זחל עובר על שני גלגלים באותו צד של הרובוט.', 'A track runs over two wheels on the same side of the robot.'),
    trackPlane: B('שני הגלגלים חייבים להיות באותו מישור ובאותו גודל, כדי שהזחל יעבור עליהם ישר.', 'The two wheels must be in the same plane and the same size, so the track runs straight over them.'),
    trackBusy: B('על הגלגל הזה כבר עובר זחל.', 'A track already runs over this wheel.'),
    braceHit: B('הפרופיל האלכסוני עובר דרך חלק אחר.', 'The diagonal profile passes through another part.'),
    braceTied: B('אפשר להטות רק פרופיל שאין עליו חלקים, זוויות או פרופילים מחוברים. הסירו אותם קודם.', 'Only a profile with no parts, brackets or joined profiles on it can be tilted. Remove them first.'),
    attachNo: B('רק חלק שעומד בפני עצמו (פרופיל, חלק חופשי, אלכסון, משטח או תווית) אפשר לחבר לחלק אחר.', 'Only a part that stands on its own (a profile, a free part, a diagonal, a deck or a label) can be attached to another part.'),
    attachLoop: B('אי אפשר לחבר חלק לעצמו, או לחלק שכבר מחובר אליו.', 'A part cannot be attached to itself, or to a part that is already attached to it.'),
    braceFirst: B('לחצו קודם על מקום בפרופיל שבו האלכסון מתחיל.', 'First click the place on a profile where the diagonal starts.'),
    braceTwo: B('את הקצה השני של האלכסון מחברים לפרופיל אחר.', 'The other end of the diagonal goes on another profile.'),
    braceSame: B('שני הקצוות של האלכסון חייבים להיות על שני פרופילים שונים.', 'The two ends of the diagonal must be on two different profiles.'),
    braceLen: B('אורך האלכסון חייב להיות בין 4 ל-300 ס"מ.', 'The diagonal must be between 4 and 300 cm long.'),
    cubeLen: B('לקובייה יש מידה קבועה. כדי לשנות אותה, בחרו חתך אחר.', 'A corner cube has a fixed size. Choose another section to change it.')
  };

  /* what a part is called in a message: an electrical part by its own name */
  function nameOf(g) { var p = g.part; if (p && (p.type === 'guard' || p.type === 'cover')) return KINDN[p.type + '-' + p.kind] || NAMES[p.type]; return p && p.type === 'elec' && RE.KINDS[p.kind] ? RE.KINDS[p.kind].name : NAMES[g.type]; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function snap(v, g) { g = g || 0.5; return Math.round(v / g) * g; }
  function face(f) { return { k: AXI[f.charAt(1)], sg: f.charAt(0) === '-' ? -1 : 1 }; }
  function faceStr(k, sg) { return (sg < 0 ? '-' : '+') + AXN[k]; }
  function boxOf(c, h) { return { min: [c[0] - h[0], c[1] - h[1], c[2] - h[2]], max: [c[0] + h[0], c[1] + h[1], c[2] + h[2]] }; }
  function centre(b) { return [(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2]; }
  function overlap(a, b, e) { for (var k = 0; k < 3; k++) if (Math.min(a.max[k], b.max[k]) - Math.max(a.min[k], b.min[k]) <= e) return false; return true; }
  /* do two solid parts share space? Round parts (shaft, sprocket, wheel) are tested as circles, not as their boxes */
  /* a corner bracket is a triangle, not a box: test the other part against the real wedge */
  function wedge(br, o, e) {
    var c = br.c, d1 = br.d1, d2 = br.d2, t = 3 - d1.k - d2.k, lg = LEG * (br.sz || 1), th = 1.7 * (br.sz || 1);
    function lo(dd) { return Math.max(0, dd.sg > 0 ? o.box.min[dd.k] - c[dd.k] : c[dd.k] - o.box.max[dd.k]); }
    if (!o.rad) return lo(d1) + lo(d2) < lg - e;
    var cyls = o.type === 'sprocket' ? [[o.rad, 0.36], [1.9, 1]] : [[o.rad, (o.box.max[o.axis] - o.box.min[o.axis]) / 2]], i = (o.axis + 1) % 3, j = (o.axis + 2) % 3, p = [0, 0, 0];
    for (var n = 0; n < cyls.length; n++) for (var iz = -2; iz <= 2; iz++) for (var ir = 1; ir <= 4; ir++) for (var ia = 0; ia < 32; ia++) {
      var rr = cyls[n][0] * ir / 4, an = ia * Math.PI / 16;
      p[o.axis] = o.c[o.axis] + cyls[n][1] * iz / 2; p[i] = o.c[i] + rr * Math.cos(an); p[j] = o.c[j] + rr * Math.sin(an);
      var u = (p[d1.k] - c[d1.k]) * d1.sg, v = (p[d2.k] - c[d2.k]) * d2.sg;
      if (u > e && v > e && u + v < lg - e && Math.abs(p[t] - c[t]) < th - e) return true;
    }
    return false;
  }
  function hits(a, b, e) {
    if (!overlap(a.box, b.box, e)) return false;
    var k, dd = 0, q;
    if ((a.type === 'bracket') !== (b.type === 'bracket')) return a.type === 'bracket' ? wedge(a, b, e) : wedge(b, a, e);
    if (a.rad && b.rad && a.axis === b.axis) {
      for (k = 0; k < 3; k++) if (k !== a.axis) dd += (a.c[k] - b.c[k]) * (a.c[k] - b.c[k]);
      return Math.sqrt(dd) < a.rad + b.rad - e;
    }
    var r = a.rad ? a : b.rad ? b : null, o = r === a ? b : a;
    if (!r) return true;
    for (k = 0; k < 3; k++) if (k !== r.axis) { q = Math.max(o.box.min[k], Math.min(r.c[k], o.box.max[k])) - r.c[k]; dd += q * q; }
    return Math.sqrt(dd) < r.rad - e;
  }
  /* what a part hangs on: its mount (`on`, or `a`/`b`), and for a part that stands free, the part it was
     attached to (`par`). An attached part is moved, turned, animated and deleted with its parent. */
  function parents(p) { var out = p.on ? [p.on.id] : (p.a && typeof p.a === 'string' ? [p.a, p.b] : []); return p.par ? out.concat([p.par]) : out; }
  function newDesign() { return { v: 1, seq: 0, parts: [] }; }
  function push(d, part) { part.id = (part.type === 'chain' ? 'c' : 'p') + (++d.seq); d.parts.push(part); return part.id; }
  function find(d, id) { for (var i = 0; i < d.parts.length; i++) if (d.parts[i].id === id) return d.parts[i]; return null; }

  /* which face of a box a point lies on */
  function faceAt(g, pt) {
    var c = centre(g.box), best = 0, bv = -1;
    for (var k = 0; k < 3; k++) { var v = Math.abs(pt[k] - c[k]) / ((g.box.max[k] - g.box.min[k]) / 2 || 1); if (v > bv) { bv = v; best = k; } }
    return { k: best, sg: pt[best] >= c[best] ? 1 : -1 };
  }

  /* ---------- how two touching profiles meet, and where a bracket fits ---------- */
  function joint(A, Bp) {
    var J = null;
    for (var k = 0; k < 3 && !J; k++) {
      var sg = Math.abs(A.box.max[k] - Bp.box.min[k]) < 0.05 ? 1 : Math.abs(A.box.min[k] - Bp.box.max[k]) < 0.05 ? -1 : 0, ok = true;
      if (!sg) continue;
      for (var m = 0; m < 3; m++) if (m !== k && Math.min(A.box.max[m], Bp.box.max[m]) - Math.max(A.box.min[m], Bp.box.min[m]) < 0.5) ok = false;
      if (!ok) continue;
      if ((A.part && A.part.cube) || (Bp.part && Bp.part.cube)) return { type: 'cube', spots: [] };     // a corner cube holds whatever presses on its faces
      var aEnd = A.ax === k, bEnd = Bp.ax === k;
      if (aEnd && bEnd) return { type: 'butt', spots: [] };
      if (A.ax === Bp.ax) return { type: 'par', spots: [] };
      J = aEnd ? endSide(A, Bp, k, sg) : bEnd ? endSide(Bp, A, k, -sg) : cross(A, Bp, k, sg);
    }
    if (!J) {                                       // profiles at right angles that touch only along an edge still make an inside corner
      if (A.ax === Bp.ax) return null;
      for (var q = 0; q < 3; q++) if (Math.min(A.box.max[q], Bp.box.max[q]) - Math.max(A.box.min[q], Bp.box.min[q]) < -0.05) return null;
      J = { type: 'edge', spots: [] };
    }
    moreSpots(J, A, Bp);
    return J.spots.some(Boolean) || J.type !== 'edge' ? J : null;
  }
  /* every other inside corner between two profiles at right angles where a bracket fits.
     A bracket has one leg flat on a face of P and one flat on a face of Q; each leg needs LEG cm of that face.
     The first spots (from endSide / cross) keep their order, so brackets saved earlier keep their place. */
  function moreSpots(J, A, Bp) {
    var seen = {}, e = 0.05;
    function key(c, d1, d2) { return c.map(function (v) { return Math.round(v * 20); }).join(',') + '|' + [d1.k + ':' + d1.sg, d2.k + ':' + d2.sg].sort().join(','); }
    J.spots.forEach(function (sp) { if (sp) seen[key(sp.c, sp.d1, sp.d2)] = 1; });
    [[A, Bp], [Bp, A]].forEach(function (pq) {
      var Pp = pq[0], Q = pq[1];
      for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) {
        if (i === j) continue;
        [1, -1].forEach(function (si) {
          [1, -1].forEach(function (sj) {
            var c = [0, 0, 0], t = 3 - i - j, lo, hi, a, b;
            c[j] = sj > 0 ? Pp.box.max[j] : Pp.box.min[j];       // leg 1 lies on P's face, along i
            c[i] = si > 0 ? Q.box.max[i] : Q.box.min[i];          // leg 2 lies on Q's face, along j
            lo = Math.max(Pp.box.min[t], Q.box.min[t]); hi = Math.min(Pp.box.max[t], Q.box.max[t]);
            var sz = hi - lo >= 3.4 - e ? 1 : hi - lo >= 1.7 - e ? 0.5 : 0;          // a 4040 bracket, or the small 2020 one
            if (!sz) return;
            c[t] = (lo + hi) / 2;
            a = [c[i], c[i] + si * LEG * sz]; b = [c[j], c[j] + sj * LEG * sz];
            if (Math.min(a[0], a[1]) < Pp.box.min[i] - e || Math.max(a[0], a[1]) > Pp.box.max[i] + e) return;
            if (Math.min(b[0], b[1]) < Q.box.min[j] - e || Math.max(b[0], b[1]) > Q.box.max[j] + e) return;
            var d1 = { k: i, sg: si }, d2 = { k: j, sg: sj }, kk = key(c, d1, d2);
            if (seen[kk]) return;
            seen[kk] = 1;
            J.spots.push({ c: c, d1: d1, d2: d2, sz: sz });
          });
        });
      }
    });
  }
  /* the bracket size that fits two profiles: a full one when both are 4 cm thick across the bracket, else the small one */
  function bsz(P1, P2, t) { return Math.min(P1.box.max[t], P2.box.max[t]) - Math.max(P1.box.min[t], P2.box.min[t]) >= 3.4 - 0.05 ? 1 : 0.5; }
  function room(S, m, at, dir, need) { return (dir > 0 ? S.box.max[m] - at : at - S.box.min[m]) >= need - 0.05; }
  function halfOf(g, k) { return g.h ? g.h[k] : 2; }
  function endSide(E, S, k, sg) {          // the end of E sits on a side face of S, which lies on the sg side
    var e = E.c.slice(), spots = [], m = S.ax, sz = bsz(E, S, 3 - m - k), half = halfOf(E, m);
    e[k] += sg * E.len / 2;
    [1, -1].forEach(function (dir) {
      if (!room(S, m, E.c[m], dir, half + LEG * sz)) return spots.push(null);
      var c = e.slice(); c[m] += dir * half;
      spots.push({ c: c, d1: { k: m, sg: dir }, d2: { k: k, sg: -sg }, sz: sz });
    });
    return { type: 'tee', spots: spots };
  }
  function cross(A, Bp, k, sg) {           // two side faces, profiles at right angles; Bp lies on the sg side of A
    var m = [0, 0, 0], spots = [];
    m[A.ax] = Bp.c[A.ax]; m[Bp.ax] = A.c[Bp.ax]; m[k] = sg > 0 ? A.box.max[k] : A.box.min[k];
    [[Bp, -sg, A], [A, sg, Bp]].forEach(function (q) {
      [1, -1].forEach(function (dir) {
        var S = q[0], half = halfOf(q[2], S.ax), sz = bsz(A, Bp, 3 - S.ax - k);
        if (!room(S, S.ax, m[S.ax], dir, half + LEG * sz)) return spots.push(null);
        var c = m.slice(); c[S.ax] += dir * half;
        spots.push({ c: c, d1: { k: S.ax, sg: dir }, d2: { k: k, sg: q[1] }, sz: sz });
      });
    });
    return { type: 'cross', spots: spots };
  }

  /* ---------- where every part is ---------- */
  function resolve(d) {
    var byId = {}, G = {};
    d.parts.forEach(function (p) { byId[p.id] = p; });
    function get(id) {
      if (G[id]) return G[id];
      var p = byId[id];
      if (!p) return null;
      G[id] = { id: id, type: p.type, part: p, bad: 'noParent' };       // stands in while resolving, so a loop cannot hang
      var g = geo(p) || { bad: 'noParent' };
      g.id = id; g.type = p.type; g.part = p;
      return (G[id] = g);
    }
    function good(id, type) { var g = get(id); return g && !g.bad && (!type || type.indexOf(g.type) >= 0) ? g : null; }
    function slot(p) {
      var pg = good(p.on.id, p.type === 'plate' ? ['profile'] : ['profile', 'plate']);
      if (!pg) return p.type === 'plate' && get(p.on.id) && !get(p.on.id).bad ? { bad: 'plateOn' } : null;
      var f = face(p.on.f);
      if (f.k === pg.ax) return { bad: pg.type === 'plate' ? 'plateFace' : 'endFace' };
      if (pg.type === 'plate' && (f.k !== pg.k || f.sg !== pg.sg)) return { bad: 'plateFace' };
      if (Math.abs(p.on.s) > pg.len / 2 - MARGIN[p.type] + 1e-6) return { bad: 'offProfile' };
      var b = pg.c.slice(); b[pg.ax] += p.on.s; b[f.k] += f.sg * pg.h[f.k];
      return { a: pg.ax, k: f.k, sg: f.sg, t: 3 - pg.ax - f.k, b: b, pg: pg };
    }
    function geo(p) {
      var h, c, s, pg, mn, mx, t;
      if (p.type === 'profile') {
        if (p.cube) { h = profH(p); return { c: p.p.slice(), ax: AXI[p.ax], len: h[0] * 2, h: h, cube: true, box: boxOf(p.p, h) }; }
        if (!(p.len >= 4 && p.len <= 300)) return { bad: 'size' };
        h = profH(p);
        return { c: p.p.slice(), ax: AXI[p.ax], len: p.len, h: h, box: boxOf(p.p, h) };
      }
      if (p.type === 'deck') {
        if (!(p.lx >= 10 && p.lx <= 200 && p.lz >= 10 && p.lz <= 200)) return { bad: 'size' };
        c = [p.p[0], p.p[1] + 0.4, p.p[2]];
        return { c: c, box: boxOf(c, [p.lx / 2, 0.4, p.lz / 2]) };
      }
      if (p.type === 'shape') {
        h = shapeH(p);
        if (!h) return { bad: 'size' };
        if (hasRot(p)) h = turnedH(h, p.rot);       // the box that selection, the ground and the camera use is the upright one around the turned part
        return { c: p.p.slice(), h: h, axis: p.kind === 'cyl' ? (AXI[p.ax] === undefined ? 1 : AXI[p.ax]) : undefined, box: boxOf(p.p, h) };
      }
      if (p.type === 'brace' && p.a) {               // a diagonal joined to two profiles: each end sits on a face of its profile, `s` along it
        var pa = good(p.a, ['profile']), pb = good(p.b, ['profile']);
        if (!pa || !pb) return null;
        var e1 = braceEnd(pa, p.ea), e2 = braceEnd(pb, p.eb);
        if (!e1 || !e2) return { bad: 'offProfile' };
        if (typeof p.ea.f !== 'string' && typeof p.eb.f !== 'string') {     // from centre line to centre line, cut where it leaves each profile
          var c1 = exitAt(pa.box, e1, e2), c2 = exitAt(pb.box, e2, e1);
          if ((c2[0] - c1[0]) * (e2[0] - e1[0]) + (c2[1] - c1[1]) * (e2[1] - e1[1]) + (c2[2] - c1[2]) * (e2[2] - e1[2]) <= 0) return { bad: 'braceLen' };
          e1 = c1; e2 = c2;
        }
        var bv = [e2[0] - e1[0], e2[1] - e1[1], e2[2] - e1[2]], bl = Math.hypot(bv[0], bv[1], bv[2]);
        if (!(bl >= 4 && bl <= 300)) return { bad: 'braceLen' };
        var bu = bv.map(function (v) { return v / bl; }), brr = braceR(p), bc = [(e1[0] + e2[0]) / 2, (e1[1] + e2[1]) / 2, (e1[2] + e2[2]) / 2];
        return { c: bc, dir: bu, r: brr, len: bl, ends: [e1, e2], joined: true, box: boxOf(bc, [Math.abs(bu[0]) * bl / 2 + brr, Math.abs(bu[1]) * bl / 2 + brr, Math.abs(bu[2]) * bl / 2 + brr]) };
      }
      if (p.type === 'brace') {
        if (!(p.len >= 4 && p.len <= 300)) return { bad: 'size' };
        var bd = braceDir(p), br = braceR(p), bh = [Math.abs(bd[0]) * p.len / 2 + br, Math.abs(bd[1]) * p.len / 2 + br, Math.abs(bd[2]) * p.len / 2 + br];
        return { c: p.p.slice(), dir: bd, r: br, len: p.len, box: boxOf(p.p, bh),
          ends: [[p.p[0] - bd[0] * p.len / 2, p.p[1] - bd[1] * p.len / 2, p.p[2] - bd[2] * p.len / 2], [p.p[0] + bd[0] * p.len / 2, p.p[1] + bd[1] * p.len / 2, p.p[2] + bd[2] * p.len / 2]] };
      }
      if (p.type === 'label') return { c: p.p.slice() };       // a note in the air: no box, no weight
      if (p.type === 'bracket') {
        var ga = good(p.a, ['profile']), gb = good(p.b, ['profile']), j = ga && gb && joint(ga, gb), sp = j && j.spots[p.k];
        if (!ga || !gb) return null;
        if (!sp) return { bad: 'noJoint' };
        var bz = sp.sz || 1;
        t = 3 - sp.d1.k - sp.d2.k; mn = sp.c.slice(); mx = sp.c.slice();
        [sp.d1, sp.d2].forEach(function (dd) { if (dd.sg > 0) mx[dd.k] += LEG * bz; else mn[dd.k] -= LEG * bz; });
        mn[t] -= 1.7 * bz; mx[t] += 1.7 * bz;
        return { c: sp.c, d1: sp.d1, d2: sp.d2, sz: bz, box: { min: mn, max: mx } };
      }
      if (RS.SOFT[p.type]) return RS.geo(p, get, d);
      if (SLOT[p.type]) {
        s = slot(p);
        if (!s || s.bad) return s;
        c = s.b.slice(); mn = c.slice(); mx = c.slice();
        if (p.type === 'plate') {                    // a flat plate on a face, 6 mm thick; parts can mount on its outer face
          if (!(p.la >= 4 && p.la <= 150 && p.lt >= 4 && p.lt <= 150)) return { bad: 'size' };
          c[s.k] += s.sg * 0.3; c[s.t] += p.v || 0;
          h = [0, 0, 0]; h[s.a] = p.la / 2; h[s.t] = p.lt / 2; h[s.k] = 0.3;
          return { c: c, a: s.a, k: s.k, sg: s.sg, t: s.t, ax: s.a, len: p.la, h: h, box: boxOf(c, h) };
        }
        if (p.type === 'caster' || p.type === 'steer') {   // a swivel caster, or a wheel turned by a steering arm: a plate on top, the wheel straight below
          if (s.k !== 1 || s.sg > 0) return { bad: 'casterDown' };
          var cs = CASTERS[p.d] || CASTERS[100], cl = p.lift || 0;
          if (!(cl >= 0 && cl <= 8)) return { bad: 'size' };
          if (p.type === 'steer' && !((p.max || 30) >= 5 && (p.max || 30) <= 60)) return { bad: 'size' };
          h = [4, 0, 4]; h[1] = (cs.h + cl) / 2;
          if (p.type === 'steer') { h[0] = h[2] = Math.max(4, (+p.d || 100) / 20 + 1); }
          var cc = c.slice(); cc[1] -= h[1];
          return { c: c, a: s.a, k: s.k, sg: s.sg, foot: cs.h + cl, d: p.d, max: p.max || 30, box: boxOf(cc, h) };
        }
        if (p.type === 'bearing') {
          if (!((p.lift || 0) >= 0 && (p.lift || 0) <= 8)) return { bad: 'size' };
          var bH = BEARS[boreOf(p)].h, bf = bH / BEAR_H;
          c[s.k] += s.sg * (bH + (p.lift || 0));
          mn = c.slice(); mx = c.slice();
          mn[s.a] -= 6.35 * bf; mx[s.a] += 6.35 * bf; mn[s.t] -= 1.9 * bf; mx[s.t] += 1.9 * bf;
          mn[s.k] = Math.min(s.b[s.k], c[s.k] + s.sg * 3.3 * bf); mx[s.k] = Math.max(s.b[s.k], c[s.k] + s.sg * 3.3 * bf);
          return { c: c, axis: s.t, a: s.a, k: s.k, sg: s.sg, bore: boreOf(p), bH: bH, box: { min: mn, max: mx } };
        }
        if (p.type === 'motor') {
          var u = p.u || 0, out = p.out < 0 ? -1 : 1, lift = p.lift || 0, mo = motorOf(p), ms = mo.s;
          if (Math.abs(u) > 15) return { bad: 'offProfile' };
          if (!(lift >= 0 && lift <= 8)) return { bad: 'size' };
          c[s.k] += s.sg * (5.5 * ms + lift); c[s.t] += u;
          mn = c.slice(); mx = c.slice();
          mn[s.a] -= 5 * ms; mx[s.a] += 5 * ms; mn[s.k] -= 4.9 * ms; mx[s.k] += 4.9 * ms;
          if (ms === 1) { if (s.sg > 0) mx[s.k] = c[s.k] + 9.1; else mn[s.k] = c[s.k] - 9.1; }      // on the real MY1016Z the round can stands higher than the output shaft
          if (lift > 0) { if (s.sg > 0) mn[s.k] -= lift; else mx[s.k] += lift; }     // the spacer plates under the motor
          mn[s.t] = Math.min(c[s.t] - out * 19 * ms, c[s.t] - out * 2 * ms); mx[s.t] = Math.max(c[s.t] - out * 19 * ms, c[s.t] - out * 2 * ms);
          var my = unit(s.k, s.sg), mz = unit(s.t, out), mxv = cross3(my, mz), big = function (u) { return u.map(function (z) { return z * ms; }); };
          return { c: c, axis: s.t, a: s.a, k: s.k, sg: s.sg, out: out, pz: s.pg.c[s.t], ms: ms, rpm: mo.rpm, w: mo.w, base: c.slice(), ex: big(mxv), ey: big(my), ez: big(mz), box: { min: mn, max: mx } };
        }
        if (p.type === 'elec') {
          var kd = RE.KINDS[p.kind];
          if (!kd || !kd.size) return { bad: 'size' };
          if (Math.abs(p.v || 0) > s.pg.h[s.t] + 1e-6) return { bad: 'offProfile' };
          var es = realSize(d, p.kind);
          return toReal(elecGeo(s, es.size, p.turn, p.v), es.f);
        }
        if (p.type === 'estop' && p.real) { var ss = realSize(d, 'estop'); return toReal(elecGeo(s, ss.size, p.turn, p.v), ss.f); }
        if (p.type === 'battery' && p.real) {
          var bs = realSize(d, 'battery', BATS[p.real] || BATS.page), bg = toReal(uprightGeo(s, bs.size, p.turn || 0, p.v), bs.f);
          if (d.parts.some(function (q) { return q.type === 'tray' && q.on && q.on.id === p.id; })) return RS.seat(d, get, s.pg, bg);      // standing on its tray
          if (Math.abs(p.v || 0) > bg.h[s.t] + s.pg.h[s.t] + 1e-6) return { bad: 'offProfile' };
          return bg;
        }
        if (p.type === 'estop') {
          var eg = elecGeo(s, [4.8, 4.8, 3.2], 0, 0);
          c[s.k] += s.sg * 1.6; h = [0, 0, 0]; h[s.a] = 2.4; h[s.t] = 2.4; h[s.k] = 1.6;
          return { c: c, a: s.a, k: s.k, sg: s.sg, base: eg.base, ex: eg.ex, ey: eg.ey, ez: eg.ez, box: boxOf(c, h) };
        }
        var dm = BOXES[p.type], A = p.turn ? dm[2] : dm[0], T = p.turn ? dm[0] : dm[2], v = p.v || 0;
        if (Math.abs(v) > T / 2 + s.pg.h[s.t] + 1e-6) return { bad: 'offProfile' };
        c[s.k] += s.sg * dm[1] / 2; c[s.t] += v; h = [0, 0, 0]; h[s.a] = A / 2; h[s.k] = dm[1] / 2; h[s.t] = T / 2;
        var og = p.type === 'battery' ? { base: [c[0], c[1] - h[1], c[2]], ex: unit(h[0] >= h[2] ? 0 : 2, 1), ez: [0, 1, 0] } : null;      // the old battery box: its poles are on its top
          return { c: c, a: s.a, k: s.k, sg: s.sg, t: s.t, dims: [A, dm[1], T], base: og && og.base, ex: og && og.ex, ey: og && cross3(og.ez, og.ex), ez: og && og.ez, box: boxOf(c, h) };
      }
      if (p.type === 'shaft') {
        pg = good(p.on.id, ['bearing', 'coupling']);
        if (!pg) return null;
        if (!(p.len >= 6 && p.len <= 100)) return { bad: 'size' };
        if (pg.type === 'coupling') {               // pushed into the free side of a coupling on a motor
          if (pg.shaft && pg.shaft !== p.id) return { bad: 'coupFull' };
          pg.shaft = p.id;
          c = pg.c.slice(); c[pg.axis] += pg.out * (1.6 + p.len / 2); h = [1, 1, 1]; h[pg.axis] = p.len / 2;
          return { c: c, axis: pg.axis, len: p.len, rad: 1, bore: 20, coup: pg.id, box: boxOf(c, h) };
        }
        if (Math.abs(p.on.s) > p.len / 2 - 1.9 + 1e-6) return { bad: 'shaftOut' };
        var sr = pg.bore / 20;                       // the shaft takes the bore of the bearing it slides through
        c = pg.c.slice(); c[pg.axis] += p.on.s; h = [sr, sr, sr]; h[pg.axis] = p.len / 2;
        return { c: c, axis: pg.axis, len: p.len, rad: sr, bore: pg.bore, box: boxOf(c, h) };
      }
      if (p.type === 'sprocket') {
        pg = good(p.on.id, ['shaft', 'motor']);
        if (!pg) return null;
        var pul = !!p.pulley;                         // a timing belt pulley (HTD 5M) instead of a chain sprocket
        if (pul ? !(p.n >= 12 && p.n <= 72 && p.n === Math.round(p.n)) : !(p.n >= 9 && p.n <= 45 && p.n === Math.round(p.n))) return { bad: pul ? 'pulleyTeeth' : 'teeth' };
        if (Math.abs(p.on.s) > (pg.type === 'shaft' ? pg.len / 2 - 1 : 1) + 1e-6) return { bad: 'sprOut' };
        c = pg.c.slice(); c[pg.axis] += p.on.s;
        var rp = pul ? pulleyR(p.n) : pd(p.n) / 2, rt = pul ? rp + 0.25 : rp + 0.32;
        h = [rt, rt, rt]; h[pg.axis] = pul ? 1.4 : 1;
        return { c: c, axis: pg.axis, n: p.n, rp: rp, rad: rt, pulley: pul, body: pg.id, box: boxOf(c, h) };
      }
      if (p.type === 'track') {                     // a rubber track around two wheels of the same size, in one plane
        var wa = good(p.a, ['wheel']), wb = good(p.b, ['wheel']);
        if (!wa || !wb) return null;
        if (wa.axis !== wb.axis || Math.abs(wa.c[wa.axis] - wb.c[wa.axis]) > 1 || Math.abs(wa.rad - wb.rad) > 0.05) return { bad: 'trackPlane' };
        if (wa.body === wb.body) return { bad: 'sameShaft' };
        var ti = (wa.axis + 1) % 3, tj = (wa.axis + 2) % 3, tr = wa.rad + TRACK_T / 2, tc1 = [wa.c[ti], wa.c[tj]], tc2 = [wb.c[ti], wb.c[tj]];
        if (Math.hypot(tc1[0] - tc2[0], tc1[1] - tc2[1]) < 2 * wa.rad + 1) return { bad: 'tooClose' };
        var tb = RB.belt(tc1, tr, tc2, tr), tpl = (wa.c[wa.axis] + wb.c[wa.axis]) / 2, tax = wa.axis, tw = 14.5 * wa.f;
        mn = [0, 0, 0]; mx = [0, 0, 0];
        for (var tq = 0; tq < 3; tq++) { mn[tq] = Math.min(wa.box.min[tq], wb.box.min[tq]) - (tq === tax ? 0 : TRACK_T); mx[tq] = Math.max(wa.box.max[tq], wb.box.max[tq]) + (tq === tax ? 0 : TRACK_T); }
        return {
          axis: tax, i: ti, j: tj, plane: tpl, belt: tb, n: Math.max(12, Math.round(tb.len / 3.2)), width: tw, A: wa, B: wb, rp: tr, box: { min: mn, max: mx },
          pt: function (sv) { var q = tb.at(sv), o = [0, 0, 0]; o[ti] = q[0]; o[tj] = q[1]; o[tax] = tpl; return { p: o, ang: q[2] }; }
        };
      }
      if (p.type === 'wheel') {
        pg = good(p.on.id, ['shaft']);
        if (!pg) return null;
        var mw = (d.meas && d.meas.wheel) || {}, end = p.end < 0 ? -1 : 1, wr = mw.d > 0 ? mw.d / 20 : wheelR(p), ww = mw.w > 0 ? mw.w / 10 : wheelW(p), wf = wr / R;
        c = pg.c.slice(); c[pg.axis] += end * (pg.len / 2 - 2); h = [wr, wr, wr]; h[pg.axis] = ww / 2;
        return { c: c, axis: pg.axis, end: end, rad: wr, f: wf, fw: ww / RB.TIRE_W, body: pg.id, box: boxOf(c, h) };
      }
      if (p.type === 'chain') {
        var a = good(p.a, ['sprocket']), b = good(p.b, ['sprocket']);
        if (!a || !b) return null;
        if (!!p.belt !== a.pulley || !!p.belt !== b.pulley) return { bad: 'beltMix' };
        if (a.axis !== b.axis || Math.abs(a.c[a.axis] - b.c[a.axis]) > 0.1) return { bad: 'plane' };
        if (a.body === b.body) return { bad: 'sameShaft' };
        var i = (a.axis + 1) % 3, jx = (a.axis + 2) % 3, c1 = [a.c[i], a.c[jx]], c2 = [b.c[i], b.c[jx]];
        if (Math.hypot(c1[0] - c2[0], c1[1] - c2[1]) < a.rp + b.rp + 0.95) return { bad: 'tooClose' };
        var belt = RB.belt(c1, a.rp, c2, b.rp), plane = a.c[a.axis], ax = a.axis, step = p.belt ? BELT_PITCH : PITCH;
        var n = p.belt ? Math.ceil(belt.len / BELT_PITCH - 1e-6) : RB.links(belt.len);      // a belt: its tooth count; a chain: an even number of links
        return {
          axis: ax, i: i, j: jx, plane: plane, belt: belt, n: n, pitch: step, isBelt: !!p.belt, slack: n * step - belt.len, A: a, B: b, c: [0, 0, 0].map(function (z, q) { return (a.c[q] + b.c[q]) / 2; }),
          pt: function (sv) { var q = belt.at(sv), o = [0, 0, 0]; o[i] = q[0]; o[jx] = q[1]; o[ax] = plane; return { p: o, ang: q[2] }; }
        };
      }
      if (p.type === 'coupling') {                 // a jaw coupling over the motor pin, holding the end of a shaft
        var gm = good(p.a, ['motor']), gs = p.b ? good(p.b, ['shaft']) : null;
        if (!gm || (p.b && !gs)) return null;
        var cx = gm.axis, co = gm.out;
        if (!gs) { c = gm.c.slice(); c[cx] += co * 0.9; h = [2, 2, 2]; h[cx] = 2.5; return { c: c, axis: cx, out: co, rad: 2, motor: gm.id, shaft: null, body: gm.id, box: boxOf(c, h) }; }
        if (gs.axis !== cx) return { bad: 'coupAlign' };
        for (t = 0; t < 3; t++) if (t !== cx && Math.abs(gm.c[t] - gs.c[t]) > 0.15) return { bad: 'coupAlign' };
        var gap = (gs.c[cx] - co * gs.len / 2 - gm.c[cx]) * co;
        if (gap < 1.4 || gap > 3.6) return { bad: 'coupGap' };
        c = gm.c.slice(); c[cx] += co * 0.9; h = [2, 2, 2]; h[cx] = 2.5;
        return { c: c, axis: cx, out: co, rad: 2, motor: gm.id, shaft: gs.id, body: gm.id, box: boxOf(c, h) };
      }
      if (p.type === 'idler') {
        pg = good(p.on.id, ['chain']);
        if (!pg) return null;
        if (pg.isBelt) return { bad: 'needChain' };
        var bt = pg.belt, mid = pg.pt(p.span === 0 ? bt.straight / 2 : bt.straight + bt.arc2 + bt.straight / 2).p, rr = pd(12) / 2, len = 0, nv = [0, 0, 0];
        for (var q = 0; q < 3; q++) { nv[q] = mid[q] - pg.c[q]; len += nv[q] * nv[q]; }
        len = Math.sqrt(len) || 1;
        c = mid.map(function (z, q2) { return z + nv[q2] / len * (0.45 + rr); });
        return { c: c, axis: pg.axis, n: 12, rp: rr, chain: pg.id, nv: nv.map(function (z) { return z / len; }) };
      }
      return null;
    }
    d.parts.forEach(function (p) { var g = get(p.id); if (p.type === 'mount' && !g.bad) G[g.host].mounted = true; });
    return G;
  }

  /* the made parts: steel for the motor bracket, plastic for the printed guard, sheet for the rest */
  function SOFTKG(g) {
    if (g.type === 'mount') return 2.1;
    if (g.kind === 'top') return 0.11;
    return (g.panels || []).reduce(function (a, q) { var s = 0, o = q.out; for (var i = 0; i < o.length; i++) { var n = o[(i + 1) % o.length]; s += o[i][0] * n[1] - n[0] * o[i][1]; } return a + Math.abs(s) / 2 * q.t * (q.mat === 'clear' ? 0.0012 : q.mat === 'strap' || q.mat === 'dark' ? 0.001 : 0.0027); }, 0);
  }

  /* ---------- the drive train: who turns, and how fast ---------- */
  function solveDrive(d, G) {
    var bodies = {}, edges = [], conflicts = [], queue = [];
    d.parts.forEach(function (p) { if ((p.type === 'shaft' || p.type === 'motor') && !G[p.id].bad) bodies[p.id] = { id: p.id, type: p.type, rpm: null, motor: null, sprockets: [], wheels: [], coups: [] }; });
    d.parts.forEach(function (p) {
      var g = G[p.id];
      if (g.bad) return;
      if (p.type === 'sprocket' && bodies[g.body]) bodies[g.body].sprockets.push(p.id);
      if (p.type === 'wheel' && bodies[g.body]) bodies[g.body].wheels.push(p.id);
      if (p.type === 'chain') edges.push({ id: p.id, a: g.A, b: g.B });
      if (p.type === 'track' && bodies[g.A.body] && bodies[g.B.body])       // a track ties the shafts of its two wheels, at the ratio of their sizes (1 : 1)
        edges.push({ id: p.id, track: true, a: { id: g.A.id, body: g.A.body, n: g.A.rad }, b: { id: g.B.id, body: g.B.body, n: g.B.rad } });
      if (p.type === 'coupling' && g.shaft && bodies[g.shaft]) {     // a coupling ties two bodies at 1 : 1
        edges.push({ id: p.id, a: { id: p.id, body: g.motor, n: 1 }, b: { id: p.id, body: g.shaft, n: 1 } });
        bodies[g.motor].coups.push({ id: p.id, to: g.shaft }); bodies[g.shaft].coups.push({ id: p.id, to: g.motor });
      }
    });
    Object.keys(bodies).forEach(function (id) { if (bodies[id].type === 'motor') { bodies[id].rpm = G[id].rpm || RB.MOTOR_RPM; bodies[id].motor = id; queue.push(id); } });
    while (queue.length) {
      var x = queue.shift();
      edges.forEach(function (e) {
        var from = e.a.body === x ? e.a : e.b.body === x ? e.b : null;
        if (!from) return;
        var to = from === e.a ? e.b : e.a, Y = bodies[to.body], w = bodies[x].rpm * from.n / to.n;
        if (Y.rpm === null) { Y.rpm = w; Y.motor = bodies[x].motor; Y.via = e.id; queue.push(Y.id); }
        else if (Math.abs(Y.rpm - w) > 1e-6 * Math.max(1, w) && !conflicts.some(function (c) { return c.chain === e.id; })) conflicts.push({ chain: e.id, two: Y.type === 'motor' });
      });
    }
    var wheels = [], motors = {};
    Object.keys(bodies).forEach(function (id) {
      var b = bodies[id];
      b.wheels.forEach(function (w) {
        var kmh = b.rpm === null ? null : b.rpm / 60 * 2 * Math.PI * G[w].rad / 100 * 3.6;
        wheels.push({ id: w, shaft: id, rpm: b.rpm, kmh: kmh, motor: b.motor, side: G[w].c[2] >= 0 ? 1 : -1 });
        if (b.motor && kmh) { var m = motors[b.motor] || (motors[b.motor] = { id: b.motor, wheels: 0, kmh: kmh, ratio: b.rpm / bodies[b.motor].rpm }); m.wheels++; }
      });
    });
    Object.keys(motors).forEach(function (id) {
      var m = motors[id], gm = G[id], w = gm.w || 250, nm = w / ((gm.rpm || RB.MOTOR_RPM) * 2 * Math.PI / 60);
      m.watts = w; m.newton = w / (m.kmh / 3.6); m.kgf = m.newton / 9.81; m.torque = nm / m.ratio;
    });
    function tree(id, seen) {                       // the train as a tree, for the diagram
      var b = bodies[id];
      seen[id] = 1;
      return {
        id: id, type: b.type, rpm: b.rpm, wheels: b.wheels.length, mrpm: b.motor ? bodies[b.motor].rpm : null,
        kmh: b.rpm && b.wheels.length ? b.rpm / 60 * 2 * Math.PI * G[b.wheels[0]].rad / 100 * 3.6 : 0,
        coups: b.coups.map(function (c) { return seen[c.to] ? null : { id: c.id, to: tree(c.to, seen) }; }).filter(Boolean),
        sprockets: b.sprockets.map(function (sid) {
          var e = edges.filter(function (x2) { return x2.a.id === sid || x2.b.id === sid; })[0], other = e && (e.a.id === sid ? e.b : e.a);
          return { id: sid, n: G[sid].n, chain: e && e.id, links: e && G[e.id].n, toN: other && other.n, to: other && !seen[other.body] ? tree(other.body, seen) : null, loop: !!(other && seen[other.body] && bodies[id].via !== (e && e.id) && bodies[other.body].via !== (e && e.id)) };
        })
      };
    }
    var seen = {}, trains = Object.keys(bodies).filter(function (id) { return bodies[id].type === 'motor'; }).map(function (id) { return seen[id] ? null : tree(id, seen); }).filter(Boolean);
    return { bodies: bodies, conflicts: conflicts, wheels: wheels, motors: motors, trains: trains };
  }

  function hull(pts) {                              // convex hull in 2D
    pts = pts.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    function cr(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }
    var lo = [], up = [], i;
    for (i = 0; i < pts.length; i++) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], pts[i]) <= 0) lo.pop(); lo.push(pts[i]); }
    for (i = pts.length - 1; i >= 0; i--) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], pts[i]) <= 0) up.pop(); up.push(pts[i]); }
    lo.pop(); up.pop();
    return lo.concat(up);
  }
  function inside(poly, p) {
    if (poly.length < 3) return false;
    for (var i = 0; i < poly.length; i++) { var a = poly[i], b = poly[(i + 1) % poly.length]; if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) < -1e-6) return false; }
    return true;
  }
  function f1(v) { return (Math.round(v * 10) / 10).toString(); }

  /* ---------- everything that is wrong, or not finished ---------- */
  function analyse(d) {
    var G = resolve(d), blocks = [], issues = [], solids = [], joints = [], profiles = [], chains = [];
    function block(key, ids, t) { blocks.push({ key: key, ids: ids, t: t || MSG[key] || RS.MSG[key], sig: key + ':' + ids.slice().sort().join(',') }); }
    function issue(lvl, key, ids, he, en) { issues.push({ lvl: lvl, key: key, ids: ids, t: B(he, en) }); }
    d.parts.forEach(function (p) {
      var g = G[p.id];
      if (g.bad) return block(g.bad, [p.id]);
      if (g.box) { if (p.type !== 'shape' && p.type !== 'brace' && p.type !== 'track' && !g.soft) solids.push(g); if (g.box.min[1] < -EPS && p.type !== 'track') block('ground', [p.id]); }      // a free part takes no room from the others
      if (p.type === 'profile') profiles.push(g);
      if (p.type === 'chain') chains.push(g);
    });

    /* shafts and the bearings they pass through */
    solids.forEach(function (s) {
      if (s.type !== 'shaft') return;
      s.supports = solids.filter(function (b) {
        if (b.type !== 'bearing' || b.axis !== s.axis) return false;
        for (var k = 0; k < 3; k++) if (k !== s.axis && Math.abs(b.c[k] - s.c[k]) > 0.05) return false;
        return Math.abs(b.c[s.axis] - s.c[s.axis]) <= s.len / 2 + 1.9;
      });
      s.supports.forEach(function (b) { (b.shafts = b.shafts || []).push(s.id); });
      if (s.supports.some(function (b) { return b.bore !== s.bore; })) block('bore', [s.id].concat(s.supports.filter(function (b) { return b.bore !== s.bore; }).map(function (b) { return b.id; })));
    });
    function exempt(a, b) {
      var pa = parents(a.part), pb = parents(b.part);
      if (pa.indexOf(b.id) >= 0 || pb.indexOf(a.id) >= 0) return true;
      if (a.type === 'shaft' && b.type === 'bearing') return a.supports.indexOf(b) >= 0;
      if (b.type === 'shaft' && a.type === 'bearing') return b.supports.indexOf(a) >= 0;
      return false;
    }
    for (var i = 0; i < solids.length; i++) for (var j = i + 1; j < solids.length; j++) {
      var a = solids[i], b = solids[j];
      if (hits(a, b, EPS) && !exempt(a, b)) block('hit', [a.id, b.id], B('אין מקום: ' + nameOf(a).he + ' ו' + nameOf(b).he + ' נמצאים באותו מקום.', 'No room: a ' + nameOf(a).en + ' and a ' + nameOf(b).en + ' in the same place.'));
    }

    /* chains: one per sprocket, and a clear path */
    var onSpr = {};
    chains.forEach(function (c) {
      [c.A.id, c.B.id].forEach(function (sid) { if (onSpr[sid]) block('sprBusy', [c.id, sid]); onSpr[sid] = c.id; });
      var hitIds = {}, skip = {};
      [c.A.id, c.B.id, c.A.body, c.B.body].forEach(function (id) { skip[id] = 1; });
      for (var s = 0; s < c.belt.len; s += 1) {
        var p = c.pt(s).p, h = [0.25, 0.25, 0.25]; h[c.axis] = 0.45;
        var bx = { box: boxOf(p, h) };
        solids.forEach(function (o) { if (!skip[o.id] && !hitIds[o.id] && hits(bx, o, 0.02)) hitIds[o.id] = 1; });
      }
      Object.keys(hitIds).forEach(function (id) { block('chainHit', [c.id, id], c.isBelt ? B('הרצועה עוברת דרך ' + nameOf(G[id]).he + '.', 'The belt passes through a ' + nameOf(G[id]).en + '.') : B('השרשרת עוברת דרך ' + nameOf(G[id]).he + '.', 'The chain passes through a ' + nameOf(G[id]).en + '.')); });
    });

    /* profile joints, brackets, and whether the frame is one piece */
    var secured = {}, comp = {};
    d.parts.forEach(function (p) { if (p.type === 'bracket' && !G[p.id].bad) { var k = p.a + '|' + p.b; (secured[k] = secured[k] || {})[p.k] = p.id; } });
    profiles.forEach(function (g) { comp[g.id] = g.id; });
    function root(id) { while (comp[id] !== id) id = comp[id]; return id; }
    for (i = 0; i < profiles.length; i++) for (j = i + 1; j < profiles.length; j++) {
      var jt = joint(profiles[i], profiles[j]);
      if (!jt) continue;
      jt.a = profiles[i].id; jt.b = profiles[j].id; jt.used = secured[jt.a + '|' + jt.b] || {};
      jt.secured = jt.type === 'par' || jt.type === 'edge' || jt.type === 'cube' || Object.keys(jt.used).length > 0;
      joints.push(jt);
      comp[root(jt.a)] = root(jt.b);
      if (jt.type === 'butt') issue('warn', 'butt', [jt.a, jt.b], 'שני פרופילים נפגשים קצה מול קצה. זה חיבור חלש, ועדיף להשתמש בפרופיל אחד ארוך.', 'Two profiles meet end to end. That is a weak joint: one long profile is better.');
      else if (!jt.secured) issue('warn', 'loose', [jt.a, jt.b], 'שני פרופילים נפגשים בלי זווית, ולכן החיבור אינו מאובטח.', 'Two profiles meet with no bracket: the joint is not secured.');
    }
    if (profiles.length > 1) {
      var sizes = {}, bestRoot = null;
      profiles.forEach(function (g) { var r = root(g.id); sizes[r] = (sizes[r] || 0) + 1; });
      Object.keys(sizes).forEach(function (r) { if (bestRoot === null || sizes[r] > sizes[bestRoot]) bestRoot = r; });
      profiles.forEach(function (g) { if (root(g.id) !== bestRoot) issue('warn', 'apart', [g.id], 'יש פרופיל שאינו נוגע בשאר השלדה.', 'A profile that does not touch the rest of the frame.'); });
    }

    /* the drive train */
    var drive = solveDrive(d, G);
    drive.conflicts.forEach(function (c) {
      if (c.two) issue('err', 'twoMotors', [c.chain], 'שני מנועים מחוברים לאותה תמסורת במהירויות שונות, והם ייאבקו זה בזה.', 'Two motors are tied into one train at different speeds. They will fight each other.');
      else issue('err', 'locked', [c.chain], 'התמסורת נעולה: שני מסלולים מביאים לאותו ציר מהירויות שונות, ולכן היא לא תסתובב.', 'The train is locked: two paths bring different speeds to one shaft, so it cannot turn.');
    });
    d.parts.forEach(function (p) {
      var g = G[p.id];
      if (g.bad) return;
      if (p.type === 'bearing' && !g.shafts) issue('warn', 'emptyBearing', [p.id], 'יש מיסב בלי ציר.', 'A bearing with no shaft.');
      if (p.type === 'shaft') {
        if (g.supports.length < 2) issue('warn', 'oneBearing', [p.id], 'ציר שיושב על מיסב אחד בלבד יתנדנד. כל ציר צריך שני מיסבים.', 'A shaft on one bearing only: it will wobble. A shaft needs two bearings.');
        else {
          var lo = Infinity, hi = -Infinity;
          g.supports.forEach(function (s) { lo = Math.min(lo, s.c[g.axis]); hi = Math.max(hi, s.c[g.axis]); });
          var over = Math.max(lo - g.box.min[g.axis], g.box.max[g.axis] - hi);
          if (over > 16) issue('warn', 'overhang', [p.id], 'הציר בולט ' + f1(over) + ' ס"מ מעבר למיסב האחרון, ותחת עומס הוא יתכופף.', 'The shaft sticks out ' + f1(over) + ' cm past the last bearing. Under load it will bend.');
        }
      }
      if (p.type === 'sprocket' && !onSpr[p.id]) { if (p.pulley) issue('warn', 'noChain', [p.id], 'יש גלגל רצועה בלי רצועה.', 'A belt pulley with no belt.'); else issue('warn', 'noChain', [p.id], 'יש גלגל שיניים בלי שרשרת.', 'A sprocket with no chain.'); }
      if (p.type === 'motor') {
        var mb = drive.bodies[p.id], cps = d.parts.filter(function (q) { return q.type === 'coupling' && q.a === p.id && !G[q.id].bad; }).map(function (q) { return q.id; }), onPin = mb.sprockets.length + cps.length;
        if (!onPin) issue('warn', 'motorBare', [p.id], 'יש מנוע שלא מניע דבר, כי על הציר שלו אין גלגל שיניים או מצמד.', 'A motor driving nothing: no sprocket or coupling on its shaft.');
        else if (onPin > 1) block('motorBusy', [p.id].concat(mb.sprockets, cps));
      }
      if (p.type === 'coupling' && !g.shaft) issue('warn', 'coupFree', [p.id], 'יש מצמד בלי ציר. גררו ציר אל המצמד, או גררו את המצמד אל ציר שנמצא מול המנוע.', 'A coupling with no shaft: drag a shaft onto the coupling, or the coupling onto a shaft in front of the motor.');
      if (p.type === 'shaft') {
        var ends = {};
        drive.bodies[p.id].coups.forEach(function (c) { var e = (G[c.id].c[g.axis] - g.c[g.axis]) > 0 ? 1 : -1; if (ends[e]) block('shaftBusy', [p.id, c.id]); ends[e] = 1; });
      }
      if (p.type === 'wheel' && drive.bodies[g.body].rpm === null) issue('warn', 'wheelFree', [p.id], 'הגלגל הזה אינו מקבל הנעה מאף מנוע.', 'This wheel is not driven by any motor.');
      if (p.type === 'chain' && g.isBelt && g.slack > 0.3)
        issue('warn', 'slack', [p.id], 'אין רצועה באורך שמתאים בדיוק: רצועה של ' + g.n + ' שיניים רפויה ב-' + f1(g.slack * 10) + ' מ"מ. הרחיקו את הצירים מעט, או בחרו גלגלים אחרים.', 'No belt fits exactly: a belt of ' + g.n + ' teeth is ' + f1(g.slack * 10) + ' mm slack. Move the shafts a little apart, or choose other pulleys.');
      if (p.type === 'chain' && !g.isBelt && g.slack > 0.6 && !d.parts.some(function (q) { return q.type === 'idler' && q.on.id === p.id; }))
        issue('warn', 'slack', [p.id], 'שרשרת של ' + g.n + ' חוליות, עם רפיון של ' + f1(g.slack * 10) + ' מ"מ. הרחיקו את הצירים ב-' + f1(g.slack * 5) + ' מ"מ, או הוסיפו גלגל מתיחה.', 'A chain of ' + g.n + ' links, with ' + f1(g.slack * 10) + ' mm of slack. Move the shafts ' + f1(g.slack * 5) + ' mm apart, or add an idler.');
    });
    /* one track on each wheel */
    var onWheel = {};
    d.parts.forEach(function (p) {
      if (p.type !== 'track' || G[p.id].bad) return;
      [p.a, p.b].forEach(function (w) { if (onWheel[w]) block('trackBusy', [p.id, w]); onWheel[w] = p.id; });
    });
    /* a brace must not pass through another part: its middle is tested, not the ends that meet the frame */
    d.parts.forEach(function (p) {
      var g = G[p.id];
      if (p.type !== 'brace' || g.bad) return;
      var hitB = {}, skipB = {}, rr = g.r * 0.8;
      parents(p).forEach(function (q) { skipB[q] = 1; });
      for (var sv = g.r + 3; sv <= g.len - g.r - 3; sv += 1) {
        var bpt = [0, 1, 2].map(function (q) { return g.ends[0][q] + g.dir[q] * sv; }), bb = { box: boxOf(bpt, [rr, rr, rr]) };
        solids.forEach(function (o) { if (!skipB[o.id] && !hitB[o.id] && o.part.par !== p.id && hits(bb, o, 0.05)) hitB[o.id] = 1; });
      }
      Object.keys(hitB).forEach(function (id) { block('braceHit', [p.id, id], B('הפרופיל האלכסוני עובר דרך ' + nameOf(G[id]).he + '.', 'The diagonal profile passes through a ' + nameOf(G[id]).en + '.')); });
    });
    /* a brace only stiffens the frame when both its ends reach a profile */
    d.parts.forEach(function (p) {
      var g = G[p.id];
      if (p.type !== 'brace' || g.bad) return;
      var loose = g.ends.filter(function (e) {
        return !profiles.some(function (q) { for (var k = 0; k < 3; k++) if (e[k] < q.box.min[k] - g.r - 0.6 || e[k] > q.box.max[k] + g.r + 0.6) return false; return true; });
      }).length;
      if (loose) issue('warn', 'braceFree', [p.id], loose === 2 ? 'שני הקצוות של הפרופיל האלכסוני אינם נוגעים בפרופיל של השלדה.' : 'קצה אחד של הפרופיל האלכסוני אינו נוגע בפרופיל של השלדה.', loose === 2 ? 'Neither end of the diagonal profile reaches a profile of the frame.' : 'One end of the diagonal profile does not reach a profile of the frame.');
    });
    /* the battery of the parts box is 24 V: a 12 V motor on it would burn */
    if (d.parts.some(function (p) { return p.type === 'battery' && !G[p.id].bad; }))
      d.parts.forEach(function (p) { if (p.type === 'motor' && !G[p.id].bad && motorOf(p).v !== 24) issue('warn', 'volt', [p.id], 'המנוע הזה מיועד ל-' + motorOf(p).v + 'V, והמצבר נותן 24V. בלי ממיר מתח המנוע יישרף.', 'This motor is made for ' + motorOf(p).v + ' V, and the battery gives 24 V. Without a voltage converter the motor will burn out.'); });
    var speeds = drive.wheels.filter(function (w) { return w.kmh; }).map(function (w) { return w.kmh; });
    if (speeds.length > 1 && Math.max.apply(null, speeds) / Math.min.apply(null, speeds) > 1.02)
      issue('warn', 'speeds', drive.wheels.map(function (w) { return w.id; }), 'הגלגלים המונעים אינם מסתובבים באותה מהירות, ולכן על הקרקע הם ייגררו זה כנגד זה.', 'The driven wheels do not turn at the same speed. On the ground they will drag against each other.');

    /* weight, and standing on the ground */
    var kg = 0, com = [0, 0, 0], lowest = Infinity, lowestG = null, top = 0;
    d.parts.forEach(function (p) {
      var g = G[p.id], m = 0;
      if (g.bad) return;
      if (p.type === 'profile') m = p.cube ? (secOf(p) === '2020' ? 0.03 : 0.12) : SECS[secOf(p)].kg * p.len; else if (p.type === 'shaft') m = KG.shaft * p.len * Math.pow((g.bore || 20) / 20, 2);
      else if (p.type === 'wheel') m = KG.wheel * g.f * g.f; else if (p.type === 'motor') m = motorOf(p).kg;
      else if (p.type === 'caster') m = (CASTERS[p.d] || CASTERS[100]).kg; else if (p.type === 'plate') m = 0.00135 * p.la * p.lt;
      else if (p.type === 'sprocket') m = p.pulley ? 0.006 * p.n : 0.02 * p.n; else if (p.type === 'chain') m = g.isBelt ? 0.0012 * g.n * BELT_PITCH : KG.chain * g.n * PITCH;
      else if (p.type === 'track') m = 0.012 * g.width * g.belt.len / 10; else if (p.type === 'bearing') m = BEARS[boreOf(p)].kg;
      else if (p.type === 'steer') m = (CASTERS[p.d] || CASTERS[100]).kg + 0.4;
      else if (p.type === 'elec') m = RE.KINDS[p.kind].kg; else if (g.soft) m = SOFTKG(g); else if (p.type === 'battery' && p.real) m = RE.KINDS.battery.kg;
      else if (p.type === 'deck') m = KG.deck * p.lx * p.lz; else if (p.type === 'shape') m = p.kg > 0 ? +p.kg : 0; else if (p.type === 'brace') m = SECS[p.sec === '2020' ? '2020' : '4040'].kg * g.len; else m = KG[p.type] || 0;
      var c = g.box ? centre(g.box) : g.c;
      kg += m; for (var k = 0; k < 3; k++) com[k] += m * c[k];
      if (g.box) { if (g.box.min[1] < lowest) { lowest = g.box.min[1]; lowestG = g; } top = Math.max(top, g.box.max[1]); }
    });
    if (kg) com = com.map(function (v) { return v / kg; });
    /* a wheel under a track touches the ground through the track, which is TRACK_T thick */
    var tracked = {};
    d.parts.forEach(function (p) { if (p.type === 'track' && !G[p.id].bad) { tracked[p.a] = 1; tracked[p.b] = 1; } });
    function foot(g) { return g.box.min[1] - (tracked[g.id] ? TRACK_T : 0); }
    var wheelsG = solids.filter(function (g) { return (g.type === 'wheel' && g.axis !== 1) || g.type === 'caster' || g.type === 'steer'; }), contact = wheelsG.filter(function (g) { return foot(g) < 0.15; });
    var stand = { kg: kg, com: com, lowest: lowest === Infinity ? 0 : lowest, top: top, wheels: wheelsG.length, contact: contact.length, stable: false };
    if (wheelsG.length) {
      if (lowestG && lowestG.type !== 'wheel' && lowestG.type !== 'caster' && lowestG.type !== 'steer' && lowestG.type !== 'track' && lowest < Math.min.apply(null, wheelsG.map(foot)) - 0.1)
        issue('warn', 'belly', [lowestG.id], 'החלק הנמוך ביותר הוא ' + NAMES[lowestG.type].he + ', ולא גלגל, ולכן הרובוט יישען עליו.', 'The lowest part is a ' + NAMES[lowestG.type].en + ' and not a wheel: the robot will rest on it.');
      else if (!contact.length) issue('warn', 'floating', [], 'הגלגלים אינם נוגעים בקרקע. לחצו על "הנמך לקרקע".', 'The wheels do not touch the ground. Press "Drop to ground".');
      else {
        if (contact.length < wheelsG.length) issue('warn', 'airWheel', wheelsG.filter(function (g) { return contact.indexOf(g) < 0; }).map(function (g) { return g.id; }), 'יש גלגל שנשאר באוויר, כי הגלגלים אינם באותו גובה.', 'A wheel is left in the air: the wheels are not at the same height.');
        var poly = hull(contact.map(function (g) { return [g.c[0], g.c[2]]; }));
        stand.stable = contact.length >= 3 && inside(poly, [com[0], com[2]]);
        if (contact.length < 3) issue('warn', 'fewWheels', [], 'פחות משלושה גלגלים נוגעים בקרקע, ולכן הרובוט לא יעמוד.', 'Fewer than three wheels on the ground: the robot will not stand.');
        else if (!stand.stable) issue('warn', 'tip', [], 'מרכז הכובד המשוער נמצא מחוץ לשטח שבין הגלגלים, ולכן הרובוט יתהפך.', 'The estimated centre of gravity lies outside the area between the wheels: the robot will tip over.');
        var zs = contact.map(function (g) { return g.c[2]; }), track = Math.max.apply(null, zs) - Math.min.apply(null, zs);
        stand.track = track;
        if (stand.stable && track > 1 && top / track > 0.95) issue('warn', 'tall', [], 'הרובוט גבוה וצר, ולכן כשהוא טעון הוא עלול להתהפך בשיפוע או בפנייה חדה.', 'The robot is tall and narrow: loaded, it may tip over on a slope or in a sharp turn.');
      }
    }
    d.parts.forEach(function (p) {
      if (p.type !== 'deck' || G[p.id].bad) return;
      var n = profiles.filter(function (g) { return Math.abs(g.box.max[1] - p.p[1]) < 0.05 && overlap({ min: [g.box.min[0], 0, g.box.min[2]], max: [g.box.max[0], 1, g.box.max[2]] }, { min: [G[p.id].box.min[0], 0, G[p.id].box.min[2]], max: [G[p.id].box.max[0], 1, G[p.id].box.max[2]] }, 0.5); }).length;
      if (n < 2) issue('warn', 'deckAir', [p.id], 'המשטח נשען על פחות משני פרופילים.', 'The deck rests on fewer than two profiles.');
    });

    var elec = RE.check(d), open = elec.filter(function (c) { return c.lvl !== 'info'; });
    if (open.length) issue(open.some(function (c) { return c.lvl === 'err'; }) ? 'err' : 'warn', 'wiring', [], 'החיווט עוד לא מוכן: ' + open.length + ' דברים לטפל בהם. הפירוט בלשונית "חיווט".', 'The wiring is not ready: ' + open.length + ' things to see to, listed in the "Wiring" tab.');
    var A = { G: G, blocks: blocks, issues: issues, joints: joints, drive: drive, stand: stand, elec: elec };
    A.bom = bom(d, A);
    A.missions = MISSIONS.filter(function (m) { return !m.wire || RE.hasElec(d); }).map(function (m) { return { t: m.t, ok: !!m.test(d, A), farm: !!m.farm, wheels: !!m.wheels }; });
    return A;
  }

  /* ---------- the parts list: how many of each part the design uses ---------- */
  function bom(d, A) {
    var G = A.G, n = { profile: 0, bracket: 0, bearing: 0, shaft: 0, wheel: 0, motor: 0, battery: 0, estop: 0, control: 0, idler: 0, coupling: 0, chain: 0, chains: 0, bolts: 0, spr: {}, plate: 0, caster: 0 }, cuts = {}, longShaft = 0;
    var bySec = {}, cubes = {}, wheels = {}, motors = {}, casters = {}, plates = [], smallBr = 0, shapes = {}, shapeKeys = [], braces = 0, bears = {}, shafts = {}, pulleys = {}, belts = {}, trackLens = [], steers = {};
    n.elec = {};
    var made = {}, glands = 0, seal = 0, wins = 0, straps = [];
    d.parts.forEach(function (p) {
      if (G[p.id].bad) return;
      if (p.type === 'shape') {                      // the student's own parts, by name and size
        var dims = p.kind === 'cyl' ? '⌀' + f1(p.d) + ' × ' + f1(p.len) : p.s.map(f1).join(' × '), sk = (p.name || '') + '|' + p.kind + '|' + dims;
        if (!shapes[sk]) { shapes[sk] = { n: 0, name: p.name, kind: p.kind, dims: dims }; shapeKeys.push(sk); }
        shapes[sk].n++;
        return;
      }
      if (p.type === 'brace') {                      // a diagonal is cut from the same profile, and held by an angle joint at each end
        var bs = p.sec === '2020' ? '2020' : '4040', blen = G[p.id].len, bk = bs + '|' + f1(blen);
        n.profile += blen; bySec[bs] = (bySec[bs] || 0) + blen; cuts[bk] = (cuts[bk] || 0) + 1; braces++; n.bolts += 4;
        return;
      }
      if (RS.SOFT[p.type]) { var sk0 = p.type + (p.kind ? '-' + p.kind : ''); made[sk0] = (made[sk0] || 0) + 1; if (p.type === 'cover') { if (p.kind === 'base') glands += G[p.id].glands.length; else { seal += G[p.id].seal; if (G[p.id].win) wins++; } } if (p.type === 'tray') straps.push(G[p.id].strapLen); return; }
      if (p.type === 'elec') { n.elec[p.kind] = (n.elec[p.kind] || 0) + 1; n.bolts += 2; return; }
      if (p.type === 'bearing') { var bb = boreOf(p); bears[bb] = (bears[bb] || 0) + 1; n.bolts += 2; return; }
      if (p.type === 'shaft') { var sb = G[p.id].bore || 20; shafts[sb] = (shafts[sb] || 0) + 1; if (p.len > 30.001) longShaft++; return; }
      if (p.type === 'sprocket' && p.pulley) { pulleys[p.n] = (pulleys[p.n] || 0) + 1; return; }
      if (p.type === 'chain' && G[p.id].isBelt) { var bn = G[p.id].n; belts[bn] = (belts[bn] || 0) + 1; return; }
      if (p.type === 'track') { trackLens.push(f1(G[p.id].belt.len)); return; }
      if (p.type === 'steer') { var sd = CASTERS[p.d] ? p.d : 100; steers[sd] = (steers[sd] || 0) + 1; n.bolts += 4; return; }
      if (p.type === 'profile' && p.cube) { cubes[secOf(p)] = (cubes[secOf(p)] || 0) + 1; n.bolts += 3; return; }
      if (p.type === 'profile') { n.profile += p.len; var sc = secOf(p), key = sc + '|' + f1(p.len); bySec[sc] = (bySec[sc] || 0) + p.len; cuts[key] = (cuts[key] || 0) + 1; }
      else if (p.type === 'wheel') { var wd = WHEELS.indexOf(p.d) >= 0 ? p.d : 12; wheels[wd] = (wheels[wd] || 0) + 1; }
      else if (p.type === 'motor') { var mk = MOTORS[p.model] ? p.model : 'my1016'; motors[mk] = (motors[mk] || 0) + 1; }
      else if (p.type === 'caster') { var cd = CASTERS[p.d] ? p.d : 100; casters[cd] = (casters[cd] || 0) + 1; }
      else if (p.type === 'plate') plates.push(f1(p.la) + '×' + f1(p.lt));
      if (p.type === 'bracket' && G[p.id].sz < 1) smallBr++;
      if (p.type === 'chain') { n.chain += G[p.id].n * PITCH; n.chains++; }
      else if (p.type === 'sprocket') n.spr[p.n] = (n.spr[p.n] || 0) + 1;
      else if (n[p.type] !== undefined && p.type !== 'profile') n[p.type]++;
      if (p.type === 'shaft' && p.len > 30.001) longShaft++;
      n.bolts += { bracket: 2, bearing: 2, motor: 4, battery: 4, control: 4, estop: 1, idler: 1, plate: 4, caster: 4 }[p.type] || 0;
    });
    n.wheel = Object.keys(wheels).reduce(function (a, k) { return a + wheels[k]; }, 0);
    var PT = RB.PARTS, rows = [];
    function row(id, used, unit, name, note) { rows.push({ id: id, name: name || PT[id].name, used: used, unit: unit, note: note }); }      // quantities only: the site shows no prices
    row('profile', (bySec['4040'] || 0) / 100, 'm');
    ['2020', '2040', '4080'].forEach(function (sc) { if (bySec[sc]) row('prof' + sc, bySec[sc] / 100, 'm', B('פרופיל אלומיניום ' + sc, sc + ' aluminium profile')); });
    ['2020', '4040'].forEach(function (sc) { if (cubes[sc]) row('cube' + sc, cubes[sc], '', B('קוביית פינה ל-' + sc, sc + ' corner cube')); });
    row('bracket', n.bracket - smallBr, '');
    if (smallBr) row('bracket20', smallBr, '', B('זווית 90 מעלות קטנה, ל-2020', 'Small corner bracket, for 2020'));
    if (braces) row('pivot', braces * 2, '', B('מחבר זווית מתכוונן (ציר)', 'Adjustable angle joint (pivot)'), B('שניים לכל פרופיל אלכסוני. את הקצוות של האלכסון חותכים בזווית, או משאירים ישרים ומחברים בציר.', 'Two for each diagonal profile. The ends of the diagonal are cut at an angle, or left square and joined with the pivot.'));
    /* every bolt by its size, and the nuts it takes. While something is dragged the short count is enough */
    var BL = P.robotBuild && !RE.fast ? P.robotBuild.boltList(d, A) : null;
    if (BL) {
      A.bolts = BL.list;
      row('tnut', BL.t, '');
      BL.bolts.forEach(function (b) { row('bolt-' + b.size, b.n, '', B('בורג אלן ' + b.size, b.size + ' socket head bolt')); });
      BL.nuts.forEach(function (b) { row('nut-' + b.size, b.n, '', B('אום ' + b.size + ' ננעל', b.size + ' lock nut')); });
    } else row('tnut', n.bolts, '');
    row('bearing', bears[20] || 0, '');
    [12, 25].forEach(function (bd) { if (bears[bd]) row('bearing' + bd, bears[bd], '', B('מיסב בלוק ' + BEARS[bd].name + ' (' + bd + ' מ"מ)', BEARS[bd].name + ' pillow block bearing (' + bd + ' mm)')); });
    [12, 20, 25].forEach(function (bd) { if (bd === 20 || shafts[bd]) row(bd === 20 ? 'shaft' : 'shaft' + bd, shafts[bd] || 0, '', B('ציר פלדה ' + bd + ' מ"מ', bd + ' mm steel shaft')); });
    row('wheel', wheels[12] || 0, '');
    [8, 10, 14, 16].forEach(function (wd) { if (wheels[wd]) row('wheel' + wd, wheels[wd], '', wd === 14 ? B('גלגל שטח 145/70-6 (קוטר חיצוני כ-355 מ"מ)', 'Off-road wheel 145/70-6 (about 355 mm outside)') : B('גלגל ' + wd + ' אינץ\'', wd + ' inch wheel')); });
    row('hub', n.wheel, '');
    [75, 100, 125, 200].forEach(function (cd) { if (casters[cd]) row('caster' + cd, casters[cd], '', B('גלגל מסתובב ' + cd + ' מ"מ', cd + ' mm swivel caster')); });
    if (plates.length) row('plate', plates.length, '', B('פלטת אלומיניום 6 מ"מ', '6 mm aluminium plate'), B('מידות בס"מ: ' + plates.join(', '), 'Sizes in cm: ' + plates.join(', ')));
    var table = { 12: ['sp12'], 15: ['sp15'], 18: ['sp18'] }, teeth = Object.keys(n.spr).map(Number);
    [12, 15, 18].forEach(function (t) { if (teeth.indexOf(t) < 0) teeth.push(t); });
    teeth.sort(function (a, b) { return a - b; }).forEach(function (t) {
      if (table[t]) row(table[t][0], n.spr[t] || 0, '', B('גלגל שיניים ' + t + ' שיניים', t + '-tooth sprocket'));
      else row('spr' + t, n.spr[t], '', B('גלגל שיניים ' + t + ' שיניים', t + '-tooth sprocket'));
    });
    row('chain', n.chain / 100, 'm');
    row('masterlink', n.chains, '');
    row('idler', n.idler, '');
    Object.keys(pulleys).map(Number).sort(function (a, b) { return a - b; }).forEach(function (t) { row('pul' + t, pulleys[t], '', B('גלגל רצועה HTD 5M, ' + t + ' שיניים', 'HTD 5M belt pulley, ' + t + ' teeth')); });
    Object.keys(belts).map(Number).sort(function (a, b) { return a - b; }).forEach(function (t) { row('belt' + t, belts[t], '', B('רצועת שיניים HTD 5M, ' + t + ' שיניים (' + f1(t * BELT_PITCH) + ' ס"מ)', 'HTD 5M timing belt, ' + t + ' teeth (' + f1(t * BELT_PITCH) + ' cm)')); });
    if (trackLens.length) row('track', trackLens.length, '', B('זחל גומי', 'Rubber track'), B('אורך היקפי בס"מ: ' + trackLens.join(', '), 'Length round in cm: ' + trackLens.join(', ')));
    [75, 100, 125, 200].forEach(function (sd) { if (steers[sd]) row('steer' + sd, steers[sd], '', B('גלגל היגוי ' + sd + ' מ"מ, עם זרוע היגוי', sd + ' mm steered wheel, with a steering arm'), B('צריך גם מנוע סרוו או מפעיל ליניארי שמסובב את הזרוע.', 'It also needs a servo or a linear actuator to turn the arm.')); });
    if (n.coupling) row('coupling', n.coupling, '', B('מצמד לסתות (ציר המנוע ל-20 מ"מ)', 'Jaw coupling (motor shaft to 20 mm)'), B('בחרו אותו לפי הקוטר של ציר המנוע.', 'Chosen to fit the motor shaft diameter.'));
    row('motor', motors.my1016 || 0, '');
    ['fast', 'strong', 'small'].forEach(function (mk) { if (motors[mk]) row('motor' + mk, motors[mk], '', MOTORS[mk].name); });
    row('battery', n.battery, '');
    row('estop', n.estop, '');
    Object.keys(RE.KINDS).forEach(function (k) { if (n.elec[k]) row('elec-' + k, n.elec[k], '', RE.KINDS[k].name, RE.KINDS[k].extra ? B('לא נמצא בטבלת הרכש, וצריך להוסיף אותו.', 'Not in the purchase table: add it.') : undefined); });
    /* what is made in the workshop or ordered from a sheet metal shop; the files are in the tab "Build it", under "Cutting" */
    [['mount', B('תושבת מנוע, מרותכת מפלדה 6 מ"מ', 'Motor bracket, welded from 6 mm steel'), B('ימין ושמאל הם תמונת ראי.', 'Right and left mirror each other.')], ['tray', B('מגש מצבר, אלומיניום 3 מ"מ מכופף', 'Battery tray, bent from 3 mm aluminium')],
      ['guard-low', B('מגן שרשרת תחתון, אלומיניום 2 מ"מ מכופף', 'Lower chain guard, bent from 2 mm aluminium')], ['guard-lid', B('מגן שרשרת עליון, אלומיניום 2 מ"מ', 'Upper chain guard, 2 mm aluminium')], ['guard-top', B('מגן לגלגל השיניים של המנוע, הדפסת PETG', 'Guard over the motor sprocket, printed in PETG'), B('ימין ושמאל הם תמונת ראי.', 'Right and left mirror each other.')],
      ['cover-base', B('פס מעברי כבלים, אלומיניום 3 מ"מ מכופף', 'Cable entry strip, bent from 3 mm aluminium')], ['cover-lid', B('מכסה שקוף, פוליקרבונט 3 מ"מ', 'Clear cover, 3 mm polycarbonate')]
    ].forEach(function (q) { if (made[q[0]]) row('made-' + q[0], made[q[0]], '', q[1], q[2]); });
    if (straps.length) row('strap', straps.length, '', B('רצועת אבזם 25 מ"מ למצבר', 'Buckle strap for the battery, 25 mm'), B('אורך בס"מ: ' + straps.join(', '), 'Length in cm: ' + straps.join(', ')));
    if (glands) row('gland', glands, '', B('מעבר כבל אטום (PG7, PG9)', 'Cable gland (PG7, PG9)'));
    if (wins) row('dinwin', wins, '', B('חלון DIN עם דלת, 4 מודולים', 'DIN window with a door, 4 modules'), B('נותן גישה לידית המפסק כשהמכסה סגור.', 'Gives access to the handle of the breaker with the cover closed.'));
    if (seal) row('seal', Math.ceil(seal / 10) / 10, 'm', B('רצועת איטום EPDM, 10×3 מ"מ', 'EPDM sealing strip, 10×3 mm'));
    row('control', n.control, '', B('קופסת בקרה (כל האלקטרוניקה)', 'Control box (all the electronics)'));
    shapeKeys.forEach(function (sk, i) {
      var s = shapes[sk], kindName = { cyl: B('גליל', 'Cylinder'), arm: B('מקטע זרוע', 'Arm segment'), grip: B('תפסנית', 'Gripper') }[s.kind] || B('קופסה', 'Box');
      row('shape' + i, s.n, '', s.name ? B(s.name, s.name) : kindName, B((s.name ? kindName.he + ', ' : '') + 'חלק חופשי. מידות בס"מ: ' + s.dims, (s.name ? kindName.en + ', ' : '') + 'free part. Sizes in cm: ' + s.dims));
    });
    return {
      rows: rows,
      cuts: Object.keys(cuts).map(function (k) { var q = k.split('|'); return { sec: q[0], len: +q[1], n: cuts[k] }; }).sort(function (a, b) { return a.sec === b.sec ? b.len - a.len : a.sec < b.sec ? -1 : 1; }), profile: n.profile, chain: n.chain, count: n
    };
  }

  /* ---------- goals for the students, checked automatically ---------- */
  var BED = { w: 30, h: 30 };                       // the free way under the robot, in cm
  var MISSIONS = [
    /* `farm` marks the goals of the farm carrier robot; a free concept (design.meta.goal === 'free') is not measured by them */
    { farm: true, t: B('מתחת לרובוט יש מעבר פנוי ברוחב ' + BED.w + ' ס"מ ובגובה ' + BED.h + ' ס"מ, כדי לעבור מעל צמחים', 'Under the robot there is a free way ' + BED.w + ' cm wide and ' + BED.h + ' cm high, to pass over plants'), test: function (d, A) {
      var tunnel = { min: [-1e4, 0, -BED.w / 2], max: [1e4, BED.h, BED.w / 2] }, any = false, hit = false;
      d.parts.forEach(function (p) { var g = A.G[p.id]; if (g.bad || !g.box) return; any = true; if (overlap(g.box, tunnel, 0.05)) hit = true; });
      return any && !hit && A.stand.contact >= 3;
    } },
    { farm: true, t: B('ארבעה גלגלים נוגעים בקרקע, וכולם מונעים', 'Four wheels on the ground, all of them driven'), test: function (d, A) { return A.stand.contact >= 4 && A.drive.wheels.length >= 4 && A.drive.wheels.every(function (w) { return w.kmh; }); } },
    { farm: true, t: B('מהירות נסיעה בין 2 ל-4 קמ"ש', 'A driving speed between 2 and 4 km/h'), test: function (d, A) { var w = A.drive.wheels.filter(function (x) { return x.kmh; }); return w.length > 0 && w.every(function (x) { return x.kmh >= 2 && x.kmh <= 4; }); } },
    { wheels: true, t: B('הרובוט יציב: מרכז הכובד נמצא בין הגלגלים', 'The robot is stable: the centre of gravity is between the wheels'), test: function (d, A) { return A.stand.stable; } },
    { farm: true, t: B('יש מצבר, קופסת בקרה ולחצן חירום', 'There is a battery, a control box and an emergency stop'), test: function (d, A) { var c = A.bom.count; return c.battery > 0 && (c.control > 0 || (c.elec.pico > 0 && (c.elec.driver > 0 || c.elec.duo > 0))) && c.estop > 0; } },
    { wire: true, t: B('החיווט שלם: בהפעלה כל מנוע מקבל פקודות, ולחצן החירום עוצר אותם', 'The wiring is complete: with power on every motor takes commands, and the emergency stop halts them'), test: function (d, A) {
      var on = RE.power(d, { breaker: true, start: true, go: 1 }), run = RE.power(d, { breaker: true, coils: on.coils, go: 1 }), stop = RE.power(d, { breaker: true, estop: true, coils: on.coils, go: 1 }), ms = Object.keys(run.motors);
      return ms.length > 0 && ms.every(function (m) { return run.motors[m] && !stop.motors[m]; }) && !A.elec.some(function (c) { return c.lvl === 'err'; });
    } },
    { t: B('לא נשארה אף בעיה ברשימת "מה חסר"', 'Nothing is left in the "What is missing" list'), test: function (d, A) { return d.parts.length > 0 && !A.blocks.length && !A.issues.length; } }
  ];

  /* ---------- editing ---------- */
  /* try a change on a copy; refuse it if it creates something impossible */
  function attempt(d, A0, fn) {
    var n = clone(d), stop = fn(n);
    RE.prune(n);
    if (stop && stop.he) return { ok: false, t: stop, design: n, A: A0 };
    var A = analyse(n), old = {}, nb, had = {};
    (A0 ? A0.blocks : []).forEach(function (b) { old[b.sig] = 1; });
    function fresh() { return A.blocks.filter(function (b) { return !old[b.sig]; }); }
    /* a made part that no longer fits after the change (a guard whose chain moved) comes off by itself: it never stops the change */
    d.parts.forEach(function (p) { if (RS.SOFT[p.type]) had[p.id] = 1; });
    var off = {}; fresh().forEach(function (b) { if (b.ids.length === 1 && had[b.ids[0]]) off[b.ids[0]] = 1; });
    if (Object.keys(off).length) { n.parts = n.parts.filter(function (p) { return !off[p.id]; }); RE.prune(n); A = analyse(n); }
    nb = fresh()[0];
    return nb ? { ok: false, t: nb.t, ids: nb.ids, design: n, A: A } : { ok: true, design: n, A: A };
  }
  function dependents(d, id) {                      // everything that hangs on this part, directly or not
    var out = {}, grew = true;
    out[id] = 1;
    while (grew) {
      grew = false;
      d.parts.forEach(function (p) { if (!out[p.id] && parents(p).some(function (q) { return out[q]; })) { out[p.id] = 1; grew = true; } });
    }
    delete out[id];
    return Object.keys(out);
  }
  function remove(d, id) { var gone = {}; gone[id] = 1; dependents(d, id).forEach(function (q) { gone[q] = 1; }); d.parts = d.parts.filter(function (p) { return !gone[p.id]; }); RE.prune(d); }
  function component(d, id) {                       // profiles bolted together through brackets, or through a corner cube, move as one
    var set = {}, grew = true, links = [];
    d.parts.forEach(function (p) { if (p.type === 'bracket') links.push([p.a, p.b]); });
    if (d.parts.some(function (p) { return p.cube; })) {
      var G = resolve(d), profs = d.parts.filter(function (p) { return p.type === 'profile' && !G[p.id].bad; });
      profs.forEach(function (cb) {
        if (!cb.cube) return;
        profs.forEach(function (q) { if (q.id !== cb.id) { var j = joint(G[cb.id], G[q.id]); if (j && j.type === 'cube') links.push([cb.id, q.id]); } });
      });
    }
    set[id] = 1;
    while (grew) {
      grew = false;
      links.forEach(function (l) { if (set[l[0]] !== set[l[1]]) { set[l[0]] = set[l[1]] = 1; grew = true; } });
    }
    return Object.keys(set);
  }
  /* pull a move onto the 0.5 cm grid, or onto contact / flush with a nearby profile */
  function snapDelta(A, movingIds, delta) {
    var moving = {}, out = delta.slice();
    movingIds.forEach(function (id) { moving[id] = 1; });
    var others = [], mine = [];
    Object.keys(A.G).forEach(function (id) { var g = A.G[id]; if (g.type === 'profile' && !g.bad) (moving[id] ? mine : others).push(g); });
    for (var k = 0; k < 3; k++) {
      if (Math.abs(delta[k]) < 1e-9) continue;
      var best = snap(delta[k]), bd = 1.5;
      mine.forEach(function (m) {
        others.forEach(function (o) {
          [o.box.max[k] - m.box.min[k], o.box.min[k] - m.box.max[k], o.box.min[k] - m.box.min[k], o.box.max[k] - m.box.max[k], o.c[k] - m.c[k]].forEach(function (cand) {
            var dist = Math.abs(cand - delta[k]);
            if (dist < bd) { bd = dist; best = cand; }
          });
        });
      });
      out[k] = best;
    }
    return out;
  }
  /* everything that moves when this part is moved: the profiles bolted to it, and the free parts
     (deck, free part, label) that rest on those profiles or touch them */
  function carried(d, A, id) {
    var p = find(d, id);
    if (!p) return [id];
    return withAttached(d, p.type === 'profile' ? resting(d, A, id) : [id]);
  }
  /* add the free parts that are attached (`par`) to any of these, directly or through other parts */
  function withAttached(d, ids) {
    var got = {}, out = ids.slice();
    ids.forEach(function (q) { got[q] = 1; });
    ids.forEach(function (q) { dependents(d, q).forEach(function (c) { var cp = find(d, c); if (!got[c] && cp && cp.p) { got[c] = 1; out.push(c); } }); });
    return out;
  }
  /* attach a free part to another part, or let it go (to = null). A part cannot hang on what hangs on it */
  function attach(d, id, to) {
    var p = find(d, id);
    if (!p || !p.p) return MSG.attachNo;
    if (!to) { delete p.par; return; }
    if (to === id || !find(d, to) || dependents(d, id).indexOf(to) >= 0) return MSG.attachLoop;
    p.par = to;
  }
  /* where a joint turns or slides: the pivot point and the world axis, from the part as it stands */
  function jointFrame(g, joint) {
    var k = AXI[joint.ax] === undefined ? 1 : AXI[joint.ax], b = g.box || boxOf(g.c, [0, 0, 0]), piv = centre(b), f = joint.piv;
    if (f && f.length === 2 && AXI[f.charAt(1)] !== undefined) { var fk = AXI[f.charAt(1)]; piv[fk] = f.charAt(0) === '-' ? b.min[fk] : b.max[fk]; }
    return { k: k, piv: piv };
  }
  function resting(d, A, id) {
    var ids = component(d, id), boxes = [], got = {}, grew = true;
    ids.forEach(function (q) { var g = A.G[q]; got[q] = 1; if (g && !g.bad && g.box) boxes.push(g.box); });
    while (grew) {                                  // what rests on a carried part is carried too: a crate on the deck on the frame
      grew = false;
      d.parts.forEach(function (q) {
        var g = A.G[q.id];
        if (got[q.id] || !q.p || q.type === 'profile' || !g || g.bad) return;
        var bx = g.box || boxOf(g.c, [1, 1, 1]);
        if (boxes.some(function (b) { return overlap(b, bx, -0.1); })) { got[q.id] = 1; ids.push(q.id); boxes.push(bx); grew = true; }
      });
    }
    return ids;
  }
  function moveProfiles(d, ids, delta) { ids.forEach(function (id) { var p = find(d, id); if (p && p.p) p.p = [p.p[0] + delta[0], p.p[1] + delta[1], p.p[2] + delta[2]]; }); }
  /* lengthen a profile at one end; the other end, and everything mounted on it, stays where it is */
  function stretch(d, id, end, by) {
    var p = find(d, id), k = AXI[p.ax];
    if (p.cube) return MSG.cubeLen;
    p.len = Math.round((p.len + by) * 1000) / 1000; p.p[k] += end * by / 2;
    d.parts.forEach(function (q) { if (q.on && q.on.id === id && SLOT[q.type]) q.on.s -= end * by / 2; });
  }
  function dropToGround(d, A) {
    var lo = A.stand.lowest;
    d.parts.forEach(function (p) { if (p.p) p.p[1] -= lo; });
  }
  /* slide a motor along its profile until its chain has no slack */
  function tension(d, chainId) {
    var ch = find(d, chainId), best = null;
    [ch.a, ch.b].forEach(function (sid) {
      var sp = find(d, sid), m = sp && find(d, sp.on.id);
      if (!m || m.type !== 'motor' || best) return;
      var s0 = m.on.s;
      for (var i = 0; i <= 300; i++) {
        var ds = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.01;
        m.on.s = s0 + ds;
        var g = resolve(d)[chainId];
        if (!g.bad && g.slack < 0.02) { best = m.on.s; break; }
      }
      m.on.s = best === null ? s0 : Math.round(best * 100) / 100;
    });
    return best !== null;
  }

  /* pull a sprocket into the plane of a nearby sprocket on another shaft, so a chain can join them */
  function alignPlane(A, body, w) {
    var best = w, bd = 2.5;
    Object.keys(A.G).forEach(function (id) {
      var o = A.G[id];
      if (o.type !== 'sprocket' || o.bad || o.axis !== body.axis || o.body === body.id) return;
      var dd = Math.abs(o.c[o.axis] - w);
      if (dd < bd) { bd = dd; best = o.c[o.axis]; }
    });
    return best;
  }

  /* ---------- snaps that help put parts across from each other ---------- */
  /* a new profile: line its sides or middle up with a nearby profile, or touch it (not along axis `skip`) */
  function flushSnap(A, c, h, skip) {
    var others = Object.keys(A.G).map(function (id) { return A.G[id]; }).filter(function (o) { return o.type === 'profile' && !o.bad; });
    for (var k = 0; k < 3; k++) {
      if (k === skip) continue;
      var mn = c[k] - h[k], mx = c[k] + h[k], best = 0, bd = 2;
      others.forEach(function (o) {
        [o.box.max[k] - mn, o.box.min[k] - mx, o.box.min[k] - mn, o.box.max[k] - mx, o.c[k] - c[k]].forEach(function (cand) { if (Math.abs(cand) < bd) { bd = Math.abs(cand); best = cand; } });
      });
      c[k] += best;
      if (k === 1 && c[1] < h[1]) c[1] = h[1];
    }
  }
  /* the bearing or shaft nearest to a line: `axis` is the bore direction, `k` the coordinate compared.
     With `mate`, look for another bearing already on the very same line (for centring a shaft). */
  function lineSnap(A, self, axis, k, v, thr, mate) {
    var best = null, bd = mate ? Infinity : thr, sg = self && A.G[self];
    Object.keys(A.G).forEach(function (id) {
      var o = A.G[id];
      if (id === self || o.bad || o.axis !== axis || !(o.type === 'bearing' || (!mate && o.type === 'shaft'))) return;
      if (mate) {
        for (var q = 0; q < 3; q++) if (q !== axis && Math.abs(o.c[q] - sg.c[q]) > 0.05) return;
        var dm = Math.abs(o.c[axis] - sg.c[axis]);
        if (dm > 0.1 && dm < bd) { bd = dm; best = o; }
        return;
      }
      var dd = Math.abs(o.c[k] - v);
      if (dd < bd) { bd = dd; best = o; }
    });
    return best;
  }
  /* while a part slides (s), pull it onto a line that suits it: a bearing onto another bearing or shaft,
     a shaft to the middle between its bearings. Returns the snapped s. */
  function slideSnap(A, id, s) {
    var g = A.G[id], p = g.part, ln, pg;
    if (p.type === 'bearing') {
      pg = A.G[p.on.id];
      ln = lineSnap(A, id, g.axis, pg.ax, pg.c[pg.ax] + s, 1.5);
      return ln ? Math.round((ln.c[pg.ax] - pg.c[pg.ax]) * 1000) / 1000 : s;
    }
    if (p.type === 'shaft' && g.supports && g.supports.length >= 2) {
      var lo = Infinity, hi = -Infinity, pb = A.G[p.on.id];
      g.supports.forEach(function (b) { lo = Math.min(lo, b.c[g.axis]); hi = Math.max(hi, b.c[g.axis]); });
      var mid = (lo + hi) / 2 - pb.c[g.axis];
      return Math.abs(mid - s) < 1.5 ? Math.round(mid * 1000) / 1000 : s;
    }
    return s;
  }

  /* ---------- where a new part would go, from what the pointer is on ---------- */
  function propose(d, A, type, hit, o) {
    o = o || {};
    var g = hit.id ? A.G[hit.id] : null, pt = hit.pt, f, s, part, k;
    function fail(key) { return { err: MSG[key] }; }
    if (g && g.bad) g = null;
    if (type === 'cube') { type = 'profile'; o = { ax: 'x', sec: o.sec === '2020' ? '2020' : '4040', cube: true }; }     // a corner cube is a profile that is as long as it is wide
    if (type === 'profile') {
      k = AXI[o.ax || 'x'];
      var sec = SECS[o.sec] ? o.sec : '4040', len = o.cube ? SECS[sec].h[0] * 2 : o.len || 40, np = { ax: AXN[k], len: len, sec: sec, wide: o.wide, cube: !!o.cube }, h = profH(np), c = [snap(pt[0]), 0, snap(pt[2])];
      if (!g) c[1] = h[1];
      else if (g.type === 'profile' || g.type === 'deck' || g.type === 'plate') {
        var gc = centre(g.box);
        f = faceAt(g, pt);
        c = [gc[0] + snap(pt[0] - gc[0]), gc[1] + snap(pt[1] - gc[1]), gc[2] + snap(pt[2] - gc[2])];
        c[f.k] = (f.sg > 0 ? g.box.max[f.k] : g.box.min[f.k]) + f.sg * h[f.k];
        if (c[1] < h[1]) c[1] = h[1];
      } else return fail('profFree');
      flushSnap(A, c, h, g ? faceAt(g, pt).k : 1);
      var made = { type: 'profile', p: c, ax: AXN[k], len: len };
      if (sec !== '4040') made.sec = sec;
      if (o.cube) made.cube = true;
      else if (SECS[sec].h[0] !== SECS[sec].h[1] && o.wide && o.wide !== made.ax) made.wide = o.wide;
      return { part: made };
    }
    if (type === 'box' || type === 'panel' || type === 'cyl' || type === 'label' || type === 'arm' || type === 'grip') {      // free parts: on the ground, or against whatever the pointer is on
      var fp = type === 'label' ? { type: 'label', text: o.text || 'Text' } : type === 'cyl' ? { type: 'shape', kind: 'cyl', d: o.d || 10, len: o.len || 20, ax: AXI[o.ax] === undefined ? 'y' : o.ax } : { type: 'shape', kind: type === 'arm' || type === 'grip' ? type : 'box', s: (o.s || [20, 20, 20]).slice() };
      if (type === 'arm') fp.joint = { t: 'hinge', ax: 'z', lo: -60, hi: 60, piv: '-y' };      // an arm segment comes with its joint at the bottom end
      var fh = type === 'label' ? [0, 6, 0] : shapeH(fp);
      if (!fh) return fail('size');
      var fc = [snap(pt[0]), snap(pt[1]), snap(pt[2])];
      if (g && g.box) { f = faceAt(g, pt); fc[f.k] = (f.sg > 0 ? g.box.max[f.k] : g.box.min[f.k]) + f.sg * fh[f.k]; }
      else fc[1] = pt[1] + fh[1];
      if (fc[1] < fh[1]) fc[1] = fh[1];
      fp.p = fc;
      if (type !== 'label') { if (o.color) fp.color = o.color; if (o.kg > 0) fp.kg = +o.kg; if (o.name) fp.name = String(o.name); }
      if (g) fp.par = g.id;                           // put on a part, it belongs to that part and moves with it
      return { part: fp };
    }
    if (type === 'brace') {                         // a diagonal from a point on one profile (o.a, the first click) to a point on another
      if (!o.a || !o.a.id) return fail('braceFirst');
      if (!g || g.type !== 'profile' || g.cube) return fail('braceTwo');
      if (g.id === o.a.id) return fail('braceSame');
      var ga0 = A.G[o.a.id];
      if (!ga0 || ga0.bad) return fail('braceFirst');
      var from = ga0.c.slice(); from[ga0.ax] += o.a.s;
      var spot = braceSpot(A.G, g, pt, from), jb = { type: 'brace', a: o.a.id, b: g.id, ea: { s: o.a.s }, eb: { s: spot.s } };
      if (o.sec === '2020') jb.sec = '2020';
      return { part: jb };
    }
    if (type === 'braceFree') {                     // the old way: between two points in space (kept for designs saved before)
      if (!o.a) return fail('braceFirst');
      var ea = o.a, eb = [snap(pt[0]), Math.max(0, snap(pt[1])), snap(pt[2])], bv = [eb[0] - ea[0], eb[1] - ea[1], eb[2] - ea[2]], bl = Math.round(Math.hypot(bv[0], bv[1], bv[2]) * 10) / 10;
      if (!(bl >= 4 && bl <= 300)) return fail('braceLen');
      var bp = { type: 'brace', p: [(ea[0] + eb[0]) / 2, (ea[1] + eb[1]) / 2, (ea[2] + eb[2]) / 2], len: bl };
      setBraceDir(bp, bv);
      if (o.sec === '2020') bp.sec = '2020';
      var low = Math.abs(braceDir(bp)[1]) * bl / 2 + braceR(bp) - bp.p[1];
      if (low > 0) bp.p[1] += low;                    // an end on the ground: lift the brace so that it lies on it, not in it
      return { part: bp };
    }
    if (type === 'deck') {
      if (!g || g.type !== 'profile') return fail('deckTop');
      f = faceAt(g, pt);
      if (f.k !== 1 || f.sg < 0) return fail('deckTop');
      return { part: { type: 'deck', p: [g.c[0] + snap(pt[0] - g.c[0]), g.box.max[1], g.c[2] + snap(pt[2] - g.c[2])], lx: o.lx || 60, lz: o.lz || 80, crates: o.crates === undefined ? 2 : o.crates } };
    }
    if (RS.SOFT[type]) {                            // a made part: it takes its place from the part it is put on
      if (g && g.type === 'sprocket' && (type === 'mount' || type === 'guard') && A.G[g.body] && A.G[g.body].type === 'motor') g = A.G[g.body];
      if (g && g.type === 'sprocket' && type === 'guard') { var gch = d.parts.filter(function (q) { return q.type === 'chain' && (q.a === g.id || q.b === g.id); })[0]; if (gch) g = A.G[gch.id]; }
      if (!g || RS.HOST[type].indexOf(g.type) < 0) return { err: RS.NEED[type] };
      var tries = [{ type: type, on: { id: g.id } }], spec, why = null, tg;
      if (type === 'guard') tries = g.type === 'motor' ? [{ type: 'guard', kind: 'top', on: { id: g.id } }] : ['low', 'lid'].map(function (kd) { return { type: 'guard', kind: kd, on: { id: g.id } }; });
      if (type === 'guard' && g.type === 'chain') [g.A.body, g.B.body].forEach(function (b0) { if (A.G[b0] && A.G[b0].type === 'motor') tries.unshift({ type: 'guard', kind: 'top', on: { id: b0 } }); });
      if (type === 'cover') { spec = RS.coverFor(d, A.G, g.id); if (!spec) return { err: RS.NEED.cover }; tries = ['base', 'lid'].map(function (kd) { var q = { type: 'cover', kind: kd, on: { id: g.id }, s: spec }; if (kd === 'base') q.gl = [[spec.u0 + 5, 4, 1.52], [(spec.u0 + spec.u1) / 2, 4, 1.52], [spec.u1 - 5, 4, 1.52]]; return q; }); }
      tries = tries.filter(function (q) { return !d.parts.some(function (x) { return x.type === q.type && x.kind === q.kind && x.on.id === q.on.id; }); });
      if (!tries.length) return { err: B('החלק הזה כבר נמצא כאן.', 'This part is already here.') };
      for (k = 0; k < tries.length; k++) { tg = RS.geo(tries[k], function (x) { return A.G[x]; }, d); if (tg && !tg.bad) return { part: tries[k] }; why = why || (tg && RS.MSG[tg.bad]); }
      return { err: why || RS.NEED[type] };
    }
    if (RE.KINDS[type] && !SLOT[type]) { o = { kind: type }; type = 'elec'; }      // every electrical part has its own tile in the parts box
    if (SLOT[type]) {
      if (!g || !(g.type === 'profile' || (g.type === 'plate' && type !== 'plate'))) return fail(type === 'plate' ? 'plateOn' : 'needProfile');
      f = faceAt(g, pt);
      if (g.type === 'plate') f = { k: g.k, sg: g.sg };                  // a plate takes parts on its outer face
      if ((type === 'caster' || type === 'steer') && (f.k !== 1 || f.sg > 0)) return fail('casterDown');
      if (f.k === g.ax) return fail('endFace');
      var lim = g.len / 2 - MARGIN[type];
      if (lim < 0) return fail('offProfile');
      s = Math.max(-lim, Math.min(lim, snap(pt[g.ax] - g.c[g.ax])));
      part = { type: type, on: { id: g.id, f: faceStr(f.k, f.sg), s: s } };
      if (type === 'bearing') {                     // line it up with a bearing or shaft across from it
        var ln = lineSnap(A, null, 3 - g.ax - f.k, g.ax, g.c[g.ax] + s, 3);
        if (ln) {
          part.on.s = Math.round(Math.max(-lim, Math.min(lim, ln.c[g.ax] - g.c[g.ax])) * 1000) / 1000;
          var lift = (ln.c[f.k] - (g.c[f.k] + f.sg * g.h[f.k])) * f.sg - BEARS[BEARS[o.dia] ? o.dia : 20].h;
          if (lift > 0.01 && lift <= 3) part.lift = Math.round(lift * 1000) / 1000;
        }
      }
      if (type === 'motor') { var t = 3 - g.ax - f.k; part.out = g.c[t] < 0 ? -1 : 1; part.u = 0; }
      if (type === 'battery' || type === 'control') { part.v = 0; part.turn = 0; }
      if (type === 'battery') part.real = BATS[o.real] ? o.real : 'page';
      if (type === 'estop') part.real = 1;
      if (type === 'elec') {                         // on a plate it goes where the pointer is, not only along the middle
        var et = 3 - g.ax - f.k;
        part.kind = o.kind; part.turn = 0; part.v = g.type === 'plate' ? Math.max(-g.h[et], Math.min(g.h[et], snap(pt[et] - g.c[et]))) : 0;
      }
      if (type === 'motor' && o.model && MOTORS[o.model] && o.model !== 'my1016') part.model = o.model;
      if (type === 'caster' || type === 'steer') part.d = CASTERS[o.d] ? o.d : 100;
      if (type === 'steer') part.max = o.max >= 5 && o.max <= 60 ? +o.max : 30;
      if (type === 'bearing' && BEARS[o.dia] && +o.dia !== 20) part.dia = +o.dia;
      if (type === 'plate') { part.la = o.la || 20; part.lt = o.lt || 20; part.v = 0; }
      return { part: part };
    }
    if (type === 'shaft') {
      if (g && g.type === 'motor') g = A.G[(d.parts.filter(function (q) { return q.type === 'coupling' && q.a === g.id; })[0] || {}).id] || g;
      if (g && g.type === 'coupling') return g.shaft ? fail('coupFull') : { part: { type: 'shaft', on: { id: g.id, s: 0 }, len: o.len || 30 } };
      if (g && g.type === 'shaft') return fail('bearingFull');
      if (!g || g.type !== 'bearing') return fail('needBearing');
      if (g.shafts) return fail('bearingFull');
      var sl = o.len || 30, ss = 0, mate = lineSnap(A, g.id, g.axis, g.axis, null, 0, true);
      if (mate) ss = Math.max(-(sl / 2 - 1.9), Math.min(sl / 2 - 1.9, (mate.c[g.axis] - g.c[g.axis]) / 2));   // centred between the two bearings
      return { part: { type: 'shaft', on: { id: g.id, s: Math.round(ss * 1000) / 1000 }, len: sl } };
    }
    if (type === 'coupling') {
      if (g && g.type === 'sprocket' && A.G[g.body] && A.G[g.body].type === 'motor') g = A.G[g.body];
      if (g && g.type === 'motor') {
        if (d.parts.some(function (q) { return (q.type === 'coupling' && q.a === g.id) || (q.type === 'sprocket' && q.on.id === g.id); })) return fail('motorBusy');
        return { part: { type: 'coupling', a: g.id } };
      }
      if (g && (g.type === 'sprocket' || g.type === 'wheel')) g = A.G[g.body];
      if (g && g.type === 'bearing' && g.shafts) g = A.G[g.shafts[0]];
      if (!g || g.type !== 'shaft') return fail('needCoupling');
      var gs = g, cands = [];                       // a shaft: find a motor that can be lined up in front of it
      Object.keys(A.G).forEach(function (id) { var m = A.G[id]; if (m.type === 'motor' && !m.bad && m.axis === gs.axis) cands.push(m); });
      cands.sort(function (a, b) { return Math.hypot(a.c[0] - gs.c[0], a.c[1] - gs.c[1], a.c[2] - gs.c[2]) - Math.hypot(b.c[0] - gs.c[0], b.c[1] - gs.c[1], b.c[2] - gs.c[2]); });
      for (var ci = 0; ci < cands.length; ci++) {
        var trial = clone(d), r = couple(trial, A, cands[ci].id, gs.id);
        if (!r && !analyse(trial).blocks.length) return { apply: (function (mid) { return function (n) { return couple(n, A, mid, gs.id); }; })(cands[ci].id) };
      }
      return fail('coupNoMotor');
    }
    if (type === 'sprocket' || type === 'wheel' || type === 'pulley') {
      if (g && (g.type === 'sprocket' || g.type === 'wheel')) g = A.G[g.body];
      if (g && g.type === 'bearing' && g.shafts) g = A.G[g.shafts[0]];
      if (type === 'wheel') {
        if (!g || g.type !== 'shaft') return fail('wheelShaft');
        var wp = { type: 'wheel', on: { id: g.id }, end: pt[g.axis] >= g.c[g.axis] ? 1 : -1 };
        if (WHEELS.indexOf(o.d) >= 0 && o.d !== 12) wp.d = o.d;
        return { part: wp };
      }
      if (!g || (g.type !== 'shaft' && g.type !== 'motor')) return fail('needShaft');
      if (g.type === 'motor' && d.parts.some(function (q) { return (q.type === 'coupling' && q.a === g.id) || (q.type === 'sprocket' && q.on.id === g.id); })) return fail('motorBusy');
      var lm = g.type === 'shaft' ? g.len / 2 - 1 : 1;
      s = alignPlane(A, g, g.c[g.axis] + (g.type === 'shaft' ? snap(pt[g.axis] - g.c[g.axis]) : 0)) - g.c[g.axis];
      var sp = { type: 'sprocket', on: { id: g.id, s: Math.round(Math.max(-lm, Math.min(lm, s)) * 1000) / 1000 }, n: o.n || (type === 'pulley' ? 20 : 15) };
      if (type === 'pulley') sp.pulley = true;      // a timing belt pulley rides on the shaft the same way
      return { part: sp };
    }
    if (type === 'bracket') {
      if (!g || g.type !== 'profile') return fail('noJoint');
      var spots = [];
      A.joints.forEach(function (j) {
        if (j.a !== g.id && j.b !== g.id) return;
        j.spots.forEach(function (sp, i) {
          if (!sp || j.used[i]) return;
          var mid = sp.c.slice(); mid[sp.d1.k] += sp.d1.sg * 1.2; mid[sp.d2.k] += sp.d2.sg * 1.2;      // the middle of the bracket, not its corner
          spots.push({ dist: Math.hypot(mid[0] - pt[0], mid[1] - pt[1], mid[2] - pt[2]), part: { type: 'bracket', a: j.a, b: j.b, k: i } });
        });
      });
      if (!spots.length) return fail('noJoint');
      spots.sort(function (a, b) { return a.dist - b.dist; });
      for (var si = 0; si < Math.min(4, spots.length); si++) {        // the nearest corner that really has room
        if (spots[si].dist > spots[0].dist + 8) break;
        if (attempt(d, A, function (n) { push(n, clone(spots[si].part)); }).ok) return { part: spots[si].part };
      }
      return { part: spots[0].part };
    }
    if (type === 'idler') {
      if (!g || g.type !== 'chain') return fail('needChain');
      return { part: { type: 'idler', on: { id: g.id }, span: 1 } };
    }
    return fail('noParent');
  }

  /* ---------- a quarter turn about a world axis ----------
     `ids` are free parts (profiles, decks) or parts on a slot; everything mounted on them turns too.
     Free parts turn about the middle of their common box; a slot part turns about its profile (k must be the profile's axis).
     Returns a message when the turn cannot be done; collisions are left to attempt(). */
  function rotate(n, A0, ids, k, dir) {
    var G = A0.G, i = (k + 1) % 3, j = (k + 2) % 3, set = {}, lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], free = [], piv, stop = null;
    function mp(a) { return a === k ? { k: k, sg: 1 } : a === i ? { k: j, sg: dir } : { k: i, sg: -dir }; }
    function rv(v) { var o = [0, 0, 0]; for (var a = 0; a < 3; a++) { var m = mp(a); o[m.k] = (v[a] - piv[a]) * m.sg; } return [o[0] + piv[0], o[1] + piv[1], o[2] + piv[2]]; }
    function near(a, b) { return Math.abs(a[0] - b[0]) < 0.05 && Math.abs(a[1] - b[1]) < 0.05 && Math.abs(a[2] - b[2]) < 0.05; }
    function md(dd) { var m = mp(dd.k); return m.k + ':' + dd.sg * m.sg; }
    ids.forEach(function (id) { set[id] = 1; dependents(n, id).forEach(function (q) { set[q] = 1; }); });
    ids.forEach(function (id) { var g = G[id]; if (g && !g.bad && g.part.p) { free.push(id); if (g.box) for (var a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], g.box.min[a]); hi[a] = Math.max(hi[a], g.box.max[a]); } } });
    if (lo[0] === Infinity) free.forEach(function (id) { var c = G[id].c; for (var a = 0; a < 3; a++) { lo[a] = Math.min(lo[a], c[a]); hi[a] = Math.max(hi[a], c[a]); } });
    piv = free.length ? [snap((lo[0] + hi[0]) / 2), snap((lo[1] + hi[1]) / 2), snap((lo[2] + hi[2]) / 2)] : [0, 0, 0];
    n.parts.forEach(function (p) {
      var g = G[p.id], pg, f, m, t;
      if (!set[p.id] || !g || g.bad) return;
      if (p.joint) {                                 // the joint keeps its place on the part: its axis and its pivot face turn too
        var jm = mp(AXI[p.joint.ax] === undefined ? 1 : AXI[p.joint.ax]), jf = p.joint.piv;
        p.joint.ax = AXN[jm.k];
        if (jm.sg < 0) { var jl = p.joint.lo; p.joint.lo = -p.joint.hi; p.joint.hi = -jl; }
        if (jf && jf.length === 2 && AXI[jf.charAt(1)] !== undefined) { var fm = mp(AXI[jf.charAt(1)]); p.joint.piv = faceStr(fm.k, (jf.charAt(0) === '-' ? -1 : 1) * fm.sg); }
      }
      if (p.type === 'profile') { p.p = rv(p.p); if (p.wide) p.wide = AXN[mp(AXI[p.wide]).k]; else if (SECS[secOf(p)].h[0] !== SECS[secOf(p)].h[1]) p.wide = AXN[mp(AXI[p.ax] === 1 ? 0 : 1).k]; p.ax = AXN[mp(AXI[p.ax]).k]; }
      else if (p.type === 'deck') {
        if (k !== 1) { stop = MSG.rotDeck; return; }
        p.p = rv(p.p); t = p.lx; p.lx = p.lz; p.lz = t;
      } else if (p.type === 'label') p.p = rv(p.p);
      else if (p.type === 'shape') { p.p = rv(p.p); p.rot = mEuler(mulM(rotM(k, 90 * dir), eulerM(p.rot || [0, 0, 0]))); if (!hasRot(p)) delete p.rot; }
      else if (p.type === 'brace' && p.a) {          // joined: its two ends keep their place on their profiles, which turn
        [[p.ea, p.a], [p.eb, p.b]].forEach(function (q) { if (q[0].f) { var ef = face(q[0].f), em = mp(ef.k); q[0].f = faceStr(em.k, ef.sg * em.sg); } if (q[0].s) q[0].s *= mp(G[q[1]].ax).sg; });
      }
      else if (p.type === 'brace') {
        var bd = braceDir(p), nd = [0, 0, 0];
        for (var ba = 0; ba < 3; ba++) { var bm = mp(ba); nd[bm.k] = bd[ba] * bm.sg; }
        p.p = rv(p.p); setBraceDir(p, nd);
      } else if (SLOT[p.type]) {
        pg = G[p.on.id]; f = face(p.on.f); t = 3 - pg.ax - f.k; m = mp(f.k);
        p.on.f = faceStr(m.k, f.sg * m.sg);
        if (p.on.s) p.on.s *= mp(pg.ax).sg;
        m = mp(t);
        if (p.u) p.u *= m.sg;
        if (p.v) p.v *= m.sg;
        if (p.type === 'motor') p.out = (p.out < 0 ? -1 : 1) * m.sg;
      } else if (p.type === 'shaft' || p.type === 'sprocket' || p.type === 'wheel') {
        m = mp(G[p.on.id].axis);
        if (p.on.s) p.on.s *= m.sg;
        if (p.type === 'wheel') p.end = (p.end < 0 ? -1 : 1) * m.sg;
      }
    });
    if (stop) return stop;
    var G2 = resolve(n);
    n.parts.forEach(function (p) {
      var g = G[p.id];
      if (!set[p.id] || !g || g.bad) return;
      if (p.type === 'bracket') {
        var jn = G2[p.a] && G2[p.b] && !G2[p.a].bad && !G2[p.b].bad && joint(G2[p.a], G2[p.b]), want = free.length ? rv(g.c) : g.c, keys = [md(g.d1), md(g.d2)].sort().join('|'), hit = -1;
        if (jn) jn.spots.forEach(function (sp, q) { if (sp && hit < 0 && near(sp.c, want) && [sp.d1.k + ':' + sp.d1.sg, sp.d2.k + ':' + sp.d2.sg].sort().join('|') === keys) hit = q; });
        if (hit < 0) stop = MSG.rotTied; else p.k = hit;
      } else if (p.type === 'idler' && free.length) {
        var target = rv(g.c), best = null, bd = Infinity;
        [0, 1].forEach(function (sp) {
          p.span = sp;
          var gi = resolve(n)[p.id];
          if (gi && !gi.bad) { var dd = Math.hypot(gi.c[0] - target[0], gi.c[1] - target[1], gi.c[2] - target[2]); if (dd < bd) { bd = dd; best = sp; } }
        });
        if (best === null) stop = MSG.rotTied; else p.span = best;
      }
    });
    if (stop) return stop;
    var G3 = resolve(n), low = 0;
    Object.keys(G).forEach(function (id) { if (!G[id].bad && G3[id] && G3[id].bad && (set[id] || parents(G[id].part).some(function (q) { return set[q]; }))) stop = MSG.rotTied; });
    if (stop) return stop;
    Object.keys(set).forEach(function (id) { var g = G3[id]; if (g && !g.bad && g.box) low = Math.min(low, g.box.min[1]); });
    if (low < 0 && free.length) moveProfiles(n, free, [0, -low, 0]);
  }

  /* ---------- a turn at any angle, for the parts that may leave the right angles ----------
     A free part turns `deg` about world axis k. A brace swings round (k = 1) or tilts (any other axis).
     A part that would dip into the ground is lifted to stand on it. */
  function liftUp(d, p) { var g = resolve(d)[p.id]; if (g && !g.bad && g.box && g.box.min[1] < 0) p.p[1] -= g.box.min[1]; }
  function turn(d, id, k, deg) {
    var p = find(d, id);
    if (!p) return;
    if (p.type === 'brace' && p.a) return;        // a joined diagonal follows its two profiles
    if (p.type === 'shape') { p.rot = mEuler(mulM(rotM(k, deg), eulerM(p.rot || [0, 0, 0]))); if (!hasRot(p)) delete p.rot; }
    else if (p.type === 'brace') {
      if (k === 1) p.yaw = ((((p.yaw || 0) + deg) % 360) + 360) % 360;
      else p.pitch = Math.max(-90, Math.min(90, (p.pitch || 0) + deg));
    } else return;
    liftUp(d, p);
  }
  /* make a plain profile free to turn at any angle: it becomes a diagonal profile in the same place.
     Only a profile with nothing on it can, since the slots of a turned profile are not modelled */
  function toBrace(d, id) {
    var p = find(d, id), i;
    if (!p || p.type !== 'profile' || p.cube) return MSG.braceTied;
    if (dependents(d, id).some(function (q) { var qp = find(d, q); return !qp.par || qp.par !== id || !qp.p; }) || component(d, id).length > 1) return MSG.braceTied;
    var sec = secOf(p), dir = [0, 0, 0];
    dir[AXI[p.ax]] = 1;
    var b = { id: p.id, type: 'brace', p: p.p.slice(), len: p.len };
    if (sec === '2020' || sec === '2040') b.sec = '2020';
    setBraceDir(b, dir);
    ['name', 'note', 'color', 'par', 'joint'].forEach(function (k) { if (p[k] !== undefined) b[k] = p[k]; });
    for (i = 0; i < d.parts.length; i++) if (d.parts[i].id === id) d.parts[i] = b;
  }
  /* set one of the three angles of a free part, or the yaw or pitch of a brace, to an exact value */
  function setAngle(d, id, key, deg) {
    var p = find(d, id);
    if (p && p.type === 'brace' && p.a) return MSG.size;
    if (!p || !isFinite(deg)) return MSG.size;
    if (p.type === 'shape') { var r = (p.rot || [0, 0, 0]).slice(); r[+key] = ((deg + 180) % 360 + 360) % 360 - 180; p.rot = r; if (!hasRot(p)) delete p.rot; }
    else if (p.type === 'brace') { if (key === 'yaw') p.yaw = (deg % 360 + 360) % 360; else p.pitch = Math.max(-90, Math.min(90, deg)); }
    else return MSG.size;
    liftUp(d, p);
  }

  /* ---------- join a motor to a shaft with a coupling ----------
     The motor slides along its profile and along its own axis, and is raised on spacer plates
     (or the shaft's bearings are), so that the two shafts meet on one line. */
  function couple(n, A, x, y) {
    var gx = A.G[x], gy = A.G[y], gm = gx.type === 'motor' ? gx : gy, gs = gm === gx ? gy : gx, sup = [];
    if (gm.type !== 'motor' || gs.type !== 'shaft') return MSG.needCoupling;
    if (n.parts.some(function (q) { return (q.type === 'sprocket' && q.on.id === gm.id) || (q.type === 'coupling' && q.a === gm.id); })) return MSG.motorBusy;
    if (gs.axis !== gm.axis) return MSG.coupAxis;
    var ax = gm.axis, o = gm.out, m = find(n, gm.id), k = gm.k, dk = gs.c[k] - gm.c[k];
    if ((gs.c[ax] - gm.c[ax]) * o < 2) return MSG.coupSide;
    if (dk * gm.sg > -1e-6) m.lift = Math.round(((m.lift || 0) + dk * gm.sg) * 1000) / 1000;          // raise the motor on spacers
    else {                                                                                           // or raise the bearings that hold the shaft
      var ok = true;
      sup = (gs.supports || []).map(function (b) { return find(n, b.id); });
      if (!sup.length) ok = false;
      sup.forEach(function (b) { var gb = A.G[b.id]; if (gb.k !== k) ok = false; else b.lift = Math.round(((b.lift || 0) - dk * gb.sg) * 1000) / 1000; if (b.lift < -1e-6) ok = false; });
      if (!ok) return B('הציר של המנוע רחוק ' + f1(Math.abs(dk)) + ' ס"מ מהקו של הציר, והגבהת המנוע או המיסבים לא תספיק כדי ליישר אותם. הזיזו את הפרופיל של המנוע.', 'The motor shaft is ' + f1(Math.abs(dk)) + ' cm off the line of the shaft, and raising the motor or the bearings cannot fix it. Move the motor\'s profile.');
    }
    if ((m.lift || 0) > 8 || sup.some(function (b) { return b.lift > 8; })) return B('כדי ליישר, צריך להגביה ביותר מ-8 ס"מ. הזיזו את הפרופיל של המנוע כך שיהיה קרוב יותר לגובה של הציר.', 'It would need more than 8 cm of spacers to line up: move the motor\'s profile closer to the height of the shaft.');
    m.on.s = Math.round((m.on.s + gs.c[gm.a] - gm.c[gm.a]) * 1000) / 1000;
    var near = gs.c[ax] - o * gs.len / 2;
    m.u = Math.round(((m.u || 0) + near - o * 2.5 - gm.c[ax]) * 1000) / 1000;
    if (Math.abs(m.u) > 15) return MSG.coupFar;
    push(n, { type: 'coupling', a: gm.id, b: gs.id });
  }

  /* ---------- copy one side of the robot to the other (across z = 0) ---------- */
  function mirror(d, A0, side) {
    return attempt(d, A0, function (n) {
      var G = A0.G, map = {}, later = [], pars = [];
      function mbox(b) { return { min: [b.min[0], b.min[1], -b.max[2]], max: [b.max[0], b.max[1], -b.min[2]] }; }
      function same(a, b) { for (var k = 0; k < 3; k++) if (Math.abs(a.min[k] - b.min[k]) > 0.05 || Math.abs(a.max[k] - b.max[k]) > 0.05) return false; return true; }
      function onSide(g) { return g.box && (side > 0 ? g.box.min[2] > 0.01 : g.box.max[2] < -0.01); }
      function mapped(id) { return map[id] || id; }
      d.parts.forEach(function (p) {
        var g = G[p.id];
        if (g.bad) return;
        if (p.type === 'chain' || p.type === 'idler' || p.type === 'bracket' || RS.SOFT[p.type] || (p.type === 'coupling' && p.b) || (p.type === 'brace' && p.a)) return later.push(p);
        if (!onSide(g)) return;
        var twin = d.parts.filter(function (q) { return q.type === p.type && G[q.id].box && same(G[q.id].box, mbox(g.box)); })[0];
        if (twin) { map[p.id] = twin.id; return; }
        var q = clone(p), pk;
        if (q.p) q.p[2] = -q.p[2];
        if (q.rot) q.rot = [-q.rot[0] || 0, -q.rot[1] || 0, q.rot[2]];      // the mirror image of a turn
        if (q.type === 'brace') q.yaw = -(q.yaw || 0) || 0;
        if (q.par) pars.push(q);
        if (q.joint) {                               // seen in a mirror, a turn about x or y runs the other way, and so does a slide along z
          if ((q.joint.t === 'slide') === (q.joint.ax === 'z')) { var ml = q.joint.lo; q.joint.lo = -q.joint.hi || 0; q.joint.hi = -ml || 0; }
          if (q.joint.piv === '+z') q.joint.piv = '-z'; else if (q.joint.piv === '-z') q.joint.piv = '+z';
        }
        if (q.type === 'coupling') q.a = mapped(p.a);
        if (q.on) {
          q.on.id = mapped(p.on.id);
          pk = G[p.on.id];
          if (q.on.f) { var f = face(q.on.f); if (f.k === 2) q.on.f = faceStr(2, -f.sg); if (pk.ax === 2) q.on.s = -q.on.s; if (3 - pk.ax - f.k === 2) { if (q.out) q.out = -q.out; if (q.u) q.u = -q.u; if (q.v) q.v = -q.v; } }
          else if (pk.axis === 2) { if (q.on.s) q.on.s = -q.on.s; if (q.end) q.end = -q.end; }
        }
        map[p.id] = push(n, q);
      });
      pars.forEach(function (q) { q.par = mapped(q.par); });      // a mirrored part hangs on the mirror image of its parent, when there is one
      var G2 = resolve(n);
      later.forEach(function (p) {
        var g = G[p.id];
        if (p.type === 'bracket') {
          if (!onSide(g) || (!map[p.a] && !map[p.b])) return;
          var a = mapped(p.a), b = mapped(p.b), ga = G2[a], gb = G2[b], j = joint(ga, gb), flip = false;
          if (!j) return;
          if (n.parts.some(function (q) { return q.type === 'bracket' && G2[q.id] && G2[q.id].box && same(G2[q.id].box, mbox(g.box)); })) return;
          j.spots.forEach(function (sp, i) { if (sp && !flip && Math.abs(sp.c[0] - g.c[0]) < 0.05 && Math.abs(sp.c[1] - g.c[1]) < 0.05 && Math.abs(sp.c[2] + g.c[2]) < 0.05 && sp.d1.k === g.d1.k && sp.d1.sg === (g.d1.k === 2 ? -g.d1.sg : g.d1.sg)) { flip = true; push(n, { type: 'bracket', a: a, b: b, k: i }); } });
        } else if (p.type === 'coupling') {
          if (map[p.a] && map[p.b] && !n.parts.some(function (q) { return q.type === 'coupling' && q.a === map[p.a]; })) push(n, { type: 'coupling', a: map[p.a], b: map[p.b] });
        } else if (p.type === 'brace') {             // a joined diagonal: across to the mirror images of its two profiles
          if (!onSide(g) || (!map[p.a] && !map[p.b])) return;
          if (n.parts.some(function (q) { return q.type === 'brace' && G2[q.id] && G2[q.id].box && same(G2[q.id].box, mbox(g.box)); })) return;
          var nb = clone(p);
          delete nb.id; nb.a = mapped(p.a); nb.b = mapped(p.b);
          [[nb.ea, p.a], [nb.eb, p.b]].forEach(function (q) { if (q[0].f) { var ef = face(q[0].f); if (ef.k === 2) q[0].f = faceStr(2, -ef.sg); } if (G[q[1]].ax === 2) q[0].s = -q[0].s || 0; });
          push(n, nb);
        } else if (p.type === 'chain') {
          if (!map[p.a] || !map[p.b]) return;
          var ex = n.parts.filter(function (q) { return q.type === 'chain' && ((q.a === map[p.a] && q.b === map[p.b]) || (q.a === map[p.b] && q.b === map[p.a])); })[0];
          map[p.id] = ex ? ex.id : push(n, { type: 'chain', a: map[p.a], b: map[p.b] });
        }
      });
      later.forEach(function (p) {
        if (p.type !== 'idler' || !map[p.on.id] || map[p.on.id] === p.on.id) return;
        if (n.parts.some(function (q) { return q.type === 'idler' && q.on.id === map[p.on.id]; })) return;
        push(n, { type: 'idler', on: { id: map[p.on.id] }, span: p.span });
      });
      later.forEach(function (p) {
        if (!RS.SOFT[p.type] || !map[p.on.id] || map[p.on.id] === p.on.id || p.type === 'cover') return;
        if (n.parts.some(function (q) { return q.type === p.type && q.kind === p.kind && q.on.id === map[p.on.id]; })) return;
        var sf = clone(p); delete sf.id; sf.on.id = map[p.on.id]; push(n, sf);
      });
    });
  }

  /* ---------- the example robot, as a design ---------- */
  /* one bracket in every corner where two profiles press on each other */
  function cornered(d, fits, only) {              // fits: leaves out corners where something else is going to stand; only: some of the joints
    var A = analyse(d);
    A.joints.forEach(function (j) {
      if (j.type === 'edge' || (only && !only(j))) return;
      for (var k = 0; k < j.spots.length; k++) {
        if (!j.spots[k]) continue;
        var r = attempt(d, A, function (n) { push(n, { type: 'bracket', a: j.a, b: j.b, k: k }); });
        if (r.ok && (!fits || fits(r.A.G[r.design.parts[r.design.parts.length - 1].id].box))) { d = r.design; A = r.A; break; }
      }
    });
    return d;
  }
  function template(dims, frameOnly) {
    var o = RB.compute(dims), d = newDesign(), dm = dims, xEnd = dm.L / 2 - 2, id = {};
    function prof(key, ax, len, x, y, z) { id[key] = push(d, { type: 'profile', p: [x, y, z], ax: ax, len: len }); }
    [1, -1].forEach(function (s) {
      prof('out' + s, 'x', dm.L, 0, o.yRail, s * o.zOut); prof('in' + s, 'x', dm.L, 0, o.yRail, s * o.zIn);
      [1, -1].forEach(function (e) {
        prof('sp' + s + e, 'z', o.spacer, e * xEnd, o.yRail, s * (o.zOut + o.zIn) / 2);
        prof('leg' + s + e, 'y', o.legLen, e * xEnd, o.yRail + 2 + o.legLen / 2, s * o.zOut);
      });
      prof('top' + s, 'x', dm.L, 0, dm.H - 2, s * o.zOut);
    });
    [1, -1].forEach(function (e) { prof('cross' + e, 'z', o.cross, e * xEnd, dm.H - 2, 0); });
    d = cornered(d);
    if (frameOnly) return d;
    [1, -1].forEach(function (s) {
      var spr = {};
      [['r', o.xr], ['f', o.xf]].forEach(function (q) {
        var b = push(d, { type: 'bearing', on: { id: id['out' + s], f: '-y', s: q[1] } });
        push(d, { type: 'bearing', on: { id: id['in' + s], f: '-y', s: q[1] } });
        var sh = push(d, { type: 'shaft', on: { id: b, s: s * ((o.zIn - 2.5) + o.shaft / 2 - o.zOut) }, len: Math.round(o.shaft * 100) / 100 });
        spr[q[0] + 15] = push(d, { type: 'sprocket', on: { id: sh, s: s * (o.z15 - ((o.zIn - 2.5) + o.shaft / 2)) }, n: 15 });
        if (q[0] === 'r') spr.r18 = push(d, { type: 'sprocket', on: { id: sh, s: s * (o.z18 - ((o.zIn - 2.5) + o.shaft / 2)) }, n: 18 });
        push(d, { type: 'wheel', on: { id: sh }, end: s });
      });
      var m = push(d, { type: 'motor', on: { id: id['out' + s], f: '+y', s: o.xm }, out: s, u: s * (o.z18 - o.zOut) });
      spr.m = push(d, { type: 'sprocket', on: { id: m, s: 0 }, n: 12 });
      var cs = push(d, { type: 'chain', a: spr.m, b: spr.r18 }), cl = push(d, { type: 'chain', a: spr.r15, b: spr.f15 });
      tension(d, cs);
      push(d, { type: 'idler', on: { id: cl }, span: 1 });
    });
    push(d, { type: 'battery', on: { id: id.cross1, f: '-x', s: 0 }, v: -12, turn: 0 });
    push(d, { type: 'control', on: { id: id['cross-1'], f: '+x', s: 0 }, v: -8, turn: 0 });
    push(d, { type: 'estop', on: { id: id.cross1, f: '+x', s: 0 } });
    push(d, { type: 'deck', p: [0, dm.H, 0], lx: dm.L, lz: dm.W, crates: 2 });
    return d;
  }

  /* ---------- the same robot with its real electronics, wired ----------
     Everything sits on one plate behind the robot. `say` picks the language of the names.
     Right is z > 0, seen from behind. The left motor looks the other way, so its two leads are swapped: the same
     command then drives both sides forward. */
  function wirer(d, id) { return function (a, ta, b, tb, g, c) { RE.addWire(d, [id[a] || a, ta], [id[b] || b, tb], { g: g, c: c }); }; }

  /* a test stand: one side of the robot, with no wheels, for the parts that arrive first. The rails, the spacers, the
     short chain and the motor are where they are on the robot. The two shafts are closer, so that both chains come out of
     one 1.524 m length (48 + 72 links), and it runs from a small enclosed supply instead of the battery */
  function bench(say) {
    var d = newDesign(), T = say || function (t) { return t.he; }, id = {}, full = template(RB.DEFAULTS), y = 36, zo = 6.5, x = 18, mot;
    function prof(key, ax, len, px, py, pz) { id[key] = push(d, { type: 'profile', p: [px, py, pz], ax: ax, len: len }); }
    prof('out', 'x', 66, 0, y, zo); prof('in', 'x', 66, 0, y, -zo);
    [1, -1].forEach(function (e) {
      prof('sp' + e, 'z', 9, e * 31, y, 0);
      prof('lo' + e, 'y', 30, e * 31, 19, zo); prof('li' + e, 'y', 30, e * 31, 19, -zo);
      prof('foot' + e, 'z', 44, e * 31, 2, -4);
    });
    d = cornered(d, function (b) { return b.max[2] < zo + 2.1; });      // the outer face of the legs is kept for the panel
    var spr = {}, o = RB.compute(RB.DEFAULTS);
    [['r', -x], ['f', x]].forEach(function (q) {
      var b = push(d, { type: 'bearing', on: { id: id.out, f: '-y', s: q[1] } }), ss = (o.zIn - 2.5) + o.shaft / 2;
      push(d, { type: 'bearing', on: { id: id.in, f: '-y', s: q[1] } });
      var sh = push(d, { type: 'shaft', on: { id: b, s: ss - o.zOut }, len: Math.round(o.shaft * 100) / 100 });
      spr[q[0] + 15] = push(d, { type: 'sprocket', on: { id: sh, s: o.z15 - ss }, n: 15 });
      if (q[0] === 'r') spr.r18 = push(d, { type: 'sprocket', on: { id: sh, s: o.z18 - ss }, n: 18 });
    });
    mot = full.parts.filter(function (p) { return p.type === 'motor' && p.out > 0; })[0];
    id.mot = push(d, { type: 'motor', on: { id: id.out, f: '+y', s: mot.on.s - o.xr - x }, out: 1, u: mot.u, name: T(B('מנוע ימין', 'Right motor')) });
    spr.m = push(d, { type: 'sprocket', on: { id: id.mot, s: 0 }, n: 12 });
    push(d, { type: 'chain', a: spr.m, b: spr.r18 }); push(d, { type: 'chain', a: spr.r15, b: spr.f15 });
    guards(d, id.mot);
    /* the panel stands on the two outer legs, facing out, where the wheels would be */
    id.panel = push(d, { type: 'plate', on: { id: id['lo-1'], f: '+z', s: -4 }, la: 20, lt: 66, v: 31 });
    function put(key, kind, px, py, name) { var q = { type: 'elec', kind: kind, on: { id: id.panel, f: '+z', s: py }, v: px, turn: 1 }; if (name) q.name = T(name); id[key] = push(d, q); }
    put('psu', 'psu', -21.5, -5.5); put('xt', 'xt90', -9, -5.5); put('l24', 'lever', -2.5, -3, B('פיצול 24V', '24 V splitter')); put('lm', 'lever', -2.5, -7.5, B('מינוס מנוע', 'Motor minus'));
    put('drv', 'driver', 7, -5); put('buck', 'buck', -21, 5.5); put('l5', 'lever', -12, 7, B('פיצול 5V', '5 V splitter')); put('l0', 'lever', -12, 2.5, B('פיצול מינוס', 'Minus splitter'));
    put('pico', 'pico', -3, 5.5); put('len', 'lever', 7.5, 3.5, B('חיבור Enable', 'Enable splitter')); put('rx', 'receiver', 18, 6.5);
    id.stop = push(d, { type: 'estop', real: 1, on: { id: id.panel, f: '+z', s: -4 }, v: 24, turn: 1 });
    var w = wirer(d, id);
    w('pico', 'P9', 'drv', 'RPWM', '24', 'yellow'); w('pico', 'P10', 'drv', 'LPWM', '24', 'green'); w('pico', 'P11', 'stop', 'C', '24', 'blue'); w('stop', 'NC', 'len', 'L1', '24', 'blue'); w('len', 'L2', 'drv', 'REN', '24', 'blue'); w('len', 'L3', 'drv', 'LEN', '24', 'purple');
    w('rx', 'IBUSS', 'pico', 'P2', '24', 'white');
    w('buck', 'OUTP', 'l5', 'L1', '18', 'orange'); w('l5', 'L2', 'pico', 'P39', '24', 'orange'); w('l5', 'L3', 'drv', 'VCC', '24', 'orange'); w('l5', 'L4', 'rx', 'IBUSP', '24', 'orange');
    w('buck', 'OUTM', 'l0', 'L1', '18', 'black'); w('l0', 'L2', 'pico', 'P38', '24', 'black'); w('l0', 'L3', 'drv', 'GND', '24', 'black'); w('l0', 'L4', 'rx', 'IBUSM', '24', 'black');
    w('drv', 'MP', 'mot', 'MP', '14', 'red'); w('drv', 'MM', 'mot', 'MM', '14', 'black');
    w('xt', 'BM', 'lm', 'L1', '14', 'black'); w('lm', 'L2', 'drv', 'BM', '14', 'black'); w('lm', 'L3', 'buck', 'INM', '18', 'black');
    w('xt', 'BP', 'l24', 'L1', '14', 'red'); w('l24', 'L2', 'drv', 'BP', '14', 'red'); w('l24', 'L3', 'buck', 'INP', '18', 'red');
    w('psu', 'P', 'xt', 'AP', '14', 'red'); w('psu', 'N', 'xt', 'AM', '14', 'black');
    d.meta = { name: T(B('עמדת ניסוי', 'Test stand')), goal: 'free', place: 'bench' };
    d.wires = RE.steps(d, analyse(d).G).map(function (s) { return s.w; });
    return d;
  }
  /* the bracket under a motor, and the three guards of its side: over the motor sprocket, under the rails and on top of them */
  function guards(d, mot) {
    push(d, { type: 'mount', on: { id: mot } });
    push(d, { type: 'guard', kind: 'top', on: { id: mot } });
    var G = resolve(d), shaft = null, long = null;
    d.parts.forEach(function (c) { if (c.type !== 'chain') return; var g = G[c.id]; if (g.A.body === mot) shaft = g.B.body; else if (g.B.body === mot) shaft = g.A.body; });
    d.parts.forEach(function (c) { if (c.type !== 'chain') return; var g = G[c.id]; if (g.A.body !== mot && g.B.body !== mot && (g.A.body === shaft || g.B.body === shaft)) long = c.id; });
    if (long) ['low', 'lid'].forEach(function (k) { push(d, { type: 'guard', kind: k, on: { id: long } }); });
  }
  /* the front shafts are set where the long chain is just right, so that it needs no idler */
  function noIdlers(d) {
    d.parts.filter(function (p) { return p.type === 'idler'; }).forEach(function (p) { remove(d, p.id); });
    d.parts.filter(function (p) { return p.type === 'chain'; }).forEach(function (c) {
      var g = resolve(d)[c.id];
      if (g.bad || g.slack < 0.3) return;
      var sh = G2(g.A.body, g.B.body), by = (g.slack - 0.2) / 2;
      function G2(a, b) { var A = resolve(d); return A[a].type === 'shaft' && A[b].type === 'shaft' ? (A[a].c[0] > A[b].c[0] ? A[a] : A[b]) : null; }
      if (!sh) return;
      d.parts.forEach(function (p) { if (p.type !== 'bearing') return; var q = resolve(d)[p.id]; if (Math.abs(q.c[0] - sh.c[0]) < 0.05 && Math.abs(q.c[1] - sh.c[1]) < 0.05 && q.c[2] * sh.c[2] > 0) p.on.s = Math.round((p.on.s + by) * 100) / 100; });
    });
  }
  /* these wires leave the box through the glands of its strip: [part, terminal, number of the gland, the part at the other end] */
  function thru(d, base, list) {
    var g = resolve(d)[base];
    if (!g || g.bad) return;
    list.forEach(function (q) {
      (d.wires || []).forEach(function (w) {
        var e = w.a[0] === q[0] && w.a[1] === q[1] ? w.b : w.b[0] === q[0] && w.b[1] === q[1] ? w.a : null, p = g.glands[q[2]].p;
        if (e && (!q[3] || e[0] === q[3])) w.via = [{ on: base, o: [0, 1, 2].map(function (k) { return Math.round((p[k] - g.c[k]) * 100) / 100; }), thru: 1 }];
      });
    });
  }
  function wired(dims, say) {
    var d = template(dims), T = say || function (t) { return t.he; }, id = {}, back, leg, ms = {};
    ['battery', 'control', 'estop'].forEach(function (t) { d.parts.filter(function (p) { return p.type === t; }).forEach(function (p) { remove(d, p.id); }); });
    d.parts.forEach(function (p) {
      if (p.type === 'wheel') p.d = 14;
      if (p.type === 'motor') { ms[p.out] = p.id; p.name = p.out > 0 ? T(B('מנוע ימין', 'Right motor')) : T(B('מנוע שמאל', 'Left motor')); }
      if (p.type === 'profile' && p.ax === 'z' && p.len > 40 && p.p[0] < 0) back = p.id;
      if (p.type === 'profile' && p.ax === 'y' && p.p[0] < 0 && p.p[2] > 0) leg = p.id;
    });
    noIdlers(d);
    [1, -1].forEach(function (sd) { guards(d, ms[sd]); });
    /* a second beam below the first: the plate and the battery tray are held at the top and at the bottom */
    var bp = find(d, back).p;
    id.low = push(d, { type: 'profile', p: [bp[0], bp[1] - 38, 0], ax: 'z', len: find(d, back).len });
    d = cornered(d, null, function (j) { return j.a === id.low || j.b === id.low; });
    id.bat = push(d, { type: 'battery', real: 'page', on: { id: back, f: '+x', s: 0 }, v: -10.5, turn: 0 });
    id.tray = push(d, { type: 'tray', on: { id: id.bat } });
    id.f40 = push(d, { type: 'elec', kind: 'fuse40', on: { id: back, f: '+x', s: -19 }, v: 0, turn: 0 });
    id.plate = push(d, { type: 'plate', on: { id: back, f: '-x', s: 0 }, la: 62, lt: 41, v: -19 });
    id.stop = push(d, { type: 'estop', real: 1, on: { id: leg, f: '-x', s: 12 } });
    id.go = push(d, { type: 'elec', kind: 'start', on: { id: leg, f: '-x', s: 4 }, v: 0, turn: 0 });
    function put(key, kind, s, v, turn, name) { var q = { type: 'elec', kind: kind, on: { id: id.plate, f: '-x', s: s }, v: v, turn: turn || 0 }; if (name) q.name = T(name); id[key] = push(d, q); }
    put('xt', 'xt90', -27.7, -6, 1); put('brk', 'breaker', -18.5, 11.5); put('con', 'contactor', -8, 11);
    put('fuse', 'fuse', -2.7, 13.8); put('l24', 'lever', 1, 11, 0, B('פיצול 24V', '24 V splitter')); put('buck', 'buck', 12.5, 14); put('rx', 'receiver', 25, 14);
    put('l5', 'lever', 12, 8, 0, B('פיצול 5V', '5 V splitter')); put('l0', 'lever', 18.5, 8, 0, B('פיצול מינוס', 'Minus splitter')); put('pico', 'pico', 3, 2); put('rel', 'relay', 27.5, 4.5);
    put('bus', 'busbar', -18, -2); put('drv', 'duo', 2, -9);
    put('fl', 'fuse20', -14, -11, 0, B('נתיך 20A שמאל', 'Left 20 A fuse')); put('fr', 'fuse20', 18, -11, 0, B('נתיך 20A ימין', 'Right 20 A fuse'));
    /* the box over the electronics: a strip with a gland for every cable that leaves it, and a clear lid. The XT90 stays outside, to unplug the battery */
    var box = { u0: -23, u1: 29.4, v0: -16.9, v1: 16.4, dep: 8 }, gl = [[-20.5, 4, 1.52], [-17, 4, 1.52], [-12.5, 4, 1.25], [-9.5, 4, 1.25], [8, 4, 1.25], [11, 4, 1.25], [25.5, 4, 1.52]];
    id.base = push(d, { type: 'cover', kind: 'base', on: { id: id.plate }, s: box, gl: gl });
    push(d, { type: 'cover', kind: 'lid', on: { id: id.plate }, s: clone(box) });
    dropToGround(d, analyse(d));
    var w = wirer(d, id);
    /* signals: the speed and the direction of each motor, and the remote */
    w('pico', 'P4', 'drv', 'AN1', '24', 'yellow'); w('pico', 'P5', 'drv', 'IN1', '24', 'green'); w('pico', 'P9', 'drv', 'AN2', '24', 'yellow'); w('pico', 'P10', 'drv', 'IN2', '24', 'green');
    w('rx', 'IBUSS', 'pico', 'P2', '24', 'white');
    /* 5 V and the minus of the electronics */
    w('buck', 'OUTP', 'l5', 'L1', '18', 'orange'); w('l5', 'L2', 'pico', 'P39', '24', 'orange'); w('l5', 'L3', 'rx', 'IBUSP', '24', 'orange');
    w('buck', 'OUTM', 'l0', 'L1', '18', 'black'); w('l0', 'L2', 'pico', 'P38', '24', 'black'); w('l0', 'L3', 'drv', 'GND', '24', 'black'); w('l0', 'L4', 'rx', 'IBUSM', '24', 'black');
    /* motors, each through its own 20 A fuse */
    w('drv', 'MRA', 'fr', 'A', '14', 'red'); w('fr', 'B', ms[1], 'MP', '14', 'red'); w('drv', 'MRB', ms[1], 'MM', '14', 'black');
    w('drv', 'MLA', 'fl', 'B', '14', 'red'); w('fl', 'A', ms[-1], 'MM', '14', 'red'); w('drv', 'MLB', ms[-1], 'MP', '14', 'black');
    /* the minus line, then the plus line */
    w('xt', 'BM', 'bus', 'T1', '10', 'black'); w('bus', 'T2', 'drv', 'BM', '10', 'black'); w('bus', 'T4', 'buck', 'INM', '18', 'black'); w('bus', 'T5', 'con', 'A2', '18', 'black'); w('bus', 'T6', 'rel', 'A2', '18', 'black');
    w('xt', 'BP', 'brk', '1', '10', 'red'); w('brk', '2', 'con', '1', '10', 'red'); w('con', '2', 'drv', 'BP', '10', 'red');
    /* the thin 24 V feed, through its own fuse: the converter, and the stop and start circuit.
       The helper relay holds itself through 11-14 once start was pressed, and drops when the stop button opens */
    w('con', '1', 'fuse', 'A', '18', 'red'); w('fuse', 'B', 'l24', 'L1', '18', 'red'); w('l24', 'L2', 'buck', 'INP', '18', 'red'); w('l24', 'L3', 'stop', 'C', '18', 'red');
    w('stop', 'NC', 'go', '13', '18', 'red'); w('go', '13', 'rel', '11', '18', 'red'); w('go', '14', 'rel', 'A1', '18', 'red'); w('rel', 'A1', 'rel', '14', '18', 'red'); w('rel', '14', 'con', 'A1', '18', 'red');
    w('xt', 'AP', 'f40', 'B', '10', 'red'); w('f40', 'A', 'bat', 'P', '10', 'red'); w('xt', 'AM', 'bat', 'N', '10', 'black');
    thru(d, id.base, [['xt', 'BM'], ['xt', 'BP'], [ms[-1], 'MP'], [ms[-1], 'MM'], [ms[1], 'MP'], [ms[1], 'MM'], ['stop', 'C'], ['go', '13', 'rel'], ['go', '14', 'rel']].map(function (q, i) { return [id[q[0]] || q[0], q[1], Math.min(i, 6), id[q[2]]]; }));
    d.wires = RE.steps(d, analyse(d).G).map(function (s) { return s.w; });      // numbered in the order they are fitted
    return d;
  }

  P.robotDesign = {
    NAMES: NAMES, MSG: MSG, BOXES: BOXES, MARGIN: MARGIN, SLOT: SLOT, BED: BED, AXN: AXN, AXI: AXI, MISSIONS: MISSIONS,
    SECS: SECS, WHEELS: WHEELS, BATS: BATS, nameOf: nameOf, CASTERS: CASTERS, MOTORS: MOTORS, secOf: secOf,
    newDesign: newDesign, clone: clone, push: push, find: find, parents: parents, face: face, faceStr: faceStr, snap: snap,
    faceAt: faceAt, resolve: resolve, analyse: analyse, attempt: attempt, dependents: dependents, remove: remove, component: component,
    snapDelta: snapDelta, moveProfiles: moveProfiles, carried: carried, motorOf: motorOf, wheelR: wheelR, turn: turn, setAngle: setAngle, braceDir: braceDir, attach: attach, jointFrame: jointFrame, toBrace: toBrace, braceSpot: braceSpot, BEARS: BEARS, pulleyR: pulleyR, BELT_PITCH: BELT_PITCH, stretch: stretch, dropToGround: dropToGround, tension: tension,
    propose: propose, alignPlane: alignPlane, mirror: mirror, rotate: rotate, couple: couple, slideSnap: slideSnap, template: template, wired: wired, bench: bench, joint: joint
  };
})(window.PICO);
