/* The "Build it" tab of the robot workshop: the assembly step by step, the real sizes, and the drilling template.
   The logic is in js/robot-build.js; here are only the panels and what their buttons do. */
(function (P) {
  'use strict';
  var B = function (he, en) { return { he: he, en: en }; };
  var M = P.robotBuild, D = P.robotDesign;
  var L = {
    views: { steps: B('שלבים', 'Steps'), cut: B('חיתוך', 'Cutting'), sizes: B('מידות', 'Sizes'), drill: B('קידוח', 'Drilling'), move: B('מהעמדה לרובוט', 'Stand to robot') },
    hands: B('בנו אותו קודם במחשב', 'Build it on the computer first'), handsT: B('סדנה עם שולחן וכלים: גוררים, מהדקים ומחברים, לפי אותם שלבים.', 'A workshop with a bench and tools: drag, tighten and join, by the same steps.'), realH: B('ועכשיו באמיתי', 'And now for real'),
    barH: B('מוטות הפרופיל', 'Profile bars'), barL: B('אורך מוט', 'Length of a bar'), alsoB: B('גם החלקים של עמדת הניסוי', 'The pieces of the test stand too'), alsoR: B('גם החלקים של הרובוט המלא', 'The pieces of the full robot too'), need: B('צריך', 'Needed'), barsW: B('מוטות של', 'bars of'), oneBar: B('מוט אחד של', 'one bar of'), m: B('מ\'', 'm'), cutsum: B('ביחד', 'Together'), left: B('נשאר', 'left'), longest: B('החתיכה הארוכה שנשארת', 'The longest piece left'), over: B('ארוך מהמוט, ולא נכנס:', 'Longer than the bar:'),
    kerf: B('הלהב אוכל 3 מ"מ בכל חיתוך, ו-5 מ"מ הולכים ליישור הקצה של כל מוט. שניהם כבר בחשבון. המספר בתוך כל קטע הוא מספר הפרופיל בשלבי ההרכבה, ו-ע הוא חלק של העמדה.', 'The blade eats 3 mm in every cut, and 5 mm go to squaring the end of each bar. Both are counted. The number in each piece is its number in the assembly, and T marks a piece of the stand.'), bar: B('מוט', 'Bar'), printBars: B('הדפסת תוכנית החיתוך', 'Print the cutting plan'),
    sheetsH: B('חלקים מפח', 'Sheet parts'), sheetsT: B('קובץ DXF לכל חלק, במידה אמיתית. קו כתום הוא קו כיפוף.', 'A DXF file for every part, at full size. An orange line is a bend.'), qty: B('כמות', 'Quantity'), mirrorN: B('לצד שמאל מרתכים בתמונת ראי.', 'For the left side it is welded as a mirror image.'), printH: B('חלקים להדפסה', 'Parts to print'), printT: B('מגן לגלגל השיניים של המנוע. PETG, עובי דופן 2.4 מ"מ, עם תמיכות. לברגים מוסיפים אינסרטים M5.', 'The guard over the motor sprocket. PETG, 2.4 mm walls, with supports. The bolts go into M5 inserts.'), stlR: B('STL, צד ימין', 'STL, right side'), stlL: B('STL, צד שמאל', 'STL, left side'), checkN: B('לפני חיתוך או הדפסה מדדו את החלקים שהגיעו, ותנו למי שמבין בייצור לעבור על הקובץ.', 'Before cutting or printing, measure the parts that arrived, and have someone who knows manufacturing go over the file.'), noMade: B('אין בתכנון חלקים שמייצרים.', 'This design has no parts to make.'),
    mvT: B('החלק העליון של עמדת הניסוי הוא בדיוק הצד הימני של הרובוט. לא מפרקים אותו: מורידים אותו מהרגליים, מזיזים שני צירים, וממשיכים.', 'The upper part of the test stand is exactly the right side of the robot. It is not taken apart: lift it off the legs, move two shafts, and go on.'), mvAs: B('עובר כמו שהוא', 'Moves as it is'), mvCh: B('עובר עם שינוי', 'Moves with a change'), mvStay: B('נשאר מהעמדה', 'Stays from the stand'), mvDo: B('מה עושים, לפי הסדר', 'What to do, in order'), mvNeed: B('מה עוד צריך לרובוט', 'What the robot still needs'), mvGo: B('טענו את הרובוט, עם מה שכבר בנוי מסומן', 'Load the robot, with what is already built marked'),
    empty: B('כאן בונים את הרובוט האמיתי לפי המודל: חלק אחרי חלק, עם המרחקים והברגים. קודם צריך תכנון על הבמה.', 'Here the real robot is built from the model: part after part, with the distances and the bolts. First there has to be a design on the stage.'),
    loadB: B('עמדת ניסוי, מהחלקים הראשונים', 'Test stand, from the first parts'), loadW: B('הרובוט המלא', 'The full robot'),
    of: B('מתוך', 'of'), done: B('הורכב, לשלב הבא', 'Done, next step'), undone: B('סמנו כלא הורכב', 'Mark as not done'), prev: B('הקודם', 'Previous'), next: B('הבא', 'Next'), all: B('הציגו גם את מה שעוד לא הורכב', 'Show what is still missing too'),
    bolts: B('ברגים', 'Bolts'), toDrill: B('לשבלונה', 'To the template'), fin: B('כל החלקים במקום', 'Every part is in place'), finT: B('עכשיו מחברים את הכבלים, אחד אחרי השני.', 'Now join the wires, one after the other.'), toWire: B('לחיווט', 'To the wiring'), reset: B('התחילו מהתחלה', 'Start over'),
    click: B('לחיצה על חלק במודל פותחת את השלב שלו.', 'A click on a part of the model opens its step.'),
    fitH: B('האם החלקים מתאימים זה לזה', 'Do the parts go together'), fitOk: B('לא נמצאה אי-התאמה.', 'No mismatch was found.'), cat: B('לפי הקטלוג', 'By the catalogue'), real: B('נמדד', 'Measured'),
    sizeH: B('מידות אמיתיות', 'Real sizes'), sizeT: B('כשחלק מגיע, מודדים אותו בקליבר וכותבים כאן במ"מ. המודל, המקום על הפלטה והשבלונה מתעדכנים. המספר האפור הוא המידה שהמודל מניח.', 'When a part arrives, measure it with a caliper and write the sizes here, in mm. The model, its place on the plate and the template follow. The grey number is what the model assumes.'),
    est: B('הערכה, חובה למדוד', 'An estimate, must be measured'), left: B('לא נמדד', 'Not measured'), some: B('נמדדו', 'Measured'), clear: B('מחקו את המדידות', 'Clear these sizes'), noRoom: B('במידה האמיתית אין מקום. הזיזו את אחד החלקים:', 'At its real size there is no room. Move one of the parts:'),
    drillT: B('כל החורים של הפלטה, במידה אמיתית. מדפיסים, מדביקים על הפלטה וקודחים, או שולחים את קובץ ה-DXF לחיתוך לייזר.', 'All the holes of the plate, at full size. Print it, stick it on the plate and drill, or send the DXF file for laser cutting.'),
    noPlate: B('אין פלטה בתכנון. הניחו פלטה ועליה רכיבים, והחורים יופיעו כאן.', 'There is no plate in the design. Put a plate with parts on it, and the holes appear here.'),
    print: B('הדפסה 1:1', 'Print 1:1'), dxf: B('קובץ DXF', 'DXF file'), svg: B('קובץ SVG', 'SVG file'), red: B('חורים אדומים עומדים על הערכה. מדדו את החלק לפני שקודחים אותם.', 'Red holes stand on an estimate. Measure the part before drilling them.'),
    clash: B('בורג של השלדה יוצא מתחת לרכיב, ולא יהיה אפשר להדק אותו. הזיזו את הרכיב.', 'A bolt to the frame comes out under a part, and cannot be tightened. Move the part.'), holes: B('חורים', 'holes'), slots: B('חריצים לאזיקונים', 'cable tie slots'), pages: B('דפי A4', 'A4 pages'),
    page: B('עמוד', 'Page'), row: B('שורה', 'row'), col: B('עמודה', 'column'), scale: B('הדפיסו ב-100%, בלי "התאם לעמוד". הקו הזה צריך להיות בדיוק 100 מ"מ:', 'Print at 100%, without "fit to page". This line must be exactly 100 mm:'), over: B('הקו הכחול המקווקו מונח על שולי הדף הקודם.', 'The dashed blue line goes on the edge of the page before.'),
    plate: B('פלטה', 'Plate'), sheetH: B('סדר ההרכבה', 'The order of assembly'), mm: B('מ"מ', 'mm')
  };
  P.robotBuildText = L;

  P.robotBuildPanel = function (store, h) {
    var T = P.t, esc = P.esc, W = store.build, cache = { d: null }, busy = false;
    function btn(attr, label, cls) { return '<button type="button" class="' + (cls || 'btn ghost small') + '" ' + attr + '>' + label + '</button>'; }
    function steps() { if (cache.d !== store.d) { cache.S = M.steps(store.d, store.A); cache.d = store.d; } return cache.S; }
    function isDone(s) { return !!(store.d.done && store.d.done[s.key]); }
    function at() {                                 // the step on show: the one that was chosen, or the first that is not done
      var l = steps().list, i = -1;
      l.forEach(function (s, q) { if (s.key === W.cur) i = q; });
      if (i < 0) l.some(function (s, q) { if (!isDone(s)) { i = q; return true; } return false; });
      return i;
    }
    /* what the model shows in this step: 1 already in place, 2 the part of this step */
    function sync() {
      W.vis = null; W.nums = null;
      if (!W.on || (W.view !== 'steps' && W.view !== 'cut') || !store.d.parts.length) return;
      var S = steps(), i = at(), s = W.view === 'steps' && S.list[i], v = {}, n = {};
      if (s) {
        if (s.all) S.list.forEach(function (x) { if (x.stage === 1) x.ids.forEach(function (id) { v[id] = 1; }); });
        else if (s.solo) (Array.isArray(s.solo) ? s.solo : []).forEach(function (id) { v[id] = 1; });
        else S.list.slice(0, i).forEach(function (x) { if (!x.all) x.ids.forEach(function (id) { v[id] = 1; }); });
        if (!s.all) s.ids.forEach(function (id) { v[id] = 2; });
        W.vis = v;
      }
      Object.keys(S.label).forEach(function (id) { n[id] = T(S.label[id]).replace(/^\D+ (\d+)$/, '$1'); });
      W.nums = n;
    }
    function look() {
      var s = W.view === 'steps' && steps().list[at()];
      if (W.view === 'drill') { var p = plates()[0]; if (p) h.face(p.id); return; }
      if (!s) return h.focus(store.d.parts.map(function (p) { return p.id; }));
      if (s.face) h.face(s.face); else h.focus(s.all ? s.ids : s.solo ? s.ids : s.ids, !!s.solo);
    }
    function plates() { return store.d.parts.filter(function (p) { return p.type === 'plate' && !store.A.G[p.id].bad; }); }

    function lis(a) { return a.map(function (x) { return '<li>' + esc(T(x)) + '</li>'; }).join(''); }
    function stepsHtml() {
      var S = steps().list, n = S.length, k = S.filter(isDone).length, i = at(), html = '<button type="button" class="rf-way main" data-bact="hands"><i>🛠️</i><span><b>' + T(L.hands) + '</b><small>' + T(L.handsT) + '</small></span></button><h3>' + T(L.realH) + '</h3><p><b class="ltr">' + k + '</b> ' + T(L.of) + ' <b class="ltr">' + n + '</b></p><div class="rf-tour-bar"><i style="width:' + Math.round(k / Math.max(1, n) * 100) + '%"></i></div>';
      if (i < 0) html += '<div class="card"><b>' + T(L.fin) + '</b><p>' + T(L.finT) + '</p><div class="rf-acts">' + btn('data-bact="wire"', T(L.toWire), 'btn small') + btn('data-bact="reset"', T(L.reset)) + '</div></div>';
      else {
        var s = S[i];
        html += '<div class="card rw-step"><small class="muted">' + s.no + '. ' + esc(T(M.STAGES[s.stage])) + '</small><h3>' + esc(T(s.title)) + '</h3><ul class="rb-lines">' + lis(s.lines) + '</ul>' +
          (s.bolts.length ? '<div class="rw-end"><small>' + T(L.bolts) + '</small>' + s.bolts.map(function (b) { return '<b>' + esc(T(b)) + '</b>'; }).join('') + '</div>' : '') +
          s.notes.map(function (x) { return '<p class="rw-note">' + esc(T(x)) + '</p>'; }).join('') +
          (P.robotFilms ? P.robotFilms.btns(P.robotFilms.ofAll(s.ids.map(function (id) { var p = D.find(store.d, id); return !p ? '' : p.type === 'elec' ? p.kind : p.type; })), 3) : '') +
          '<div class="rf-acts">' + (isDone(s) ? btn('data-bact="undone"', T(L.undone)) : btn('data-bact="done"', '✔ ' + T(L.done), 'btn small')) + btn('data-bact="prev"' + (i ? '' : ' disabled'), T(L.prev)) + btn('data-bact="next"' + (i < n - 1 ? '' : ' disabled'), T(L.next)) + (s.template ? btn('data-bview="drill"', T(L.toDrill)) : '') + '</div></div>' +
          '<label class="rb-all"><input type="checkbox" id="rb-all"' + (W.all ? ' checked' : '') + '> ' + T(L.all) + '</label><p class="muted" style="font-size:.85rem">' + T(L.click) + '</p>';
      }
      var last = -1;
      return html + '<ul class="rw-list">' + S.map(function (x, q) { var hd = x.stage !== last ? '<li class="rw-h">' + esc(T(M.STAGES[x.stage])) + '</li>' : ''; last = x.stage; return hd + '<li><button type="button" data-bstep="' + x.key + '"' + (q === i ? ' class="on"' : '') + '>' + (isDone(x) ? '<i class="rw-ok">✔</i>' : '<i class="rb-no"></i>') + '<b>' + x.no + '</b> <span>' + esc(T(x.title)) + '</span></button></li>'; }).join('') + '</ul>';
    }

    function sizesHtml() {
      var F = M.fit(store.d), S = M.sizes(store.d), m = store.d.meas || {};
      var html = '<h3>' + T(L.fitH) + '</h3>' + (F.length ? '<div class="card"><ul class="checks">' + F.map(function (c) { return '<li class="ck ' + (c.lvl === 'err' ? 'err' : 'warn') + '"><span class="ck-dot"></span><span>' + esc(T(c.t)) + ' <span class="rb-tag">' + T(c.sure ? L.real : L.cat) + '</span>' + (c.why ? '<small class="muted rf-why">' + esc(T(c.why)) + '</small>' : '') + '</span></li>'; }).join('') + '</ul></div>' : '<p class="expect" style="margin:0">' + T(L.fitOk) + '</p>');
      html += '<h3>' + T(L.sizeH) + '</h3><p class="muted">' + T(L.sizeT) + '</p>';
      return html + S.map(function (it) {
        var q = m[it.key] || {}, k = it.fields.filter(function (f) { return q[f.k] !== undefined; }).length, est = it.fields.some(function (f) { return f.est && q[f.k] === undefined; });
        return '<details class="card rb-size" data-size="' + it.key + '"' + (W.open === it.key ? ' open' : '') + '><summary><b>' + esc(T(it.name)) + '</b>' + (it.ids.length > 1 ? ' <span class="muted ltr">×' + it.ids.length + '</span>' : '') + '<small class="' + (k ? 'rb-got' : est ? 'rb-est' : 'muted') + '">' + (k ? T(L.some) + ' ' + k + '/' + it.fields.length : est ? T(L.est) : T(L.left)) + '</small></summary>' +
          it.fields.map(function (f) { return '<label class="rf-f"><span>' + esc(T(f.n)) + (f.est && q[f.k] === undefined ? ' <i class="rb-q">?</i>' : '') + '</span><span class="rf-in"><input type="number" inputmode="decimal" min="0" max="1999" step="0.1" data-meas="' + it.key + '|' + f.k + '" value="' + (q[f.k] === undefined ? '' : q[f.k]) + '" placeholder="' + M.f1(f.now) + '"> ' + T(L.mm) + '</span></label>'; }).join('') + (k ? '<div class="rf-acts">' + btn('data-bclear="' + it.key + '"', T(L.clear)) + '</div>' : '') + '</details>';
      }).join('');
    }
    function drillHtml() {
      var ps = plates();
      if (!ps.length) return '<p class="muted">' + T(L.noPlate) + '</p>';
      return '<p>' + T(L.drillT) + '</p>' + ps.map(function (p, i) {
        var H = M.holes(store.d, store.A, p.id), n = M.pages(H).length;
        return '<div class="card rb-drill">' + (ps.length > 1 ? '<b>' + T(L.plate) + ' ' + (i + 1) + '</b>' : '') + '<div class="rb-svg" dir="ltr">' + M.svg(H) + '</div><p class="muted"><span class="ltr">' + M.f1(H.w) + ' × ' + M.f1(H.h) + '</span> ' + T(L.mm) + ' · ' + H.holes.length + ' ' + T(L.holes) + ' · ' + H.slots.length + ' ' + T(L.slots) + ' · ' + n + ' ' + T(L.pages) + '</p>' +
          (H.clash.length ? '<p class="callout">' + T(L.clash) + '</p>' : '') + (H.holes.some(function (q) { return !q.sure; }) ? '<p class="rw-note">' + T(L.red) + '</p>' : '') +
          '<div class="rf-acts">' + btn('data-bdrill="print|' + p.id + '"', T(L.print), 'btn small') + btn('data-bdrill="dxf|' + p.id + '"', T(L.dxf)) + btn('data-bdrill="svg|' + p.id + '"', T(L.svg)) + '</div>' +
          (H.parts.length ? '<ol class="rb-legend">' + H.parts.map(function (q) { return '<li>' + esc(T(q.name)) + '</li>'; }).join('') + '</ol>' : '') + '</div>';
      }).join('');
    }
    function html() {
      if (!store.d.parts.length) return h.ways() + '<p>' + T(L.empty) + '</p><div class="rf-acts">' + btn('data-start="bench"', T(L.loadB), 'btn') + btn('data-start="wired"', T(L.loadW)) + '</div>';
      return '<div class="chips rw-views">' + Object.keys(L.views).filter(function (v) { return v !== 'move' || (store.d.parts.some(function (p) { return p.type === 'motor'; }) && C.transfer().same); }).map(function (v) { return btn('data-bview="' + v + '"', T(L.views[v]), 'chip' + (W.view === v ? ' on' : '')); }).join('') + '</div>' + (({ steps: stepsHtml, cut: cutHtml, sizes: sizesHtml, drill: drillHtml, move: moveHtml })[W.view] || stepsHtml)();
    }

    /* ---------- cutting ---------- */
    var C = P.robotCut, TINT = ['#8ec5ff', '#ffd27a', '#a6e3a1', '#f5a9b8', '#c9b6ff', '#9be3dd', '#ffb38a', '#d5dbe0'];
    function cutPlan() {
      var wheels = store.d.parts.some(function (p) { return p.type === 'wheel'; }), t = W.both && C.transfer(), other = !t ? null : wheels ? { d: t.b, A: t.Ab, tag: T(B('ע', 'T')) } : { d: t.r, A: t.Ar, tag: T(B('ר', 'R')) };
      return { wheels: wheels, r: C.bars(C.list(store.d, store.A, other), W.bar || 200) };
    }
    function barRows(R) {
      var lens = {}, k = 0; R.groups.forEach(function (g) { g.bars.forEach(function (b) { b.items.forEach(function (q) { if (lens[q.len] === undefined) lens[q.len] = TINT[k++ % TINT.length]; }); }); });
      return R.groups.map(function (g) {
        var no = 0; return g.bars.map(function (b) { return (!no && R.groups.length > 1 ? '<h3 class="ltr">' + g.sec + '</h3>' : '') + '<div class="rc-h"><span>' + T(L.bar) + ' ' + (++no) + '</span><span>' + T(L.left) + ' <b class="ltr">' + M.f1(b.left) + '</b> ' + T(B('ס"מ', 'cm')) + '</span></div><div class="rc-bar">' + b.items.map(function (q) { return '<span style="width:' + (q.len / g.bar * 100) + '%;background:' + lens[q.len] + '" title="' + M.f1(q.len) + ' cm">' + (q.len / g.bar > 0.07 ? esc(q.no) + '<br>' + M.f1(q.len) : esc(q.no)) + '</span>'; }).join('') + '</div>'; });
      }).reduce(function (x, y) { return x.concat(y); }, []);
    }
    function barsHtml(R) { return barRows(R).join(''); }
    function cutSum(R) {
      return R.groups.map(function (g) { var n = g.bars.length, lo = Math.max.apply(null, g.bars.map(function (b) { return b.left; })); return '<p>' + T(L.need) + ' ' + (n === 1 ? T(L.oneBar) : '<b class="ltr">' + n + '</b> ' + T(L.barsW)) + ' <b class="ltr">' + g.bar / 100 + '</b> ' + T(L.m) + (R.groups.length > 1 ? ' (' + g.sec + ')' : '') + '. ' + T(L.cutsum) + ' <span class="ltr">' + (Math.round(g.used) / 100) + '</span> ' + T(L.m) + '. ' + T(L.longest) + ': <span class="ltr">' + M.f1(lo) + '</span> ' + T(B('ס"מ', 'cm')) + '.</p>'; }).join('') + (R.over.length ? '<p class="callout">' + T(L.over) + ' <span class="ltr">' + R.over.map(function (q) { return M.f1(q.len); }).join(', ') + '</span></p>' : '');
    }
    function cutHtml() {
      var q = cutPlan(), S = C.sheets(store.d, store.A), pr = C.printed(store.d, store.A);
      var html = '<h3>' + T(L.barH) + '</h3><div class="rf-f"><span>' + T(L.barL) + '</span><span class="chips" style="margin:0">' + [100, 200, 300, 600].map(function (b) { return btn('data-bbar="' + b + '"', '<span class="ltr">' + b / 100 + '</span> ' + T(L.m), 'chip' + ((W.bar || 200) === b ? ' on' : '')); }).join('') + '</span></div><label class="rb-all"><input type="checkbox" id="rb-both"' + (W.both ? ' checked' : '') + '> ' + T(q.wheels ? L.alsoB : L.alsoR) + '</label>' + cutSum(q.r) + barsHtml(q.r) + '<p class="muted" style="font-size:.85rem">' + T(L.kerf) + '</p><div class="rf-acts">' + btn('data-bact="printbars"', T(L.printBars), 'btn small') + '</div>';
      html += '<h3>' + T(L.sheetsH) + '</h3>';
      if (!S.length) html += '<p class="muted">' + T(L.noMade) + '</p>';
      else html += '<p class="muted">' + T(L.sheetsT) + '</p>' + S.map(function (f, i) { return '<div class="card"><b>' + esc(T(f.name)) + '</b><div class="rs-pic" dir="ltr">' + P.robotSheet.svg(f) + '</div><p class="muted"><span class="ltr">' + M.f1(f.w) + ' × ' + M.f1(f.h) + '</span> ' + T(L.mm) + ' · ' + T(f.mat) + ' · ' + T(L.qty) + ': <b class="ltr">' + f.n + '</b></p>' + (f.note ? '<p class="rw-note">' + esc(T(f.note)) + '</p>' : '') + (f.hands[1] ? '<p class="rw-note">' + T(L.mirrorN) + '</p>' : '') + '<div class="rf-acts">' + btn('data-bsheet="' + i + '"', T(L.dxf)) + '</div></div>'; }).join('');
      if (pr.right + pr.left) html += '<h3>' + T(L.printH) + '</h3><div class="card"><p>' + T(L.printT) + '</p><div class="rf-acts">' + (pr.right ? btn('data-bstl="0"', T(L.stlR)) : '') + (pr.left ? btn('data-bstl="1"', T(L.stlL)) : '') + '</div></div>';
      return html + (S.length ? '<p class="callout">' + T(L.checkN) + '</p>' : '');
    }
    function printBars() {
      var q = cutPlan(), rows = barRows(q.r), html = '', head = '<h2>' + T(L.barH) + '</h2>' + cutSum(q.r) + '<p>' + T(L.kerf) + '</p>';
      do { html += '<div class="rb-page">' + head + rows.splice(0, head ? 13 : 15).join('') + '</div>'; head = ''; } while (rows.length);
      h.print(html, 'A4 portrait');
    }

    /* ---------- from the test stand to the robot ---------- */
    function moveHtml() {
      var t = C.transfer(), cm = T(B('ס"מ', 'cm')); if (!t.same) return '';
      function f(v) { return M.f1(v); }
      function ul(a) { return '<ul class="rb-lines">' + a.map(function (x) { return '<li>' + esc(T(x)) + '</li>'; }).join('') + '</ul>'; }
      function lens(l) { return l.map(function (q) { return q.n + ' × ' + f(q.len); }).join(', '); }
      var add = t.long[1] - t.long[0], as = [
        B('המסגרת העליונה: שתי המסילות של 66 ס"מ ושני המרווחים של 9 ס"מ, עם הזוויות שלהם', 'The top frame: the two 66 cm rails and the two 9 cm spacers, with their brackets'), B('הציר האחורי: 2 מיסבים, גלגל 15 וגלגל 18 שיניים, באותם מרחקים', 'The rear shaft: 2 bearings, a 15 and an 18-tooth sprocket, at the same distances'),
        B('הציר הקדמי: 2 מיסבים וגלגל 15 שיניים', 'The front shaft: 2 bearings and a 15-tooth sprocket'), B('המנוע על התושבת שלו, עם גלגל 12 שיניים, השרשרת הקצרה (' + t.short + ' חוליות) והמגן שמעליו', 'The motor on its bracket, with the 12-tooth sprocket, the short chain (' + t.short + ' links) and the guard over it'), B('Pico, מקלט, ממיר מתח, לחצן חירום, XT90 ומחברי ידיות: עוברים לפלטה החדשה', 'Pico, receiver, voltage converter, emergency stop, XT90 and lever connectors: they move to the new plate')
      ], ch = [
        B('הציר האחורי זז על המסילות: מ-' + f(t.sb.rearAt) + ' ל-' + f(t.sr.rearAt) + ' ס"מ מהקצה האחורי. המנוע זז איתו אותו מרחק', 'The rear shaft moves along the rails: from ' + f(t.sb.rearAt) + ' to ' + f(t.sr.rearAt) + ' cm from the rear end. The motor moves with it, by the same distance'), B('הציר הקדמי זז: מ-' + f(t.sb.frontAt) + ' ל-' + f(t.sr.frontAt) + ' ס"מ מהקצה הקדמי', 'The front shaft moves: from ' + f(t.sb.frontAt) + ' to ' + f(t.sr.frontAt) + ' cm from the front end'),
        B('השרשרת הארוכה גדלה ב-' + add + ' חוליות: מ-' + t.long[0] + ' ל-' + t.long[1] + '. צריך עוד חוליית חיבור אחת', 'The long chain grows by ' + add + ' links: from ' + t.long[0] + ' to ' + t.long[1] + '. One more master link is needed')
      ], stay = [B('הרגליים והבסיס: ' + lens(t.cuts) + ' ס"מ', 'The legs and the feet: ' + lens(t.cuts) + ' cm'), B('פלטת הבקרה הקטנה, ושני מגני השרשרת התחתון והעליון: ברובוט הם ארוכים יותר', 'The small control plate, and the lower and upper chain guards: on the robot they are longer')].concat(t.stay.map(function (q) { return B(q.name.he + (q.n > 1 ? ' ×' + q.n : ''), q.name.en + (q.n > 1 ? ' ×' + q.n : '')); }));
      var todo = [
        B('מוציאים את הספק מהשקע, ומנתקים את כל הכבלים מהפלטה.', 'Unplug the supply, and take all the wires off the plate.'), B('מפרקים את פלטת הבקרה מהרגליים.', 'Take the control plate off the legs.'), B('מורידים את המגן התחתון והעליון, ופותחים את השרשרת הארוכה בחוליית החיבור.', 'Take off the lower and upper guards, and open the long chain at its master link.'),
        B('משחררים את 4 הזוויות שמחזיקות את המסגרת על הרגליים, ומרימים אותה הצידה. צריך שני אנשים.', 'Loosen the 4 brackets that hold the frame on the legs, and lift it aside. This takes two people.'), B('מניחים אותה על קוביות עץ. זה הצד הימני של הרובוט.', 'Lay it on wood blocks. This is the right side of the robot.'),
        B('משחררים את ברגי המיסבים והתושבת בלי להוציא אותם, מזיזים למרחקים החדשים, ומהדקים.', 'Loosen the bolts of the bearings and of the bracket without taking them out, move to the new distances, and tighten.'), B('מוסיפים ' + add + ' חוליות לשרשרת הארוכה, וסוגרים אותה.', 'Add ' + add + ' links to the long chain, and close it.'), B('ממשיכים בשלבי ההרכבה של הרובוט, מהעמודים.', 'Go on with the assembly steps of the robot, from the uprights.')
      ];
      return '<p>' + T(L.mvT) + '</p><h3>✅ ' + T(L.mvAs) + '</h3><div class="card">' + ul(as) + '</div><h3>🔧 ' + T(L.mvCh) + '</h3><div class="card">' + ul(ch) + '</div><h3>📦 ' + T(L.mvStay) + '</h3><div class="card">' + ul(stay) + '</div><h3>' + T(L.mvDo) + '</h3><div class="card"><ol class="rf-tips">' + todo.map(function (x) { return '<li>' + esc(T(x)) + '</li>'; }).join('') + '</ol><div class="rf-acts">' + btn('data-bact="moverobot"', T(L.mvGo), 'btn small') + '</div></div><h3>' + T(L.mvNeed) + '</h3><div class="card tbl-wrap"><table class="tbl"><tbody><tr><td>' + T(B('פרופיל 4040, חתוך', '4040 profile, cut')) + '</td><td class="ltr">' + lens(t.miss) + ' ' + cm + '</td></tr>' + t.need.map(function (q) { return '<tr><td>' + esc(T(q.name)) + '</td><td class="ltr">' + q.n + (q.unit ? ' ' + q.unit : '') + '</td></tr>'; }).join('') + '</tbody></table></div>';
    }

    /* ---------- the template on paper: every page at full size, with a line to check the printer ---------- */
    function printDrill(id) {
      var H = M.holes(store.d, store.A, id), ps = M.pages(H), land = ps[0].land;
      var ruler = '<svg class="rb-ruler" xmlns="http://www.w3.org/2000/svg" width="104mm" height="6mm" viewBox="-2 0 104 6"><path d="M0 1v4M100 1v4M0 3h100M50 2v2" stroke="#111" stroke-width="0.3" fill="none"/></svg>';
      h.print(ps.map(function (q) { return '<section class="rb-page' + (land ? ' land' : '') + '"><header><b>' + T(L.page) + ' ' + q.no + '/' + ps.length + '</b> · ' + T(L.row) + ' ' + q.row + ', ' + T(L.col) + ' ' + q.col + (q.no > 1 ? ' · ' + T(L.over) : '') + '<br>' + T(L.scale) + ' ' + ruler + '</header><div dir="ltr">' + q.svg + '</div></section>'; }).join(''), 'A4 ' + (land ? 'landscape' : 'portrait'));
    }
    function click(b) {
      var v, S, i;
      if ((v = b.getAttribute('data-bview'))) { W.view = v; h.render(); h.top(); look(); return true; }
      if ((v = b.getAttribute('data-bstep'))) { W.cur = v; h.render(); h.top(); look(); return true; }
      if ((v = b.getAttribute('data-bclear'))) { W.open = v; measure(v, null); return true; }
      if ((v = b.getAttribute('data-bdrill'))) {
        var q = v.split('|');
        if (q[0] === 'print') printDrill(q[1]); else { var H = M.holes(store.d, store.A, q[1]); if (q[0] === 'dxf') h.file('plate.dxf', M.dxf(H), 'application/dxf'); else h.file('plate.svg', M.svg(H, true), 'image/svg+xml'); }
        return true;
      }
      if ((v = b.getAttribute('data-bbar'))) { W.bar = +v; h.render(); return true; }
      if ((v = b.getAttribute('data-bsheet'))) { var fl = C.sheets(store.d, store.A)[+v]; h.file(fl.key + '.dxf', P.robotSheet.dxf(fl), 'application/dxf'); return true; }
      if ((v = b.getAttribute('data-bstl'))) { var sb = C.stl('guard_top', v === '1'); if (sb) h.file('motor-guard-' + (v === '1' ? 'left' : 'right') + '.stl', sb, 'model/stl'); return true; }
      if (!(v = b.getAttribute('data-bact'))) return false;
      if (v === 'hands') { h.hands(); return true; }
      if (v === 'printbars') { printBars(); return true; }
      if (v === 'moverobot') { var tr = C.transfer(); h.load(D.clone(tr.r), tr.done); return true; }
      S = steps().list; i = at();
      if (v === 'done') { var key = S[i].key; store.mark(function (n) { (n.done = n.done || {})[key] = 1; }); var nx = S.slice(i + 1).concat(S.slice(0, i)).filter(function (s) { return !isDone(s); })[0]; W.cur = nx ? nx.key : null; h.render(); h.card(); look(); }
      else if (v === 'undone') { var k2 = S[i].key; store.mark(function (n) { if (n.done) delete n.done[k2]; }); W.cur = k2; h.render(); }
      else if (v === 'prev' || v === 'next') { W.cur = S[Math.max(0, Math.min(S.length - 1, i + (v === 'next' ? 1 : -1)))].key; h.render(); h.card(); look(); }
      else if (v === 'reset') { store.mark(function (n) { delete n.done; }); W.cur = null; h.render(); look(); }
      else if (v === 'wire') h.wiring();
      return true;
    }
    /* a real size: it always goes in, even when the part no longer has room. The workshop then says which part to move */
    function measure(key, f, v) {
      var res = D.attempt(store.d, store.A, function (n) {
        var m = n.meas = n.meas || {}, q = m[key] = m[key] || {};
        if (!f) delete m[key]; else if (isNaN(v) || v < 0) delete q[f]; else q[f] = v;
        if (m[key] && !Object.keys(q).length) delete m[key];
        if (!Object.keys(m).length) delete n.meas;
        if (key === 'wheel') D.dropToGround(n, D.analyse(n));
      });
      store.apply({ design: res.design, A: res.ok ? res.A : D.analyse(res.design) });
      if (!res.ok) store.hint(B(L.noRoom.he + ' ' + res.t.he, L.noRoom.en + ' ' + res.t.en), false);
    }
    function change(el) {
      if (el.id === 'rb-both') { W.both = el.checked; h.render(); return true; }
      if (el.id === 'rb-all') { W.all = el.checked; h.render(); return true; }
      var v = el.getAttribute('data-meas'), q;
      if (!v) return false;
      if (busy) return true;                         // drawing the panel again takes the field away, and that can report the same change twice
      busy = true;
      try { q = v.split('|'); W.open = q[0]; measure(q[0], q[1], el.value.trim() === '' ? NaN : parseFloat(el.value)); } finally { busy = false; }
      return true;
    }
    /* a click on the model: the step that part belongs to */
    function pick(id) {
      var S = steps().list, i = at(), s = S.filter(function (x) { return !x.all && x.ids.indexOf(id) >= 0; });
      if (!s.length) return;
      W.cur = (s.indexOf(S[i]) >= 0 ? S[i] : s[0]).key; h.render(); h.top();
    }
    /* for the printed build sheet */
    function sheet() {
      var last = -1;
      return '<h3>' + T(L.sheetH) + '</h3><table class="tbl rw-tbl"><tbody>' + steps().list.map(function (s) {
        var hd = s.stage !== last ? '<tr><td colspan="3"><b>' + esc(T(M.STAGES[s.stage])) + '</b></td></tr>' : ''; last = s.stage;
        return hd + '<tr><td>☐ ' + s.no + '</td><td><b>' + esc(T(s.title)) + '</b><br>' + s.lines.map(function (x) { return esc(T(x)); }).join('<br>') + '</td><td>' + s.bolts.map(function (x) { return esc(T(x)); }).join('<br>') + '</td></tr>';
      }).join('') + '</tbody></table>';
    }
    return { html: html, click: click, change: change, sync: sync, look: look, pick: pick, sheet: sheet };
  };
})(window.PICO);
