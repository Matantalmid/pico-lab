/* Levels and achievements. Everything is worked out from progress the site
   already saves (pico.lessons, pico.quiz), so it works for a guest and for a
   signed-in student alike, and the teacher's class page counts the same way.

   - Points: 100 for each lesson done, 10 for each right answer to a check
     question. LEVELS turns points into a level, shown in the top bar.
   - Badges: one for each lesson in LESSON_BADGES, one for each track done in
     full, and one for every lesson.
   - pico.ach = { seen: [badge ids], level: n } is what the student was already
     shown. check() compares it with now and celebrates what is new. The first
     time (no pico.ach yet) it records the present state quietly, so existing
     progress does not set off a flood of pop-ups. account.js syncs pico.ach. */
(function (P) {
  'use strict';
  var T = P.t, esc = P.esc;
  var B = function (he, en) { return { he: he, en: en }; };
  var KEY = 'pico.ach', PER_LESSON = 100, PER_ANSWER = 10;

  var LEVELS = [
    { xp: 0, name: B('ניצוץ', 'Spark'), icon: '⚡' },
    { xp: 100, name: B('לד', 'LED'), icon: '💡' },
    { xp: 300, name: B('נגד', 'Resistor'), icon: '〰️' },
    { xp: 600, name: B('כפתור', 'Button'), icon: '🔘' },
    { xp: 1000, name: B('חיישן', 'Sensor'), icon: '📡' },
    { xp: 1600, name: B('מנוע', 'Motor'), icon: '⚙️' },
    { xp: 2400, name: B('מסך', 'Display'), icon: '🖥️' },
    { xp: 3400, name: B('מעבד', 'Processor'), icon: '🧠' },
    { xp: 4800, name: B('רובוט', 'Robot'), icon: '🤖' },
    { xp: 6500, name: B('מהנדס/ת מעבדה', 'Lab engineer'), icon: '🏅' }
  ];

  var LESSON_BADGES = [
    ['A1', '✨', B('האור הראשון', 'First light')],
    ['A2', '🚦', B('שולטים בתנועה', 'Traffic control')],
    ['B2', '🌗', B('אמן העמעום', 'Master of dimming')],
    ['B4', '🔔', B('הצליל הראשון', 'First sound')],
    ['B5', '🦾', B('הזרוע הראשונה', 'First arm')],
    ['C1', '📏', B('חוש המרחק', 'A sense of distance')],
    ['C3', '🖥️', B('המסך הראשון', 'First screen')],
    ['C4', '🌦️', B('חזאי', 'Forecaster')],
    ['D2', '🔋', B('עצמאי', 'Runs on its own')],
    ['D3', '📶', B('שני לוחות, שיחה אחת', 'Two boards, one talk')],
    ['E2', '⚙️', B('שליטה במנוע', 'Motor control')],
    ['F2', '🌈', B('מופע אורות', 'Light show')],
    ['G3', '🔑', B('פותח מנעולים', 'Lock opener')],
    ['R3', '🧵', B('ריבוי משימות', 'Multitasking')],
    ['W2', '📱', B('שלט מהטלפון', 'Phone remote')],
    ['H8', '📐', B('מהנדס מדידה', 'Measurement engineer')]
  ].map(function (b) { return { id: 'L:' + b[0], lesson: b[0], icon: b[1], name: b[2] }; });

  var TRACK_ICON = { A: '🟢', B: '🎛️', C: '🔭', D: '🛠️', E: '🚜', F: '🎨', G: '⏱️', H: '🎯', R: '🔀', W: '🌐', S: '🧪', T: '🐞' };

  var L = {
    h: B('הישגים ורמות', 'Achievements and levels'),
    lead: B('כל שיעור שמסיימים וכל תשובה נכונה מוסיפים נקודות. הנקודות מעלות אתכם ברמות, ושיעורים מיוחדים מעניקים מדליה. הכול נשמר יחד עם ההתקדמות שלכם.', 'Every lesson you finish and every right answer adds points. Points take you up the levels, and special lessons give you a medal. It is all saved with your progress.'),
    level: B('רמה', 'Level'), points: B('נקודות', 'points'),
    toNext: B('עוד {n} נקודות לרמה {l}', '{n} more points to level {l}'),
    top: B('הגעתם לרמה הגבוהה ביותר!', 'You reached the top level!'),
    how: B('{a} שיעורים × 100 + {b} תשובות נכונות × 10', '{a} lessons × 100 + {b} right answers × 10'),
    levelsH: B('הרמות', 'The levels'),
    lessonsH: B('מדליות של שיעורים', 'Lesson medals'),
    tracksH: B('מסלולים שהושלמו', 'Tracks completed'),
    of: B('מתוך', 'of'),
    getL: B('השלימו את שיעור {id}', 'Finish lesson {id}'),
    getT: B('השלימו את כל השיעורים במסלול {id}', 'Finish every lesson in track {id}'),
    getAll: B('השלימו את כל השיעורים באתר', 'Finish every lesson on the site'),
    track: B('מסלול {id}', 'Track {id}'),
    bugs: B('צייד באגים', 'Bug hunter'),
    all: B('כל השיעורים', 'Every lesson'),
    newBadge: B('השגתם הישג חדש!', 'New achievement!'),
    newBadges: B('השגתם {n} הישגים חדשים!', '{n} new achievements!'),
    levelUp: B('עליתם לרמה {n}: {name}', 'You are now level {n}: {name}'),
    toPage: B('לדף ההישגים', 'To my achievements'), close: B('סגרו', 'Close'),
    btnTip: B('רמה {n}: {name}. {rest}', 'Level {n}: {name}. {rest}'),
    guest: B('אתם גולשים כאורחים, ולכן ההישגים נשמרים רק בדפדפן הזה. התחברו כדי לשמור אותם בחשבון.', 'You are browsing as a guest, so achievements are kept only in this browser. Sign in to keep them in your account.')
  };
  function fill(v, o) { var s = T(v); Object.keys(o).forEach(function (k) { s = s.split('{' + k + '}').join(o[k]); }); return s; }

  function parse(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }

  /* lessons done and quiz score, from saved data: the same rules as lessons.js and P.quizResults */
  function stats(data) {
    var les = (data && data['pico.lessons']) || {}, quiz = (data && data['pico.quiz']) || {}, done = {}, nDone = 0, right = 0, answered = 0;
    function answeredN(key) { var r = quiz[key]; return r && r.a ? Object.keys(r.a).length : 0; }
    P.lessons.forEach(function (l) {
      var s = les[l.id] || {}, all = true, i;
      for (i = 0; i < l.steps.length; i++) if (!(s.steps && s.steps[i])) all = false;
      if (s.done === true || (s.done !== false && all && answeredN('lesson:' + l.id) >= (l.quiz || []).length)) { done[l.id] = true; nDone++; }
    });
    function add(key, items) { if (items && items.length && quiz[key]) { var sc = P.quiz.score(items, quiz[key]); right += sc.right; answered += sc.done; } }
    P.lessons.forEach(function (l) { add('lesson:' + l.id, l.quiz); });
    P.basics.forEach(function (c) { add('basics:' + c.id, c.quiz); });
    P.interfaces.forEach(function (it) { add('iface:' + it.id, it.quiz); });
    if (P.trackQuizItems) P.tracks.forEach(function (t) { add('track:' + t.id, P.trackQuizItems(t.id)); });
    return { doneIds: done, done: nDone, right: right, answered: answered };
  }

  /* every badge, in order: lessons, then tracks, then "every lesson" */
  function allBadges() {
    var list = LESSON_BADGES.map(function (b) {
      var l = P.lessons.filter(function (x) { return x.id === b.lesson; })[0], t = l && P.tracks.filter(function (x) { return x.id === l.track; })[0];
      return { id: b.id, icon: b.icon, name: b.name, color: t ? t.color : '--accent', lessons: [b.lesson], how: fill(L.getL, { id: b.lesson }), href: '#/lessons/' + b.lesson, kind: 'lesson' };
    });
    P.tracks.forEach(function (t) {
      var ids = P.lessons.filter(function (l) { return l.track === t.id; }).map(function (l) { return l.id; });
      if (!ids.length) return;
      list.push({ id: 'T:' + t.id, icon: TRACK_ICON[t.id] || '⭐', name: t.id === 'T' ? L.bugs : t.title, sub: fill(L.track, { id: t.id }), color: t.color, lessons: ids, how: fill(L.getT, { id: t.id }), href: '#/lessons', kind: 'track' });
    });
    list.push({ id: 'ALL', icon: '🏆', name: L.all, color: '--gold', lessons: P.lessons.map(function (l) { return l.id; }), how: T(L.getAll), href: '#/map', kind: 'all' });
    return list;
  }

  /* points, level and badges for one student's saved data (the visitor's own when no data is given) */
  function compute(data) {
    if (!data) data = { 'pico.lessons': parse('pico.lessons'), 'pico.quiz': parse('pico.quiz') };
    var s = stats(data), xp = s.done * PER_LESSON + s.right * PER_ANSWER, lv = 0;
    while (lv + 1 < LEVELS.length && xp >= LEVELS[lv + 1].xp) lv++;
    var cur = LEVELS[lv], nxt = LEVELS[lv + 1];
    var badges = allBadges().map(function (b) { b.got = b.lessons.every(function (id) { return s.doneIds[id]; }); return b; });
    return {
      xp: xp, level: lv + 1, cur: cur, next: nxt, pct: nxt ? (xp - cur.xp) / (nxt.xp - cur.xp) : 1,
      toNext: nxt ? nxt.xp - xp : 0, stats: s, badges: badges,
      got: badges.filter(function (b) { return b.got; }).map(function (b) { return b.id; })
    };
  }

  /* ---------- pictures ---------- */
  /* a round medal: the track colour, a gold rim and the icon. Locked ones are grey with a small lock. */
  function medal(b, size) {
    size = size || 72;
    var col = b.got ? 'var(' + b.color + ')' : 'var(--surface-2)';
    return '<svg class="medal' + (b.got ? ' got' : '') + '" viewBox="0 0 80 80" width="' + size + '" height="' + size + '" aria-hidden="true">' +
      (b.got ? '<path d="M28 58 22 78l10-5 6 7 4-20zM52 58l6 20-10-5-6 7-4-20z" fill="var(' + b.color + ')" opacity=".75"/>' : '') +
      '<circle cx="40" cy="36" r="30" fill="' + (b.got ? '#f2c14e' : 'var(--line)') + '"/>' +
      '<circle cx="40" cy="36" r="25" style="fill:' + col + '"/>' +
      '<circle cx="40" cy="36" r="25" fill="url(#medal-shine)"/>' +
      '<text x="40" y="37" text-anchor="middle" dominant-baseline="central" font-size="24"' + (b.got ? '' : ' opacity=".35" style="filter:grayscale(1)"') + '>' + b.icon + '</text>' +
      (b.got ? '' : '<g transform="translate(52 48)"><circle r="9" fill="var(--surface)" stroke="var(--line)"/><rect x="-4.5" y="-1" width="9" height="7" rx="1.5" fill="var(--muted)"/><path d="M-3 -1v-2.5a3 3 0 0 1 6 0V-1" fill="none" stroke="var(--muted)" stroke-width="1.6"/></g>') +
      '</svg>';
  }
  /* the level disc: a number in a ring that fills up towards the next level */
  function disc(a, size) {
    size = size || 34;
    var r = 15, c = 2 * Math.PI * r;
    return '<svg class="lvl-disc" viewBox="0 0 36 36" width="' + size + '" height="' + size + '" aria-hidden="true">' +
      '<circle cx="18" cy="18" r="' + r + '" fill="var(--surface)" stroke="var(--line)" stroke-width="3"/>' +
      '<circle class="lvl-arc" cx="18" cy="18" r="' + r + '" fill="none" stroke="var(--gold)" stroke-width="3" stroke-linecap="round" stroke-dasharray="' + (c * a.pct).toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 18 18)"/>' +
      '<text x="18" y="18.5" text-anchor="middle" dominant-baseline="central" font-size="14" font-weight="800" fill="currentColor">' + a.level + '</text></svg>';
  }
  var DEFS = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><radialGradient id="medal-shine" cx="35%" cy="25%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".5" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></radialGradient></defs></svg>';
  function ensureDefs() {
    if (document.getElementById('medal-defs')) return;
    var d = document.createElement('div'); d.id = 'medal-defs'; d.innerHTML = DEFS; document.body.appendChild(d);
  }

  /* ---------- the top bar ---------- */
  function chrome() {
    var btn = document.getElementById('lvl-btn');
    if (!btn) {
      var user = document.getElementById('user-btn');
      if (!user) return;
      btn = document.createElement('a');
      btn.id = 'lvl-btn'; btn.className = 'tool-btn lvl-btn'; btn.href = '#/achievements';
      user.parentNode.insertBefore(btn, user);
    }
    var a = compute();
    var rest = a.next ? fill(L.toNext, { n: a.toNext, l: a.level + 1 }) : T(L.top);
    var tip = fill(L.btnTip, { n: a.level, name: T(a.cur.name), rest: rest });
    btn.innerHTML = disc(a) + '<span class="lvl-name">' + esc(T(a.cur.name)) + '</span>';
    btn.title = tip; btn.setAttribute('aria-label', tip);
    btn.classList.toggle('on', /^#\/achievements/.test(location.hash));
    check(a);
  }

  /* ---------- what is new since last time ---------- */
  function check(a) {
    a = a || compute();
    var seen = parse(KEY);
    if (!seen.seen) { store({ seen: a.got, level: a.level }); return; }      // first time: record quietly
    var fresh = a.badges.filter(function (b) { return b.got && seen.seen.indexOf(b.id) < 0; });
    var up = a.level > (seen.level || 1);
    if (!fresh.length && !up) {
      if (a.level < seen.level || seen.seen.some(function (id) { return a.got.indexOf(id) < 0; })) store({ seen: a.got, level: a.level });   // progress was reset
      return;
    }
    store({ seen: a.got, level: a.level });
    celebrate(fresh, up ? a : null);
  }
  function store(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* ignore */ } }

  function celebrate(fresh, lvl) {
    ensureDefs();
    var old = document.getElementById('ach-pop');
    if (old) old.remove();
    var pop = document.createElement('div');
    pop.id = 'ach-pop'; pop.className = 'ach-pop no-print'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-modal', 'true');
    var conf = '';
    for (var i = 0; i < 28; i++) conf += '<i style="--x:' + Math.round(Math.random() * 100) + '%;--d:' + (Math.random() * 0.6).toFixed(2) + 's;--h:' + Math.round(Math.random() * 360) + '"></i>';
    var head = fresh.length ? (fresh.length > 1 ? fill(L.newBadges, { n: fresh.length }) : T(L.newBadge)) : fill(L.levelUp, { n: lvl.level, name: T(lvl.cur.name) });
    pop.innerHTML = '<div class="ach-confetti" aria-hidden="true">' + conf + '</div><div class="ach-card">' +
      '<h2>' + esc(head) + '</h2>' +
      (fresh.length ? '<div class="ach-new">' + fresh.slice(0, 6).map(function (b) {
        return '<div class="ach-new-item">' + medal(b, 96) + '<b>' + esc(T(b.name)) + '</b>' + (b.sub ? '<span class="muted">' + esc(b.sub) + '</span>' : '') + '</div>';
      }).join('') + '</div>' : '') +
      (lvl ? '<div class="ach-lvl">' + disc(lvl, fresh.length ? 44 : 88) + '<span>' + (fresh.length ? esc(fill(L.levelUp, { n: lvl.level, name: T(lvl.cur.name) })) : esc(lvl.cur.icon + ' ' + T(lvl.cur.name))) + '</span></div>' : '') +
      '<div class="ach-acts"><a class="btn" href="#/achievements">' + T(L.toPage) + '</a><button type="button" class="btn ghost">' + T(L.close) + '</button></div></div>';
    document.body.appendChild(pop);
    function shut() { pop.remove(); document.removeEventListener('keydown', esc1); }
    function esc1(e) { if (e.key === 'Escape') shut(); }
    pop.addEventListener('click', function (e) { if (e.target === pop || e.target.closest('.ach-acts button, .ach-acts a')) shut(); });
    document.addEventListener('keydown', esc1);
    var b = pop.querySelector('.ach-acts .btn');
    if (b) b.focus();
  }

  /* answering a question, ticking a step or marking a lesson done may earn something: check right after the click is stored */
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('.qz-opt, .qz-check, .les-done button, #les-steps input, .qz-reset')) setTimeout(chrome, 60);
  }, true);      // capture: the lesson redraws the button it was clicked on
  document.addEventListener('change', function (e) {
    if (e.target.closest && e.target.closest('#les-steps')) setTimeout(chrome, 60);
  });

  /* ---------- the page ---------- */
  P.viewAchievements = function (app) {
    ensureDefs();
    var a = compute(), signedIn = P.account && P.account.user();
    function grid(list) {
      return '<div class="ach-grid">' + list.map(function (b) {
        return '<a class="ach-item' + (b.got ? ' got' : '') + '" href="' + b.href + '" title="' + esc(b.got ? T(b.name) : b.how) + '">' + medal(b) +
          '<b>' + esc(T(b.name)) + '</b><span class="muted">' + esc(b.got ? (b.sub || (b.kind === 'lesson' ? b.lessons[0] : '')) : b.how) + '</span></a>';
      }).join('') + '</div>';
    }
    var les = a.badges.filter(function (b) { return b.kind === 'lesson'; }), trk = a.badges.filter(function (b) { return b.kind !== 'lesson'; });
    function count(list) { return '<span class="ach-count">' + list.filter(function (b) { return b.got; }).length + ' ' + T(L.of) + ' ' + list.length + '</span>'; }
    app.className = 'page narrow';
    app.innerHTML = '<h1>' + T(L.h) + '</h1><p class="lead" style="margin-block:8px 16px">' + T(L.lead) + '</p>' +
      (signedIn ? '' : '<p class="callout">' + T(L.guest) + ' <a href="#/login">' + T({ he: 'כניסה', en: 'Sign in' }) + '</a></p>') +
      '<div class="card ach-level">' + disc(a, 96) + '<div class="ach-level-txt"><span class="eyebrow">' + T(L.level) + ' ' + a.level + '</span><h2>' + a.cur.icon + ' ' + esc(T(a.cur.name)) + '</h2>' +
      '<div class="prog ach-prog"><i style="width:' + Math.round(a.pct * 100) + '%"></i></div>' +
      '<p class="muted"><b class="mono">' + a.xp + '</b> ' + T(L.points) + ' · ' + esc(a.next ? fill(L.toNext, { n: a.toNext, l: a.level + 1 }) : T(L.top)) + '</p>' +
      '<p class="muted ach-how">' + esc(fill(L.how, { a: a.stats.done, b: a.stats.right })) + '</p></div></div>' +
      '<h2>' + T(L.levelsH) + '</h2><ol class="ach-levels">' + LEVELS.map(function (lv, i) {
        var st = i + 1 < a.level ? 'past' : i + 1 === a.level ? 'now' : 'next';
        return '<li class="' + st + '"><span class="ach-lv-n">' + (i + 1) + '</span><span class="ach-lv-i" aria-hidden="true">' + lv.icon + '</span><b>' + esc(T(lv.name)) + '</b><small class="mono">' + lv.xp + '</small></li>';
      }).join('') + '</ol>' +
      '<h2>' + T(L.lessonsH) + ' ' + count(les) + '</h2>' + grid(les) +
      '<h2>' + T(L.tracksH) + ' ' + count(trk) + '</h2>' + grid(trk);
  };

  P.achievements = { compute: compute, stats: stats, chrome: chrome, check: check, medal: medal, LEVELS: LEVELS, LESSON_BADGES: LESSON_BADGES };
})(window.PICO);
