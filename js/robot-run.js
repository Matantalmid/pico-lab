/* The robot workshop: "The program". The real program 3 runs here line by line, with a remote on the screen.
   P.robotRunRules   the main loop of the program, worked out exactly as robot-code.js writes it, and what it writes to the pins. No drawing
   P.robotRun(cx)    the view, for robot-lab.js
   Progress: the field `r` of pico.robot.lab = { task: 1 } */
(function (P) {
  'use strict';
  var E = P.robotElec, B = function (he, en) { return { he: he, en: en }; };

  /* ================= the program ================= */
  /* the lines of the main loop. k: its name in a pass, m: how to find it in the text, t: what it does, in plain words */
  var LINES = [
    ['while', /^while True:/, B('חוזרים על כל מה שכאן שוב ושוב, כ-50 פעם בשנייה, עד שמכבים.', 'Everything here is repeated again and again, about 50 times a second, until the power goes off.')],
    ['dog', /^dog\.feed/, B('שומר ראש: אם התוכנית נתקעת ולא מגיעה לשורה הזו שנייה שלמה, ה-Pico מתאפס והמנועים נעצרים.', 'A guard: if the program hangs and does not reach this line for a whole second, the Pico restarts and the motors stop.')],
    ['upd', /^remote\.update/, B('קוראים את ההודעה האחרונה שהגיעה מהמקלט.', 'Read the last message that came from the receiver.')],
    ['arm', /^if not remote\.armed/, B('האם אין אות מהשלט, או שמתג החימוש כבוי? אם כן, נכנסים לשורות שמתחת ועוצרים.', 'Is there no signal, or is the arming switch off? If so, go into the lines below and stop.')],
    ['no', /^ready = False/, B('זוכרים שעוד לא מוכנים. אחרי כל עצירה מתחילים שוב עם סטיק באמצע.', 'Remember that we are not ready. After every stop we start again with the stick in the middle.')],
    ['stop', /^stop\(\)/, B('כותבים 0 לכל המנועים, מיד.', 'Write 0 to every motor, at once.')],
    ['elif', /^elif not ready/, B('המתג חמוש, אבל עוד לא התחלנו. קודם בודקים את הסטיק.', 'The switch is armed, but we have not started yet. First check the stick.')],
    ['mid', /^if remote\.stick\(CH_GO\) == 0/, B('הסטיק באמצע בשני הכיוונים? רק אז מותר להתחיל, כדי שהרובוט לא יקפוץ.', 'Is the stick in the middle both ways? Only then may we start, so that the robot does not jump.')],
    ['yes', /^ready = True/, B('מעכשיו מותר לנסוע.', 'From now on driving is allowed.')],
    ['each', /^for m in active/, B('עוברים על כל המנועים, אחד אחרי השני.', 'Go over all the motors, one after the other.')],
    ['en', /^m\.enable/, B('מרשים לבקר לעבוד.', 'Allow the driver to work.')],
    ['else', /^else:/, B('יש אות, המתג חמוש והתחלנו: נוסעים.', 'There is a signal, the switch is armed and we have started: drive.')],
    ['for', /^for i, want in/, B('targets() מחשבת כמה מהירות צריך כל צד. עוברים על הצדדים אחד אחד.', 'targets() works out how much speed each side needs. Go over the sides one by one.')],
    ['want', /^want \*= MAX_SPEED/, B('מקטינים לפי המהירות המרבית. כשהיא 0.4, סטיק עד הסוף נותן 40%.', 'Scale down by the top speed. When it is 0.4, a full stick gives 40%.')],
    ['step', /^step = RAMP/, B('כמה מותר לשנות בכל סיבוב: מעט כשמאיצים, פי 3 כשמאטים.', 'How much may change in every pass: a little when speeding up, 3 times as much when slowing down.')],
    ['now', /^now\[i\] \+=/, B('מתקדמים צעד אחד אל המהירות הרצויה, ולא קופצים אליה.', 'Move one step towards the wanted speed, and do not jump to it.')],
    ['speed', /^active\[i\]\.speed/, B('כותבים לפינים את המהירות ואת הכיוון. מכאן זה כבר חשמל.', 'Write the speed and the direction to the pins. From here on it is electricity.')],
    ['led', /^led\.value\(ready\)/, B('הנורית שעל ה-Pico דולקת כשמותר לנסוע.', 'The light on the Pico is on when driving is allowed.')],
    ['sleep', /^time\.sleep_ms\(20\)/, B('מחכים 20 אלפיות שנייה, ומתחילים מההתחלה.', 'Wait 20 milliseconds, and start from the top.')]
  ];
  /* the main loop as it is written in the program of this design: [{ s: the line, k, t }] */
  function loop(d, A, T) {
    var r = P.robotCode.program(d, A, 3, T); if (!r.text) return null;
    var all = r.text.split('\n'), at = all.indexOf('while True:'), used = {}, out = [];
    all.slice(at).forEach(function (s) {
      if (!s) return; var x = s.trim(), hit = null;
      if (x[0] !== '#') LINES.some(function (l) { if (!used[l[0]] && l[1].test(x)) { hit = l; used[l[0]] = 1; return true; } return false; });
      out.push({ s: s, k: hit && hit[0], t: hit && hit[2] });
    });
    return { lines: out, map: r.map, whole: LINES.every(function (l) { return used[l[0]]; }) };
  }
  /* the remote and the memory of the program */
  function Sim(map) {
    var R = map.motors.filter(function (m) { return m.right; }), L = map.motors.filter(function (m) { return !m.right; }), active = R.concat(L);
    var s = { on: false, arm: false, go: 0, turn: 0, t: 0, last: -1e9, ch: [1500, 1500, 1500, 1500, 1000, 1500], ready: false, now: active.map(function () { return 0; }), en: false, max: 0.4, ramp: 0.02, active: active, nR: R.length, want: active.map(function () { return 0; }), why: 'sig', since: 0 };
    function alive() { return s.t - s.last < 100; }
    function stick(n) { var v = (s.ch[n - 1] - 1500) / 500; return Math.abs(v) < 0.06 ? 0 : Math.max(-1, Math.min(1, v)); }
    function zero() { s.now = s.now.map(function () { return 0; }); s.en = false; }
    /* one pass of the loop. -> the lines that ran, in their order */
    s.pass = function () {
      var run = ['while', 'dog', 'upd', 'arm'], was = s.why; s.t += 20;
      if (s.on) { s.ch[0] = Math.round(1500 + 500 * s.turn); s.ch[1] = Math.round(1500 + 500 * s.go); s.ch[4] = s.arm ? 2000 : 1000; s.last = s.t; }
      if (!(alive() && s.ch[4] > 1700)) { s.ready = false; zero(); s.why = !alive() ? 'sig' : 'arm'; run.push('no', 'stop'); s.want = s.now.slice(); }
      else if (!s.ready) {
        run.push('elif', 'mid'); s.why = 'mid'; s.want = s.now.slice();
        if (stick(2) === 0 && stick(1) === 0) { s.ready = true; s.en = true; s.why = 'go'; run.push('yes', 'each', 'en'); for (var q = 1; q < active.length; q++) run.push('each', 'en'); }
      } else {
        s.why = 'go'; run.push('else');
        var go = stick(2), turn = stick(1), r = go - turn, l = go + turn, big = Math.max(1, Math.abs(r), Math.abs(l));
        s.side = [r / big, l / big];
        active.forEach(function (m, i) {
          var want = (i < s.nR ? r : l) / big * s.max, step = Math.abs(want) > Math.abs(s.now[i]) ? s.ramp : s.ramp * 3;
          s.now[i] += Math.max(-step, Math.min(step, want - s.now[i])); if (Math.abs(s.now[i]) < 1e-9) s.now[i] = 0; s.want[i] = want; run.push('for', 'want', 'step', 'now', 'speed');
        });
      }
      s.since = s.why === was ? s.since + 20 : 0;
      run.push('led', 'sleep'); return run;
    };
    /* what the pins of the Pico carry now: [{ io, to: [part, terminal]?, as: 'pwm' | 'dir' | 'en', v }] */
    s.pins = function () {
      var out = []; active.forEach(function (m, i) {
        var v = m.flip ? -s.now[i] : s.now[i], a = Math.min(1, Math.abs(v));
        if (m.dual) { out.push({ io: m.dir, m: m, as: 'dir', v: v >= 0 && s.en ? 1 : s.en ? 0 : dirAt(m) }); out.push({ io: m.pwm[0], m: m, as: 'pwm', v: a }); if (s.en) m._d = v >= 0 ? 1 : 0; }
        else { m.en.forEach(function (io) { out.push({ io: io, m: m, as: 'en', v: s.en ? 1 : 0 }); }); out.push({ io: m.pwm[0], m: m, as: 'pwm', way: 1, v: v >= 0 ? a : 0 }); out.push({ io: m.pwm[1], m: m, as: 'pwm', way: -1, v: v >= 0 ? 0 : a }); }
      });
      return out;
    };
    function dirAt(m) { return 1; }                          // stop() writes speed(0), and speed(0) sets the direction to 1
    /* the same for robot-volt.js: only the way each motor is told to turn */
    s.by = function () { var o = {}; if (s.en) o.en = 1; active.forEach(function (m, i) { var v = m.flip ? -s.now[i] : s.now[i]; o[m.id] = Math.abs(v) < 0.015 ? 0 : v > 0 ? 0.4 : -0.4; }); return o; };
    s.moving = function () { return s.now.some(function (v) { return Math.abs(v) > 0.05; }); };
    return s;
  }
  /* things to try. ok(s, mem): done. mem: what was seen on the way */
  function tasks(map) {
    var two = map.motors.some(function (m) { return m.right; }) && map.motors.some(function (m) { return !m.right; }), dual = map.motors[0] && map.motors[0].dual, out = [];
    function put(k, t, why, ok) { out.push({ k: k, t: t, why: why, ok: ok }); }
    put('arm', B('הדליקו את השלט, והעבירו את המתג ל"חמוש". עקבו אחרי השורות שנדלקות.', 'Switch the remote on, and set the switch to "armed". Watch the lines that light up.'), B('התוכנית יצאה מהחלק שעוצר, בדקה שהסטיק באמצע, ועברה לחלק שנוסע. הנורית על ה-Pico נדלקה.', 'The program left the part that stops, checked that the stick is in the middle, and moved to the part that drives. The light on the Pico came on.'), function (s) { return s.ready; });
    put('go', B('דחפו את הסטיק עד הסוף קדימה. כמה אחוזים נכתבים לפין של המהירות?', 'Push the stick all the way forward. What percentage is written to the speed pin?'), B('הסטיק ביקש 100%, ו-MAX_SPEED הקטין ל-40%. המספר עלה בהדרגה בגלל RAMP, כדי שהרובוט לא יקפוץ.', 'The stick asked for 100%, and MAX_SPEED cut it to 40%. The number rose gradually because of RAMP, so that the robot does not jump.'), function (s) { return s.go > 0.9 && s.now.length && s.now.every(function (v) { return v > s.max * 0.95; }); });
    put('back', B('סעו אחורה. איזה פין השתנה?', 'Drive back. Which pin changed?'), dual ? B('פין הכיוון עבר מ-1 ל-0. המהירות תמיד חיובית, והכיוון הוא פין נפרד.', 'The direction pin went from 1 to 0. The speed is always positive, and the direction is a pin of its own.') : B('הפין של קדימה ירד ל-0, והפין של אחורה קיבל את המהירות. לבקר הזה יש פין לכל כיוון.', 'The forward pin went to 0, and the back pin got the speed. This driver has a pin for each way.'), function (s) { return s.now.length && s.now.every(function (v) { return v < -0.1; }); });
    if (two) put('spin', B('סובבו את הרובוט במקום: הסטיק הצידה, בלי קדימה.', 'Turn the robot on the spot: the stick sideways, with no forward.'), B('הפונקציה targets() נתנה לצד אחד go + turn ולשני go - turn. כשאין go, הצדדים מקבלים מספרים הפוכים, והרובוט מסתובב כמו טנק.', 'The function targets() gave one side go + turn and the other go - turn. With no go the sides get opposite numbers, and the robot turns like a tank.'), function (s) { var a = s.now[0], b = s.now[s.now.length - 1]; return a * b < -0.01 && Math.abs(a + b) < 0.05; });
    put('hold', B('כבו את החימוש, דחפו את הסטיק קדימה, ורק אז חמשו. למה הרובוט לא זז?', 'Disarm, push the stick forward, and only then arm. Why does the robot not move?'), B('התוכנית עומדת ב-elif: היא מחכה שהסטיק יחזור לאמצע. ככה הרובוט לא קופץ ברגע שמחמשים.', 'The program stands at the elif: it waits for the stick to return to the middle. So the robot does not jump the moment it is armed.'), function (s) { return s.why === 'mid' && s.since >= 400 && s.arm && Math.abs(s.go) > 0.3; });
    put('lost', B('סעו, וכבו את השלט באמצע הנסיעה.', 'Drive, and switch the remote off on the way.'), B('עברו 100 אלפיות השנייה בלי הודעה, ולכן armed() ענתה "לא", והתוכנית קראה ל-stop(). אף אחד לא לחץ על כלום.', 'A hundred milliseconds passed with no message, so armed() answered "no", and the program called stop(). Nobody pressed anything.'), function (s, mem) { if (s.on && s.moving()) mem.drove = 1; if (s.on && !s.moving()) mem.drove = 0; return !!mem.drove && !s.on && !s.moving(); });
    put('max', B('שנו את MAX_SPEED ל-0.7, ובדקו מה יוצא בסטיק מלא.', 'Change MAX_SPEED to 0.7, and see what a full stick gives.'), B('שיניתם מספר אחד, וכל הרובוט מתנהג אחרת. במציאות מתחילים ב-0.2 ומעלים רק אחרי שהכול נבדק.', 'You changed one number, and the whole robot behaves differently. In reality start with 0.2, and raise it only after everything was tested.'), function (s) { return Math.abs(s.max - 0.7) < 0.01 && s.now.some(function (v) { return Math.abs(v) > 0.68; }); });
    return out;
  }
  P.robotRunRules = { LINES: LINES, loop: loop, Sim: Sim, tasks: tasks };

  /* ================= the view ================= */
  var L = {
    h: B('התוכנית חיה', 'The live program'), t: B('זו התוכנית האמיתית של הרובוט, והיא רצה עכשיו. הזיזו את השלט, וראו איזו שורה עובדת ומה יוצא לפינים.', 'This is the real program of the robot, and it is running now. Move the remote, and see which line works and what goes to the pins.'),
    remote: B('שלט', 'Remote'), on: B('דלוק', 'On'), off: B('כבוי', 'Off'), sw: B('מתג חימוש', 'Arming switch'), armed: B('חמוש', 'Armed'), safe: B('כבוי', 'Off'), stick: B('סטיק', 'Stick'), up: B('קדימה', 'forward'), down: B('אחורה', 'back'),
    now: B('מה התוכנית עושה עכשיו', 'What the program does now'),
    why: { sig: B('אין אות מהשלט. התוכנית עוצרת את המנועים, שוב ושוב.', 'No signal from the remote. The program stops the motors, again and again.'), arm: B('יש אות, אבל מתג החימוש כבוי. המנועים נשארים עצורים.', 'There is a signal, but the arming switch is off. The motors stay stopped.'), mid: B('חמוש, אבל הסטיק לא באמצע. מחכים שהוא יחזור.', 'Armed, but the stick is not in the middle. Waiting for it to return.'), go0: B('מוכן לנסיעה. הסטיק באמצע, והמהירות 0.', 'Ready to drive. The stick is in the middle, and the speed is 0.'), up: B('מאיצים בהדרגה אל המהירות שהסטיק ביקש.', 'Speeding up gradually to the speed that the stick asked for.'), down: B('מאטים אל המהירות שהסטיק ביקש.', 'Slowing down to the speed that the stick asked for.'), go: B('נוסעים במהירות קבועה.', 'Driving at a steady speed.') },
    code: B('הלב של התוכנית', 'The heart of the program'), codeT: B('השורות הצהובות רצות עכשיו. לחצו על שורה, ותקבלו הסבר.', 'The yellow lines are running now. Tap a line for an explanation.'), pins: B('מה נכתב לפינים', 'What is written to the pins'), dir: B('כיוון', 'direction'), spd: B('מהירות', 'speed'), ena: B('הפעלה', 'enable'), fwd: B('קדימה', 'forward'), back: B('אחורה', 'back'),
    slow: B('🐢 שורה אחרי שורה', '🐢 Line by line'), fast: B('🐇 מהירות רגילה', '🐇 Normal speed'), slowT: B('עכשיו התוכנית רצה לאט, והסטיק נשאר איפה ששמתם אותו.', 'Now the program runs slowly, and the stick stays where you put it.'), vars: B('שנו מספר בתוכנית', 'Change a number in the program'), maxT: B('המהירות המרבית', 'The top speed'), rampT: B('כמה מהר מאיצים', 'How fast it speeds up'),
    tasks: B('נסו בעצמכם', 'Try it yourself'), task: B('ניסיון', 'Try'), of: B('מתוך', 'of'), next: B('לניסיון הבא', 'To the next one'), all: B('ניסיתם הכול. עכשיו אתם יודעים מה הרובוט "חושב" בכל רגע.', 'You tried everything. Now you know what the robot "thinks" at every moment.'), full: B('לתוכנית המלאה', 'To the full program'), led: B('נורית ב-Pico', 'Light on the Pico'), drag: B('גררו את העיגול. אפשר גם עם חיצי המקלדת.', 'Drag the circle. The arrow keys work too.')
  };
  P.robotRun = function (cx) {
    var S = cx.S, W = cx.W, T = cx.T, esc = cx.esc, btn = cx.btn, store = cx.store, h = cx.h, saved = cx.saved, g = null, timer = 0, then = 0, snd = P.robotSound;
    saved.r = saved.r || {};
    function make() {
      var l = loop(store.d, store.A, T); g = l && { base: store.d, l: l, s: Sim(l.map), mem: {}, ts: tasks(l.map), slow: false, line: null, sig: '', ran: [], at: 0, ok: null, lang: T(L.h), out: null };
      if (g) { g.task = (g.ts.filter(function (t) { return !saved.r[t.k]; })[0] || { k: null }).k; }
    }
    function live() { if (!g || g.base !== store.d || g.lang !== T(L.h)) make(); return g; }
    function cur() { return g.ts.filter(function (t) { return t.k === g.task; })[0]; }
    function pct(v) { return Math.round(v * 100) + '%'; }
    function mood() { var s = g.s; if (s.why !== 'go') return s.why; var w = Math.max.apply(null, s.want.map(Math.abs).concat([0])), gap = 0, slow = false; s.now.forEach(function (v, i) { var q = Math.abs(s.want[i] - v); if (q > gap) { gap = q; slow = Math.abs(s.want[i]) < Math.abs(v) || s.want[i] * v < 0; } }); return gap > 0.012 ? (slow ? 'down' : 'up') : w < 0.005 ? 'go0' : 'go'; }

    /* ---------- pieces ---------- */
    function pad() { var s = g.s; return '<div class="lr-pad" tabindex="0" role="slider" aria-label="' + T(L.stick) + '" aria-valuetext="' + pct(s.go) + '"><small>▲</small><small>▼</small><i style="transform:translate(' + (s.turn * 38).toFixed(1) + 'px,' + (-s.go * 38).toFixed(1) + 'px)"></i></div>'; }
    function flips() { var s = g.s; return '<div class="lr-sw">' + [['on', L.remote, s.on, s.on ? L.on : L.off], ['arm', L.sw, s.arm, s.arm ? L.armed : L.safe]].map(function (q) { return '<button type="button" class="lb-tile' + (q[2] ? ' on' : '') + '" data-lrs="' + q[0] + '"><small>' + T(q[1]) + '</small><b>' + T(q[3]) + '</b></button>'; }).join('') + '</div>'; }
    function pinRows() {
      return g.s.pins().map(function (p) {
        var part = store.d.parts.filter(function (x) { return x.id === p.m.id; })[0], what = p.as === 'dir' ? L.dir : p.as === 'en' ? L.ena : L.spd, extra = p.as === 'pwm' && p.way ? ' ' + T(p.way > 0 ? L.fwd : L.back) : '';
        return '<li' + (p.v && (p.as !== 'dir' || g.s.moving()) ? ' class="on"' : '') + '><b class="ltr">GP' + p.io + '</b><span>' + esc(T(E.nameOf(store.d, part))) + ', ' + T(what) + extra + '</span>' + (p.as === 'pwm' ? '<u><s style="width:' + pct(p.v) + '"></s></u><em class="ltr">' + pct(p.v) + '</em>' : '<em class="ltr">' + p.v + '</em>') + '</li>';
      }).join('') + '<li' + (g.s.ready ? ' class="on"' : '') + '><b class="ltr">LED</b><span>' + T(L.led) + '</span><em class="ltr">' + (g.s.ready ? 1 : 0) + '</em></li>';
    }
    function codeHtml() {
      return '<div class="lr-code" dir="ltr">' + g.l.lines.map(function (q, i) {
        var c = /#/.test(q.s) ? q.s.indexOf('#') : -1, txt = c >= 0 ? esc(q.s.slice(0, c)) + '<i dir="auto">' + esc(q.s.slice(c)) + '</i>' : esc(q.s);
        return (q.k ? '<button type="button" data-lrl="' + i + '" data-k="' + q.k + '">' + txt + '</button>' : '<span class="rem">' + txt + '</span>') + (g.line === i && q.t ? '<p dir="' + (P.lang() === 'en' ? 'ltr' : 'rtl') + '">' + T(q.t) + '</p>' : '');
      }).join('') + '</div>';
    }
    function taskHtml() {
      var t = cur(), i = g.ts.indexOf(t); if (!t) return '<p class="expect">' + T(L.all) + '</p>';
      var ok = g.ok === t.k, nx = g.ts.some(function (x) { return !saved.r[x.k]; });
      return '<div class="card lb-task' + (ok ? ' ok' : '') + '"><small class="muted">' + T(L.task) + ' ' + (i + 1) + ' ' + T(L.of) + ' ' + g.ts.length + '</small><p><b>' + T(t.t) + '</b></p>' + (ok ? '<p class="expect">✔ ' + T(t.why) + '</p><div class="rf-acts">' + (nx ? btn('data-lrt="next"', T(L.next), 'btn small') : btn('data-wview="home"', T(P.robotWireText.allLabs), 'btn small')) + '</div>' : '') + '</div>';
    }
    function step(k, label, v, attr) { return '<div class="lr-var"><span><b class="ltr">' + k + ' = ' + v + '</b><small>' + T(label) + '</small></span>' + btn('data-lrv="' + attr + '|-1" aria-label="−"', '−', 'btn ghost') + btn('data-lrv="' + attr + '|1" aria-label="+"', '+', 'btn ghost') + '</div>'; }
    function html() {
      if (!live()) return '<p class="callout">' + T(P.robotWireText.noProg) + '</p>';
      if (!timer) { then = performance.now(); timer = setInterval(beat, 40); }
      return '<div class="lr">' + '<div class="lr-top">' + pad() + '<div>' + flips() + '<p class="lr-now" data-lr="now">' + T(L.why[mood()]) + '</p></div></div>' + (Object.keys(saved.r).length ? '' : '<p class="muted lb-small">' + T(L.t) + '</p>') + '<div data-lr="task">' + taskHtml() + '</div>' + (g.slow ? '<p class="rw-note">' + T(L.slowT) + '</p>' : '') +
        '<h3>' + T(L.code) + '</h3><p class="muted lb-small">' + T(L.codeT) + '</p><div data-lr="code">' + codeHtml() + '</div><div class="rf-acts">' + btn('data-lr1="slow"', T(g.slow ? L.fast : L.slow)) + btn('data-wview="code"', T(L.full)) + '</div><h3>' + T(L.pins) + '</h3><ul class="lr-pins" data-lr="pins">' + pinRows() + '</ul>' +
        '<h3>' + T(L.vars) + '</h3>' + step('MAX_SPEED', L.maxT, g.s.max.toFixed(1), 'max') + step('RAMP', L.rampT, g.s.ramp.toFixed(3).replace(/0$/, ''), 'ramp') +
        '<h3>' + T(L.tasks) + ' <small class="muted ltr">' + g.ts.filter(function (t) { return saved.r[t.k]; }).length + '/' + g.ts.length + '</small></h3><ul class="rw-list">' + g.ts.map(function (t) { return '<li><button type="button" data-lrt="' + t.k + '"' + (t.k === g.task ? ' class="on"' : '') + '>' + (saved.r[t.k] ? '<i class="rw-ok">✔</i>' : '<i class="rb-no"></i>') + '<span>' + T(t.t) + '</span></button></li>'; }).join('') + '</ul><p class="muted lb-small">' + T(L.drag) + '</p></div>';
    }

    /* ---------- the beat: the program runs, and only what changed is written again. The panel itself stays, so the stick is not dropped ---------- */
    function node(k) { return document.querySelector('.lr [data-lr="' + k + '"]'); }
    function put(k, html) { var n = node(k); if (n && n._h !== html) { n.innerHTML = html; n._h = html; } }
    function mark(set, one) { var n = node('code'); if (n) n.querySelectorAll('[data-k]').forEach(function (b) { var k = b.getAttribute('data-k'); b.className = one ? (k === one ? 'at' : '') : set[k] ? 'run' : ''; }); }
    function beat() {
      if (!W.on || W.view !== 'run' || !document.querySelector('.lr') || !g || g.base !== store.d) { clearInterval(timer); timer = 0; store.motorPhase = null; return; }
      var t = performance.now(), n = Math.min(12, Math.floor((t - then) / 20)); if (document.hidden) { then = t; return; }
      if (g.slow) { if (t - then < 420) return; then = t; if (!g.ran.length || g.at >= g.ran.length) { g.ran = g.s.pass(); g.at = 0; } mark(null, g.ran[g.at++]); g.set = ''; after(); return; }
      if (n < 1) return; then += n * 20; if (t - then > 400) then = t;
      var ran; while (n--) { ran = g.s.pass(); watch(); }
      var set = {}; ran.forEach(function (k) { set[k] = 1; }); var key = Object.keys(set).join(); if (key !== g.set) { g.set = key; mark(set); }
      after();
    }
    function watch() {
      if (!!g.s.ready !== !!g.lit) { g.lit = !!g.s.ready; snd.play(g.lit ? 'wake' : 'sleep', 0.05); }       // the light on the Pico: the program lets it drive, or stopped by itself
      var c = cur(); if (c && !g.ok && c.ok(g.s, g.mem)) { g.ok = c.k; saved.r[c.k] = 1; cx.keep(); g.fresh = 1; snd.play('good', 0.35); }
    }
    function after() {
      watch(); if (g.fresh) { g.fresh = 0; put('task', taskHtml()); }
      put('now', T(L.why[mood()])); put('pins', pinRows());
      /* the model: the wires are drawn again only when a motor starts, stops or turns round */
      var by = g.s.by(), sig = JSON.stringify([by, g.s.on]), sp = {}; g.s.active.forEach(function (m, i) { var v = m.flip ? -g.s.now[i] : g.s.now[i]; sp[m.id] = Math.abs(v) < 0.004 ? 0 : v * 2.4; });
      if (sig !== g.sig) { g.sig = sig; S.sw.by = by; S.sw.coils = cx.now().coils; cx.forget(); h.wiring(); }
      store.motorPhase = store.motorPhase || {}; store.motorDir = Object.keys(sp).some(function (k) { return sp[k]; }) ? turned(sp) : null;
    }
    /* a command of + turns the motor the way robot-volt.js says */
    function turned(sp) { var r = cx.now().motors, o = {}; Object.keys(sp).forEach(function (k) { o[k] = r[k] ? Math.sign(r[k]) * Math.abs(sp[k]) : 0; }); return o; }

    /* ---------- the stick ---------- */
    function hold(e, el) {                              // from the middle of the pad as it stood when it was touched
      var x = (e.clientX - grab.x) / 38, y = (e.clientY - grab.y) / 38, k = Math.max(1, Math.hypot(x, y)); x /= k; y /= k;
      if (Math.abs(x) < 0.14) x = 0; if (Math.abs(y) < 0.14) y = 0; if (Math.abs(y) > 0.93) { y = Math.sign(y); } if (Math.abs(x) > 0.93) { x = Math.sign(x); }
      set(x, -y, el);
    }
    function set(turn, go, el) { g.s.turn = turn; g.s.go = go; var i = (el || document.querySelector('.lr-pad')).querySelector('i'); i.style.transform = 'translate(' + (turn * 38).toFixed(1) + 'px,' + (-go * 38).toFixed(1) + 'px)'; }
    var grab = null;
    function down(e) { var el = e.target.closest && e.target.closest('.lr-pad'); if (!el || !g) return; e.preventDefault(); var r = el.getBoundingClientRect(); grab = { id: e.pointerId, el: el, x: r.left + r.width / 2, y: r.top + r.height / 2 }; hold(e, el); }
    function move(e) { if (grab && e.pointerId === grab.id) { e.preventDefault(); hold(e, grab.el); } }
    function up(e) { if (!grab || e.pointerId !== grab.id) return; var el = grab.el; grab = null; if (!g.slow) set(0, 0, el); }
    function key(e) { var el = e.target.closest && e.target.closest('.lr-pad'), k = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]; if (!el || !k || !g) return; e.preventDefault(); e.stopPropagation(); if (e.type === 'keydown') set(k[0], k[1], el); else if (!g.slow) set(0, 0, el); }
    if (!P._runPad) {                                   // one pair of ears for the whole page: the panel is written again and again
      P._runPad = {}; ['pointerdown', 'pointermove', 'pointerup', 'pointercancel'].forEach(function (n) { document.addEventListener(n, function (e) { P._runPad[n](e); }, { passive: false }); }); ['keydown', 'keyup'].forEach(function (n) { document.addEventListener(n, function (e) { P._runPad.key(e); }, true); });
    }
    P._runPad.pointerdown = down; P._runPad.pointermove = move; P._runPad.pointerup = P._runPad.pointercancel = up; P._runPad.key = key;

    return {
      html: html, name: '💻 ', title: L.h, runs: function () { return true; },
      done: function () { return live() ? g.ts.filter(function (t) { return saved.r[t.k]; }).length : 0; }, of: function () { return live() ? g.ts.length : 0; },
      open: function () { g = null; live(); grab = null; S.sw = V0(); S.wave = null; S.fx = null; cx.forget(); store.motorPhase = {}; },
      leave: function () { clearInterval(timer); timer = 0; store.motorPhase = null; g = null; },
      scene: function (r) { return { look: r.look, amps: r.amps }; },
      click: function (b) {
        var v = b.getAttribute('data-lrs'); if (v) { g.s[v] = !g.s[v]; snd.play(v === 'arm' ? 'flip' : g.s.on ? 'radioOn' : 'radioOff'); b.classList.toggle('on', g.s[v]); b.querySelector('b').textContent = T(v === 'on' ? (g.s.on ? L.on : L.off) : g.s.arm ? L.armed : L.safe); return true; }
        if ((v = b.getAttribute('data-lrl'))) { g.line = g.line === +v ? null : +v; var n = node('code'); if (n) { n.innerHTML = codeHtml(); g.set = ''; } return true; }
        if ((v = b.getAttribute('data-lrv'))) { var q = v.split('|'), s = g.s; if (q[0] === 'max') s.max = Math.round(Math.max(0.1, Math.min(1, s.max + 0.1 * q[1])) * 10) / 10; else { var rs = [0.005, 0.01, 0.02, 0.05, 0.1]; s.ramp = rs[Math.max(0, Math.min(4, rs.indexOf(s.ramp) + +q[1]))]; } var p = panel(); h.render(); panel(p); return true; }
        if ((v = b.getAttribute('data-lrt'))) { if (v === 'next') { var i = g.ts.indexOf(cur()), nx = g.ts.slice(i + 1).concat(g.ts.slice(0, i)).filter(function (t) { return !saved.r[t.k]; })[0]; v = nx ? nx.k : g.task; } g.task = v; g.ok = null; g.mem = {}; h.render(); h.top(); return true; }
        if (b.getAttribute('data-lr1') === 'slow') { g.slow = !g.slow; g.ran = []; g.set = ''; then = performance.now(); if (!g.slow) { g.s.go = g.s.turn = 0; } p = panel(); h.render(); panel(p); return true; }
        return false;
      },
      _: { state: function () { return g; }, stick: function (x, y) { set(x, y); } }
    };
    function V0() { return P.robotVolt.stand(store.d, { breaker: true, estop: false, coil: true }); }
    /* the place in the panel is kept when it is written again */
    function panel(y) { var n = document.querySelector('.lr'), q = n && n.parentNode; while (q && q.scrollHeight <= q.clientHeight + 2 && q.parentElement) q = q.parentElement; if (q && y !== undefined) q.scrollTop = y; return q ? q.scrollTop : 0; }
  };
})(window.PICO);
