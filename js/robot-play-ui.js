/* The robot workshop, "Build it with your hands": the card that says what to do, the progress at the top, and the list of steps.
   What is done in every step is in js/robot-play-plan.js, and the 3D side is js/robot-play.js. */
(function (P) {
  'use strict';
  var B = function (he, en) { return { he: he, en: en }; };
  var L = {
    exit: B('יציאה מהסדנה', 'Leave the workshop'), list: B('כל השלבים', 'All the steps'), sound: B('צלילים', 'Sounds'), go: B('מתחילים', 'Start'), goOn: B('ממשיכים', 'Go on'), step: B('שלב', 'Step'), of: B('מתוך', 'of'),
    show: B('הראו לי', 'Show me'), skip: B('השלימו בשבילי', 'Finish it for me'), real: B('איך עושים את זה במציאות', 'How it is done for real'), realT: B('כך עושים את זה עם החלק האמיתי:', 'This is how it is done with the real part:'), bolts: B('ברגים', 'Bolts'), fresh: B('חלק חדש', 'New part'),
    equal: B('שווים. ממשיכים', 'Equal. Go on'), good: [B('מצוין', 'Great'), B('יופי', 'Nice'), B('בדיוק במקום', 'Right in place'), B('עבודה טובה', 'Good work'), B('כמו מקצוענים', 'Like a pro')],
    cut: B('לחתוך', 'Cut'), cm: B('ס"מ', 'cm'), from: B('מ-', 'From'), to: B('אל', 'To'), touch: B('מסובבים את המבט: גוררים על הרקע', 'Turn the view: drag on the background'), touch2: B('מסובבים את המבט: אצבע על הרקע. מתקרבים: שתי אצבעות', 'Turn the view: a finger on the background. Zoom: two fingers'),
    endH: B('הרובוט שלכם מוכן!', 'Your robot is ready!'), endB: B('עמדת הניסוי שלכם מוכנה!', 'Your test stand is ready!'), endT: B('בניתם אותו מהפרופיל הראשון ועד הכבל האחרון. עכשיו אפשר לבנות את האמיתי, באותו סדר בדיוק.', 'You built it from the first profile to the last wire. Now the real one can be built, in exactly the same order.'),
    volt: B('לראות איך החשמל עובד', 'See how the electricity works'), field: B('לשדה, לנסיעה ראשונה', 'To the field, for a first drive'), spin: B('הפעילו את המנוע', 'Run the motor'), stop: B('עצרו', 'Stop'), again: B('לבנות שוב מההתחלה', 'Build it again'), realGo: B('לבניית הרובוט האמיתי', 'To building the real one'), restart: B('התחילו מהתחלה', 'Start over'),
    noParts: B('קודם צריך תכנון על הבמה.', 'There has to be a design on the stage first.')
  };
  P.robotPlayText = L;

  P.robotPlayUi = function (store, h, stage) {
    var T = P.t, esc = P.esc, F = P.robotFilms, root = document.createElement('div'), eng = null, mode = null, info = {}, note = null, noteT = 0, details = false, count = null, listOn = false, lastGood = 0;
    root.className = 'rp'; root.hidden = true;
    root.innerHTML = '<div class="rp-head"><button type="button" class="rp-ic" data-rp="exit"></button><div class="rp-prog" role="img"></div>' + (F ? '<button type="button" class="rp-ic" data-film="" title="' + T(F.text.lib) + '" aria-label="' + T(F.text.lib) + '">🎬</button>' : '') + '<button type="button" class="rp-ic" data-rp="sound"></button><button type="button" class="rp-ic" data-rp="list">☰</button></div><section class="rp-card" aria-live="polite"></section><div class="rp-list" hidden></div><div class="rp-cheer" hidden></div>';
    stage.appendChild(root);
    var card = root.querySelector('.rp-card'), prog = root.querySelector('.rp-prog'), listEl = root.querySelector('.rp-list'), cheer = root.querySelector('.rp-cheer');
    function btn(k, label, cls) { return '<button type="button" class="' + (cls || 'btn ghost small') + '" data-rp="' + k + '">' + label + '</button>'; }
    function soundOn() { return h.ui().sound !== false; }

    function head() {
      var s = eng.state(), PL = s.plan, cur = s.end ? PL.stages.length : s.step.stage, html = '';
      PL.stages.forEach(function (g, i) {
        var all = PL.steps.filter(function (x) { return x.stage === i; }); if (!all.length) return;
        var k = i < cur ? 1 : i > cur ? 0 : all.filter(function (x) { return x.i < s.i; }).length / all.length;
        html += '<span class="rp-st' + (i === cur ? ' on' : i < cur ? ' ok' : '') + '"><i>' + (i < cur ? '✓' : g.icon) + '</i><em>' + esc(T(g.name)) + '</em><b><u style="width:' + Math.round(k * 100) + '%"></u></b></span>';
      });
      prog.innerHTML = html; prog.setAttribute('aria-label', s.end ? T(L.endH) : T(L.step) + ' ' + (s.i + 1) + ' ' + T(L.of) + ' ' + PL.steps.length);
      var on = prog.querySelector('.on'); if (on && prog.scrollWidth > prog.clientWidth) prog.scrollLeft = on.offsetLeft - prog.clientWidth / 2 + on.offsetWidth / 2;
      root.querySelector('[data-rp="exit"]').innerHTML = '✕'; ['exit', 'sound', 'list'].forEach(function (k) { var b = root.querySelector('[data-rp="' + k + '"]'); b.title = T(L[k]); b.setAttribute('aria-label', T(L[k])); });
      root.querySelector('[data-rp="sound"]').textContent = soundOn() ? '🔊' : '🔇';
    }
    function realHtml(s, a) {
      var r = s.real, li = r.lines.map(function (x) { return T(x); }), nt = (a && a.notes || []).concat(r.notes || []).map(function (x) { return T(x); });
      if (s.sub && s.what) li = li.slice(1);
      if (!li.length && !nt.length && !r.bolts.length) return '';
      return '<div class="rp-real"><small>' + T(L.realT) + '</small>' + (li.length ? '<ul>' + li.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '') + (r.bolts.length ? '<p><b>' + T(L.bolts) + ':</b> ' + r.bolts.map(function (x) { return esc(T(x)); }).join(', ') + '</p>' : '') + nt.map(function (x) { return '<p class="rp-n">' + esc(x) + '</p>'; }).join('') + '</div>';
    }
    function draw() {
      var s = eng.state(), PL = s.plan, st = s.step, a = s.act, html;
      head(); card.className = 'rp-card' + (mode === 'open' || mode === 'end' ? ' big' : '');
      if (mode === 'end') {
        var robot = store.d.parts.some(function (p) { return p.type === 'wheel'; });
        card.innerHTML = '<div class="rp-ico">🏆</div><h3>' + T(robot ? L.endH : L.endB) + '</h3><p>' + T(L.endT) + '</p><div class="rp-acts">' + (robot ? btn('field', '🌱 ' + T(L.field), 'btn') : btn('spin', (store.run ? '⏸ ' + T(L.stop) : '▶ ' + T(L.spin)), 'btn')) + btn('volt', '⚡ ' + T(L.volt)) + btn('real', T(L.realGo)) + btn('again', T(L.again)) + '</div>';
        return;
      }
      if (mode === 'open') {
        var g = PL.stages[st.stage]; card.innerHTML = '<div class="rp-ico">' + g.icon + '</div><h3>' + esc(T(g.name)) + '</h3><p>' + esc(T(g.intro)) + '</p>' + (F && F.stage[st.stage] ? F.card(F.stage[st.stage], 'row') : '') + '<div class="rp-acts">' + btn('begin', T(s.i ? L.goOn : L.go), 'btn') + '</div><small class="rp-touch">' + T(h.touch() ? L.touch2 : L.touch) + '</small>';
        return;
      }
      var n = st.acts.length, films = F ? F.of(a.kind) : [];
      html = '<div class="rp-top"><small>' + T(L.step) + ' ' + (s.i + 1) + ' ' + T(L.of) + ' ' + PL.steps.length + '</small>' + (n > 1 && n < 12 ? '<span class="rp-dots">' + st.acts.map(function (x, i) { return '<i class="' + (i < s.k ? 'ok' : i === s.k ? 'on' : '') + '"></i>'; }).join('') + '</span>' : n > 1 ? '<small>' + (s.k + 1) + '/' + n + '</small>' : '') + (films.length && !a.fresh ? F.btn(films[0], 'mini') : '') + '</div>';
      html += '<h3>' + esc(T(st.title)) + (st.sub ? ' <small>' + esc(T(st.sub)) + '</small>' : '') + '</h3>';
      if (a.t === 'wire') html += '<p class="rp-say">' + T(B('לחצו על ההדק הזוהר, ואז על השני', 'Press the glowing terminal, and then the second one')) + '</p><div class="rp-wire" style="--wire:' + P.robotElec.COLORS[a.c].hex + '"><span><i>1</i>' + esc(T(a.names[0])) + '</span><b></b><span><i>2</i>' + esc(T(a.names[1])) + '</span></div><p class="rp-meta">' + T(P.robotElec.COLORS[a.c].name) + ' · <span class="ltr">' + P.robotElec.GAUGES[a.g].name + '</span> · ' + T(L.cut) + ' <b class="ltr">' + a.len + '</b> ' + T(L.cm) + '</p>';
      else html += '<p class="rp-say">' + esc(T(a.say)) + '</p>';
      html += '<div class="rp-note" hidden></div>';
      if (a.t === 'bolts' || a.t === 'many' || a.t === 'drill' || a.t === 'tag' || a.t === 'wrap') html += '<div class="rp-cnt">' + (a.tool ? '<span class="rp-tool">' + esc(T(a.tool.name)) + '</span>' : '') + '<div class="rp-bar"><u></u></div><b class="ltr"></b></div>';
      if (a.fresh) { var im = h.thumb(a.fresh.kind); html += '<div class="rp-new">' + (im ? '<img src="' + im + '" alt="">' : '') + '<div><small>' + T(L.fresh) + '</small><b>' + esc(T(a.fresh.name)) + '</b><p>' + esc(T(a.fresh.text)) + '</p></div></div>' + (F ? F.btns(films, 2) : ''); }
      var real = realHtml(st, a);
      html += '<div class="rp-acts">' + (a.t === 'check' ? btn('ok', '✔ ' + T(L.equal), 'btn') : btn('show', '👀 ' + T(L.show), 'btn ghost small')) + (a.t === 'check' ? '' : btn('skip', T(L.skip))) + (real ? btn('info', (details ? '▾ ' : '▸ ') + T(L.real), 'btn ghost small rp-i') : '') + '</div>' + (details ? real : '');
      card.innerHTML = html; tally();
    }
    function tally() {
      var c = card.querySelector('.rp-cnt'); if (!c) return; var s = eng.state(), a = s.act, n = count ? count.n : a.t === 'bolts' ? a.list.length : a.t === 'many' || a.t === 'tag' ? a.ids.length : 0, k = count ? count.k : 0;
      c.querySelector('u').style.width = (n ? k / n * 100 : 0) + '%'; c.querySelector('b').textContent = count && count.pct ? k + '%' : n ? k + '/' + n : '';
    }
    function say(t) { var q = card.querySelector('.rp-note'); if (!q) return; q.textContent = T(t); q.hidden = false; clearTimeout(noteT); noteT = setTimeout(function () { q.hidden = true; }, 4200); }
    function cheerUp() { lastGood = (lastGood + 1) % L.good.length; cheer.textContent = '✔ ' + T(L.good[lastGood]); cheer.hidden = false; cheer.classList.remove('go'); void cheer.offsetWidth; cheer.classList.add('go'); }
    function hear(what, x) {
      if (what === 'begin') { mode = 'act'; count = null; cheer.hidden = true; draw(); }
      else if (what === 'open') { mode = 'open'; cheer.hidden = true; draw(); }
      else if (what === 'end') { mode = 'end'; draw(); }
      else if (what === 'count') { count = x; tally(); }
      else if (what === 'nudge') say(x);
      else if (what === 'step') { cheerUp(); if (listOn) list(); }
    }
    function list() {
      var s = eng.state(), dn = store.d.play || {}, last = -1;
      listEl.hidden = !listOn; if (!listOn) return;
      listEl.innerHTML = '<div class="rp-lh"><b>' + T(L.list) + '</b><button type="button" class="rf-x" data-rp="list" aria-label="✕">✕</button></div><ul>' + s.plan.steps.map(function (x) { var hd = x.stage !== last ? '<li class="rp-g">' + s.plan.stages[x.stage].icon + ' ' + esc(T(s.plan.stages[x.stage].name)) + '</li>' : ''; last = x.stage; return hd + '<li><button type="button" data-rpgo="' + x.i + '"' + (!s.end && x.i === s.i ? ' class="on"' : '') + '><i>' + (dn[x.key] ? '✔' : x.i + 1) + '</i><span>' + esc(T(x.title)) + '</span></button></li>'; }).join('') + '</ul>' + btn('again', T(L.restart));
      var on = listEl.querySelector('.on'); if (on) on.scrollIntoView({ block: 'center' });
    }
    function open() {
      eng = h.engine(); if (!eng) return false;
      root.hidden = false; stage.classList.add('rf-playing'); document.body.classList.add('rp-on'); listOn = details = false; listEl.hidden = true; eng.sound(soundOn());
      card.innerHTML = '<p>…</p>'; eng.start(hear); return true;
    }
    function close() { if (!eng || root.hidden) return; store.run = false; eng.stop(); root.hidden = true; stage.classList.remove('rf-playing'); document.body.classList.remove('rp-on'); cheer.hidden = true; mode = null; }
    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-rp], [data-rpgo]'), k; if (!b || !eng) return;
      if (b.hasAttribute('data-rpgo')) { listOn = false; list(); eng.go(+b.getAttribute('data-rpgo')); return; }
      k = b.getAttribute('data-rp');
      if (k === 'exit') { close(); h.closed(); }
      else if (k === 'sound') { var u = h.ui(); u.sound = !soundOn(); h.saveUi(u); eng.sound(u.sound); head(); }
      else if (k === 'list') { listOn = !listOn; list(); }
      else if (k === 'begin') eng.begin();
      else if (k === 'show') eng.demo();
      else if (k === 'skip') eng.skip();
      else if (k === 'ok') eng.ok();
      else if (k === 'info') { details = !details; var c = count; draw(); count = c; tally(); }
      else if (k === 'again') { store.run = false; store.mark(function (n) { delete n.play; }); listOn = false; list(); eng.go(0); }
      else if (k === 'spin') { store.run = !store.run; h.refresh(); draw(); }
      else if (k === 'field') { close(); h.closed(); h.drive(); }
      else if (k === 'volt') { close(); h.closed(); h.volt(); }
      else if (k === 'real') { close(); h.closed(); h.real(); }
    });
    return { open: open, close: close, isOpen: function () { return !root.hidden; }, engine: function () { return eng; }, redraw: function () { if (!root.hidden) draw(); } };
  };
})(window.PICO);
