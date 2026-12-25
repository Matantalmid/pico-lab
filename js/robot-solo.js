/* The robot workshop: "Wire it alone". The parts stand on the plate with some of their wires, and the student joins the rest without help.
   P.robotSoloRules   what is missing at every level, what has to work, and what is wrong. No drawing: it is tested without a browser
   P.robotSolo(cx)    the view, for robot-lab.js
   Nothing is compared with a list of right answers. The design is switched on (robot-volt.js) and checked (robot-elec.js), so any wiring that works is right.
   Progress: the field `s` of pico.robot.lab = { level: 1 done, 2 done with no help } */
(function (P) {
  'use strict';
  var E = P.robotElec, V = P.robotVolt, B = function (he, en) { return { he: he, en: en }; };

  /* ================= the rules ================= */
  var LEVELS = [
    { k: 'five', st: [1], bench: [1, 5], n: B('5V ומינוס', '5 V and minus'), d: B('הממיר, ה-Pico, המקלט והבקר מקבלים מתח ומינוס.', 'The converter, the Pico, the receiver and the driver get their voltage and their minus.') },
    { k: 'sig', st: [0], n: B('פקודות', 'Commands'), d: B('המקלט מדבר עם ה-Pico, וה-Pico מדבר עם הבקר.', 'The receiver talks to the Pico, and the Pico to the driver.') },
    { k: 'power', st: [2, 3, 4], n: B('הכוח למנועים', 'Power for the motors'), d: B('הכבלים העבים, מה-XT90 ועד המנועים.', 'The thick cables, from the XT90 to the motors.') },
    { k: 'safe', st: [5], bench: null, n: B('מעגל הבטיחות', 'The safety circuit'), d: B('לחצן החירום, לחצן ההתנעה ושני הממסרים.', 'The emergency stop, the start button and the two relays.') },
    { k: 'all', st: [0, 1, 2, 3, 4, 5], n: B('הכול, מההתחלה', 'Everything, from nothing'), d: B('לוח בלי כבלים. זה המבחן לפני שנוגעים בכבלים אמיתיים.', 'A plate with no wires. This is the test before you touch real ones.') }
  ];
  function one(d, k) { return V.all(d, k)[0]; }
  function id(d, k) { var p = one(d, k); return p && p.id; }
  function levels(d) { var bench = !V.all(d, 'contactor').length; return LEVELS.filter(function (l) { return !(bench && l.bench === null); }).map(function (l) { return { k: l.k, n: l.n, d: l.d, st: bench && l.bench ? l.bench : l.st }; }); }
  /* the wires that the student has to join at a level, in the order of the real assembly */
  function missing(d, G, lv) { var l = levels(d).filter(function (x) { return x.k === lv; })[0]; return E.steps(d, G).filter(function (s) { return l.st.indexOf(s.stage) >= 0; }).map(function (s) { return s.w; }); }
  function begin(d, G, lv) { var out = {}, n = V.copy(d); n.wseq = 1000 + (d.wires || []).length; missing(d, G, lv).forEach(function (w) { out[w.id] = 1; }); n.wires = n.wires.filter(function (w) { return !out[w.id]; }); n.wires.forEach(function (w) { w.given = 1; }); return n; }

  /* everything is switched on, one button after the other */
  function trial(d) {
    var s = V.stand(d, {}), r = {};
    function go(k, ch) { Object.keys(ch).forEach(function (q) { s[q] = ch[q]; }); r[k] = V.solve(d, s); s.coils = r[k].coils; }
    go('off', { breaker: false, estop: false }); go('up', { breaker: true, estop: true }); go('ready', { estop: false }); go('press', { start: true }); go('held', { start: false }); go('drive', { go: 1 }); go('stop', { estop: true }); go('free', { estop: false });
    return r;
  }
  function shut(d, r) { return V.all(d, 'contactor').some(function (p) { return r.coils[p.id]; }); }
  function gap(r, p, a, b) { return p ? r.at(p + '.' + a) - r.at(p + '.' + b) : 0; }
  function turns(r) { return Object.keys(r.motors).some(function (m) { return r.motors[m]; }); }

  /* what has to work. ok(d, r): true when it does. at: the parts that it is about, for the hint */
  function goals(d0, lv) {
    var out = [], bench = !one(d0, 'contactor'), buck = id(d0, 'buck'), pico = id(d0, 'pico'), rx = id(d0, 'receiver'), stop = id(d0, 'estop'), con = id(d0, 'contactor'), W = E.wiring(d0), drv = W.drivers.filter(function (q) { return q.motors.length; });
    function put(l, k, t, at, hint, ok) { if (lv === 'all' || lv === l) out.push({ k: k, t: t, at: at.filter(Boolean), hint: hint, ok: ok }); }
    if (bench || lv === 'all') put(bench ? 'five' : 'safe', 'conv', B('הממיר מקבל 24V', 'The converter gets 24 V'), [buck], bench ? B('הפלוס של הממיר בא ממפצל ה-24V, והמינוס שלו ממפצל המינוס של המנוע.', 'The plus of the converter comes from the 24 V splitter, and its minus from the minus splitter of the motor.') : B('הפלוס של הממיר בא מהנתיך של 5A דרך מפצל ה-24V, והמינוס שלו מפס המינוס.', 'The plus of the converter comes from the 5 A fuse through the 24 V splitter, and its minus from the negative busbar.'), function (d, r) { return gap(r.up, buck, 'INP', 'INM') > 15; });
    else put('five', 'conv', B('הממיר מקבל 24V', 'The converter gets 24 V'), [buck], B('הפלוס כבר מגיע אליו ממפצל ה-24V. חסר לו המינוס, מפס המינוס.', 'The plus already reaches it from the 24 V splitter. It lacks the minus, from the negative busbar.'), function (d, r) { return gap(r.up, buck, 'INP', 'INM') > 15; });
    put('five', 'pico', B('ה-Pico נדלק', 'The Pico wakes up'), [pico, buck], B('5V יוצא מהממיר אל מפצל ה-5V, וממנו אל VSYS (פין 39). הדרך חזרה: מ-GND של ה-Pico אל מפצל המינוס.', '5 V leaves the converter to the 5 V splitter, and from there to VSYS (pin 39). The way back: from a GND of the Pico to the minus splitter.'), function (d, r) { return !!r.up.on[pico]; });
    put('five', 'rx', B('המקלט נדלק', 'The receiver wakes up'), [rx], B('5V ממפצל ה-5V אל הפין + של i-BUS SERVO, ומינוס ממפצל המינוס אל הפין − שלידו.', '5 V from the 5 V splitter to the + pin of i-BUS SERVO, and minus from the minus splitter to the − pin beside it.'), function (d, r) { return !!r.up.on[rx]; });
    if (drv[0]) put('five', 'gnd', B('ל-Pico ולבקר יש מינוס משותף', 'The Pico and the driver share a minus'), [drv[0].id], B('פקודה היא מתח ביחס למינוס. הפין GND של הבקר מתחבר למפצל המינוס, כמו ה-Pico.', 'A command is a voltage against the minus. The GND pin of the driver joins the minus splitter, like the Pico.'), function (d) {
      var same = V.joined(d), g = ['P3', 'P8', 'P13', 'P18', 'P23', 'P28', 'P38'];
      return (d.wires || []).some(function (w) { return [w.a, w.b].some(function (e) { return e[0] === drv[0].id && e[1] === 'GND'; }); }) && g.some(function (t) { return same([pico, t], [drv[0].id, 'GND']); });
    });
    if (drv[0] && E.term(drv[0].p, 'VCC')) put('five', 'vcc', B('הבקר מקבל 5V לחלק החכם שלו', 'The driver gets 5 V for its logic'), [drv[0].id], B('VCC של הבקר מתחבר למפצל ה-5V.', 'VCC of the driver joins the 5 V splitter.'), function (d, r) { return gap(r.up, drv[0].id, 'VCC', 'GND') > 4; });
    put('sig', 'ibus', B('ה-Pico שומע את השלט', 'The Pico hears the remote'), [rx, pico], B('חוט אחד: מהפין S של i-BUS SERVO אל GP1, שיודע לקבל הודעות (RX).', 'One wire: from pin S of i-BUS SERVO to GP1, which can receive messages (RX).'), function (d) { return E.wiring(d).receivers.some(function (x) { return x.ibus.some(function (g) { return [1, 5, 9, 13, 17, 21].indexOf(g.io) >= 0; }); }); });
    drv.forEach(function (q) {
      var side = q.c.side, dual = !!q.c.dir;
      put('sig', 'cmd' + q.c.m[0], side ? B('הבקר מקבל פקודות לצד ' + side.he, 'The driver gets commands for the ' + side.en + ' side') : B('הבקר מקבל פקודות מהירות', 'The driver gets speed commands'), [q.id, pico],
        dual ? B('שני חוטים לכל צד: מהירות אל ' + q.c.pwm[0] + ', וכיוון אל ' + q.c.dir + '. כל אחד בא מפין GP משלו.', 'Two wires for each side: speed to ' + q.c.pwm[0] + ', and direction to ' + q.c.dir + '. Each comes from a GP pin of its own.') : B('שני חוטים: RPWM לסיבוב קדימה ו-LPWM לסיבוב אחורה. כל אחד בא מפין GP משלו.', 'Two wires: RPWM to turn forward and LPWM to turn back. Each comes from a GP pin of its own.'),
        function (d) { var x = E.wiring(d).drivers.filter(function (y) { return y.id === q.id && y.c.m[0] === q.c.m[0]; })[0], need = q.c.pwm.concat(q.c.dir ? [q.c.dir] : []), pins = need.map(function (t) { return x.s[t].io.length === 1 ? x.s[t].io[0].t : null; }); return pins.every(Boolean) && pins.filter(function (p, i) { return pins.indexOf(p) !== i; }).length === 0; });
      if (q.c.en.length) put('sig', 'en', B('אות ה-Enable עובר דרך לחצן החירום', 'The enable signal passes through the emergency stop'), [stop, q.id], B('מפין GP של ה-Pico אל C בלחצן, מ-NC אל המפצל הקטן, וממנו אל R_EN ואל L_EN.', 'From a GP pin of the Pico to C on the button, from NC to the small splitter, and from it to R_EN and L_EN.'), function (d, r) { var s = E.wiring(d).drivers.filter(function (y) { return y.id === q.id; })[0].s; return q.c.en.every(function (t) { return s[t].io.length; }) && !turns(r.stop); });
    });
    if (drv[0]) put('power', 'feed', B('24V מגיעים לבקר', '24 V reach the driver'), [drv[0].id], bench ? B('הפלוס: מ-XT90 (צד הרובוט) אל מפצל ה-24V, וממנו אל B+. המינוס: מ-XT90 אל מפצל המינוס של המנוע, וממנו אל B−.', 'Plus: from the XT90 (robot side) to the 24 V splitter, and from it to B+. Minus: from the XT90 to the minus splitter of the motor, and from it to B−.') : B('הפלוס: XT90 (צד הרובוט), מפסק, הממסר הגדול, B+. המינוס: XT90, פס המינוס, B−.', 'Plus: XT90 (robot side), breaker, contactor, B+. Minus: XT90, negative busbar, B−.'), function (d, r) { return gap(r.held, drv[0].id, 'BP', 'BM') > 15; });
    if (!bench) put('power', 'brk', B('המפסק מנתק את כל הרובוט', 'The breaker cuts the whole robot'), [id(d0, 'breaker')], B('הפלוס נכנס למפסק בהדק 1 ויוצא מהדק 2. אף כבל אחר לא עוקף אותו.', 'The plus enters the breaker at terminal 1 and leaves at terminal 2. No other cable goes round it.'), function (d, r) { return gap(r.up, id(d0, 'breaker'), '1', '2') < 1 && r.up.at(id(d0, 'breaker') + '.2') > 15 && r.off.at(id(d0, 'breaker') + '.2') < 1 && r.off.at(con + '.1') < 1 && r.off.at(drv[0].id + '.BP') < 1; });
    drv.forEach(function (q) {
      var m = q.motors[0], p = d0.parts.filter(function (x) { return x.id === m; })[0], n = E.nameOf(d0, p), out0 = p.out || 1, sure = bench;
      put('power', 'turn' + m, B(n.he + ' מסתובב קדימה', n.en + ' turns forward'), [m, q.id], bench ? B('M+ אל החוט האדום של המנוע, ו-M− אל השחור.', 'M+ to the red lead of the motor, and M− to the black one.') : B('שני חוטים מהיציאות ' + q.c.m.join(' ו-') + ' של הבקר: אחד דרך הנתיך של 20A אל המנוע, והשני ישר אליו. אם הוא מסתובב אחורה, מחליפים בין האדום לשחור.', 'Two wires from the outputs ' + q.c.m.join(' and ') + ' of the driver: one through the 20 A fuse to the motor, the other straight to it. If it turns back, swap the red and the black.'),
        function (d, r) { var g = r.drive.motors[m]; return !!g && (sure ? g > 0 : g === V0(d0, m)); });
    });
    var f20 = V.all(d0, 'fuse20');
    if (f20.length) put('power', 'f20', B('לכל מנוע יש נתיך', 'Every motor has a fuse'), f20.map(function (p) { return p.id; }), B('הנתיך של 20A יושב על אחד משני החוטים שבין הבקר למנוע.', 'The 20 A fuse sits on one of the two wires between the driver and the motor.'), function (d, r) { return turns(r.drive) && !E.check(d).some(function (c) { return c.key === 'noMot'; }) && drv.every(function (q) { return r.drive.motors[q.motors[0]]; }); });
    if (con) {
      var feed5 = id(d0, 'fuse');
      put('safe', 'f5', B('הנתיך של 5A מגן על החוטים הדקים', 'The 5 A fuse guards the thin wires'), [feed5], B('מהכניסה של הממסר הגדול (הדק 1) אל הנתיך של 5A, וממנו אל מפצל ה-24V. כל החוטים הדקים יוצאים מהמפצל.', 'From the input of the contactor (terminal 1) to the 5 A fuse, and from it to the 24 V splitter. All the thin wires leave from the splitter.'), function (d, r) { return gap(r.up, buck, 'INP', 'INM') > 15 && !E.check(d).some(function (c) { return c.key === 'nofuse'; }); });
      put('safe', 'start', B('לוחצים על ההתנעה, והממסר הגדול נסגר', 'Press start, and the contactor closes'), [id(d0, 'start'), id(d0, 'relay'), con], B('24V עוברים מהמפצל אל C בלחצן החירום, מ-NC אל 13 בלחצן ההתנעה, ומ-14 אל A1 של שני הממסרים. A2 של שניהם הולך לפס המינוס.', '24 V pass from the splitter to C on the emergency stop, from NC to 13 on the start button, and from 14 to A1 of both relays. A2 of both goes to the negative busbar.'), function (d, r) { return shut(d, r.press); });
      put('safe', 'hold', B('עוזבים את הלחצן, והממסר נשאר סגור', 'Let the button go, and the contactor stays closed'), [id(d0, 'relay')], B('המגע של ממסר העזר עוקף את לחצן ההתנעה: 11 מתחבר ל-13, ו-14 מתחבר ל-A1.', 'The contact of the helper relay goes round the start button: 11 joins 13, and 14 joins A1.'), function (d, r) { return shut(d, r.held); });
      put('safe', 'wait', B('בלי לחיצה על ההתנעה אין מתח למנועים', 'Without pressing start the motors have no power'), [id(d0, 'start')], B('הסליל מקבל מתח רק אחרי הלחצן, מהדק 14, ולא ישר מהמפצל.', 'The coil gets its voltage only after the button, from terminal 14, and not straight from the splitter.'), function (d, r) { return shut(d, r.press) && !shut(d, r.ready); });
      put('safe', 'stop', B('לחצן החירום מנתק את המנועים', 'The emergency stop cuts the motors'), [stop], B('כל המתח של מעגל הבטיחות נכנס ב-C ויוצא ב-NC. לחיצה פותחת את NC.', 'All the voltage of the safety circuit enters at C and leaves at NC. Pressing opens NC.'), function (d, r) { return shut(d, r.held) && !shut(d, r.stop) && !turns(r.stop); });
      put('safe', 'free', B('שחרור הלחצן לא מתניע לבד', 'Releasing the button does not start by itself'), [stop, id(d0, 'relay')], B('ממסר העזר חייב ליפול כשלוחצים על החירום. לכן גם הסליל שלו מוזן אחרי לחצן החירום.', 'The helper relay has to drop when the emergency stop is pressed. That is why its coil too is fed after the emergency stop.'), function (d, r) { return shut(d, r.held) && !shut(d, r.stop) && !shut(d, r.free); });
    }
    return out;
  }
  /* the way a motor turns in the finished design, when the stick is forward */
  var way = {};
  function V0(d, m) { if (way.d !== d) way = { d: d, m: trial(d).drive.motors }; return way.m[m]; }

  /* size and colour are chosen by the site: as in the real assembly between the same two parts, or by what the wire carries */
  function tidy(d, d0) {
    var ref = d0 && V.joined(d0);
    (d.wires || []).forEach(function (w) {
      if (w.given) return;
      var pair = [w.a[0], w.b[0]].sort().join(), like = (d0 && d0.wires || []).filter(function (x) { return [x.a[0], x.b[0]].sort().join() === pair; });
      function hits(x, e) { return [x.a, x.b].some(function (q) { return q[0] === e[0] && q[1] === e[1]; }); }
      var best = like.filter(function (x) { return hits(x, w.a) && hits(x, w.b); })[0] || like.filter(function (x) { return ref(x.a, w.a) && ref(x.a, w.b); })[0] || like.filter(function (x) { return hits(x, w.a) || hits(x, w.b); })[0], s = best || E.suggest(d, w.a, w.b);
      w.g = s.g; w.c = s.c;
    });
    return d;
  }
  /* terminals that are joined inside the part, and still need a wire of their own: without it the current goes home through a thin command wire */
  function alone(d0, d) {
    var out = [], used = {}, was = {}; (d.wires || []).forEach(function (w) { used[w.a.join('.')] = used[w.b.join('.')] = 1; }); (d0.wires || []).forEach(function (w) { was[w.a.join('.')] = was[w.b.join('.')] = 1; });
    d0.parts.forEach(function (p) { var k = E.kindOf(p), l = k === 'buck' ? ['INM', 'OUTM'] : E.CHANNELS[k] ? ['BM', 'GND'] : []; l.forEach(function (t) { if (was[p.id + '.' + t] && !used[p.id + '.' + t]) out.push([p.id, t]); }); });
    return out;
  }
  var BURNS = { short: 1, over: 1, wrong: 1, five: 1, pin0: 1, direct: 1, coilRev: 1 };
  /* -> { goals: [{ g, ok }], bad: mistakes that the finished design does not have, burn: something would burn, left: unfinished, good } */
  function judge(d0, lv, d) {
    tidy(d, d0);
    var r = trial(d), had = {}; E.check(d0).forEach(function (c) { had[c.key + c.t.en] = 1; });
    var news = E.check(d).filter(function (c) { return c.lvl !== 'info' && !had[c.key + c.t.en]; }), bad = news.filter(function (c) { return c.lvl !== 'todo'; }), burn = bad.some(function (c) { return BURNS[c.key]; });
    /* before the motors are wired the driver has nothing to protect, and so on: a warning about what is still missing is not a mistake */
    var gs = goals(d0, lv).map(function (g) { var ok = false; try { ok = !burn && !!g.ok(d, r); } catch (e) { ok = false; } return { g: g, ok: ok }; });
    var all = gs.every(function (x) { return x.ok; });
    if (!all) bad = bad.filter(function (c) { return !/^(noMot|noLatch|startBy|noStop)$/.test(c.key); });
    var left = news.filter(function (c) { return c.lvl === 'todo'; });
    if (!left.length) left = alone(d0, d).map(function (e) { var p = d0.parts.filter(function (x) { return x.id === e[0]; })[0], n = E.nameOf(d0, p), t = E.termName(p, e[1]); return { lvl: 'todo', key: 'own', ids: [p.id], wires: [], t: B(n.he + ': להדק ' + t.he + ' צריך להגיע חוט משלו.', n.en + ': terminal ' + t.en + ' needs a wire of its own.'), why: B('בלעדיו הזרם חוזר למצבר דרך חוט דק של פקודות.', 'Without it the current goes back through a thin command wire.') }; });
    return { goals: gs, bad: bad, burn: burn, left: left, good: all && !bad.length && !left.length };
  }
  /* one step of help: a wire that is in the wrong place, or the next one that is missing. null: nothing more to show */
  function help(d0, G, lv, d) {
    var ref = V.joined(d0), now = V.joined(d), by = {}; d0.parts.forEach(function (p) { by[p.id] = p; });
    function pin(e) { return E.kindOf(by[e[0]]) === 'pico' && E.term(by[e[0]], e[1]).io !== undefined; }
    var W = E.wiring(d), extra = (d.wires || []).filter(function (w) { if (w.given || pin(w.a) || pin(w.b)) return false; return !ref(w.a, w.b); })[0];
    if (!extra) extra = (d.wires || []).filter(function (w) {          // a signal wire on a terminal of its own kind is fine on any free GP pin
      if (w.given || !(pin(w.a) || pin(w.b))) return false; var o = pin(w.a) ? w.b : w.a, p = pin(w.a) ? w.a : w.b;
      if (pin(o)) return true;
      if (o[1] === 'IBUSS') return [1, 5, 9, 13, 17, 21].indexOf(E.term(by[p[0]], p[1]).io) < 0;
      return !Object.keys(E.PICO).some(function (g) { return E.PICO[g].io !== undefined && ref([p[0], g], o); });        // the button must not be passed by
    })[0];
    if (!extra) { var twice = E.check(d).filter(function (c) { return /^(samePwm|pwmCh|crowd)$/.test(c.key); })[0]; if (twice) extra = (d.wires || []).filter(function (w) { return !w.given && twice.wires.indexOf(w.id) >= 0; }).pop(); }
    if (extra) return { wrong: extra };
    function full(e) { var k = E.kindOf(by[e[0]]), n = (d.wires || []).filter(function (w) { return [w.a, w.b].some(function (q) { return q[0] === e[0] && q[1] === e[1]; }); }).length; return n >= (k === 'pico' ? 1 : E.maxOf(by[e[0]], e[1])); }
    /* the same place, on a terminal that is still free: another lever, another screw of the busbar, another GND or GP pin */
    function room(e, other) {
      if (!full(e)) return e; var p = by[e[0]], me = E.term(p, e[1]);
      return Object.keys(E.terms(p)).map(function (t) { return [e[0], t]; }).filter(function (q) { return !full(q) && E.term(p, q[1]).fit === me.fit && (me.io !== undefined ? E.term(p, q[1]).io !== undefined && (other !== 'IBUSS' || [1, 5, 9, 13, 17, 21].indexOf(E.term(p, q[1]).io) >= 0) : ref(q, e)); })[0] || e;
    }
    var solo = alone(d0, d), w = missing(d0, G, lv).filter(function (w) {
      var a = pin(w.a), b = pin(w.b); if (!a && !b) return !now(w.a, w.b) || solo.some(function (e) { return [w.a, w.b].some(function (q) { return q[0] === e[0] && q[1] === e[1]; }); });
      var o = a ? w.b : w.a; return !W.gpio(o[0], o[1]).length;
    })[0];
    var add = w && [room(w.a, w.b[1]), room(w.b, w.a[1])];
    if (add && !full(add[0]) && !full(add[1])) return { add: add };
    /* nothing obvious is left: every wire of the student against the finished design, one by one */
    var open = missing(d0, G, lv).slice();
    function like(e, x) { return e[0] === x[0] && (e[1] === x[1] || (E.term(by[e[0]], e[1]).fit === E.term(by[x[0]], x[1]).fit && ref(e, x))); }
    var odd = (d.wires || []).filter(function (w) {
      if (w.given) return false; var hit = -1;
      open.some(function (x, i) { if ((like(w.a, x.a) && like(w.b, x.b)) || (like(w.a, x.b) && like(w.b, x.a))) { hit = i; return true; } return false; });
      if (hit < 0) return true; open.splice(hit, 1); return false;
    })[0];
    if (odd) return { wrong: odd };
    return open[0] ? { add: [room(open[0].a, open[0].b[1]), room(open[0].b, open[0].a[1])] } : null;
  }
  P.robotSoloRules = { LEVELS: LEVELS, levels: levels, missing: missing, begin: begin, goals: goals, judge: judge, help: help, trial: trial, tidy: tidy };

  /* ================= the view ================= */
  var L = {
    h: B('חיווט לבד', 'Wire it alone'), t: B('הרכיבים עומדים על הפלטה, והכבלים חסרים. אתם מחברים. האתר לא יגיד איזה כבל חסר, רק מה כבר עובד ומה עוד לא.', 'The parts stand on the plate, and the wires are missing. You join them. The site will not say which wire is missing, only what already works and what does not.'),
    given: B('הכבלים של המצבר או של הספק כבר מחוברים. במציאות מחברים אותם אחרונים, יחד עם איש סגל.', 'The cables of the battery or of the supply are already joined. In reality they go on last, together with staff.'),
    wires: B('כבלים', 'wires'), go: B('להתחיל', 'Start'), on: B('המשיכו מאיפה שעצרתם', 'Go on from where you stopped'), fresh: B('להתחיל מחדש', 'Start over'), ok1: B('הצלחתם, עם עזרה', 'Done, with help'), ok2: B('הצלחתם לבד', 'Done alone'),
    must: B('מה צריך לעבוד', 'What has to work'), how: B('לחצו על רכיב כדי להתקרב, ואז על הדק. אחר כך על רכיב שני ועל הדק שלו.', 'Tap a part to come near, then a terminal. Then a second part and its terminal.'),
    from: B('מתחילים מ:', 'Starting from:'), to: B('עכשיו בחרו את הצד השני של הכבל.', 'Now choose the other end of the wire.'), cancel: B('ביטול', 'Cancel'),
    check: B('בדיקה', 'Check'), undo: B('בטלו כבל אחרון', 'Undo the last wire'), show: B('הראו לי כבל אחד', 'Show me one wire'), del: B('מחקו את הכבל', 'Delete the wire'), hint: B('רמז', 'Hint'), levels: B('לרמות', 'To the levels'), far: B('לכל הפלטה', 'The whole plate'),
    mine: B('הכבלים שלי', 'My wires'), none: B('עוד לא חיברתם כבל.', 'No wire of yours yet.'), was: B('הכבל הזה כבר היה מחובר, ולא מוחקים אותו.', 'This wire was already joined, and is not deleted.'), full: B('ההדק הזה כבר מלא. במציאות לא נכנס בו עוד חוט.', 'This terminal is already full. In reality no other wire fits in it.'),
    burn: B('עצרו! במציאות זה היה נשרף.', 'Stop! In reality this would burn.'), bad: B('יש טעות', 'There is a mistake'), part: B('עוד לא הכול עובד', 'Not everything works yet'), partT: B('מה שמסומן ב-✘ עוד לא עובד. נסו להבין איזו דרך חסרה לזרם.', 'What is marked ✘ does not work yet. Try to see which way is missing for the current.'), left: B('כמעט. נשאר עוד משהו קטן:', 'Almost. One small thing is left:'),
    wrong: B('הכבל המסומן באדום לא במקום הנכון. מחקו אותו.', 'The wire marked red is not in its place. Delete it.'), added: B('הוספתי כבל אחד:', 'I added one wire:'),
    won: B('הכול עובד!', 'Everything works!'), wonT: B('חיברתם בעצמכם. עכשיו הדליקו ונסו: מפסק, שחרור לחצן החירום, התנעה וסטיק.', 'You wired it yourselves. Now switch it on and try: breaker, release the emergency stop, start and stick.'), wonB: B('חיברתם בעצמכם. עכשיו הדליקו ונסו: ספק, שחרור לחצן החירום וסטיק.', 'You wired it yourselves. Now switch it on and try: supply, release the emergency stop and stick.'), next: B('לרמה הבאה', 'To the next level'),
    checks: B('בדיקות', 'checks'), check1: B('בדיקה אחת', '1 check'), last: B('עברתם את המבחן. עכשיו אפשר לגשת לכבלים האמיתיים, עם הרשימה מ"שלב אחרי שלב" ועם איש סגל.', 'You passed the test. Now go to the real wires, with the list from "Step by step" and with staff.')
  };
  P.robotSolo = function (cx) {
    var S = cx.S, W = cx.W, T = cx.T, esc = cx.esc, btn = cx.btn, store = cx.store, h = cx.h, saved = cx.saved, g = null, snd = P.robotSound;
    saved.s = saved.s || {};
    function live() { if (g && g.base !== store.d) g = null; return g; }
    function name(w) { return esc(T(E.endName(g.d, w.a))) + ' ⇄ ' + esc(T(E.endName(g.d, w.b))); }
    function dot(w) { return '<i class="rw-dot" style="background:' + (E.COLORS[w.c] || E.COLORS.grey).hex + '"></i>'; }
    function own() { return g.d.wires.filter(function (w) { return !w.given; }); }
    function store0() { saved.o = { lv: g.lv, n: g.n, help: g.help, w: own().map(function (w) { return w.a.concat(w.b); }) }; cx.keep(); }
    /* wires that were left in the middle: only when every terminal is still there */
    function rest() { var o = saved.o; if (!o || !o.w || !o.w.length || !levels(store.d).some(function (l) { return l.k === o.lv; })) return null; var by = {}; store.d.parts.forEach(function (p) { by[p.id] = p; }); return o.w.every(function (q) { return by[q[0]] && by[q[2]] && E.kindOf(by[q[0]]) && E.kindOf(by[q[2]]) && E.term(by[q[0]], q[1]) && E.term(by[q[2]], q[3]); }) ? o : null; }
    function start(lv, o) {
      g = { lv: lv, base: store.d, d: begin(store.d, store.A.G, lv), n: o ? o.n || 0 : 0, help: o ? o.help || 0 : 0, res: null, done: false, open: {}, say: null, wrong: null };
      if (o) { o.w.forEach(function (q) { E.addWire(g.d, [q[0], q[1]], [q[2], q[3]]); }); tidy(g.d, g.base); }
      off(); h.render(); h.top(); h.plate();
    }
    function off() { S.sw = V.stand(g ? g.d : store.d, {}); S.wave = null; S.fx = null; W.from = null; W.sel = null; store.sel = null; cx.forget(); }
    function changed() { g.res = null; g.wrong = null; g.open = {}; cx.forget(); store0(); }
    function join(e) {
      if (!live() || g.done) return; g.say = null; S.fx = null; W.sel = null;
      if (!W.from) { snd.play('pick'); W.from = e; W.via = []; if (store.sel) { store.sel = null; h.render(); h.top(); h.plate(); } else h.render(); return; }
      if (W.from[0] === e[0] && W.from[1] === e[1]) { snd.play('pull'); W.from = null; h.render(); return; }
      var by = {}, no = E.joinError(g.d, W.from, e), full = [W.from, e].some(function (q) { g.d.parts.forEach(function (p) { by[p.id] = p; }); return g.d.wires.filter(function (w) { return [w.a, w.b].some(function (x) { return x[0] === q[0] && x[1] === q[1]; }); }).length >= E.maxOf(by[q[0]], q[1]); });
      if (no || full) { snd.play('no'); g.say = no || L.full; W.from = null; h.render(); return; }
      var w = E.addWire(g.d, W.from, e); snd.play('join'); tidy(g.d, g.base); W.from = null; W.sel = w.id; changed(); h.render(); h.top();
      if (store.sel) { store.sel = null; h.render(); h.plate(); }
    }
    function drop(id) { snd.play('pull'); g.d.wires = g.d.wires.filter(function (w) { return w.id !== id || w.given; }); W.sel = null; g.say = null; S.fx = null; changed(); h.render(); }
    function check() {
      g.n++; g.say = null; g.open = {}; W.sel = null; W.from = null; store.sel = null; g.res = judge(g.base, g.lv, g.d); S.fx = null;
      if (g.res.burn) { var ids = []; g.res.bad.forEach(function (c) { if (BURNS[c.key]) c.ids.forEach(function (i) { if (ids.indexOf(i) < 0 && E.kindOf(g.base.parts.filter(function (p) { return p.id === i; })[0]) !== 'battery') ids.push(i); }); }); S.fx = { t: performance.now(), smoke: ids.slice(0, 3) }; snd.play('spark'); snd.play('sizzle', 0.2); }
      snd.play(g.res.good ? 'win' : 'no', g.res.burn ? 0.7 : 0);
      if (g.res.good) { g.done = true; saved.s[g.lv] = Math.max(saved.s[g.lv] || 0, g.help ? 1 : 2); delete saved.o; S.sw = V.stand(g.d, {}); } else store0();
      cx.keep(); cx.forget(); h.render(); h.top(); h.plate();
    }
    function show() {
      g.help++; g.res = null; g.open = {}; S.fx = null; W.from = null; store.sel = null; var r = help(g.base, store.A.G, g.lv, g.d);
      if (!r) return check();
      if (r.wrong) { snd.play('no'); g.wrong = r.wrong.id; W.sel = r.wrong.id; g.say = L.wrong; h.render(); h.top(); h.focusWire(r.wrong.id); return; }
      var w = E.addWire(g.d, r.add[0], r.add[1]); snd.play('join'); tidy(g.d, g.base); changed(); W.sel = w.id; g.say = L.added; h.render(); h.top(); h.focusWire(w.id);
    }
    function listHtml() {
      var o = rest(), ls = levels(store.d), first = ls.filter(function (l) { return !saved.s[l.k]; })[0];
      return '<div class="card lb-story"><h3>✍️ ' + T(L.h) + '</h3><p>' + T(L.t) + '</p>' + (o ? btn('data-ls="on"', T(L.on) + ' (' + o.w.length + ' ' + T(L.wires) + ')', 'btn') : '') + '</div><div class="lh-list">' + ls.map(function (l) {
        var n = missing(store.d, store.A.G, l.k).length, v = saved.s[l.k];
        return '<button type="button" class="lh-row' + (!o && l === first ? ' next' : '') + '" data-lslv="' + l.k + '"><i>' + (v ? '✔' : ls.indexOf(l) + 1) + '</i><span><b>' + T(l.n) + '</b><small>' + T(l.d) + '</small></span><em>' + (v ? T(v > 1 ? L.ok2 : L.ok1) : n + ' ' + T(L.wires)) + '</em></button>';
      }).join('') + '</div><p class="muted lb-small">' + T(L.given) + '</p>';
    }
    function wireCard() {
      var w = W.sel && g.d.wires.filter(function (x) { return x.id === W.sel; })[0]; if (!w) return '';
      return '<div class="card lb-wire">' + dot(w) + ' ' + name(w) + (w.given ? '<p class="muted">' + T(L.was) + '</p>' : g.done ? '' : '<div class="rf-acts">' + btn('data-ls="del"', '🗑 ' + T(L.del)) + '</div>') + '</div>';
    }
    function html() {
      if (!live()) return listHtml();
      var lv = levels(store.d).filter(function (l) { return l.k === g.lv; })[0], p = store.sel && cx.part(store.sel), res = g.res, mine = own(), con = cx.has('contactor');
      if (g.done) {
        var ls = levels(store.d), nx = ls[ls.indexOf(ls.filter(function (l) { return l.k === g.lv; })[0]) + 1];
        return '<div class="card lb-story won"><small class="muted">' + T(lv.n) + ' · ' + mine.length + ' ' + T(L.wires) + ' · ' + (g.n === 1 ? T(L.check1) : g.n + ' ' + T(L.checks)) + '</small><h3>🎉 ' + T(L.won) + '</h3><p>' + T(con ? L.wonT : L.wonB) + '</p>' + (g.lv === 'all' ? '<p><b>' + T(L.last) + '</b></p>' : '') + '<div class="rf-acts">' + (nx ? btn('data-lslv="' + nx.k + '"', T(L.next), 'btn small') : '') + btn('data-ls="levels"', T(L.levels)) + '</div></div>' + cx.switches() + cx.lamps() + wireCard();
      }
      var top = W.from ? '<div class="card rw-from"><b>' + T(L.from) + '</b> ' + esc(T(E.endName(g.d, W.from))) + '<p>' + T(L.to) + '</p>' + btn('data-ls="cancel"', T(L.cancel)) + '</div>' + (p ? '' : cx.picks(true)) : '';
      if (g.say) top += '<p class="' + (g.wrong || g.say === L.full ? 'callout' : 'rw-note') + '">' + T(g.say) + '</p>';
      if (p && E.kindOf(p)) return top + '<div class="card lb-part"><div class="lb-ph"><b>' + esc(T(E.nameOf(store.d, p))) + '</b>' + btn('data-lact="far"', T(L.far), 'btn ghost small') + '</div>' + h.terms(p) + '</div>' + wireCard();
      top += wireCard();
      if (res && !res.good) {
        var some = res.bad.length ? res.bad : res.goals.every(function (x) { return x.ok; }) ? res.left : [];
        top += '<div class="card lb-story ' + (res.burn ? 'burn' : '') + '"><h3>' + (res.burn ? '🔥 ' : '') + T(res.burn ? L.burn : res.bad.length ? L.bad : some.length ? L.left : L.part) + '</h3>' + (some.length ? '<ul class="ls-bad">' + some.slice(0, 4).map(function (c) { return '<li>' + esc(T(c.t)) + (c.why ? '<small>' + esc(T(c.why)) + '</small>' : '') + '</li>'; }).join('') + '</ul>' : '<p>' + T(L.partT) + '</p>') + '</div>';
      }
      var gs = res ? res.goals : goals(g.base, g.lv).map(function (x) { return { g: x, ok: null }; });
      return top + (res || W.from ? '' : '<p class="muted lb-small">' + T(lv.d) + ' ' + T(L.how) + '</p>') + '<h3>' + T(L.must) + '</h3><ul class="ls-goals">' + gs.map(function (x) {
        var k = x.g.k, no = res && !x.ok && !res.burn;
        return '<li class="' + (x.ok === null || res.burn ? '' : x.ok ? 'ok' : 'no') + '"><i>' + (x.ok === null || (res && res.burn) ? '' : x.ok ? '✔' : '✘') + '</i><span>' + T(x.g.t) + (g.open[k] ? '<small>💡 ' + T(x.g.hint) + '</small>' : '') + '</span>' + (no && !g.open[k] ? btn('data-lsh="' + k + '"', '💡 ' + T(L.hint)) : '') + '</li>';
      }).join('') + '</ul><div class="ls-bar">' + btn('data-ls="check"', '✔ ' + T(L.check), 'btn') + (mine.length ? btn('data-ls="undo"', '↶ ' + T(L.undo)) : '') + btn('data-ls="show"', '👀 ' + T(L.show)) + '</div>' + (W.from ? '' : cx.picks()) +
        '<h3>' + T(L.mine) + ' (' + mine.length + ')</h3>' + (mine.length ? '<ul class="rw-list">' + mine.slice().reverse().map(function (w) { return '<li><button type="button" data-lsw1="' + w.id + '"' + (W.sel === w.id ? ' class="on"' : '') + '>' + dot(w) + '<span>' + name(w) + '</span></button></li>'; }).join('') + '</ul>' : '<p class="muted">' + T(L.none) + '</p>') + '<div class="rf-acts">' + btn('data-ls="levels"', T(L.levels)) + btn('data-ls="fresh"', T(L.fresh)) + '</div>';
    }
    return {
      html: html, join: join, name: '✍️ ', title: L.h, design: function () { return live() ? g.d : null; }, wires: function () { return live() ? g.d.wires : null; },
      done: function () { return Object.keys(saved.s).filter(function (k) { return levels(store.d).some(function (l) { return l.k === k; }); }).length; }, of: function () { return levels(store.d).length; },
      open: function () { live(); off(); if (g && g.done) g = null; },
      scene: function (r) { if (!live()) return {}; return { d: g.d, spots: !g.done, solo: true, look: g.done ? r.look : null, amps: g.done ? r.amps : null, wave: g.done ? S.wave : null, lost: g.wrong, fx: S.fx }; },
      runs: function () { return !!(live() && g.done); },
      click: function (b) {
        var v = b.getAttribute('data-lslv'); if (v) { start(v); return true; }
        if ((v = b.getAttribute('data-lsh'))) { g.open[v] = 1; g.help++; h.render(); return true; }
        if ((v = b.getAttribute('data-lsw1'))) { W.hi = W.sel = W.sel === v ? null : v; g.say = null; g.wrong = null; h.render(); if (W.sel) { h.top(); h.focusWire(v); } else h.plate(); return true; }
        v = b.getAttribute('data-ls'); if (!v) return false;
        if (v === 'on') { var o = rest(); if (o) start(o.lv, o); return true; }
        if (!live()) return true;
        if (v === 'check') check(); else if (v === 'show') show(); else if (v === 'cancel') { W.from = null; h.render(); } else if (v === 'del') { if (W.sel) drop(W.sel); }
        else if (v === 'undo') { var m = own(); if (m.length) drop(m[m.length - 1].id); } else if (v === 'fresh') start(g.lv); else if (v === 'levels') { if (!g.done && own().length) store0(); g = null; off(); h.render(); h.top(); h.plate(); }
        return true;
      },
      /* for the tests */
      _: { start: start, state: function () { return g; } }
    };
  };
})(window.PICO);
