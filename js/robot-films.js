/* The robot workshop: the explainer films. Which film belongs to which part, the buttons that open them, the player and the list.
   The films are films/<name>.mp4, with a picture films/<name>.jpg. A button is any element with data-film="<name>"; data-film="" opens the list.
   To add a film: put the two files in films/, and add one line to LIST. */
(function (P) {
  'use strict';
  var B = function (he, en) { return { he: he, en: en }; };
  /* in the order in which it is best to watch them. kinds: the parts in the workshop that open it */
  var LIST = [
    { id: 'intro', s: 60, name: B('איך הרובוט עובד', 'How the robot works'), kinds: [] },
    { id: 'frame', s: 65, name: B('השלדה', 'The frame'), kinds: ['profile', 'bracket', 'bolt', 'brace'] },
    { id: 'wheels', s: 64, name: B('גלגלים, צירים ומיסבים', 'Wheels, shafts and bearings'), kinds: ['wheel', 'shaft', 'bearing'] },
    { id: 'motor', s: 64, name: B('המנוע', 'The motor'), kinds: ['motor'] },
    { id: 'chain', s: 70, name: B('השרשרת', 'The chain'), kinds: ['chain', 'sprocket', 'guard'] },
    { id: 'battery', s: 73, name: B('המצבר', 'The battery'), kinds: ['battery'] },
    { id: 'fuse', s: 66, name: B('הנתיך', 'The fuse'), kinds: ['fuse', 'fuse20', 'fuse40'] },
    { id: 'relay', s: 67, name: B('הממסר', 'The relay'), kinds: ['contactor', 'relay'] },
    { id: 'start', s: 69, name: B('לחצן ההתנעה', 'The start button'), kinds: ['start', 'relay'] },
    { id: 'estop', s: 68, name: B('לחצן החירום', 'The emergency stop'), kinds: ['estop'] },
    { id: 'pico', s: 66, name: B('ה-Pico', 'The Pico'), kinds: ['pico'] },
    { id: 'driver', s: 69, name: B('בקר המנועים', 'The motor driver'), kinds: ['driver', 'duo'] },
    { id: 'remote', s: 64, name: B('השלט והמקלט', 'The remote and the receiver'), kinds: ['receiver'] },
    { id: 'cables', s: 70, name: B('הכבלים', 'The wires'), kinds: ['wire'] }
  ];
  /* the film that opens a stage of "Build it with your hands", by the number of the stage in js/robot-play-plan.js */
  var STAGE = { 0: 'intro', 1: 'frame', 2: 'wheels', 3: 'chain', 6: 'cables' };
  var L = {
    film: B('סרטון', 'Film'), lib: B('סרטוני הסבר', 'Explainer films'), libT: B('סרטון קצר על כל חלק: מה הוא עושה, ולמה הוא חשוב. מומלץ לפי הסדר.', 'A short film on every part: what it does, and why it matters. Best watched in order.'),
    way: B('סרטונים קצרים: מה כל חלק עושה, ולמה הוא חשוב', 'Short films: what every part does, and why it matters'), seen: B('נצפה', 'Watched'), of: B('מתוך', 'of'), close: B('סגירה', 'Close'), back: B('חזרה לבנייה', 'Back to building'),
    all: B('כל הסרטונים', 'All the films'), next: B('הבא:', 'Next:'), wait: B('הסרטון נטען', 'The film is loading'), bad: B('הסרטון לא נטען. בדקו את החיבור לאינטרנט ונסו שוב.', 'The film did not load. Check the connection and try again.'), again: B('נסו שוב', 'Try again'), credit: B('הקריינות נוצרה בעזרת', 'Voice made with'), heb: B('', 'The films are in Hebrew.')
  };
  var KEY = 'pico.robot.films', by = {}, seen = {}, box = null, back = null, blob = null;
  LIST.forEach(function (f) { by[f.id] = f; });
  try { seen = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { /* the list works without it */ }
  function T(x) { return P.t(x); }
  function time(s) { return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function count() { return LIST.filter(function (f) { return seen[f.id]; }).length; }
  function mark(id) { if (seen[id]) return; seen[id] = 1; try { localStorage.setItem(KEY, JSON.stringify(seen)); } catch (e) { /* not kept */ } Array.prototype.forEach.call(document.querySelectorAll('.fl-btn[data-film="' + id + '"]'), function (b) { b.classList.add('seen'); }); }

  /* the films of one kind of part. The helper relay is explained best by the film of the start button, so that one comes first */
  function of(kind) { return kind === 'relay' ? ['start', 'relay'] : LIST.filter(function (f) { return f.kinds.indexOf(kind) >= 0; }).map(function (f) { return f.id; }); }
  function ofAll(kinds) { var out = []; kinds.forEach(function (k) { of(k).forEach(function (id) { if (out.indexOf(id) < 0) out.push(id); }); }); return out; }
  function btn(id, cls) { var f = by[id]; return f ? '<button type="button" class="fl-btn ' + (cls || '') + (seen[id] ? ' seen' : '') + '" data-film="' + id + '" aria-label="' + T(L.film) + ': ' + P.esc(T(f.name)) + '"><i>▶</i><span>' + T(L.film) + ': ' + P.esc(T(f.name)) + '</span><small class="ltr">' + time(f.s) + '</small></button>' : ''; }
  function btns(ids, max) { ids = ids.slice(0, max || 3); return ids.length ? '<div class="fl-row">' + ids.map(function (id) { return btn(id); }).join('') + '</div>' : ''; }
  function pic(id) { return '<img src="films/' + id + '.jpg" alt="" loading="lazy" width="640" height="360">'; }
  function card(id, cls) { var f = by[id]; return f ? '<button type="button" class="fl-card ' + (cls || '') + (seen[id] ? ' seen' : '') + '" data-film="' + id + '">' + pic(id) + '<i>▶</i><span>' + (cls ? '<small>' + T(L.film) + '</small>' : '') + '<b>' + P.esc(T(f.name)) + '</b><small class="ltr">' + time(f.s) + '</small></span></button>' : ''; }

  function shut() {
    if (!box) return; var v = box.querySelector('video'); if (v) { v.pause(); v.removeAttribute('src'); v.load(); }
    if (blob) { URL.revokeObjectURL(blob); blob = null; } box.remove(); box = null; document.body.classList.remove('fl-on');
    window.removeEventListener('keydown', keys, true); if (back && back.isConnected) back.focus({ preventScroll: true }); back = null;
  }
  /* the keys belong to the film while it is open: the workshop behind it hears nothing */
  function keys(e) {
    if (!box) return; e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); shut(); return; }
    if (e.key !== 'Tab') return;
    var l = [].slice.call(box.querySelectorAll('button, video, a[href]')), i = l.indexOf(document.activeElement);
    if (e.shiftKey ? i <= 0 : i === l.length - 1 || i < 0) { e.preventDefault(); l[e.shiftKey ? l.length - 1 : 0].focus(); }
  }
  function frame(title, body, cls) {
    if (!box) {
      back = document.activeElement; box = document.createElement('div'); box.className = 'fl'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); document.body.appendChild(box); document.body.classList.add('fl-on');
      window.addEventListener('keydown', keys, true); box.addEventListener('click', function (e) { if (e.target === box || e.target.closest('[data-fl-x]')) shut(); });
    }
    box.setAttribute('aria-label', title);
    box.innerHTML = '<div class="fl-box ' + (cls || '') + '"><header><b>' + P.esc(title) + '</b><button type="button" class="fl-x" data-fl-x aria-label="' + T(L.close) + '">✕</button></header>' + body + '</div>';
    box.querySelector('.fl-x').focus({ preventScroll: true });
  }
  function credit() { return '<small class="fl-cr">' + T(L.credit) + ' <span class="ltr">elevenlabs.io</span>' + (T(L.heb) ? '. ' + T(L.heb) : '') + '</small>'; }
  function library() {
    frame(T(L.lib), '<div class="fl-scroll"><p>' + T(L.libT) + ' <span class="fl-n">' + T(L.seen) + ': <b class="ltr">' + count() + '</b> ' + T(L.of) + ' <b class="ltr">' + LIST.length + '</b></span></p><div class="fl-grid">' + LIST.map(function (f) { return card(f.id); }).join('') + '</div>' + credit() + '</div>', 'wide');
  }
  function open(id) {
    var f = by[id]; if (!f) return library();
    var i = LIST.indexOf(f), nx = LIST[i + 1];
    if (blob) { URL.revokeObjectURL(blob); blob = null; }
    frame(T(f.name), '<div class="fl-v"><video controls playsinline preload="auto" poster="films/' + id + '.jpg"></video><div class="fl-msg" role="status" hidden></div></div><footer><button type="button" class="btn fl-back" data-fl-x>' + T(L.back) + '</button>' + (nx ? '<button type="button" class="btn ghost" data-film="' + nx.id + '">' + T(L.next) + ' ' + P.esc(T(nx.name)) + '</button>' : '') + '<button type="button" class="btn ghost" data-film="">' + T(L.all) + '</button>' + credit() + '</footer>');
    var v = box.querySelector('video'), msg = box.querySelector('.fl-msg'), mine = box.firstChild, src = 'films/' + id + '.mp4', whole = false;
    function here() { return box && box.firstChild === mine; }
    function say(t, retry) { if (!here()) return; msg.hidden = !t; msg.innerHTML = t ? '<span>' + t + '</span>' + (retry ? '<button type="button" class="btn small">' + T(L.again) + '</button>' : '') : ''; if (retry) msg.querySelector('button').onclick = function () { open(id); }; }
    function go() { var q = v.play(); if (q && q.catch) q.catch(function () { /* the play button is on the screen */ }); }
    v.addEventListener('timeupdate', function () { if (v.duration && v.currentTime > v.duration * 0.85) mark(id); });
    v.addEventListener('ended', function () { mark(id); if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () {}); var n = here() && box.querySelector('footer [data-film]'); if (n) n.classList.add('go'); });
    /* some servers do not send a film in parts, and then a phone refuses it: bring the whole file and play it from memory */
    v.addEventListener('error', function () {
      if (!here() || !v.getAttribute('src')) return; if (whole) return say(T(L.bad), true); whole = true; say(T(L.wait) + '…');
      fetch(src).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) { if (!here()) return; blob = URL.createObjectURL(new Blob([b], { type: 'video/mp4' })); say(''); v.src = blob; go(); }).catch(function () { say(T(L.bad), true); });
    });
    v.src = src; go();
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-film]'); if (!b) return;
    e.preventDefault(); e.stopPropagation(); var id = b.getAttribute('data-film'); if (id) open(id); else library();
  }, true);
  window.addEventListener('hashchange', shut);

  P.robotFilms = { list: LIST, stage: STAGE, text: L, of: of, ofAll: ofAll, btn: btn, btns: btns, card: card, open: open, library: library, close: shut, seen: function () { return seen; }, count: count };
})(window.PICO);
