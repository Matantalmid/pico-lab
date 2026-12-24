/* The robot workshop: from the model to the real robot. No drawing in this file.
   - steps(d, A): the mechanical assembly of any design, one part at a time: where it sits, how far from the end of
     which profile, and which bolts hold it.
   - fields / nominal / fit: the real sizes that the students measure (kept in d.meas), and whether parts that were
     bought from different sellers really go together.
   - holes / svg / dxf: the drilling template of a plate, at full size.
   - tests: what to measure with a multimeter after each stage of the wiring.
   Lengths of the model are in centimetres; measured sizes, holes and drawings are in millimetres. */
(function (P) {
  'use strict';
  var B = function (he, en) { return { he: he, en: en }; };
  var E = P.robotElec, D = P.robotDesign, RS = P.robotSheet;
  function f1(v) { return (Math.round(v * 10) / 10).toString(); }
  function up(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function near(a, b) { return Math.abs(a - b) < 0.06; }

  /* ================= the assembly, step by step ================= */
  var STAGES = [B('הכנה', 'Preparation'), B('שלדה', 'Frame'), B('צירים', 'Shafts'), B('מנועים ושרשראות', 'Motors and chains'), B('גלגלים', 'Wheels'), B('פלטות ורכיבים', 'Plates and parts'), B('אחרי החיווט', 'After the wiring')];
  /* the two ends and the two faces along each axis: x forward, y up, z to the right */
  var END = [[B('האחורי', 'rear'), B('הקדמי', 'front')], [B('התחתון', 'bottom'), B('העליון', 'top')], [B('השמאלי', 'left'), B('הימני', 'right')]];
  var FACE = [[B('האחורית', 'rear'), B('הקדמית', 'front')], [B('התחתונה', 'bottom'), B('העליונה', 'top')], [B('השמאלית', 'left'), B('הימנית', 'right')]];
  var ADJ = [[B('אחורי', 'rear'), B('קדמי', 'front')], [B('תחתון', 'bottom'), B('עליון', 'top')], [B('שמאלי', 'left'), B('ימני', 'right')]];
  var SIDE = ['שמאל', 'ימין'], WAY = [[B('לאחור', 'backwards'), B('קדימה', 'forwards')], [B('למטה', 'down'), B('למעלה', 'up')], [B('שמאלה', 'to the left'), B('ימינה', 'to the right')]];
  function side(sg) { return sg > 0 ? 1 : 0; }

  function steps(d, A) {
    var G = A.G, out = [], label = {}, by = {}, prof = [];
    d.parts.forEach(function (p) { by[p.id] = p; });
    function ok(id) { return G[id] && !G[id].bad; }
    function all(t) { return d.parts.filter(function (p) { return p.type === t && ok(p.id); }); }
    /* "front right": where a part stands among the others of its kind. Nothing is said along an axis where they are all in one place */
    function where(c, group, axes, side1) {
      var he = [], en = [];
      (axes || [0, 2]).forEach(function (k) {
        var v = group.map(function (o) { return o[k]; }), a = Math.min.apply(null, v), b = Math.max.apply(null, v), m = (a + b) / 2;
        if (b - a < 12 || Math.abs(c[k] - m) < (b - a) * 0.15) return;
        var w = ADJ[k][side(c[k] - m)]; he.push(side1 ? 'בצד ' + SIDE[side(c[k] - m)] : w.he); en.push(w.en);
      });
      return B(he.length ? ' ' + he.join(' ') : '', en.length ? en.join(' ') + ' ' : '');
    }
    function mids(list) { return list.map(function (p) { var g = G[p.id]; return g.box ? g.box.min.map(function (v, k) { return (v + g.box.max[k]) / 2; }) : g.c; }); }
    function some(n, one, many) { return n === 1 ? one : n + ' ' + many; }
    function step(key, stage, title, lines, ids, o) { var s = { key: key, stage: stage, title: title, lines: lines, ids: ids, bolts: [], notes: [] }; Object.keys(o || {}).forEach(function (k) { s[k] = o[k]; }); out.push(s); return s; }
    function L(id) { return label[id]; }
    /* a distance along a profile, from its nearer end */
    function fromEnd(q, at, half) {
      var k = q.ax, a = at - (half || 0) - q.box.min[k], b = q.box.max[k] - at - (half || 0), s = a <= b ? 0 : 1, v = Math.min(a, b);
      return { cm: v, end: END[k][s], flush: Math.abs(v) < 0.06 };
    }

    /* ---------- the order of the profiles: each side of the robot is one flat frame on the table, and then the sides are joined ---------- */
    prof = all('profile').map(function (p) { return G[p.id]; });
    var link = {}; prof.forEach(function (g) { link[g.id] = []; });
    A.joints.forEach(function (j) { if (link[j.a] && link[j.b]) { link[j.a].push({ q: j.b, j: j }); link[j.b].push({ q: j.a, j: j }); } });
    function groups(skip) {
      var seen = {}, res = [];
      prof.forEach(function (g) {
        if (seen[g.id] || skip[g.id]) return;
        var list = [], todo = [g.id]; seen[g.id] = 1;
        while (todo.length) { var id = todo.pop(); list.push(id); link[id].forEach(function (x) { if (!seen[x.q] && !skip[x.q]) { seen[x.q] = 1; todo.push(x.q); } }); }
        res.push(list);
      });
      return res;
    }
    var cross = {}, sets = groups({});
    if (sets.length === 1) {
      prof.forEach(function (g) { if (g.ax === 2 && g.len > 20) cross[g.id] = 1; });
      var parts2 = groups(cross);
      if (!(parts2.length === 2 && parts2.every(function (q) { return q.length >= 3; }))) {       // no two sides: perhaps a front and a rear frame, joined by long beams
        cross = {}; prof.forEach(function (g) { if (g.ax === 0 && g.len > 20) cross[g.id] = 1; });
        parts2 = groups(cross);
      }
      if (parts2.length === 2 && parts2.every(function (q) { return q.length >= 3; })) sets = parts2; else { cross = {}; sets = groups(cross); }
      /* a piece that nothing in its own frame can hold (a spacer between two uprights) waits for the long beams */
      if (sets.length === 2) sets = sets.map(function (q) { return q.filter(function (id) { var held = link[id].some(function (x) { return q.indexOf(x.q) >= 0 && x.j.type !== 'edge'; }); if (!held) cross[id] = 1; return held; }); });
    }
    var placed = {}, order = [], frames = [];
    function grow(list, frame) {
      var left = list.slice(), level = null;            // each frame is finished at the height it was started in, and only then grows up or down
      while (left.length) {
        left.sort(function (a, b) {
          var na = link[a].filter(function (x) { return placed[x.q]; }).length, nb = link[b].filter(function (x) { return placed[x.q]; }).length;
          if (level !== null && na && nb) { var ha = Math.round(Math.abs(G[a].c[1] - level)), hb = Math.round(Math.abs(G[b].c[1] - level)); if (ha !== hb) return ha - hb; }
          return nb - na || (Math.abs(G[a].c[1] - G[b].c[1]) > 0.5 ? G[a].c[1] - G[b].c[1] : 0) || G[b].len - G[a].len || Math.abs(G[b].c[2]) - Math.abs(G[a].c[2]) || (a < b ? -1 : 1);
        });
        /* the first piece is the longest one that lies low */
        if (!left.some(function (id) { return link[id].some(function (x) { return placed[x.q]; }); })) left.sort(function (a, b) { return G[b].len - G[a].len || G[a].c[1] - G[b].c[1] || Math.abs(G[b].c[2]) - Math.abs(G[a].c[2]) || (a < b ? -1 : 1); });
        var id0 = left.shift(); placed[id0] = 1; if (level === null) level = G[id0].c[1]; order.push(id0); frames.push({ id: id0, f: frame });
      }
    }
    var split = 2; if (sets.length === 2 && Math.abs(G[sets[0][0]].c[2] - G[sets[1][0]].c[2]) < 1) split = 0;
    sets.sort(function (a, b) { return G[b[0]].c[split] - G[a[0]].c[split]; }).forEach(function (q, i) { grow(q, i); });
    grow(Object.keys(cross), -1);
    /* what each profile is, in plain words: "upright, front right" */
    var FEM = [['אחורית', 'קדמית'], ['תחתונה', 'עליונה'], ['שמאלית', 'ימנית']], what = {};
    prof.forEach(function (g) {
      var same = prof.filter(function (q) { return q.ax === g.ax && (q.len > 15) === (g.len > 15); }), f = g.ax === 0 || (g.ax === 2 && g.len > 15), he = [], en = [];
      [1, 0, 2].forEach(function (k) {
        if (k === g.ax) return;
        var v = same.map(function (o) { return o.c[k]; }), a = Math.min.apply(null, v), b = Math.max.apply(null, v), sd = side(g.c[k] - (a + b) / 2);
        if (b - a < 8) return;
        he.push(f ? FEM[k][sd] : ADJ[k][sd].he); en.push(ADJ[k][sd].en);
      });
      if (same.some(function (q) { return q !== g && near(q.c[1], g.c[1]) && near(q.c[0], g.c[0]) && q.c[2] * g.c[2] > 0 && Math.abs(q.c[2]) !== Math.abs(g.c[2]) && Math.abs(Math.abs(q.c[2]) - Math.abs(g.c[2])) > 1; })) {
        var outer = same.every(function (q) { return !(near(q.c[1], g.c[1]) && near(q.c[0], g.c[0]) && q.c[2] * g.c[2] > 0) || Math.abs(q.c[2]) <= Math.abs(g.c[2]) + 0.01; });
        he.push(outer ? (f ? 'חיצונית' : 'חיצוני') : f ? 'פנימית' : 'פנימי'); en.push(outer ? 'outer' : 'inner');
      }
      var n = by[g.id].cube ? B('קוביית פינה', 'corner cube') : g.ax === 1 ? B('עמוד', 'upright') : g.ax === 0 ? B('קורת אורך', 'long beam') : g.len > 15 ? B('קורת רוחב', 'cross beam') : B('מרווח', 'spacer');
      what[g.id] = B(n.he + (he.length ? ' ' + he.join(' ') : ''), (en.length ? en.join(' ') + ' ' : '') + n.en);
    });
    order.forEach(function (id, i) { label[id] = by[id].name ? B(by[id].name, by[id].name) : B('פרופיל ' + (i + 1), 'profile ' + (i + 1)); });

    /* ---------- preparation: everything that has to be cut ---------- */
    var cuts = {}, prep = [];
    order.forEach(function (id, i) { if (by[id].cube) return; var k = f1(G[id].len) + '|' + (by[id].sec || '4040'); (cuts[k] = cuts[k] || []).push(i + 1); });
    Object.keys(cuts).sort(function (a, b) { return parseFloat(b) - parseFloat(a); }).forEach(function (k) { var q = k.split('|'); prep.push(B('פרופיל ' + q[1] + ', ‏' + q[0] + ' ס"מ: מספר ' + cuts[k].join(', '), q[1] + ' profile, ' + q[0] + ' cm: number ' + cuts[k].join(', '))); });
    var sh = {}; all('shaft').forEach(function (p) { var k = f1(p.len); sh[k] = (sh[k] || 0) + 1; });
    Object.keys(sh).forEach(function (k) { prep.push(B('ציר פלדה ' + k + ' ס"מ: ' + some(sh[k], 'אחד', 'יחידות'), 'Steel shaft, ' + k + ' cm: ' + sh[k])); });
    var ch = all('chain').filter(function (p) { return !G[p.id].isBelt; });
    if (ch.length) prep.push(B('שרשרת: ' + ch.map(function (p) { return G[p.id].n; }).join(', ') + ' חוליות לכל לולאה, כולל חוליית החיבור', 'Chain: ' + ch.map(function (p) { return G[p.id].n; }).join(', ') + ' links for each loop, the master link included'));
    all('plate').forEach(function (p) { var v = plateView(G[p.id]); prep.push(B('פלטה ' + f1(v.w / 10) + '×' + f1(v.h / 10) + ' ס"מ', 'A ' + f1(v.w / 10) + '×' + f1(v.h / 10) + ' cm plate')); });
    if (prep.length) step('cut', 0, B('חיתוך וסימון', 'Cut and number'), prep, order, { all: true, notes: [B('כתבו על כל פרופיל את המספר שלו. השלבים הבאים משתמשים במספרים האלה.', 'Write its number on every profile. The next steps use these numbers.'), B('הסירו שבבים מהקצוות. חיתוך שאינו ישר בזווית 90° יעקם את השלדה.', 'Remove the burrs. A cut that is not square bends the frame.')] });

    /* ---------- the frame ---------- */
    var isIn = {};
    function relation(n, x) {                        // how the new profile meets one that is already in place
      var N = G[n], Q = G[x.q], k = -1, sg = 0;
      for (var m = 0; m < 3; m++) { if (near(N.box.min[m], Q.box.max[m])) { k = m; sg = 1; } else if (near(N.box.max[m], Q.box.min[m])) { k = m; sg = -1; } if (k === m) { var touch = true; for (var t = 0; t < 3; t++) if (t !== m && Math.min(N.box.max[t], Q.box.max[t]) - Math.max(N.box.min[t], Q.box.min[t]) < 0.5) touch = false; if (touch) break; k = -1; } }
      if (k < 0) return null;
      var q = L(x.q), fq = FACE[k][side(sg)], fn = FACE[k][side(-sg)], pos;
      if (N.ax === Q.ax && N.ax !== k) return B('צמוד לאורך הפאה ' + fq.he + ' של ' + q.he, 'Along the ' + fq.en + ' face of ' + q.en);
      if (Q.ax === k) {                              // the end of the old one presses on a side of the new one
        pos = fromEnd(N, Q.c[N.ax], (Q.box.max[N.ax] - Q.box.min[N.ax]) / 2);
        return B('הפאה ' + fn.he + ' שלו נצמדת לקצה ' + END[k][side(sg)].he + ' של ' + q.he + ', ' + (pos.flush ? 'בקו אחד עם הקצה ' + pos.end.he + ' של ' + L(n).he : f1(pos.cm) + ' ס"מ מהקצה ' + pos.end.he + ' של ' + L(n).he), 'Its ' + fn.en + ' face presses on the ' + END[k][side(sg)].en + ' end of ' + q.en + ', ' + (pos.flush ? 'level with its own ' + pos.end.en + ' end' : f1(pos.cm) + ' cm from its own ' + pos.end.en + ' end'));
      }
      pos = fromEnd(Q, N.c[Q.ax], (N.box.max[Q.ax] - N.box.min[Q.ax]) / 2);
      var at = pos.flush ? B('בקו אחד עם הקצה ' + pos.end.he, 'level with its ' + pos.end.en + ' end') : B(f1(pos.cm) + ' ס"מ מהקצה ' + pos.end.he, f1(pos.cm) + ' cm from its ' + pos.end.en + ' end');
      if (N.ax === k) return B('הקצה ' + END[k][side(-sg)].he + ' נצמד לפאה ' + fq.he + ' של ' + q.he + ', ' + at.he, 'Its ' + END[k][side(-sg)].en + ' end presses on the ' + fq.en + ' face of ' + q.en + ', ' + at.en);
      return B('מונח על הפאה ' + fq.he + ' של ' + q.he + ', ' + at.he, 'Lies on the ' + fq.en + ' face of ' + q.en + ', ' + at.en);
    }
    var br = all('bracket'), usedBr = {}, DIR = [B('מאחור לפנים', 'from back to front'), B('עומד', 'upright'), B('משמאל לימין', 'from left to right')];
    frames.forEach(function (fr, i) {
      var id = fr.id, g = G[id], first = !link[id].some(function (x) { return isIn[x.q]; }), lines = [], ids = [id];
      var kind = by[id].cube ? B('קוביית פינה', 'Corner cube') : B(what[id].he + ', ' + f1(g.len) + ' ס"מ', up(what[id].en) + ', ' + f1(g.len) + ' cm');
      lines.push(kind);
      link[id].filter(function (x) { return isIn[x.q] && x.j.type !== 'edge'; }).slice(0, 4).forEach(function (x) { var r = relation(id, x); if (r) lines.push(r); });
      if (first && fr.f >= 0) lines.push(B('הניחו אותו על השולחן. עליו בונים את ' + (sets.length > 1 ? (split ? 'הצד ה' : 'החלק ה') + ADJ[split][side(g.c[split])].he : 'השלדה') + '.', 'Lay it on the table. ' + (sets.length > 1 ? 'The ' + ADJ[split][side(g.c[split])].en + ' side' : 'The frame') + ' is built on it.'));
      isIn[id] = 1;
      var mine = br.filter(function (b) { return !usedBr[b.id] && (b.a === id || b.b === id) && isIn[b.a] && isIn[b.b]; });
      mine.forEach(function (b) { usedBr[b.id] = 1; ids.push(b.id); });
      var s = step('p' + id, 1, B(L(id).he, L(id).en.charAt(0).toUpperCase() + L(id).en.slice(1)), lines, ids, { what: what[id] }), last = !frames[i + 1] || frames[i + 1].f !== fr.f;
      if (mine.length) s.bolts.push(mine.length === 1 ? B('זווית אחת', '1 bracket') : B(mine.length + ' זוויות', mine.length + ' brackets'));
      if (fr.f < 0 && i && frames[i - 1].f >= 0) s.notes.push(B('העמידו את שני הצדדים זה מול זה. צריך שני אנשים.', 'Stand the two sides facing each other. This takes two people.'));
      if (last && i) s.notes.push(B('לפני ההידוק הסופי מדדו את שני האלכסונים של המסגרת. כשהם שווים, הפינות ישרות.', 'Before the final tightening measure the two diagonals of the frame. When they are equal, the corners are square.'));
      if (!mine.length && link[id].some(function (x) { return isIn[x.q]; }) && !by[id].cube) s.notes.push(B('במודל אין כאן זווית.', 'There is no bracket here in the model.'));
    });
    all('brace').forEach(function (p, i) {
      var g = G[p.id];
      step('p' + p.id, 1, B('פרופיל אלכסוני' + (i ? ' ' + (i + 1) : ''), 'Diagonal' + (i ? ' ' + (i + 1) : '')), [B(f1(g.len) + ' ס"מ' + (p.a && L(p.a) && L(p.b) ? ', בין ' + L(p.a).he + ' ל' + L(p.b).he : ''), f1(g.len) + ' cm' + (p.a && L(p.a) && L(p.b) ? ', between ' + L(p.a).en + ' and ' + L(p.b).en : ''))], [p.id], { bolts: [B('מחבר זווית מתכוונן בכל קצה', 'An adjustable angle joint at each end')] });
    });

    /* ---------- a part that is bolted to a face of a profile or of a plate: where along it ---------- */
    function onto(p, g, at) {
      var h = by[p.on.id], hg = G[p.on.id], f = 'xyz'.indexOf(p.on.f.charAt(1)), sg = p.on.f.charAt(0) === '+' ? 1 : -1, name = h.type === 'plate' ? B('הפלטה', 'the plate') : L(h.id), pos = fromEnd(hg, at === undefined ? hg.c[hg.ax] + p.on.s : at);
      return B('בפאה ' + FACE[f][side(sg)].he + ' של ' + name.he + ': המרכז ' + f1(pos.cm) + ' ס"מ מהקצה ' + pos.end.he, 'On the ' + FACE[f][side(sg)].en + ' face of ' + name.en + ': its middle is ' + f1(pos.cm) + ' cm from the ' + pos.end.en + ' end');
    }

    /* ---------- shafts: threaded on the table, then bolted under the frame ---------- */
    var shafts = all('shaft').sort(function (a, b) { return G[b.id].c[2] - G[a.id].c[2] || G[a.id].c[0] - G[b.id].c[0]; });
    shafts.forEach(function (p, i) {
      var g = G[p.id], a = g.axis, wh = all('wheel').filter(function (w) { return w.on.id === p.id; }), sp = all('sprocket').filter(function (w) { return w.on.id === p.id; }), bs = (g.supports || []).filter(function (b) { return b.type === 'bearing'; });
      var out1 = wh.length ? wh[0].end < 0 ? -1 : 1 : g.c[2] >= 0 ? 1 : -1, zero = g.c[a] - out1 * g.len / 2, w0 = where(g.c, mids(shafts)), items = [];
      function add(o, he, en) { items.push({ at: (o.c[a] - zero) * out1, he: he, en: en, id: o.id }); }
      bs.forEach(function (b) { add(b, 'מיסב', 'bearing'); });
      sp.forEach(function (s) { add(G[s.id], (s.pulley ? 'גלגל רצועה ' : 'גלגל ') + s.n + ' שיניים', s.n + '-tooth ' + (s.pulley ? 'pulley' : 'sprocket')); });
      items.sort(function (x, y) { return x.at - y.at; });
      var name = B('ציר' + w0.he, w0.en + 'shaft'), lines = [B('מודדים מהקצה הפנימי של הציר, זה שרחוק מהגלגל. המספר הוא המרכז של כל חלק:', 'Measure from the inner end of the shaft, away from the wheel. The number is the middle of each part:')].concat(items.map(function (q) { return B(q.he + ': ‏' + f1(q.at) + ' ס"מ', q.en + ': ' + f1(q.at) + ' cm'); }));
      step('s' + p.id, 2, B(name.he + ': על השולחן', name.en.charAt(0).toUpperCase() + name.en.slice(1) + ': on the table'), lines, [p.id].concat(items.map(function (q) { return q.id; })), {
        solo: true, bolts: sp.length ? [B(some(sp.length, 'שגם אחד 6×6', 'שגמים 6×6') + ', ובורגי ההידוק של גלגלי השיניים והמיסבים', sp.length + ' keys 6×6, and the set screws of the sprockets and the bearings')] : [B('בורגי ההידוק של המיסבים', 'The set screws of the bearings')],
        notes: [B('משחילים לפי הסדר, ומהדקים רק קלות. את המקום הסופי קובעים אחרי שהשרשראות ישרות.', 'Thread them on in this order, and tighten only lightly. The final place is set once the chains run straight.')] });
      step('b' + p.id, 2, B(name.he + ': אל השלדה', name.en.charAt(0).toUpperCase() + name.en.slice(1) + ': onto the frame'), bs.map(function (b) { return onto(b.part, b); }), bs.map(function (b) { return b.id; }), {
        shaft: p.id, notes: [B('סובבו את הציר ביד. אם הוא כבד, שחררו מיסב אחד, תנו לו להתיישר והדקו שוב.', 'Turn the shaft by hand. If it is stiff, loosen one bearing, let it settle and tighten again.')] });
    });
    all('bearing').forEach(function (p) { if (!G[p.id].shafts) step('b' + p.id, 2, B('מיסב בלי ציר', 'A bearing with no shaft'), [onto(p, G[p.id])], [p.id]); });

    /* ---------- motors and chains ---------- */
    all('motor').sort(function (a, b) { return G[b.id].c[2] - G[a.id].c[2]; }).forEach(function (p) {
      var g = G[p.id], sp = all('sprocket').filter(function (s) { return s.on.id === p.id; }), w0 = where(g.c, mids(all('motor')), [2]), nm = p.name ? B(p.name, p.name) : B('מנוע' + w0.he, (w0.en + 'motor').replace(/^./, function (c) { return c.toUpperCase(); })), pos = fromEnd(G[p.on.id], g.c[G[p.on.id].ax]);
      var f = 'xyz'.indexOf(p.on.f.charAt(1)), sg = p.on.f.charAt(0) === '+' ? 1 : -1, mt = all('mount').filter(function (q) { return q.on.id === p.id; })[0];
      if (mt) {
        var mg = G[mt.id], hx = G[p.on.id], ends = fromEnd(hx, (mg.box.min[hx.ax] + mg.box.max[hx.ax]) / 2, (mg.box.max[hx.ax] - mg.box.min[hx.ax]) / 2);
        step('t' + mt.id, 3, B('תושבת ל' + nm.he, 'Bracket of the ' + nm.en.toLowerCase()), [
          B('מונחת על שתי המסילות, על הפאה ' + FACE[f][side(sg)].he + ' שלהן', 'Lies on the two rails, on their ' + FACE[f][side(sg)].en + ' face'),
          B('הקצה שלה ' + f1(ends.cm) + ' ס"מ מהקצה ' + ends.end.he + ' של ' + L(p.on.id).he, 'Its edge is ' + f1(ends.cm) + ' cm from the ' + ends.end.en + ' end of ' + L(p.on.id).en),
          B('החריץ בתושבת עומד מעל השרשרת', 'The slot in the bracket stands over the chain')], [mt.id], {
          notes: [B('אל תהדקו עד הסוף: הזזת התושבת לאורך המסילות היא מה שמותח את השרשרת הקצרה.', 'Do not tighten fully: sliding the bracket along the rails is what tightens the short chain.')] });
      }
      step('m' + p.id, 3, nm, mt ? [B('נכנס לתושבת מלמעלה. ארבע האוזניים שלו צמודות לדופן, והציר פונה ' + WAY[g.axis][side(g.out)].he, 'Goes into the bracket from above. Its four lugs lie against the wall, and the shaft points ' + WAY[g.axis][side(g.out)].en)].concat(sp.map(function (s) { return B('גלגל ' + s.n + ' שיניים על הציר, עם שגם', 'A ' + s.n + '-tooth sprocket on the shaft, with a key'); })) : [
        B('על התושבת שלו, בפאה ' + FACE[f][side(sg)].he + ' של ' + L(p.on.id).he + '. הציר פונה ' + WAY[g.axis][side(g.out)].he, 'On its bracket, on the ' + FACE[f][side(sg)].en + ' face of ' + L(p.on.id).en + '. The shaft points ' + WAY[g.axis][side(g.out)].en),
        B('מרכז הציר ' + f1(pos.cm) + ' ס"מ מהקצה ' + pos.end.he + ' של הפרופיל', 'The middle of the shaft is ' + f1(pos.cm) + ' cm from the ' + pos.end.en + ' end of the profile')
      ].concat(sp.map(function (s) { return B('גלגל ' + s.n + ' שיניים על הציר, עם שגם', 'A ' + s.n + '-tooth sprocket on the shaft, with a key'); })), [p.id].concat(sp.map(function (s) { return s.id; })), {
        notes: mt ? [] : [B('אל תהדקו עד הסוף: הזזת המנוע לאורך החריץ היא מה שמותח את השרשרת הקצרה.', 'Do not tighten fully: sliding the motor along the slot is what tightens the short chain.')] });
    });
    all('coupling').forEach(function (p) { step('m' + p.id, 3, B('מצמד', 'Coupling'), [B('חצי אחד על ציר המנוע והחצי השני על הציר, עם הגומי ביניהם', 'One half on the motor shaft and the other on the shaft, with the rubber between')], [p.id], { bolts: [B('בורגי ההידוק של המצמד', 'The set screws of the coupling')] }); });
    all('chain').concat(all('track')).forEach(function (p) {
      var g = G[p.id], id2 = all('idler').filter(function (q) { return q.on.id === p.id; }), w0 = where(mids([p])[0], mids(all(p.type)), [2], true);
      if (p.type === 'track') { step('c' + p.id, 4, B('זחל' + w0.he, up(w0.en + 'track')), [B('סביב שני הגלגלים', 'Round the two wheels')], [p.id]); return; }
      var onMotor = [g.A, g.B].some(function (s) { return by[s.body] && by[s.body].type === 'motor'; }), span = Math.hypot(g.A.c[g.i] - g.B.c[g.i], g.A.c[g.j] - g.B.c[g.j]);
      step('c' + p.id, 3, g.isBelt ? B('רצועה' + w0.he + ', ' + g.A.n + ' אל ' + g.B.n + ' שיניים', up(w0.en + 'belt, ') + g.A.n + ' to ' + g.B.n + ' teeth') : B('שרשרת' + w0.he + ', ' + g.A.n + ' אל ' + g.B.n + ' שיניים', up(w0.en + 'chain, ') + g.A.n + ' to ' + g.B.n + ' teeth'),
        [g.isBelt ? B(g.n + ' שיניים', g.n + ' teeth') : B(g.n + ' חוליות (' + f1(g.n * 1.27) + ' ס"מ), סוגרים בחוליית חיבור', g.n + ' links (' + f1(g.n * 1.27) + ' cm), closed with a master link'),
          B('הניחו סרגל לאורך שני הגלגלים: הם צריכים לעמוד בקו אחד', 'Lay a ruler along the two sprockets: they should stand in one line'),
          onMotor ? B('הזיזו את המנוע עד שהאמצע שוקע כ-' + Math.max(3, Math.round(span * 0.2)) + ' מ"מ בלחיצת אצבע, והדקו אותו', 'Slide the motor until the middle gives about ' + Math.max(3, Math.round(span * 0.2)) + ' mm under a finger, and tighten it') : B('הזיזו ציר אחד לאורך החריץ עד שהאמצע שוקע כ-' + Math.max(3, Math.round(span * 0.2)) + ' מ"מ בלחיצת אצבע, והדקו את המיסבים', 'Slide one shaft along the slot until the middle gives about ' + Math.max(3, Math.round(span * 0.2)) + ' mm under a finger, and tighten the bearings')
        ].concat(id2.length ? [B('גלגל המתיחה לוחץ מבחוץ על הצד הרפוי', 'The idler presses on the slack side from outside')] : []), [p.id].concat(id2.map(function (q) { return q.id; })), {
          notes: g.isBelt ? [] : [B('הצד הסגור של קליפס החוליה פונה לכיוון הנסיעה. אצבעות מחוץ לשרשרת כשמסובבים.', 'The closed end of the master link clip faces the way the chain runs. Keep fingers out of the chain while turning it.')] });
    });

    /* ---------- the guards of the chains ---------- */
    all('guard').sort(function (a, b) { return Math.sign(Math.round(G[b.id].c[2])) - Math.sign(Math.round(G[a.id].c[2])) || ['top', 'low', 'lid'].indexOf(a.kind) - ['top', 'low', 'lid'].indexOf(b.kind); }).forEach(function (p) {
      var g = G[p.id], w0 = where(g.c, mids(all('guard').filter(function (q) { return q.kind === p.kind; })), [2], true), n = D.nameOf(g);
      step('g' + p.id, 3, B(n.he + w0.he, up(w0.en + n.en)), p.kind === 'top' ? [B('עומד על התושבת ומכסה את גלגל 12 השיניים. שני העמודים שלו נוגעים בדופן של התושבת', 'Stands on the bracket and covers the 12-tooth sprocket. Its two posts touch the wall of the bracket'), B('הברגים נכנסים מהצד השני של הדופן', 'The bolts go in from the other side of the wall')]
        : p.kind === 'low' ? [B('מחליקים אותו מלמטה אל בין שתי המסילות', 'Slide it up from below, between the two rails'), B('הצירים נכנסים לחריצים שלו, והלשוניות נצמדות לפאות הפנימיות של המסילות', 'The shafts go into its slots, and its tabs lie on the inner faces of the rails')]
        : [B('מונח על שתי המסילות, צמוד לתושבת המנוע', 'Lies on the two rails, right by the motor bracket')], [p.id], {
        notes: p.kind === 'low' ? [B('סובבו את הציר ביד: השרשרת לא נוגעת במגן.', 'Turn the shaft by hand: the chain does not touch the guard.')] : [] });
    });

    /* ---------- wheels ---------- */
    var wheels = all('wheel');
    if (wheels.length) step('wheels', 4, B(wheels.length + ' גלגלים', wheels.length + ' wheels'), [B('רכזת על קצה הציר, עם שגם. הגלגל מוברג אליה', 'The hub goes on the end of the shaft, with a key. The wheel bolts to it'), B('מרחק הגלגל מהפרופיל לפחות 1 ס"מ', 'Keep the wheel at least 1 cm from the profile')], wheels.map(function (p) { return p.id; }), { bolts: [B('שגם 6×6 ובורג הידוק לכל רכזת', 'A 6×6 key and a set screw for each hub')], notes: [B('הרימו את השלדה על קוביות עץ, כך שהגלגלים לא נוגעים ברצפה.', 'Raise the frame on wood blocks, so the wheels do not touch the floor.')] });
    all('caster').concat(all('steer')).forEach(function (p) { step('w' + p.id, 4, p.type === 'steer' ? B('גלגל היגוי', 'Steered wheel') : B('גלגל מסתובב', 'Caster'), [onto(p, G[p.id])], [p.id]); });

    /* ---------- plates, with the parts that stand on them, then the battery and the buttons ---------- */
    function elecName(p) { return E.kindOf(p) ? E.nameOf(d, p) : B('', ''); }
    function cap(b) { return B(b.he, b.en.charAt(0).toUpperCase() + b.en.slice(1)); }
    var rest = d.parts.filter(function (p) { return ok(p.id) && ((p.type === 'elec') || p.type === 'estop' || p.type === 'battery' || p.type === 'control'); });
    all('plate').forEach(function (p, pi) {
      var g = G[p.id], V = plateView(g), mine = rest.filter(function (q) { return q.on.id === p.id; }), H = holes(d, A, p.id);
      mine.sort(function (a, b) { var x = V.at(G[a.id].c), y = V.at(G[b.id].c); return Math.round((y[1] - x[1]) / 30) || x[0] - y[0]; });
      if (H.holes.length) step('h' + p.id, 5, B('קידוח הפלטה' + (pi ? ' ' + (pi + 1) : ''), 'Drill the plate' + (pi ? ' ' + (pi + 1) : '')), [B(f1(V.w / 10) + '×' + f1(V.h / 10) + ' ס"מ. ' + H.holes.length + ' חורים ו-' + H.slots.length + ' חריצים לאזיקונים', f1(V.w / 10) + '×' + f1(V.h / 10) + ' cm. ' + H.holes.length + ' holes and ' + H.slots.length + ' slots for cable ties'), B('הדביקו את השבלונה על הפלטה, סמנו כל מרכז במנקב וקדחו', 'Stick the template on the plate, punch every centre and drill')], [p.id], { solo: true, face: p.id, template: p.id, notes: [B('קודחים רק אחרי שהרכיבים הגיעו ונמדדו. חלק ממרחקי החורים הם הערכה, והם מסומנים בשבלונה.', 'Drill only after the parts have arrived and were measured. Some hole distances are estimates, and are marked on the template.')] });
      var sofar = [p.id];
      mine.forEach(function (q) {
        var u = V.at(G[q.id].c), M = MOUNT[E.kindOf(q)] || {};
        step('e' + q.id, 5, cap(elecName(q)), [B('המרכז ' + f1(u[0] / 10) + ' ס"מ מהקצה השמאלי ו-' + f1(u[1] / 10) + ' ס"מ מהקצה התחתון, במבט מול הפלטה', 'Its middle is ' + f1(u[0] / 10) + ' cm from the left edge and ' + f1(u[1] / 10) + ' cm from the bottom edge, facing the plate')], [q.id], { solo: sofar.slice(), face: p.id, bolts: M.how ? [M.how] : [] });
        sofar.push(q.id);
      });
      all('cover').forEach(function (q) {
        if (q.on.id !== p.id || q.kind !== 'base') return;
        var cg = G[q.id], cu = V.at(cg.F.at(cg.S.u0, cg.S.v0 - 0.3, 0));
        step('k' + q.id, 5, cap(D.nameOf(cg)), [B('הקצה התחתון שלו ' + f1(cu[1] / 10) + ' ס"מ מתחתית הפלטה, והקצה השמאלי ' + f1(cu[0] / 10) + ' ס"מ משמאל', 'Its lower edge is ' + f1(cu[1] / 10) + ' cm from the bottom of the plate, and its left end ' + f1(cu[0] / 10) + ' cm from the left'), B(cg.glands.length + ' מעברי כבל אטומים בחורים שלו. כל כבל שיוצא מהקופסה עובר באחד מהם', cg.glands.length + ' cable glands in its holes. Every wire that leaves the box goes through one of them')], [q.id], { solo: sofar.slice(), face: p.id });
        sofar.push(q.id); mine.push(q);
      });
      var ln = [];
      prof.forEach(function (q) { if (q.ax !== g.k && near(q.box[g.sg > 0 ? 'max' : 'min'][g.k], g.c[g.k] - g.sg * 0.3) && q.box.max[g.a] > g.box.min[g.a] && q.box.min[g.a] < g.box.max[g.a] && q.box.max[g.t] > g.box.min[g.t] && q.box.min[g.t] < g.box.max[g.t]) ln.push(q); });
      var host = G[p.on.id], pos = fromEnd(host, g.c[host.ax], (g.box.max[host.ax] - g.box.min[host.ax]) / 2), f = g.k;
      step('l' + p.id, 5, B('הפלטה אל השלדה', 'The plate onto the frame'), [B('על הפאה ' + FACE[f][side(g.sg)].he + ' של ' + ln.map(function (q) { return L(q.id).he; }).join(' ושל '), 'On the ' + FACE[f][side(g.sg)].en + ' face of ' + ln.map(function (q) { return L(q.id).en; }).join(' and of ')), B('שולי הפלטה ' + (pos.flush ? 'בקו אחד עם הקצה ' + pos.end.he : f1(Math.abs(pos.cm)) + ' ס"מ מהקצה ' + pos.end.he) + ' של ' + L(host.id).he, 'The edge of the plate is ' + (pos.flush ? 'level with the ' + pos.end.en + ' end' : f1(Math.abs(pos.cm)) + ' cm from the ' + pos.end.en + ' end') + ' of ' + L(host.id).en)], [p.id].concat(mine.map(function (q) { return q.id; })), { plate: p.id, notes: ln.length === 1 && V.h > 150 ? [B('הפלטה תלויה על פרופיל אחד. כדי שלא תרעד, חברו גם את השוליים התחתונים שלה לשלדה, למשל עם פרופיל נוסף בין הרגליים.', 'The plate hangs on one profile. To keep it from shaking, join its lower edge to the frame too, for example with one more profile between the legs.')] : [] });
      rest = rest.filter(function (q) { return q.on.id !== p.id; });
    });
    all('tray').forEach(function (p) {
      var g = G[p.id], host = G[by[p.on.id].on.id], pos = fromEnd(host, g.c[host.ax]);
      step('y' + p.id, 5, B('מגש המצבר', 'The battery tray'), [B('הגב שלו נצמד ל' + L(host.id).he + (g.low ? ' למעלה ול' + L(g.low).he + ' למטה' : ''), 'Its back lies on ' + L(host.id).en + (g.low ? ' at the top and on ' + L(g.low).en + ' at the bottom' : '')), B('האמצע שלו ' + f1(pos.cm) + ' ס"מ מהקצה ' + pos.end.he + ' של ' + L(host.id).he, 'Its middle is ' + f1(pos.cm) + ' cm from the ' + pos.end.en + ' end of ' + L(host.id).en)], [p.id]);
    });
    rest.sort(function (a, b) { return (b.type === 'battery') - (a.type === 'battery'); }).forEach(function (p) {
      var k = E.kindOf(p), onTray = k === 'battery' && all('tray').some(function (q) { return q.on.id === p.id; });
      if (onTray) return step('e' + p.id, 5, cap(elecName(p)), [B('מכניסים אותו למגש מלמעלה, צמוד לגב', 'Lower it into the tray, right against the back'), B('הרצועה עוברת מאחורי הגב, דרך שני החריצים, ונסגרת באבזם מלפנים', 'The strap runs behind the back, through the two slots, and closes with the buckle in front')], [p.id], { strap: true, bolts: [B('בלי ברגים: רצועת אבזם 25 מ"מ', 'No bolts: a 25 mm buckle strap')], notes: [B('המצבר שוקל כ-7 ק"ג. מכניסים אותו בשתי ידיים.', 'The battery weighs about 7 kg. Use both hands.'), B('הכבלים של המצבר נשארים מנותקים עד סוף החיווט.', 'The cables of the battery stay off until the end of the wiring.')] });
      var nm = p.type === 'control' ? B('קופסת בקרה', 'Control box') : cap(elecName(p)), M = MOUNT[k] || {};
      step('e' + p.id, 5, nm, [onto(p, G[p.id])], [p.id], { bolts: M.how ? [M.how] : [B('4 ברגי M8 ו-4 אומי T', '4 M8 bolts and 4 T-nuts')], notes: k === 'battery' ? [B('הכבלים של המצבר נשארים מנותקים עד סוף החיווט.', 'The cables of the battery stay off until the end of the wiring.')] : [] });
    });
    all('shape').forEach(function (p) { step('x' + p.id, 5, p.name ? B(p.name, p.name) : B('חלק חופשי', 'Free part'), [B('לפי המודל', 'By the model')], [p.id]); });
    all('cover').forEach(function (p) {
      if (p.kind !== 'lid') return;
      step('k' + p.id, 6, cap(D.nameOf(G[p.id])), [B('סוגר על כל האלקטרוניקה. השוליים שלו שוכבים על הפלטה, עם רצועת איטום מתחתיהם', 'Closes over all the electronics. Its flanges lie on the plate, with a sealing strip under them')], [p.id], { face: by[p.on.id].id, notes: [B('סגרו אותו רק אחרי שכל בדיקות החיווט עברו.', 'Close it only after every wiring test has passed.')] });
    });
    all('deck').forEach(function (p) { step('d' + p.id, 6, B('משטח ' + f1(p.lx) + '×' + f1(p.lz) + ' ס"מ', 'Deck, ' + f1(p.lx) + '×' + f1(p.lz) + ' cm'), [B('מונח על הפרופילים העליונים, ממורכז', 'Lies on the top profiles, centred')], [p.id], { notes: [B('הרכיבו אותו אחרי החיווט, כדי שתהיה גישה לאלקטרוניקה.', 'Fit it after the wiring, so the electronics stay within reach.')] }); });
    /* the bolts of every step, from the one list of all the bolts */
    var F = A.bolts || fasteners(d, A), plateSteps = {};
    out.forEach(function (s) { if (s.plate) plateSteps[s.plate] = 1; });
    out.forEach(function (s, i) {
      s.no = i + 1; s.fast = [];
      if (s.all || /^[sh]/.test(s.key)) return;             // on the table: the bolts to the frame come in the next step
      s.fast = F.filter(function (b) { return s.plate ? b.of === s.plate : s.ids.indexOf(b.of) >= 0; });
      var n = {}, t = 0, hx = {}, auto = [];
      if (by[s.ids[0]] && by[s.ids[0]].type === 'elec' && !s.plate && s.bolts.length) return;       // an electrical part says how it is fixed in its own words
      if (by[s.ids[0]] && by[s.ids[0]].type === 'estop' && s.bolts.length) return;
      s.fast.forEach(function (b) { n[b.m + '×' + b.l] = (n[b.m + '×' + b.l] || 0) + 1; if (b.nut === 't') t++; else if (b.nut === 'hex') hx[b.m] = (hx[b.m] || 0) + 1; });
      Object.keys(n).forEach(function (k) { auto.push(n[k] === 1 ? B('בורג ' + k, '1 ' + k + ' bolt') : B(n[k] + ' ברגי ' + k, n[k] + ' ' + k + ' bolts')); });
      if (t) auto.push(t === 1 ? B('אום T אחד', '1 T-nut') : B(t + ' אומי T', t + ' T-nuts'));
      Object.keys(hx).forEach(function (k) { auto.push(B(hx[k] + ' אומים ' + k, hx[k] + ' ' + k + ' nuts')); });
      s.bolts = s.bolts.concat(auto);
    });
    return { list: out, label: label, what: what };
  }

  /* ================= the drilling template ================= */
  /* a plate as you see it when you stand in front of its outer face: u to the right, v up, in mm from its bottom left corner */
  function plateView(g) {
    /* up is the direction across the plate, or along it when that one is the upright one */
    var up = g.a === 1 ? g.a : g.t, n = [0, 0, 0], u = [0, 0, 0], r;
    n[g.k] = g.sg; u[up] = 1;
    r = [u[1] * n[2] - u[2] * n[1], u[2] * n[0] - u[0] * n[2], u[0] * n[1] - u[1] * n[0]];
    var rk = 3 - up - g.k, w = (g.box.max[rk] - g.box.min[rk]) * 10, h = (g.box.max[up] - g.box.min[up]) * 10;
    function dot(p) { return [(p[rk] - g.c[rk]) * r[rk] * 10, (p[up] - g.c[up]) * 10]; }
    return { w: w, h: h, at: function (p) { var q = dot(p); return [q[0] + w / 2, q[1] + h / 2]; }, back: function (x, y) { var p = g.c.slice(); p[rk] += (x - w / 2) / 10 * r[rk]; p[up] += (y - h / 2) / 10; return p; } };
  }
  var TIE = B('אזיקון דרך שני החריצים', 'A cable tie through the two slots');
  /* the holes of each part, in mm from its middle, along its own axes. sure: the distance comes from a drawing; without it, measure first */
  var MOUNT = {
    contactor: { m: 'M5', l: 16, nut: 'hex', holes: [[-22.25, 0], [22.25, 0]], d: 5.5, sure: true, sp: 1, how: B('2 ברגי M5×16 עם אומים', '2 M5×16 bolts with nuts') },
    driver: { m: 'M3', l: 16, nut: 'hex', holes: [[-20.25, -20.25], [20.25, -20.25], [-20.25, 20.25], [20.25, 20.25]], d: 3.2, how: B('4 ברגי M3×16 עם מרווחי פלסטיק של 6 מ"מ', '4 M3×16 bolts with 6 mm plastic spacers') },
    duo: { m: 'M3', l: 16, nut: 'hex', holes: [[-46, -36], [46, -36], [-46, 36], [46, 36]], d: 3.2, how: B('4 ברגי M3×16 עם מרווחי פלסטיק של 6 מ"מ', '4 M3×16 bolts with 6 mm plastic spacers') },
    pico: { m: 'M2', l: 12, nut: 'hex', holes: [[-5.7, -23.5], [5.7, -23.5], [-5.7, 23.5], [5.7, 23.5]], d: 2.2, sure: true, how: B('4 ברגי M2 עם מרווחי פלסטיק, או בסיס עם הדקי בורג', '4 M2 bolts with plastic spacers, or a socket with screw terminals') },
    busbar: { m: 'M4', l: 16, nut: 'hex', holes: [[-38.5, 0], [38.5, 0]], d: 4.3, how: B('2 ברגי M4×16 עם אומים', '2 M4×16 bolts with nuts') },
    buck: { m: 'M4', l: 12, nut: 'hex', holes: [[-27.5, 0], [27.5, 0]], d: 4.3, how: B('2 ברגי M4×12 עם אומים', '2 M4×12 bolts with nuts') },
    breaker: { m: 'M5', l: 12, nut: 'hex', holes: [[-18, 0], [18, 0]], d: 5.5, rail: true, how: B('פס DIN באורך 5 ס"מ עם 2 ברגי M5. המפסק נתפס עליו בלחיצה', 'A 5 cm piece of DIN rail with 2 M5 bolts. The breaker clips onto it') },
    relay: { m: 'M4', l: 20, nut: 'hex', holes: [[0, -30], [0, 30]], d: 4.3, how: B('2 ברגי M4×20 דרך הבסיס, או פס DIN', '2 M4×20 bolts through the socket, or a DIN rail') },
    fuse20: { m: 'M4', l: 16, nut: 'hex', holes: [[-25, 0], [25, 0]], d: 4.3, how: B('2 ברגי M4×16 עם אומים', '2 M4×16 bolts with nuts') },
    fuse40: { how: B('אזיקון אל הפרופיל, צמוד למצבר', 'A cable tie to the profile, right by the battery') },
    fuse: { ties: [[0, 0]], how: TIE }, receiver: { ties: [[0, 0]], how: B('סרט הדבקה דו-צדדי ואזיקון. האנטנות פונות לכיוונים שונים, רחוק מהכבלים העבים', 'Double-sided tape and a cable tie. The antennas point different ways, away from the thick cables') },
    lever: { ties: [[0, 0]], how: TIE }, xt90: { ties: [[0, 0]], how: TIE }, psu: { ties: [[-50, 0], [50, 0]], how: B('2 אזיקונים רחבים', '2 wide cable ties') },
    battery: { how: B('מגש או זוויות משני הצדדים, ורצועה מעל. 4 ברגי M8 ו-4 אומי T', 'A tray or angles on both sides, and a strap over it. 4 M8 bolts and 4 T-nuts') },
    estop: { m: 'M4', l: 16, nut: 'hex', holes: [[0, 0]], d: 22.5, how: B('קופסת לחצן עם חור 22 מ"מ. 2 ברגי M8 ו-2 אומי T, או 2 ברגי M4 לפלטה', 'A button box with a 22 mm hole. 2 M8 bolts and 2 T-nuts, or 2 M4 bolts on a plate'), box: [[-18, -18], [18, 18]] },
    start: { m: 'M4', l: 16, nut: 'hex', how: B('קופסת לחצן עם חור 22 מ"מ. 2 ברגי M8 ו-2 אומי T', 'A button box with a 22 mm hole. 2 M8 bolts and 2 T-nuts'), box: [[-18, -18], [18, 18]] }
  };
  function holes(d, A, plateId) {
    var g = A.G[plateId], V = plateView(g), hs = [], ss = [], parts = [], meas = d.meas || {}, n = 0;
    d.parts.forEach(function (p) {
      var o = A.G[p.id], k = E.kindOf(p), M = k && MOUNT[k];
      if (!M || !o || o.bad || !p.on || p.on.id !== plateId || !o.base) return;
      n++;
      var c = V.at(o.base), ex = V.at(add(o.base, unit(o.ex), 1)), ey = V.at(add(o.base, unit(o.ey), 1)), X = [(ex[0] - c[0]) / 10, (ex[1] - c[1]) / 10], Y = [(ey[0] - c[0]) / 10, (ey[1] - c[1]) / 10], m = meas[k] || {};
      function put(q) { return [c[0] + X[0] * q[0] + Y[0] * q[1], c[1] + X[1] * q[0] + Y[1] * q[1]]; }
      var list = M.box || M.holes || [], dia = M.box ? 4.3 : M.d;
      /* the hole distances that were measured on the real part replace the ones of the catalogue */
      var spanX = Math.max.apply(null, list.map(function (q) { return Math.abs(q[0]); }).concat(0)) * 2, spanY = Math.max.apply(null, list.map(function (q) { return Math.abs(q[1]); }).concat(0)) * 2;
      var fx = m.hx > 0 && spanX ? m.hx / spanX : 1, fy = m.hy > 0 && spanY ? m.hy / spanY : 1, sure = !!M.sure || (!M.box && (m.hx > 0 || !spanX) && (m.hy > 0 || !spanY));
      list.forEach(function (q) { var a = put([q[0] * fx, q[1] * fy]); hs.push({ x: a[0], y: a[1], d: m.hd > 0 ? m.hd : dia, part: p.id, no: n, sure: sure }); });
      (M.ties || []).forEach(function (q) { [-1, 1].forEach(function (s) { var a = put([q[0], q[1] + s * (E.KINDS[k].size[1] * 5 + 3)]), al = Math.abs(X[0]) > 0.5; ss.push({ x: a[0], y: a[1], w: al ? 6 : 3, h: al ? 3 : 6, part: p.id, no: n }); }); });
      parts.push({ no: n, id: p.id, name: E.nameOf(d, p), x: c[0], y: c[1], w: Math.abs(X[0]) > 0.5 ? o.h[idx(o.ex)] * 20 : o.h[idx(o.ey)] * 20, h: Math.abs(X[0]) > 0.5 ? o.h[idx(o.ey)] * 20 : o.h[idx(o.ex)] * 20, sure: sure });
    });
    /* the strip and the lid of the box over the electronics: holes with an M4 thread in the plate itself */
    d.parts.forEach(function (p) { var o = p.type === 'cover' && p.on.id === plateId && A.G[p.id]; if (!o || o.bad) return; o.bolts.forEach(function (b) { if (b.front) return; var a = V.at(b.p); hs.push({ x: a[0], y: a[1], d: 3.3, part: p.id, tap: true, sure: true }); }); });
    /* four M8 bolts to the profiles behind the plate */
    var host = [], q;
    d.parts.forEach(function (p) {
      var b = p.type === 'profile' && A.G[p.id];
      if (!b || b.bad || b.ax === g.k || !near(b.box[g.sg > 0 ? 'max' : 'min'][g.k], g.c[g.k] - g.sg * 0.3)) return;
      var a0 = Math.max(b.box.min[b.ax], g.box.min[b.ax]), a1 = Math.min(b.box.max[b.ax], g.box.max[b.ax]), o = 3 - b.ax - g.k;
      if (a1 - a0 < 4 || b.c[o] < g.box.min[o] + 0.8 || b.c[o] > g.box.max[o] - 0.8) return;
      host.push({ b: b, a0: a0, a1: a1 });
    });
    /* evenly along each profile, moved aside where a part would cover the head of the bolt */
    host.forEach(function (x) {
      var cnt = host.length > 1 ? 2 : 4, i, s, best, p, a, free;
      for (q = 0; q < cnt; q++) {
        best = null;
        for (i = 0; i <= 60; i++) {
          s = x.a0 + 2 + (x.a1 - x.a0 - 4) * q / (cnt - 1) + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.25;
          if (s < x.a0 + 2 - 1e-6 || s > x.a1 - 2 + 1e-6) continue;
          p = x.b.c.slice(); p[x.b.ax] = s; a = V.at(p); free = !clash([{ x: a[0], y: a[1], frame: true }], parts).length;
          if (!best || free) best = a;
          if (free) break;
        }
        hs.push({ x: best[0], y: best[1], d: 8.5, frame: true, sure: true });
      }
    });
    return { w: V.w, h: V.h, holes: hs, slots: ss, parts: parts, view: V, clash: clash(hs, parts) };
  }
  /* ================= every bolt, where it goes ================= */
  /* one entry for each bolt: the part it holds, the place under its head (cm), the way its head points, size, length in mm, and what it is
     screwed into: 't' a T-nut in the slot, 'hex' a nut, 'tap' a thread in the part, '' its own hole. own: the model of the part shows it already */
  var KEYS = { M8: 6, M6: 5, M5: 4, M4: 3, M3: 2.5, M2: 1.5 };
  function fasteners(d, A) {
    var G = A.G, out = [], by = {}, top = [];
    d.parts.forEach(function (p) { by[p.id] = p; });
    function put(of, p, n, m, l, nut, o) { var b = { id: of + ':' + out.length, of: of, p: p, n: n, m: m, l: l, nut: nut, key: KEYS[m] }; if (o) Object.keys(o).forEach(function (k) { b[k] = o[k]; }); out.push(b); return b; }
    function dir(k, sg) { var v = [0, 0, 0]; v[k] = sg; return v; }
    function face(p) { return { k: 'xyz'.indexOf(p.on.f.charAt(1)), sg: p.on.f.charAt(0) === '+' ? 1 : -1 }; }
    d.parts.forEach(function (p) {
      var g = G[p.id], q, k, i;
      if (!g || g.bad) return;
      if (p.type === 'bracket') {
        var z = g.sz || 1, d1 = dir(g.d1.k, g.d1.sg), d2 = dir(g.d2.k, g.d2.sg), m = z < 1 ? 'M5' : 'M8', l = z < 1 ? 10 : 16;
        put(p.id, add(add(g.c, d1, 2.05 * z), d2, 0.5 * z), d2, m, l, 't'); put(p.id, add(add(g.c, d2, 2.05 * z), d1, 0.5 * z), d1, m, l, 't');
      } else if (p.type === 'bearing') {
        var f = g.bH / 3.33, n = dir(g.k, g.sg), base = add(g.c, n, -(g.bH - 1.4 * f));
        [-1, 1].forEach(function (s) { put(p.id, add(base, dir(g.a, 1), s * 4.75 * f), n, 'M8', 25 + Math.round((p.lift || 0) * 10), 't'); });
      } else if (p.type === 'motor') {
        if (g.ms === 1) RS.lugs(g).forEach(function (b) { put(p.id, b.p, b.n, b.m, b.l, b.nut); });
        if (!g.mounted && g.ms === 1) [[-5.4, 3.4], [5.4, 3.4], [-5.4, -9.6], [5.4, -9.6]].forEach(function (s) { put(p.id, [0, 1, 2].map(function (c) { return g.base[c] + g.ex[c] * s[0] - g.ey[c] * 4.9 + g.ez[c] * s[1]; }), g.ey, 'M8', 16 + Math.round((p.lift || 0) * 10), 't'); });
      } else if (g.soft) g.bolts.forEach(function (b) { put(p.id, b.p, b.n, b.m, b.l, b.nut); });
      else if (p.type === 'plate') {
        var H = holes(d, A, p.id), no = dir(g.k, g.sg);
        H.holes.forEach(function (h) {
          var at = H.view.back(h.x, h.y), M; at[g.k] = g.c[g.k] + g.sg * 0.3;
          if (h.frame) return put(p.id, at, no, 'M8', 20, 't');
          if (h.tap) return;
          M = MOUNT[E.kindOf(by[h.part])]; put(h.part, add(at, no, M.box ? 0.4 : h.d < 3.5 && M.m === 'M3' ? 0.8 : 0.35), no, M.m, M.l, M.nut);
        });
      } else if (p.type === 'wheel') {
        var ax = dir(g.axis, g.end), e1 = dir((g.axis + 1) % 3, 1), e2 = dir((g.axis + 2) % 3, 1);
        for (i = 0; i < 3; i++) { var a = Math.PI / 2 + i * 2 * Math.PI / 3; put(p.id, add(add(add(g.c, ax, 2.2), e1, 4.5 * Math.cos(a)), e2, 4.5 * Math.sin(a)), ax, 'M8', 16, '', { own: true }); }
      } else if (p.type === 'deck') {
        var under = d.parts.map(function (x) { return x.type === 'profile' ? G[x.id] : null; }).filter(function (x) { return x && !x.bad && near(x.box.max[1], p.p[1]) && x.ax !== 1 && x.len > 30; }).sort(function (x, y) { return y.len - x.len; });
        under = under.filter(function (x) { return x.ax === (under[0] || {}).ax; }).sort(function (x, y) { return x.c[0] + x.c[2] - y.c[0] - y.c[2]; }); under = under.length > 2 ? [under[0], under[under.length - 1]] : under;
        under.forEach(function (x) { for (i = 0; i < 4; i++) { q = x.c.slice(); q[1] = g.box.max[1]; q[x.ax] += (i - 1.5) / 1.5 * (x.len / 2 - 6); put(p.id, q, [0, 1, 0], 'M8', 20, 't'); } });
      } else if (p.type === 'caster' || p.type === 'steer') {
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) { put(p.id, [g.c[0] + s[0] * (g.a === 0 ? 3 : 0.01), g.c[1] - 0.4 - (p.lift || 0), g.c[2] + s[1] * (g.a === 0 ? 0.01 : 3)], [0, -1, 0], 'M8', 16, 't'); });
      } else if ((p.type === 'estop' || (p.type === 'elec' && p.kind === 'start')) && by[p.on.id].type === 'profile' && g.base) {
        var fc = face(p), hg = G[p.on.id]; k = hg.ax;
        [-1, 1].forEach(function (s) { put(p.id, add(add(g.base, dir(k, 1), s * 1.5), dir(fc.k, fc.sg), 0.4), dir(fc.k, fc.sg), 'M8', 16, 't', { inside: true }); });
      }
    });
    return out;
  }
  /* the cable ties: a band over the part, and down through two slots in the plate (or round the profile, for the main fuse) */
  function ties(d, A) {
    var out = [];
    d.parts.forEach(function (p) {
      var g = A.G[p.id], k = E.kindOf(p), T = MOUNT[k], sz = E.KINDS[k] && E.KINDS[k].size;
      if (!g || g.bad || !g.base || !T || !sz || !(T.ties || k === 'fuse40')) return;
      (T.ties || [[0, 0]]).forEach(function (q) {
        var X = unit(g.ex), Y = unit(g.ey), Z = unit(g.ez), len = p.type === 'elec' ? sz[1] : 1, h = sz[2], c = add(add(g.base, X, q[0] / 10), Y, q[1] / 10);
        out.push({ of: p.id, c: c, x: X, y: Y, z: Z, len: len + 0.5, h: h + 0.06, top: add(c, Z, h + 0.1), n: Z });
      });
    });
    return out;
  }
  /* bolts that have no place of their own in the model, only a number */
  function loose(d, A) {
    var n = 0;
    d.parts.forEach(function (p) {
      var g = A.G[p.id];
      if (!g || g.bad) return;
      if (p.type === 'brace') n += 4; else if (p.type === 'profile' && p.cube) n += 3; else if (p.type === 'control' || (p.type === 'motor' && g.ms !== 1)) n += 4;
      else if (p.type === 'battery' && !d.parts.some(function (q) { return q.type === 'tray' && q.on.id === p.id; })) n += 4; else if (p.type === 'idler') n += 1;
    });
    return n;
  }
  /* the list to buy: bolts by size, then the nuts */
  function boltList(d, A) {
    var n = {}, nuts = {}, t = 0, x = loose(d, A), F = fasteners(d, A);
    F.forEach(function (b) { var k = b.m + '×' + b.l; n[k] = (n[k] || 0) + 1; if (b.nut === 't') t++; else if (b.nut === 'hex') nuts[b.m] = (nuts[b.m] || 0) + 1; });
    if (x) { n['M8×16'] = (n['M8×16'] || 0) + x; t += x; }
    function big(k) { var q = k.slice(1).split('×'); return +q[0] * 1000 + +(q[1] || 0); }
    return { bolts: Object.keys(n).sort(function (a, b) { return big(b) - big(a); }).map(function (k) { return { size: k, n: n[k], key: KEYS[k.split('×')[0]] }; }), t: t, nuts: Object.keys(nuts).sort(function (a, b) { return big(b) - big(a); }).map(function (k) { return { size: k, n: nuts[k] }; }), list: F };
  }
  /* an M8 hole to the frame that ends up under a part cannot be reached with a key */
  function clash(hs, parts) { return hs.filter(function (h) { return h.frame && parts.some(function (p) { return Math.abs(h.x - p.x) < p.w / 2 + 7 && Math.abs(h.y - p.y) < p.h / 2 + 7; }); }); }
  function add(p, u, k) { return [p[0] + u[0] * k, p[1] + u[1] * k, p[2] + u[2] * k]; }
  function unit(u) { var l = Math.hypot(u[0], u[1], u[2]) || 1; return [u[0] / l, u[1] / l, u[2] / l]; }
  function idx(u) { var m = 0; for (var k = 1; k < 3; k++) if (Math.abs(u[k]) > Math.abs(u[m])) m = k; return m; }

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  /* the drawing itself: the whole plate, one unit is one millimetre. Red holes stand on an estimate and must be measured first */
  function svg(H, mm) {
    function Y(y) { return H.h - y; }
    var s = '<rect x="0" y="' + Y(H.h) + '" width="' + H.w + '" height="' + H.h + '" fill="none" stroke="#111" stroke-width="0.5"/>';
    H.parts.forEach(function (p) { s += '<rect x="' + (p.x - p.w / 2) + '" y="' + (Y(p.y) - p.h / 2) + '" width="' + p.w + '" height="' + p.h + '" fill="none" stroke="#9aa4ad" stroke-width="0.25" stroke-dasharray="2 1.5"/><text x="' + p.x + '" y="' + (Y(p.y) + 1.8) + '" font-size="5" text-anchor="middle" fill="#57616a" font-family="Arial,sans-serif">' + p.no + '</text>'; });
    H.slots.forEach(function (q) { s += '<rect x="' + (q.x - q.w / 2) + '" y="' + (Y(q.y) - q.h / 2) + '" width="' + q.w + '" height="' + q.h + '" fill="none" stroke="#111" stroke-width="0.3"/>'; });
    H.holes.forEach(function (q) {
      var y = Y(q.y), r = q.d / 2, c = q.sure ? '#111' : '#c0392b', a = r + 2.5;
      s += '<circle cx="' + q.x + '" cy="' + y + '" r="' + r + '" fill="none" stroke="' + c + '" stroke-width="0.35"/><path d="M' + (q.x - a) + ' ' + y + 'H' + (q.x + a) + 'M' + q.x + ' ' + (y - a) + 'V' + (y + a) + '" stroke="' + c + '" stroke-width="0.2"/>' +
        '<text x="' + (q.x + r + 1) + '" y="' + (y - r - 0.6) + '" class="dia" font-size="3" fill="' + c + '" font-family="Arial,sans-serif">⌀' + f1(q.d) + '</text>';
    });
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + H.w + ' ' + H.h + '"' + (mm ? ' width="' + H.w + 'mm" height="' + H.h + 'mm"' : '') + ' direction="ltr">' + s + '</svg>';
  }
  /* A4 pages at full size: 180 × 250 mm of the plate on each, with 10 mm that repeat on the next page */
  function pages(H) {
    var PW = 180, PH = 250, OV = 10, nx = Math.max(1, Math.ceil((H.w - OV) / (PW - OV))), ny = Math.max(1, Math.ceil((H.h - OV) / (PH - OV))), best = nx * ny, land = false;
    var lx = Math.max(1, Math.ceil((H.w - OV) / (PH - OV))), ly = Math.max(1, Math.ceil((H.h - OV) / (PW - OV)));
    if (lx * ly < best) { land = true; nx = lx; ny = ly; var t = PW; PW = PH; PH = t; }
    var out = [];
    for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++) {
      var x = i * (PW - OV), y = j * (PH - OV);
      out.push({ no: out.length + 1, col: i + 1, row: j + 1, cols: nx, rows: ny, land: land, svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + x + ' ' + y + ' ' + PW + ' ' + PH + '" width="' + PW + 'mm" height="' + PH + 'mm" direction="ltr">' + inner(H) + '<rect x="' + x + '" y="' + y + '" width="' + PW + '" height="' + PH + '" fill="none" stroke="#b9c2ca" stroke-width="0.2"/>' + (i ? '<path d="M' + (x + OV) + ' ' + y + 'v' + PH + '" stroke="#2b7de9" stroke-width="0.25" stroke-dasharray="4 2"/>' : '') + (j ? '<path d="M' + x + ' ' + (y + OV) + 'h' + PW + '" stroke="#2b7de9" stroke-width="0.25" stroke-dasharray="4 2"/>' : '') + '</svg>' });
    }
    return out;
  }
  function inner(H) { var s = svg(H); return s.slice(s.indexOf('>') + 1, s.lastIndexOf('</svg>')); }
  /* DXF R12, in millimetres: the outline and the slots as lines, the holes as circles */
  function dxf(H) {
    var o = ['0', 'SECTION', '2', 'HEADER', '9', '$ACADVER', '1', 'AC1009', '9', '$INSUNITS', '70', '4', '0', 'ENDSEC', '0', 'SECTION', '2', 'ENTITIES'];
    function n(v) { return (Math.round(v * 1000) / 1000).toString(); }
    function line(l, a, b) { o.push('0', 'LINE', '8', l, '10', n(a[0]), '20', n(a[1]), '30', '0', '11', n(b[0]), '21', n(b[1]), '31', '0'); }
    function rect(l, x, y, w, h) { var p = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; for (var i = 0; i < 4; i++) line(l, p[i], p[(i + 1) % 4]); }
    rect('OUTLINE', 0, 0, H.w, H.h);
    H.slots.forEach(function (q) { rect('SLOTS', q.x - q.w / 2, q.y - q.h / 2, q.w, q.h); });
    H.holes.forEach(function (q) { o.push('0', 'CIRCLE', '8', q.sure ? 'HOLES' : 'HOLES_TO_CHECK', '10', n(q.x), '20', n(q.y), '30', '0', '40', n(q.d / 2)); });
    o.push('0', 'ENDSEC', '0', 'EOF');
    return o.join('\r\n') + '\r\n';
  }

  /* ================= real sizes ================= */
  /* what to measure on each kind of part, in mm. `now`: the size the model uses. `est`: that size is an estimate */
  function F(k, he, en, now, est) { return { k: k, n: B(he, en), now: now, est: !!est }; }
  function boxFields(k, est) { var s = E.KINDS[k].size; return [F('l', 'אורך', 'Length', s[0] * 10, est), F('w', 'רוחב', 'Width', s[1] * 10, est), F('h', 'גובה', 'Height', s[2] * 10, est)]; }
  function holeFields(k) {
    var M = MOUNT[k], l = M && !M.box && M.holes, out = [];
    if (!l || k === 'estop') return out;
    var x = Math.max.apply(null, l.map(function (q) { return q[0]; })) * 2, y = Math.max.apply(null, l.map(function (q) { return q[1]; })) * 2;
    if (x) out.push(F('hx', 'בין החורים, לאורך', 'Between holes, lengthwise', x, !M.sure));
    if (y) out.push(F('hy', 'בין החורים, לרוחב', 'Between holes, across', y, !M.sure));
    out.push(F('hd', 'קוטר החור', 'Hole diameter', M.d, !M.sure));
    return out;
  }
  var EST = { duo: 1, start: 1, relay: 1, psu: 1, lever: 0, fuse: 1, fuse20: 1, fuse40: 1, busbar: 1, xt90: 0 };
  /* the parts of this design that are worth measuring, one entry for each kind */
  function sizes(d) {
    var seen = {}, out = [];
    function put(key, name, fields, ids) { if (seen[key]) return seen[key].ids.push(ids); out.push(seen[key] = { key: key, name: name, fields: fields, ids: [ids] }); }
    d.parts.forEach(function (p) {
      var k = E.kindOf(p);
      if (p.type === 'motor' && (!p.model || p.model === 'my1016')) put('motor', B('מנוע MY1016Z', 'MY1016Z motor'), [F('d', 'קוטר הציר', 'Shaft diameter', 17), F('key', 'רוחב המגרעת בציר', 'Keyway width in the shaft', 6), F('l', 'אורך הציר הבולט', 'Length of the shaft', 44), F('hx', 'בין החורים, באותו צד', 'Between holes, same side', 30), F('hy', 'בין החורים, לרוחב המנוע', 'Between holes, across the motor', 73.5)], p.id);
      else if (p.type === 'shaft') put('shaft', B('ציר פלדה', 'Steel shaft'), [F('d', 'קוטר', 'Diameter', 20), F('len', 'אורך', 'Length', 300), F('key', 'רוחב המגרעת (0 אם אין)', 'Keyway width (0 if none)', 0)], p.id);
      else if (p.type === 'bearing') put('bearing', B('מיסב UCP204', 'UCP204 bearing'), [F('d', 'קוטר פנימי', 'Bore', 20), F('ch', 'גובה המרכז מהבסיס', 'Centre height', 33.3), F('hx', 'בין חורי הבסיס', 'Between the base holes', 95)], p.id);
      else if (p.type === 'sprocket' && !p.pulley) { var m = d.parts.some(function (q) { return q.id === p.on.id && q.type === 'motor'; }); put('spr' + p.n, B('גלגל שיניים ' + p.n, p.n + '-tooth sprocket'), [F('d', 'קוטר החור', 'Bore', m ? 17 : 20), F('key', 'רוחב המגרעת', 'Keyway width', m ? 5 : 6)], p.id); }
      else if (p.type === 'wheel') { put('wheel', B('גלגל', 'Wheel'), [F('d', 'קוטר חיצוני', 'Outside diameter', p.d === 14 ? 356 : Math.round(D.wheelR(p) * 20)), F('w', 'רוחב', 'Width', 135), F('hc', 'בין חורי הברגים', 'Between the bolt holes', 78), F('bore', 'קוטר החור במרכז', 'Middle hole', 54)], p.id); put('hub', B('רכזת', 'Hub'), [F('d', 'קוטר פנימי', 'Bore', 20), F('key', 'רוחב המגרעת', 'Keyway width', 6), F('hc', 'בין חורי הברגים', 'Between the bolt holes', 78, true)], p.id); }
      else if (p.type === 'profile' && !p.cube) put('profile', B('פרופיל 4040', '4040 profile'), [F('w', 'רוחב', 'Width', 40), F('slot', 'רוחב החריץ', 'Slot width', 8)], p.id);
      else if (k && k !== 'motor') { var bat = p.type === 'battery' && D.BATS[p.real]; put(k, E.KINDS[k].name, bat ? [F('l', 'אורך', 'Length', bat[0] * 10), F('w', 'רוחב', 'Width', bat[1] * 10), F('h', 'גובה', 'Height', bat[2] * 10)] : boxFields(k, EST[k]).concat(holeFields(k)), p.id); }
    });
    return out;
  }
  function val(d, S, key, f) {                       // the measured size, or the one of the catalogue
    var m = d.meas && d.meas[key], it = S.filter(function (x) { return x.key === key; })[0], q = it && it.fields.filter(function (x) { return x.k === f; })[0];
    if (!it) return null;
    var has = m && m[f] !== undefined;
    return { v: has ? m[f] : q ? q.now : undefined, real: !!has };
  }
  /* does what was bought go together? */
  function fit(d) {
    var S = sizes(d), out = [], keys = S.map(function (x) { return x.key; });
    function get(k, f) { return val(d, S, k, f); }
    function name(k) { return S.filter(function (x) { return x.key === k; })[0].name; }
    function put(lvl, he, en, a, b, whyHe, whyEn) { out.push({ lvl: lvl, t: B(he, en), sure: (!a || a.real) && (!b || b.real), why: whyHe ? B(whyHe, whyEn) : null }); }
    function bore(k, on) {
      var a = get(k, 'd'), b = get(on, 'd'), ka = get(k, 'key'), kb = get(on, 'key'), n = name(k), m = name(on);
      if (!a || !b) return;
      if (Math.abs(a.v - b.v) > 0.3) put('err', n.he + ': החור ' + f1(a.v) + ' מ"מ, והציר ' + f1(b.v) + ' מ"מ.', n.en + ': the bore is ' + f1(a.v) + ' mm and the shaft ' + f1(b.v) + ' mm.', a, b, 'חלק שלא נכנס, או שמתנדנד על הציר, לא יעביר כוח.', 'A part that does not go on, or that rocks on the shaft, passes no force.');
      if (!ka || !kb) return;
      if (!kb.v && ka.v) put('warn', 'ב' + m.he + ' אין מגרעת, ובגלגלים שיושבים עליו יש מגרעת של ' + f1(ka.v) + ' מ"מ.', 'The ' + m.en.toLowerCase() + ' has no keyway, and what sits on it has a ' + f1(ka.v) + ' mm one.', ka, kb, 'בלי שגם הכוח עובר רק דרך בורגי ההידוק, והם מחליקים בעומס. ציר כרום מוקשה קשה לכרסום, ולכן עדיף ציר מפלדת C45 שמכרסמים בו מגרעת.', 'With no key the force passes only through the set screws, and they slip under load. A hardened chrome shaft is hard to mill, so a C45 steel shaft with a milled keyway is better.');
      else if (Math.abs(ka.v - kb.v) > 0.15) put('err', n.he + ': המגרעת ' + f1(ka.v) + ' מ"מ, ובציר ' + f1(kb.v) + ' מ"מ. אותו שגם לא ייכנס לשניהם.', n.en + ': its keyway is ' + f1(ka.v) + ' mm and the one in the shaft ' + f1(kb.v) + ' mm. One key will not fit both.', ka, kb, 'מרחיבים את המגרעת הצרה למידה של הרחבה, ומשתמשים בשגם אחד. זו עבודה לפצירה או למסגרייה.', 'Widen the narrow keyway to the wide one, and use one key. A job for a file or a machine shop.');
    }
    d.parts.forEach(function (p) {
      if (p.type !== 'sprocket' || p.pulley) return;
      var on = d.parts.filter(function (q) { return q.id === p.on.id; })[0];
      if (on) bore('spr' + p.n, on.type === 'motor' ? 'motor' : 'shaft');
    });
    if (keys.indexOf('hub') >= 0) {
      bore('hub', 'shaft');
      var h1 = get('hub', 'hc'), h2 = get('wheel', 'hc');
      if (Math.abs(h1.v - h2.v) > 1) put('err', 'הרכזת והגלגל: ' + f1(h1.v) + ' מ"מ בין החורים ברכזת, ו-' + f1(h2.v) + ' מ"מ בגלגל.', 'The hub and the wheel: ' + f1(h1.v) + ' mm between the holes of the hub, and ' + f1(h2.v) + ' mm on the wheel.', h1, h2, 'הברגים לא ייכנסו. מודדים ממרכז חור למרכז החור הסמוך.', 'The bolts will not go in. Measure from the middle of one hole to the middle of the next.');
    }
    var bd = get('bearing', 'd'), sd = get('shaft', 'd'), sl = get('shaft', 'len'), ch = get('bearing', 'ch');
    if (bd && sd && Math.abs(bd.v - sd.v) > 0.1) put('err', 'המיסב ' + f1(bd.v) + ' מ"מ, והציר ' + f1(sd.v) + ' מ"מ.', 'The bearing is ' + f1(bd.v) + ' mm and the shaft ' + f1(sd.v) + ' mm.', bd, sd);
    if (sl) d.parts.filter(function (p) { return p.type === 'shaft' && (sl.real || p.len < 30); }).slice(0, 1).forEach(function (p) { var df = sl.v - p.len * 10; if (df < -1) put('err', 'הציר קצר ב-' + f1(-df) + ' מ"מ מהמודל.', 'The shaft is ' + f1(-df) + ' mm shorter than the model.', sl); else if (df > 3) put('warn', 'הציר ארוך ב-' + f1(df) + ' מ"מ מהמודל. קצרו אותו, או השאירו את העודף בצד הפנימי.', 'The shaft is ' + f1(df) + ' mm longer than the model. Cut it, or leave the extra on the inner side.', sl); });
    if (ch && ch.real && Math.abs(ch.v - 33.3) > 0.7) put('warn', 'גובה המרכז של המיסב ' + f1(ch.v) + ' מ"מ, ובמודל 33.3. כל המיסבים צריכים להיות זהים.', 'The centre height of the bearing is ' + f1(ch.v) + ' mm, and 33.3 in the model. All the bearings must be the same.', ch);
    var slot = get('profile', 'slot'), pw = get('profile', 'w');
    if (slot && slot.real && Math.abs(slot.v - 8) > 0.7) put('err', 'החריץ בפרופיל ' + f1(slot.v) + ' מ"מ. אומי T ל-M8 שהוזמנו מתאימות לחריץ של 8 מ"מ.', 'The slot of the profile is ' + f1(slot.v) + ' mm. The M8 T-nuts suit an 8 mm slot.', slot);
    if (pw && pw.real && Math.abs(pw.v - 40) > 0.5) put('err', 'רוחב הפרופיל ' + f1(pw.v) + ' מ"מ, והמודל בנוי מ-40 מ"מ.', 'The profile is ' + f1(pw.v) + ' mm wide, and the model is built from 40 mm.', pw);
    var bat = d.parts.some(function (p) { return p.type === 'battery'; });
    if (bat && d.parts.some(function (p) { return E.kindOf(p) === 'driver'; })) put('err', 'BTS7960 מדורג עד 27V, והמצבר מגיע ל-29.2V.', 'The BTS7960 is rated to 27 V, and the battery reaches 29.2 V.', { real: 1 }, null, 'לרובוט המלא בחרו את הבקר הכפול MDDS30, עד 35V.', 'For the full robot choose the MDDS30 dual driver, up to 35 V.');
    /* the chain that was bought, against the loops of the design */
    var seen = {};
    return out.filter(function (c) { if (seen[c.t.he]) return false; return (seen[c.t.he] = 1); }).sort(function (a, b) { return (a.lvl === 'err' ? 0 : 1) - (b.lvl === 'err' ? 0 : 1); });
  }
  /* a design from a file: only numbers and marks that make sense stay */
  function clean(d) {
    function obj(o) { return o && typeof o === 'object' && !Array.isArray(o) ? o : null; }
    var m = obj(d.meas), out = {};
    if (m) Object.keys(m).forEach(function (k) { if (!/^[a-z0-9]{1,12}$/.test(k) || !obj(m[k])) return; var q = {}; Object.keys(m[k]).forEach(function (f) { var v = +m[k][f]; if (/^[a-z]{1,5}$/.test(f) && isFinite(v) && v >= 0 && v < 2000) q[f] = v; }); if (Object.keys(q).length) out[k] = q; });
    if (Object.keys(out).length) d.meas = out; else delete d.meas;
    ['done', 'tests', 'play'].forEach(function (t) { var s = obj(d[t]), r = {}; if (s) Object.keys(s).forEach(function (k) { if (/^[\w.-]{1,40}$/.test(k) && (s[k] === 1 || s[k] === -1)) r[k] = s[k]; }); if (Object.keys(r).length) d[t] = r; else delete d[t]; });
  }

  P.robotBuild = { STAGES: STAGES, steps: steps, fasteners: fasteners, ties: ties, boltList: boltList, KEYS: KEYS, plateView: plateView, holes: holes, svg: svg, pages: pages, dxf: dxf, sizes: sizes, fit: fit, clean: clean, MOUNT: MOUNT, f1: f1, esc: esc };
})(window.PICO);
