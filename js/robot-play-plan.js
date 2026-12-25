/* The robot workshop, "Build it with your hands": what the student does, step after step. No drawing in this file.
   plan(d, A) turns the assembly steps of js/robot-build.js and the wires of js/robot-elec.js into small actions:
     tag    write the number on every profile          place  drag one part to its place
     many   the same, for a few identical parts       slide  move a part along a shaft to its distance
     bolts  tighten bolts, close ties, lock keys       wrap   lay a chain round its sprockets
     drill  the holes of a plate                       move   take what was built on the table to the frame
     wire   join two terminals                         check  look and go on
   Every action has one short sentence. The engine is js/robot-play.js, the card on the screen js/robot-play-ui.js. */
(function (P) {
  'use strict';
  var B = function (he, en) { return { he: he, en: en }; };
  var D = P.robotDesign, E = P.robotElec, M = P.robotBuild;

  var STAGES = [
    { name: B('הכנה', 'Prepare'), icon: '✏️', intro: B('הפרופילים כבר חתוכים ומונחים על השולחן. קודם כותבים על כל אחד מספר, כדי לדעת איזה הולך לאן.', 'The profiles are cut and lie on the table. First a number goes on each one, so you know which goes where.') },
    { name: B('שלדה', 'Frame'), icon: '🔩', intro: B('בונים את השלד שמחזיק הכול: קורה, זווית בפינה, ושני ברגים בכל זווית. אותו דבר שוב ושוב, עד שיש מסגרת.', 'Building the skeleton that holds everything: a beam, a bracket in the corner, two bolts in each bracket. The same again and again, until there is a frame.') },
    { name: B('צירים', 'Shafts'), icon: '⚙️', intro: B('ציר הוא מוט פלדה שמסתובב. מרכיבים אותו על השולחן עם המיסבים וגלגלי השיניים, ואז תולים אותו מתחת לשלדה.', 'A shaft is a steel bar that turns. It is put together on the table with its bearings and sprockets, and then hangs under the frame.') },
    { name: B('הנעה', 'Drive'), icon: '⛓️', intro: B('המנוע מסובב שרשרת קצרה, היא מסובבת ציר, ושרשרת ארוכה מעבירה את הסיבוב לציר השני. בסוף מכסים הכול במגנים.', 'The motor turns a short chain, which turns a shaft, and a long chain passes the turning on to the second shaft. At the end guards cover it all.') },
    { name: B('גלגלים', 'Wheels'), icon: '🛞', intro: B('מרכיבים את הגלגלים, ומורידים את הרובוט מהקוביות. מעכשיו הוא עומד לבד.', 'The wheels go on, and the robot comes down from its blocks. From now on it stands by itself.') },
    { name: B('רכיבים', 'Parts'), icon: '🧰', intro: B('כל האלקטרוניקה יושבת על פלטה אחת. קודחים אותה, מבריגים אליה את הרכיבים, ורק אז מרימים אותה אל השלדה.', 'All the electronics sit on one plate. Drill it, bolt the parts on, and only then lift it onto the frame.') },
    { name: B('כבלים', 'Wires'), icon: '🔌', intro: B('מחברים כבל אחרי כבל: לוחצים על ההדק הראשון ואז על השני. הכבלים של המצבר תמיד אחרונים.', 'Joining wire after wire: press the first terminal and then the second. The wires of the battery always come last.') },
    { name: B('סיום', 'Finish'), icon: '🏁', intro: B('נשאר לסגור.', 'Only closing up is left.') }
  ];
  /* a word on every kind of part, for someone who never saw one. Shown the first time the part turns up */
  var WHAT = {
    profile: B('קורה קלה וחזקה, עם חריץ לאורך כל צד. אל החריץ אפשר להבריג בכל מקום, בלי לקדוח.', 'A light and strong beam with a slot along every side. You can bolt to the slot anywhere, with no drilling.'),
    bracket: B('מחזיקה שתי קורות ב-90 מעלות, ושומרת שהפינה לא תתעקם.', 'Holds two beams at 90 degrees and keeps the corner from bending.'),
    bolt: B('הבורג נכנס לאום T שיושב בתוך החריץ. כשמסובבים, האום ננעל בחריץ ומהדק.', 'The bolt goes into a T-nut inside the slot. As you turn, the nut locks in the slot and clamps.'),
    shaft: B('מוט פלדה עגול שמסתובב. בקצה שלו יושב הגלגל.', 'A round steel bar that turns. The wheel sits on its end.'),
    bearing: B('מחזיק את הציר, ונותן לו להסתובב כמעט בלי חיכוך.', 'Holds the shaft and lets it turn with almost no friction.'),
    sprocket: B('השרשרת נתפסת בשיניים שלו, וכך הסיבוב עובר.', 'The chain catches on its teeth, and so the turning passes on.'),
    mount: B('מושב הפלדה של המנוע. הוא שוכב על שתי המסילות.', 'The steel seat of the motor. It lies on the two rails.'),
    motor: B('הופך חשמל לסיבוב. יש אחד לכל צד של הרובוט.', 'Turns electricity into rotation. There is one for each side of the robot.'),
    chain: B('כמו באופניים: מעבירה את הסיבוב מגלגל שיניים אחד לשני.', 'As on a bicycle: passes the turning from one sprocket to the other.'),
    guard: B('מכסה את השרשרת, כדי שאצבעות, חוטים וצמחים לא ייתפסו בה.', 'Covers the chain, so that fingers, wires and plants are not caught in it.'),
    wheel: B('צמיג שטח, שלא שוקע באדמה רכה.', 'An off-road tyre that does not sink in soft soil.'),
    plate: B('לוח אלומיניום שכל האלקטרוניקה יושבת עליו.', 'An aluminium board that carries all the electronics.'),
    tray: B('מדף לסוללה. הוא נשען על שתי קורות ומחזיק אותה עם רצועה.', 'A shelf for the battery. It rests on two beams and holds it with a strap.'),
    cover: B('שומר על האלקטרוניקה מגשם, מבוץ ומאבק.', 'Keeps rain, mud and dust off the electronics.'),
    deck: B('המשטח שעליו הרובוט נושא את הארגזים.', 'The surface on which the robot carries the crates.')
  };
  /* how a part is called in a sentence: "put the ... in its place" */
  var SHORT = {
    bearing: B('המיסב', 'bearing'), pico: B('ה-Pico', 'Pico'), driver: B('בקר המנוע', 'motor driver'), duo: B('הבקר הכפול', 'dual driver'), receiver: B('המקלט', 'receiver'), buck: B('ממיר המתח', 'voltage converter'),
    breaker: B('המפסק הראשי', 'main breaker'), contactor: B('הממסר הגדול', 'contactor'), xt90: B('מחבר המצבר, XT90', 'battery connector, XT90'), busbar: B('פס המינוס', 'minus busbar'), fuse: B('הנתיך הקטן, 5A', 'small 5 A fuse'),
    fuse40: B('הנתיך הראשי, 40A', 'main 40 A fuse'), start: B('לחצן ההתנעה הירוק', 'green start button'), relay: B('ממסר העזר', 'helper relay'), psu: B('הספק', 'power supply'), estop: B('לחצן החירום', 'emergency stop'),
    control: B('קופסת הבקרה', 'control box'), battery: B('המצבר', 'battery'), coupling: B('המצמד', 'coupling'), caster: B('הגלגל המסתובב', 'caster'), steer: B('גלגל ההיגוי', 'steered wheel'), shape: B('החלק', 'part')
  };
  function f1(v) { return (Math.round(v * 10) / 10).toString(); }
  function add(a, b, k) { return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; }
  function unit(k, s) { var v = [0, 0, 0]; v[k] = s; return v; }
  function up(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function tool(b) { return b.key ? { key: b.key, name: B('מפתח אלן ' + b.key, b.key + ' mm hex key') } : null; }

  function plan(d, A) {
    var S = M.steps(d, A), G = A.G, by = {}, out = [], placed = [], tables = {}, seen = {}, bolts = A.bolts || M.fasteners(d, A), LB = S.label;
    d.parts.forEach(function (p) { by[p.id] = p; });
    function kind(id) { var p = by[id]; return !p ? '' : p.type === 'elec' ? p.kind : p.type; }
    function name(id) { var p = by[id], g = G[id]; return E.kindOf(p) && p.type !== 'motor' ? E.nameOf(d, p) : D.nameOf(g); }
    function short(id) {
      var p = by[id], k = kind(id), own = p.name ? B(p.name, p.name) : null;
      if (k === 'sprocket') return p.pulley ? B('גלגל הרצועה', 'pulley') : B('גלגל ' + p.n + ' השיניים', p.n + '-tooth sprocket');
      if (k === 'lever') return own ? B('מחבר הידיות "' + own.he + '"', '"' + own.en + '" lever connector') : B('מחבר הידיות', 'lever connector');
      if (k === 'fuse20') return own || B('נתיך המנוע, 20A', '20 A motor fuse');
      if (own && !SHORT[k]) return own;
      return SHORT[k] || B('ה' + name(id).he, name(id).en);
    }
    function what(k, id) { return WHAT[k] ? { kind: k, name: k === 'bolt' ? B('בורג ואום T', 'Bolt and T-nut') : name(id), text: WHAT[k] } : E.KINDS[k] && E.KINDS[k].role ? { kind: k, name: name(id), text: E.KINDS[k].role } : null; }
    function act(t, say, o) {
      var a = { t: t, say: say }; Object.keys(o || {}).forEach(function (k) { a[k] = o[k]; });
      var k = a.kind0 || (t === 'bolts' && !a.sort ? 'bolt' : a.id ? kind(a.id) : a.ids ? kind(a.ids[0]) : null);
      a.kind = t === 'wire' ? 'wire' : k;             // its film is in js/robot-films.js
      if (k && !seen[k] && t !== 'move' && t !== 'tag') { var w = what(k, a.id || (a.ids && a.ids[0])); if (w) { seen[k] = 1; a.fresh = w; } }
      return a;
    }
    function boltAct(list, say, o) {
      if (!list.length) return null;
      var k = tool(list[0]), n = list.length, x = o || {};
      x.list = list; x.tool = k;
      return act('bolts', say || (n === 1 ? B('הדקו את הבורג: לחצו עליו', 'Tighten the bolt: press it') : B('הדקו את ' + n + ' הברגים: לחצו על כל אחד, או העבירו עליהם אצבע', 'Tighten the ' + n + ' bolts: press each one, or sweep a finger over them')), x);
    }
    function ties(id) {                               // cable ties: one band over the part for each pair of slots
      var p = by[id], K = M.MOUNT[E.kindOf(p)], g = G[id];
      if (!K || !(K.ties || E.kindOf(p) === 'fuse40')) return [];
      return M.ties(d, A).filter(function (t) { return t.of === id; }).map(function (t, i) { return { id: id + ':tie' + i, of: id, sort: 'tie', p: t.top, n: t.n, tie: t }; });
    }
    function step(s, acts, o) {
      var q = { key: s.key, stage: o.stage, title: s.what || s.title, sub: s.what ? s.title : null, what: s.what, real: s, acts: acts.filter(Boolean), base: o.base || [], adds: o.adds || [], table: o.table || null, tid: o.tid };
      if (!q.acts.length) return;
      out.push(q);
    }

    S.list.forEach(function (s) {
      var k0 = s.key.charAt(0), id = s.ids[0], p = by[id], base = placed.slice(), acts = [], tb, i;
      if (s.stage === 6) return;
      if (s.key === 'cut') return step(s, [act('tag', B('העבירו את הטוש על כל פרופיל, והמספר שלו ייכתב עליו', 'Sweep the marker over every profile, and its number is written on it'), { ids: s.ids, labels: s.ids.map(function (q) { return (LB[q].en.match(/(\d+)$/) || ['', '•'])[1]; }), kind0: null })], { stage: 0 });
      if (k0 === 's') {                              // a shaft and what slides onto it
        var g = G[id], a = g.axis, wh = d.parts.filter(function (w) { return w.type === 'wheel' && w.on.id === id && !G[w.id].bad; })[0], sg = wh ? (wh.end < 0 ? -1 : 1) : g.c[a] >= 0 ? 1 : -1, zero = g.c[a] - sg * g.len / 2;
        var items = s.ids.slice(1).map(function (q) { return { id: q, at: (G[q].c[a] - zero) * sg }; });
        tables[id] = s.ids.slice();
        items.forEach(function (q, n) {
          var w = short(q.id);
          acts.push(act('slide', B('החליקו את ' + w.he + ' על הציר, עד ' + f1(q.at) + ' ס"מ מהקצה', 'Slide the ' + w.en + ' along the shaft, to ' + f1(q.at) + ' cm from the end'), { id: q.id, axis: a, sg: sg, at: q.at, len: g.len, zero: zero, fresh0: !n }));
        });
        var keys = items.filter(function (q) { return by[q.id].type === 'sprocket' && !by[q.id].pulley; }).map(function (q) { var c = G[q.id].c; return { id: q.id + ':set', of: q.id, sort: 'set', p: add(add(c, unit(a, 1), 1.75), [0, 1, 0], 2.35), n: [0, 1, 0], m: 'M6', l: 8, key: 3 }; });
        if (keys.length) acts.push(boltAct(keys, keys.length === 1 ? B('נעלו את גלגל השיניים על הציר, עם שגם ובורג קטן', 'Lock the sprocket on the shaft, with a key and a small screw') : B('נעלו את שני גלגלי השיניים על הציר, עם שגם ובורג קטן', 'Lock the two sprockets on the shaft, with a key and a small screw'), { sort: 'set' }));
        return step(s, acts, { stage: 2, base: [id], table: 'shaft', tid: id });
      }
      if (k0 === 'b' && s.shaft) {
        tb = tables[s.shaft] || [s.shaft].concat(s.ids);
        placed = placed.concat(tb);
        return step(s, [act('move', B('הרימו את הציר מהשולחן, ותלו אותו מתחת לשתי המסילות', 'Lift the shaft off the table, and hang it under the two rails'), { ids: tb, low: true }), boltAct(s.fast, null, { after: 'spin', spin: s.shaft })], { stage: 2, base: base, adds: tb });
      }
      if (k0 === 'c' && p.type === 'chain') {
        placed = placed.concat(s.ids);
        var cg = G[id];
        acts.push(act('wrap', cg.isBelt ? B('משכו את הרצועה סביב שני הגלגלים', 'Pull the belt round the two pulleys') : B('משכו את קצה השרשרת סביב שני גלגלי השיניים, עד הסוף', 'Pull the end of the chain round the two sprockets, all the way'), { id: id, n: cg.n }));
        if (!cg.isBelt) acts.push(boltAct([{ id: id + ':link', of: id, sort: 'link', p: cg.pt(cg.n * cg.pitch - cg.pitch / 2).p, n: unit(cg.axis, G[cg.A.id].c[cg.axis] >= 0 ? 1 : -1) }], B('סגרו את השרשרת בחוליית חיבור: לחצו על הרווח', 'Close the chain with a master link: press the gap'), { sort: 'link', spin: cg.A.body, after: 'spin' }));
        s.ids.slice(1).forEach(function (q) { acts.push(act('place', B('הצמידו את גלגל המתיחה לשרשרת', 'Press the idler against the chain'), { id: q })); });
        return step(s, acts, { stage: 3, base: base, adds: s.ids });
      }
      if (s.key === 'wheels') {
        s.ids.slice().sort(function (x, y) { return G[y].c[2] - G[x].c[2] || G[x].c[0] - G[y].c[0]; }).forEach(function (q) {
          var f = s.fast.filter(function (b) { return b.of === q; });
          acts.push(act('place', B('גררו גלגל אל קצה הציר', 'Drag a wheel to the end of the shaft'), { id: q }), boltAct(f, B('הדקו את ' + f.length + ' הברגים של הגלגל', 'Tighten the ' + f.length + ' bolts of the wheel')));
        });
        placed = placed.concat(s.ids);
        return step(s, acts, { stage: 4, base: base, adds: s.ids });
      }
      if (k0 === 'h') return step(s, [act('drill', B('קדחו את הפלטה: העבירו את המקדחה על כל הסימונים', 'Drill the plate: sweep the drill over all the marks'), { plate: id, kind0: 'plate', id: id })], { stage: 5, base: [id], table: 'plate', tid: id });
      if (k0 === 'l') {
        placed = placed.concat(s.ids);
        return step(s, [act('move', B('הרימו את הפלטה עם כל הרכיבים, והצמידו אותה לשלדה', 'Lift the plate with everything on it, and put it against the frame'), { ids: s.ids }), boltAct(s.fast)], { stage: 5, base: base, adds: s.ids });
      }
      var solo = Array.isArray(s.solo) ? s.solo : null, w = short(id), st = s.stage;
      if (!solo) placed = placed.concat(s.ids);
      if (k0 === 'p' && p.type === 'profile') {
        var no = LB[id], brs = s.ids.slice(1), first = !s.lines.some(function (x, n) { return n && /נצמד|מונח/.test(x.he); });
        acts.push(act('place', first ? B('גררו את ' + no.he + ' אל המקום הזוהר. ממנו מתחילים', 'Drag ' + no.en + ' to the glowing place. It all starts from it') : B('גררו את ' + no.he + ' אל המקום הזוהר', 'Drag ' + no.en + ' to the glowing place'), { id: id }));
        if (brs.length) acts.push(act('many', brs.length === 1 ? B('שימו זווית בפינה', 'Put a bracket in the corner') : B('שימו זווית בכל פינה, ' + brs.length + ' בסך הכול', 'Put a bracket in every corner, ' + brs.length + ' in all'), { ids: brs }));
        acts.push(boltAct(s.fast));
        if (s.notes.some(function (x) { return /אלכסונים/.test(x.he); })) { var dg = diag(s); if (dg) acts.push(act('check', B('בדיקה: שני האלכסונים שווים, אז הפינות ישרות. במציאות מודדים אותם במטר', 'Check: the two diagonals are equal, so the corners are square. On the real robot measure them with a tape'), { diag: dg })); }
        return step(s, acts, { stage: 1, base: base, adds: s.ids });
      }
      if (k0 === 'm' && p.type === 'motor') {
        acts.push(act('place', G[id].mounted ? B('הורידו את המנוע לתוך התושבת', 'Lower the motor into the bracket') : B('הניחו את המנוע על המסילה', 'Put the motor on the rail'), { id: id }), boltAct(s.fast));
        s.ids.slice(1).forEach(function (q) { acts.push(act('slide', B('החליקו את גלגל 12 השיניים על ציר המנוע, עם שגם', 'Slide the ' + by[q].n + '-tooth sprocket onto the motor shaft, with a key'), { id: q, axis: G[q].axis, sg: G[id].out, motor: true })); });
        return step(s, acts, { stage: 3, base: base, adds: s.ids });
      }
      /* everything else: put it in its place, and fix it */
      var words = { mount: B('הניחו את התושבת על שתי המסילות', 'Put the bracket on the two rails'), tray: B('הצמידו את המגש לשתי הקורות האחוריות', 'Put the tray against the two rear beams'), battery: B('הורידו את המצבר לתוך המגש. במציאות מרימים אותו בשתי ידיים', 'Lower the battery into the tray. The real one takes both hands'), brace: B('הניחו את האלכסון במקום', 'Put the diagonal in its place') };
      var gs = { top: B('הניחו את המגן מעל גלגל השיניים של המנוע', 'Put the guard over the motor sprocket'), low: B('החליקו את המגן מלמטה, בין שתי המסילות', 'Slide the guard up from below, between the two rails'), lid: B('כסו את הרווח שבין המסילות', 'Cover the gap between the rails'), base: B('הניחו את פס מעברי הכבלים בתחתית הפלטה', 'Put the cable entry strip at the bottom of the plate') };
      acts.push(act('place', (p.type === 'guard' || p.type === 'cover') ? gs[p.kind] : p.type === 'battery' && !s.strap ? B('הניחו את המצבר במקום', 'Put the battery in its place') : words[p.type] || (solo ? B('הניחו את ' + w.he + ' על החורים שלו בפלטה', 'Put the ' + w.en + ' over its holes in the plate') : B('הצמידו את ' + w.he + ' למקום שלו', 'Put the ' + w.en + ' in its place')), { id: id, low: p.type === 'guard' && p.kind === 'low' }));
      var t = ties(id);
      if (s.strap) { var tr = d.parts.filter(function (q) { return q.type === 'tray' && q.on.id === id; })[0], tg = G[tr.id]; t = [{ id: id + ':strap', of: id, sort: 'strap', p: tg.F.at(0, (tg.slots[0][1]), tg.z1 + 0.6), n: tg.F.z }]; acts.push(boltAct(t, B('סגרו את הרצועה: לחצו על האבזם', 'Close the strap: press the buckle'), { sort: 'strap' })); }
      else if (t.length) acts.push(boltAct(t, t.length === 1 ? B('הדקו אותו עם אזיקון: לחצו עליו', 'Fix it with a cable tie: press it') : B('הדקו אותו עם ' + t.length + ' אזיקונים', 'Fix it with ' + t.length + ' cable ties'), { sort: 'tie' }));
      else acts.push(boltAct(s.fast));
      step(s, acts, solo ? { stage: st, base: solo, table: 'plate', tid: s.face, adds: s.ids } : { stage: st, base: base, adds: s.ids });
    });

    /* the wires, one step for each stage of the wiring */
    var ws = d.wires && d.wires.length ? E.steps(d, G) : [], groups = {};
    ws.forEach(function (w) { (groups[w.stage] = groups[w.stage] || []).push(w); });
    Object.keys(groups).sort().forEach(function (k) {
      step({ key: 'wire' + k, title: E.STAGES[k], lines: [], bolts: [], notes: [], ids: [], wires: groups[k] }, groups[k].map(function (w) {
        /* the battery end is always the second one */
        var fl = /^(battery|psu)$/.test(E.kindOf(by[w.w.a[0]])), ends = fl ? [w.w.b, w.w.a] : [w.w.a, w.w.b], nm = ends.map(function (q) { var t = E.termName(by[q[0]], q[1]), n = E.kindOf(by[q[0]]) === 'motor' ? E.nameOf(d, by[q[0]]) : kind(q[0]) === 'lever' && by[q[0]].name ? E.nameOf(d, by[q[0]]) : short(q[0]); return B(n.he + ' · \u2068' + t.he + '\u2069', up(n.en) + ' · ' + t.en); });
        return act('wire', B('חברו את ' + nm[0].he + ' אל ' + nm[1].he, 'Join ' + nm[0].en + ' to ' + nm[1].en), { w: w.w.id, ends: ends, names: nm, g: w.w.g, c: w.w.c, len: w.len, no: w.no, notes: w.notes });
      }), { stage: 6, base: placed.slice() });
    });
    /* closing up: the clear lid and the deck */
    S.list.forEach(function (s) {
      if (s.stage !== 6) return;
      var p = by[s.ids[0]], base = placed.slice();
      placed = placed.concat(s.ids);
      step(s, [act('place', p.type === 'cover' ? B('סגרו את המכסה השקוף על האלקטרוניקה', 'Close the clear cover over the electronics') : B('הניחו את המשטח על הקורות העליונות', 'Put the deck on the top beams'), { id: p.id }), boltAct(s.fast)], { stage: 7, base: base, adds: s.ids });
    });

    /* what is true before each step starts: which bolts are already tight, which wires are in, which plates are drilled */
    var tight = {}, wires = {}, holes = {};
    out.forEach(function (s, i) {
      s.i = i; s.pre = { tight: copy(tight), wires: copy(wires), holes: copy(holes) };
      s.acts.forEach(function (a) { if (a.t === 'bolts') a.list.forEach(function (b) { tight[b.id] = 1; }); if (a.t === 'wire') wires[a.w] = 1; if (a.t === 'drill') holes[a.plate] = 1; });
    });
    out.forEach(function (s, i) { if (!i || out[i - 1].stage !== s.stage) s.opens = true; });
    return { steps: out, stages: STAGES, end: placed, tight: tight, wires: wires, holes: holes, count: out.reduce(function (n, s) { return n + s.acts.length; }, 0) };

    function copy(o) { var r = {}; Object.keys(o).forEach(function (k) { r[k] = 1; }); return r; }
    /* the two diagonals of the flat frame that ends with this profile */
    function diag(s) {
      var me = G[s.ids[0]], list = placed.map(function (q) { return G[q]; }).filter(function (g) { return g && g.type === 'profile'; }), best = null;
      [2, 0].forEach(function (k) {
        if (me.ax === k || best) return;
        var q = list.filter(function (g) { return g.ax !== k && Math.abs(g.c[k] - me.c[k]) < 0.1; }), i = k === 2 ? 0 : 2;
        if (q.length < 4) return;
        var lo = [1e9, 1e9], hi = [-1e9, -1e9]; q.forEach(function (g) { lo[0] = Math.min(lo[0], g.box.min[i]); hi[0] = Math.max(hi[0], g.box.max[i]); lo[1] = Math.min(lo[1], g.box.min[1]); hi[1] = Math.max(hi[1], g.box.max[1]); });
        function pt(a, b) { var v = [0, 0, 0]; v[k] = me.c[k] + (me.c[k] >= 0 ? 2.4 : -2.4); v[i] = a; v[1] = b; return v; }
        best = { lines: [[pt(lo[0], lo[1]), pt(hi[0], hi[1])], [pt(hi[0], lo[1]), pt(lo[0], hi[1])]], len: Math.hypot(hi[0] - lo[0], hi[1] - lo[1]) };
      });
      return best;
    }
  }
  P.robotPlayPlan = plan;
  P.robotPlayPlan.STAGES = STAGES; P.robotPlayPlan.WHAT = WHAT;
})(window.PICO);
