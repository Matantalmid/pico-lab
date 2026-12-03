/* Personal accounts: sign in, keep the progress in the cloud, user settings, and the lecturer's class page.
   The server is a Supabase project. The key below is the public ("publishable") one: it is meant to be
   visible, and what each user may read or change is enforced on the server (row level security).
   A visitor who does not sign in is a guest: everything works, and the progress stays in this browser.

   How the progress is kept: the site already writes its progress to localStorage. This file watches the
   keys in SYNC, and when one changes it saves them all to the signed-in user's row, about two seconds later.
   On sign-in the account's progress replaces what is in the browser (the guest's progress is put aside and
   comes back on sign-out), so the next student on a shared computer starts from their own account. */
(function (P) {
  'use strict';
  var URL = 'https://hrbtxpzdgmaafhuhpigr.supabase.co', KEY = 'sb_publishable_PXuma6GBio_9THAvz8zNZQ_TZyW8cEr';
  var SYNC = ['pico.lessons', 'pico.quiz', 'pico.last', 'pico.plan', 'pico.robot', 'pico.robot.free', 'pico.robot.designs', 'pico.code'];
  var T = P.t, esc = P.esc, B = function (he, en) { return { he: he, en: en }; };
  var sb = null, user = null, profile = null, applying = false, timer = null, ready = false, waiters = [];
  try { if (window.supabase && window.supabase.createClient) sb = window.supabase.createClient(URL, KEY); } catch (e) { sb = null; }

  var L = {
    login: B('כניסה', 'Sign in'), logout: B('יציאה', 'Sign out'), guest: B('המשיכו כאורח', 'Continue as a guest'),
    loginH: B('כניסה לחשבון', 'Sign in to your account'),
    loginLead: B('אחרי הכניסה, ההתקדמות שלכם נשמרת בחשבון, ואפשר להמשיך מכל מחשב. בפעם הראשונה, שם המשתמש והסיסמה הם מספר תעודת הזהות שלכם.', 'Once you are signed in, your progress is kept in your account, and you can carry on from any computer. The first time, your username and password are both your ID number.'),
    guestNote: B('אפשר להשתמש באתר גם בלי חשבון. במצב אורח ההתקדמות נשמרת רק בדפדפן הזה.', 'The site also works without an account. As a guest your progress is kept only in this browser.'),
    user: B('שם משתמש', 'Username'), pass: B('סיסמה', 'Password'), wait: B('רגע...', 'One moment...'),
    bad: B('שם המשתמש או הסיסמה שגויים.', 'The username or the password is wrong.'),
    offline: B('אין חיבור לשרת החשבונות. בדקו את החיבור לאינטרנט ונסו שוב. בינתיים אפשר להמשיך כאורח.', 'The accounts server cannot be reached. Check the internet connection and try again. Meanwhile you can continue as a guest.'),
    noProfile: B('לחשבון הזה אין פרופיל באתר. פנו למרצה.', 'This account has no profile on the site. Ask the lecturer.'),
    accountH: B('הגדרות המשתמש', 'User settings'), signedAs: B('מחוברים בתור', 'Signed in as'), group: B('קבוצה', 'Group'),
    saved: B('ההתקדמות שלכם נשמרת בחשבון.', 'Your progress is kept in your account.'),
    nameH: B('שם לתצוגה', 'Display name'), nameLead: B('השם שהמרצה רואה ברשימת הכיתה.', 'The name the lecturer sees in the class list.'),
    userH: B('שינוי שם משתמש', 'Change username'), userLead: B('3 עד 30 תווים: אותיות, ספרות, נקודה, מקף או קו תחתון.', '3 to 30 characters: letters, digits, dot, dash or underscore.'),
    passH: B('שינוי סיסמה', 'Change password'), passNew: B('סיסמה חדשה', 'New password'), passAgain: B('הקלידו אותה שוב', 'Type it again'),
    save: B('שמרו', 'Save'), done: B('נשמר.', 'Saved.'),
    eShort: B('הסיסמה צריכה לפחות 6 תווים.', 'The password needs at least 6 characters.'), eMatch: B('שתי הסיסמאות אינן זהות.', 'The two passwords do not match.'),
    eSame: B('הסיסמה החדשה זהה לישנה. בחרו סיסמה אחרת.', 'The new password is the same as the old one. Choose another.'),
    eTaken: B('שם המשתמש הזה כבר תפוס.', 'That username is already taken.'), eUser: B('שם המשתמש אינו תקין.', 'That username is not valid.'),
    eGen: B('הפעולה לא הצליחה. נסו שוב.', 'That did not work. Try again.'),
    tip: B('הסיסמה שלכם היא עדיין הסיסמה הראשונית. מומלץ להחליף אותה.', 'Your password is still the first one you were given. It is best to change it.'), tipGo: B('להגדרות', 'Open settings'), tipX: B('סגרו', 'Close'),
    myProgress: B('ההתקדמות שלי', 'My progress'), classLink: B('רשימת הכיתה', 'Class list'),
    classH: B('רשימת הכיתה', 'Class list'), classLead: B('ההתקדמות של כל הסטודנטים, כפי שנשמרה בחשבונות שלהם.', 'The progress of all the students, as saved in their accounts.'),
    noRight: B('הדף הזה מיועד למרצה בלבד.', 'This page is for the lecturer only.'),
    cUser: B('שם משתמש', 'Username'), cName: B('שם', 'Name'), cLessons: B('שיעורים שהושלמו', 'Lessons done'), cQuiz: B('שאלות נכונות / נענו', 'Questions right / answered'), cSeen: B('כניסה אחרונה', 'Last seen'), cPw: B('סיסמה', 'Password'),
    pwFirst: B('ראשונית', 'first'), pwOwn: B('הוחלפה', 'changed'), reset: B('איפוס סיסמה', 'Reset password'), never: B('עוד לא נכנס', 'never'),
    resetAsk: B('הקלידו סיסמה זמנית חדשה לסטודנט (לפחות 6 תווים):', 'Type a new temporary password for the student (at least 6 characters):'), resetOk: B('הסיסמה אופסה. מסרו לסטודנט את הסיסמה הזמנית.', 'The password was reset. Give the student the temporary password.'),
    noGroup: B('בלי קבוצה', 'No group'), loading: B('טוען...', 'Loading...')
  };

  /* ---------- the progress in localStorage ---------- */
  var rawSet = Storage.prototype.setItem, rawRemove = Storage.prototype.removeItem;
  function lget(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lset(k, v) { try { rawSet.call(localStorage, k, v); } catch (e) { /* ignore */ } }
  function ldel(k) { try { rawRemove.call(localStorage, k); } catch (e) { /* ignore */ } }
  function snapshot() { var o = {}; SYNC.forEach(function (k) { var v = lget(k); if (v !== null) { try { o[k] = JSON.parse(v); } catch (e) { o[k] = v; } } }); return o; }
  function apply(data) {
    applying = true;
    SYNC.forEach(function (k) { if (data && data[k] !== undefined) lset(k, typeof data[k] === 'string' ? data[k] : JSON.stringify(data[k])); else ldel(k); });
    applying = false;
    if (P.lessonProgress && P.lessonProgress.reload) P.lessonProgress.reload();
  }
  function changed(k) {
    if (applying || !user || SYNC.indexOf(k) < 0) return;
    lset('pico.sync.dirty', '1');
    clearTimeout(timer); timer = setTimeout(push, 2000);
  }
  Storage.prototype.setItem = function (k, v) { rawSet.call(this, k, v); if (this === window.localStorage) changed(k); };
  Storage.prototype.removeItem = function (k) { rawRemove.call(this, k); if (this === window.localStorage) changed(k); };

  function push() {
    clearTimeout(timer);
    if (!sb || !user) return Promise.resolve(false);
    return sb.from('progress').upsert({ user_id: user.id, data: snapshot(), updated_at: new Date().toISOString() }).then(function (r) {
      if (!r.error) ldel('pico.sync.dirty');
      return !r.error;
    }, function () { return false; });
  }
  function pull() {
    return sb.from('progress').select('data').eq('user_id', user.id).maybeSingle().then(function (r) {
      if (r.error) return false;
      apply(r.data ? r.data.data : {});
      return true;
    }, function () { return false; });
  }
  function redraw() { chrome(); window.dispatchEvent(new HashChangeEvent('hashchange')); }
  function loadProfile() {
    return sb.rpc('update_my_profile', {}).then(function (r) { profile = r.error || !r.data || !r.data.user_id ? null : r.data; return profile; }, function () { profile = null; return null; });
  }
  /* leave the account's progress out of this browser, and give the guest's back */
  function toGuest() {
    var g = lget('pico.guest'), data = {};
    try { data = g ? JSON.parse(g) : {}; } catch (e) { data = {}; }
    user = null; profile = null;
    apply(data);
    ldel('pico.guest'); ldel('pico.sync.user'); ldel('pico.sync.dirty');
  }

  /* ---------- signing in and out ---------- */
  function signIn(name, pass) {
    if (!sb) return Promise.resolve(L.offline);
    name = String(name || '').trim();
    var mail = name.indexOf('@') > 0 ? Promise.resolve({ data: name }) : sb.rpc('login_email', { p_username: name });
    return mail.then(function (m) {
      if (m.error || !m.data) return L.offline;
      return sb.auth.signInWithPassword({ email: m.data, password: pass }).then(function (r) {
        if (r.error) return r.error.status === 400 ? L.bad : L.offline;
        user = r.data.user;
        return loadProfile().then(function (p) {
          if (!p) { return sb.auth.signOut().then(function () { user = null; return L.noProfile; }); }
          if (lget('pico.sync.user') !== user.id) lset('pico.guest', JSON.stringify(snapshot()));     // put the guest's progress aside
          lset('pico.sync.user', user.id); ldel('pico.sync.dirty');
          return pull().then(function () { chrome(); return null; });
        });
      });
    }, function () { return L.offline; });
  }
  function signOut() {
    var last = lget('pico.sync.dirty') ? push() : Promise.resolve(true);
    return last.then(function () { return sb ? sb.auth.signOut() : null; }).then(toGuest, toGuest).then(redraw);
  }
  /* when the page opens: is somebody still signed in from last time? */
  function start() {
    function fin() { ready = true; waiters.forEach(function (f) { f(); }); waiters = []; }
    if (!sb) { if (lget('pico.sync.user')) toGuest(); return fin(); }
    sb.auth.getSession().then(function (r) {
      var s = r.data && r.data.session;
      if (!s) { if (lget('pico.sync.user')) { toGuest(); redraw(); } return fin(); }
      user = s.user;
      if (lget('pico.sync.user') !== user.id) { lset('pico.guest', JSON.stringify(snapshot())); lset('pico.sync.user', user.id); ldel('pico.sync.dirty'); }
      return loadProfile().then(function (p) {
        if (!p) { user = null; return fin(); }
        /* changes made here that never reached the server go up first; otherwise the server's copy comes down */
        return (lget('pico.sync.dirty') ? push() : pull()).then(function () { fin(); redraw(); });
      });
    }, fin);
  }
  function whenReady(f) { if (ready) f(); else waiters.push(f); }

  /* ---------- the button in the top bar, and the "change your password" tip ---------- */
  function chrome() {
    var b = document.getElementById('user-btn');
    if (b) {
      b.textContent = user && profile ? (profile.display_name || profile.username) : T(L.login);
      b.setAttribute('href', user && profile ? '#/account' : '#/login');
      b.classList.toggle('on', !!(user && profile));
    }
    var tip = document.getElementById('acct-tip'), show = user && profile && profile.role === 'student' && !profile.pw_changed && !sessionStorage.getItem('pico.tip.x') && !/^#\/(account|login)/.test(location.hash);
    if (!show) { if (tip) tip.remove(); return; }
    if (!tip) { tip = document.createElement('div'); tip.id = 'acct-tip'; tip.className = 'acct-tip no-print'; var m = document.getElementById('app'); m.parentNode.insertBefore(tip, m); }
    tip.innerHTML = '<span>' + esc(T(L.tip)) + '</span><a class="btn small" href="#/account">' + esc(T(L.tipGo)) + '</a><button type="button" class="btn ghost small" id="acct-tip-x">' + esc(T(L.tipX)) + '</button>';
    document.getElementById('acct-tip-x').onclick = function () { sessionStorage.setItem('pico.tip.x', '1'); tip.remove(); };
  }

  /* ---------- pages ---------- */
  function field(label, id, type, val, auto) {
    return '<label class="vf-f"><span>' + esc(T(label)) + '</span><input type="' + type + '" id="' + id + '" dir="ltr" autocomplete="' + auto + '" value="' + esc(val || '') + '"></label>';
  }
  function say(id, msg, ok) { var el = document.getElementById(id); if (el) { el.textContent = msg ? T(msg) : ''; el.className = 'acct-msg ' + (ok ? 'ok' : 'err'); } }
  function errOf(e) {
    var m = String((e && e.message) || '');
    return /username_taken/.test(m) ? L.eTaken : /bad_username/.test(m) ? L.eUser : /short_password|at least 6/.test(m) ? L.eShort : /different from the old/.test(m) ? L.eSame : L.eGen;
  }

  P.viewLogin = function (app) {
    app.className = 'page narrow';
    if (user && profile) { location.hash = '#/account'; return; }
    app.innerHTML = '<h1>' + esc(T(L.loginH)) + '</h1><p class="lead">' + esc(T(L.loginLead)) + '</p>' +
      '<form class="card acct-form" id="acct-login">' + field(L.user, 'acct-user', 'text', '', 'username') + field(L.pass, 'acct-pass', 'password', '', 'current-password') +
      '<div class="acct-acts"><button type="submit" class="btn" id="acct-go">' + esc(T(L.login)) + '</button><a class="btn ghost" href="#/">' + esc(T(L.guest)) + '</a></div><p id="acct-login-msg" class="acct-msg" role="status"></p></form>' +
      '<p class="muted">' + esc(T(L.guestNote)) + '</p>';
    if (!sb) say('acct-login-msg', L.offline);
    document.getElementById('acct-login').addEventListener('submit', function (e) {
      e.preventDefault();
      var go = document.getElementById('acct-go');
      go.disabled = true; say('acct-login-msg', L.wait, true);
      signIn(document.getElementById('acct-user').value, document.getElementById('acct-pass').value).then(function (err) {
        go.disabled = false;
        if (err) return say('acct-login-msg', err);
        location.hash = profile.pw_changed || profile.role !== 'student' ? '#/' : '#/account';
      });
    });
  };

  P.viewAccount = function (app) {
    app.className = 'page narrow';
    if (!ready) { app.innerHTML = '<p class="muted">' + esc(T(L.loading)) + '</p>'; return whenReady(function () { if (/^#\/account/.test(location.hash)) P.viewAccount(app); }); }
    if (!user || !profile) { location.hash = '#/login'; return; }
    var teacher = profile.role === 'teacher';
    app.innerHTML = '<h1>' + esc(T(L.accountH)) + '</h1>' +
      '<div class="card acct-me"><p>' + esc(T(L.signedAs)) + ' <b class="ltr">' + esc(profile.username) + '</b>' + (profile.grp ? ' · ' + esc(T(L.group)) + ' <b>' + esc(profile.grp) + '</b>' : '') + '</p><p class="muted">' + esc(T(L.saved)) + '</p>' +
      '<div class="acct-acts"><a class="btn ghost" href="#/progress">' + esc(T(L.myProgress)) + '</a>' + (teacher ? '<a class="btn ghost" href="#/class">' + esc(T(L.classLink)) + '</a>' : '') + '<button type="button" class="btn ghost" id="acct-out">' + esc(T(L.logout)) + '</button></div></div>' +
      (!teacher && !profile.pw_changed ? '<p class="callout">' + esc(T(L.tip)) + '</p>' : '') +
      '<form class="card acct-form" id="acct-f-pass"><h2>' + esc(T(L.passH)) + '</h2>' + field(L.passNew, 'acct-p1', 'password', '', 'new-password') + field(L.passAgain, 'acct-p2', 'password', '', 'new-password') +
      '<div class="acct-acts"><button type="submit" class="btn">' + esc(T(L.save)) + '</button></div><p id="acct-pass-msg" class="acct-msg" role="status"></p></form>' +
      '<form class="card acct-form" id="acct-f-user"><h2>' + esc(T(L.userH)) + '</h2><p class="muted">' + esc(T(L.userLead)) + '</p>' + field(L.user, 'acct-u', 'text', profile.username, 'username') +
      '<div class="acct-acts"><button type="submit" class="btn">' + esc(T(L.save)) + '</button></div><p id="acct-user-msg" class="acct-msg" role="status"></p></form>' +
      '<form class="card acct-form" id="acct-f-name"><h2>' + esc(T(L.nameH)) + '</h2><p class="muted">' + esc(T(L.nameLead)) + '</p><label class="vf-f"><span>' + esc(T(L.nameH)) + '</span><input type="text" id="acct-n" maxlength="60" autocomplete="name" value="' + esc(profile.display_name || '') + '"></label>' +
      '<div class="acct-acts"><button type="submit" class="btn">' + esc(T(L.save)) + '</button></div><p id="acct-name-msg" class="acct-msg" role="status"></p></form>';
    document.getElementById('acct-out').addEventListener('click', function () { signOut().then(function () { location.hash = '#/'; }); });
    function rpc(args, msgId, after) {
      say(msgId, L.wait, true);
      sb.rpc('update_my_profile', args).then(function (r) {
        if (r.error) return say(msgId, errOf(r.error));
        profile = r.data; chrome(); say(msgId, L.done, true); if (after) after();
      }, function () { say(msgId, L.offline); });
    }
    document.getElementById('acct-f-user').addEventListener('submit', function (e) {
      e.preventDefault();
      var v = document.getElementById('acct-u').value.trim();
      if (!/^[A-Za-z0-9_.א-ת-]{3,30}$/.test(v)) return say('acct-user-msg', L.eUser);
      rpc({ p_username: v }, 'acct-user-msg');
    });
    document.getElementById('acct-f-name').addEventListener('submit', function (e) { e.preventDefault(); rpc({ p_display_name: document.getElementById('acct-n').value }, 'acct-name-msg'); });
    document.getElementById('acct-f-pass').addEventListener('submit', function (e) {
      e.preventDefault();
      var a = document.getElementById('acct-p1').value, b = document.getElementById('acct-p2').value;
      if (a.length < 6) return say('acct-pass-msg', L.eShort);
      if (a !== b) return say('acct-pass-msg', L.eMatch);
      say('acct-pass-msg', L.wait, true);
      sb.auth.updateUser({ password: a }).then(function (r) {
        if (r.error) return say('acct-pass-msg', errOf(r.error));
        document.getElementById('acct-p1').value = document.getElementById('acct-p2').value = '';
        rpc({ p_pw_changed: true }, 'acct-pass-msg', function () { var c = app.querySelector('.callout'); if (c) c.remove(); });
      }, function () { say('acct-pass-msg', L.offline); });
    });
  };

  /* a student's numbers, worked out from their saved data the same way the site does it for the visitor */
  function stats(data) {
    var les = (data && data['pico.lessons']) || {}, quiz = (data && data['pico.quiz']) || {}, done = 0, right = 0, answered = 0;
    function answeredN(key) { var r = quiz[key]; return r && r.a ? Object.keys(r.a).length : 0; }
    P.lessons.forEach(function (l) {
      var s = les[l.id] || {}, all = true, i;
      for (i = 0; i < l.steps.length; i++) if (!(s.steps && s.steps[i])) all = false;
      if (s.done === true || (s.done !== false && all && answeredN('lesson:' + l.id) >= (l.quiz || []).length)) done++;
    });
    function add(key, items) { if (items && items.length && quiz[key]) { var sc = P.quiz.score(items, quiz[key]); right += sc.right; answered += sc.done; } }
    P.lessons.forEach(function (l) { add('lesson:' + l.id, l.quiz); });
    P.basics.forEach(function (c) { add('basics:' + c.id, c.quiz); });
    P.interfaces.forEach(function (it) { add('iface:' + it.id, it.quiz); });
    if (P.trackQuizItems) P.tracks.forEach(function (t) { add('track:' + t.id, P.trackQuizItems(t.id)); });
    return { done: done, right: right, answered: answered };
  }

  P.viewClass = function (app) {
    app.className = 'page';
    if (!ready) { app.innerHTML = '<p class="muted">' + esc(T(L.loading)) + '</p>'; return whenReady(function () { if (/^#\/class/.test(location.hash)) P.viewClass(app); }); }
    if (!user || !profile) { location.hash = '#/login'; return; }
    if (profile.role !== 'teacher') { app.innerHTML = '<h1>' + esc(T(L.classH)) + '</h1><p class="callout">' + esc(T(L.noRight)) + '</p>'; return; }
    app.innerHTML = '<h1>' + esc(T(L.classH)) + '</h1><p class="lead">' + esc(T(L.classLead)) + '</p><div id="acct-class"><p class="muted">' + esc(T(L.loading)) + '</p></div><p id="acct-class-msg" class="acct-msg" role="status"></p>';
    Promise.all([sb.from('profiles').select('*').eq('role', 'student').order('username'), sb.from('progress').select('user_id,data,updated_at')]).then(function (res) {
      var box = document.getElementById('acct-class');
      if (!box) return;
      if (res[0].error || res[1].error) { box.innerHTML = '<p class="callout">' + esc(T(L.offline)) + '</p>'; return; }
      var byUser = {}, groups = {}, loc = P.lang() === 'he' ? 'he-IL' : 'en-GB';
      res[1].data.forEach(function (r) { byUser[r.user_id] = r.data; });
      res[0].data.forEach(function (p) { (groups[p.grp || ''] = groups[p.grp || ''] || []).push(p); });
      box.innerHTML = Object.keys(groups).sort().map(function (g) {
        return '<h2>' + (g ? esc(T(L.group)) + ' ' + esc(g) : esc(T(L.noGroup))) + ' <span class="muted">(' + groups[g].length + ')</span></h2><div class="tbl-wrap card" style="padding:8px 12px"><table class="tbl"><thead><tr><th>' +
          [L.cUser, L.cName, L.cLessons, L.cQuiz, L.cSeen, L.cPw].map(function (h) { return esc(T(h)); }).join('</th><th>') + '</th><th></th></tr></thead><tbody>' +
          groups[g].map(function (p) {
            var s = stats(byUser[p.user_id]);
            return '<tr><td class="ltr">' + esc(p.username) + '</td><td>' + esc(p.display_name || '') + '</td><td class="ltr">' + s.done + ' / ' + P.lessons.length + '</td><td class="ltr">' + s.right + ' / ' + s.answered + '</td><td>' +
              (p.last_seen ? esc(new Date(p.last_seen).toLocaleString(loc, { dateStyle: 'short', timeStyle: 'short' })) : esc(T(L.never))) + '</td><td>' + esc(T(p.pw_changed ? L.pwOwn : L.pwFirst)) +
              '</td><td><button type="button" class="btn ghost small" data-reset="' + esc(p.user_id) + '">' + esc(T(L.reset)) + '</button></td></tr>';
          }).join('') + '</tbody></table></div>';
      }).join('');
    }, function () { var box = document.getElementById('acct-class'); if (box) box.innerHTML = '<p class="callout">' + esc(T(L.offline)) + '</p>'; });
    app.onclick = function (e) {
      var b = e.target.closest && e.target.closest('[data-reset]');
      if (!b) return;
      var pw = window.prompt(T(L.resetAsk));
      if (pw === null) return;
      if (pw.length < 6) return say('acct-class-msg', L.eShort);
      sb.rpc('reset_student_password', { p_user: b.getAttribute('data-reset'), p_password: pw }).then(function (r) {
        if (r.error) return say('acct-class-msg', errOf(r.error));
        say('acct-class-msg', L.resetOk, true); P.viewClass(app);
      }, function () { say('acct-class-msg', L.offline); });
    };
  };

  P.account = { chrome: chrome, signIn: signIn, signOut: signOut, user: function () { return profile; }, sync: push };
  start();
})(window.PICO);
