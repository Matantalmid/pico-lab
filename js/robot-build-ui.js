/* The "Build it" tab of the robot workshop: the assembly step by step, the real sizes, and the drilling template.
   The logic is in js/robot-build.js; here are only the panels and what their buttons do. */
(function (P) {
  'use strict';
  var B = function (he, en) { return { he: he, en: en }; };
  var M = P.robotBuild, D = P.robotDesign;
  var L = {
    views: { steps: B('שלבים', 'Steps'), sizes: B('מידות', 'Sizes'), drill: B('קידוח', 'Drilling') },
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
      if (!W.on || W.view !== 'steps' || !store.d.parts.length) return;
      var S = steps(), i = at(), s = S.list[i], v = {}, n = {};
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
      var S = steps().list, n = S.length, k = S.filter(isDone).length, i = at(), html = '<p><b class="ltr">' + k + '</b> ' + T(L.of) + ' <b class="ltr">' + n + '</b></p><div class="rf-tour-bar"><i style="width:' + Math.round(k / Math.max(1, n) * 100) + '%"></i></div>';
      if (i < 0) html += '<div class="card"><b>' + T(L.fin) + '</b><p>' + T(L.finT) + '</p><div class="rf-acts">' + btn('data-bact="wire"', T(L.toWire), 'btn small') + btn('data-bact="reset"', T(L.reset)) + '</div></div>';
      else {
        var s = S[i];
        html += '<div class="card rw-step"><small class="muted">' + s.no + '. ' + esc(T(M.STAGES[s.stage])) + '</small><h3>' + esc(T(s.title)) + '</h3><ul class="rb-lines">' + lis(s.lines) + '</ul>' +
          (s.bolts.length ? '<div class="rw-end"><small>' + T(L.bolts) + '</small>' + s.bolts.map(function (b) { return '<b>' + esc(T(b)) + '</b>'; }).join('') + '</div>' : '') +
          s.notes.map(function (x) { return '<p class="rw-note">' + esc(T(x)) + '</p>'; }).join('') +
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
      if (!store.d.parts.length) return '<p>' + T(L.empty) + '</p><div class="rf-acts">' + btn('data-start="bench"', T(L.loadB), 'btn') + btn('data-start="wired"', T(L.loadW)) + '</div>';
      return '<div class="chips rw-views">' + Object.keys(L.views).map(function (v) { return btn('data-bview="' + v + '"', T(L.views[v]), 'chip' + (W.view === v ? ' on' : '')); }).join('') + '</div>' + ({ steps: stepsHtml, sizes: sizesHtml, drill: drillHtml })[W.view]();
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
      if (!(v = b.getAttribute('data-bact'))) return false;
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
