/* The robot workshop: "What if". One thing is done wrong on purpose, the student guesses what will happen, and the model shows it.
   P.robotWhatRules   the cases: what is changed, what burns, and the state that is left. No drawing
   P.robotWhat(cx)    the view, for robot-lab.js
   The lamps and the motors come from robot-volt.js. What cannot be worked out from voltages (heat, smoke, a fuse that melts) is written in the case.
   Progress: the field `w` of pico.robot.lab = { case: 1 seen, 2 guessed right } */
(function (P) {
  'use strict';
  var E = P.robotElec, V = P.robotVolt, B = function (he, en) { return { he: he, en: en }; };
  function one(d, k) { return V.all(d, k)[0]; }
  function id(d, k) { var p = one(d, k); return p && p.id; }
  function touch(w, p, t) { return [w.a, w.b].filter(function (e) { return e[0] === p && (!t || t.test(e[1])); })[0]; }
  function wire(d, p, t) { return (d.wires || []).filter(function (w) { return touch(w, p, t); })[0]; }
  function far(w, p) { return w.a[0] === p ? w.b : w.a; }
  function cut(d, w) { var n = V.copy(d); n.wires = n.wires.filter(function (x) { return x.id !== w.id; }); return n; }
  function blow(d, p) { var n = V.copy(d); n.fail = {}; n.fail[p] = 'open'; return n; }
  /* the robot is on and drives, or is on and stands */
  var DRIVE = { breaker: true, estop: false, coil: true, go: 1 }, UP = { breaker: true, estop: true }, OFF = {};
  /* the splitter that carries a voltage, by the wire that feeds it */
  function split(d, v) { var on = E.wiring(d).on; return V.all(d, 'lever').filter(function (p) { return on.of(p.id, 'L1') === v; })[0]; }
  function spare(d, p) { return ['L5', 'L4', 'L3'].filter(function (t) { return !wire(d, p.id, new RegExp('^' + t + '$')); })[0] || 'L5'; }

  /* make(d) -> { d: the design while it happens, after: the design that is left, from, to: the switches before and after,
                  smoke: parts that burn, hot: wires that glow, pop: fuses that melt, dead: parts that do not work any more } or null */
  var CASES = [
    { k: 'pico24', bench: { p: B('VSYS בנוי לכל היותר ל-5.5V. ב-24V השבב שלו נפרץ, וכל המתח עובר דרכו. גם ספק שמגביל את הזרם לא מציל אותו: כרטיס קטן נשרף מזרם קטן מאוד.', 'VSYS is made for 5.5 V at most. At 24 V its chip breaks down, and all the voltage goes through it. Even a supply that limits its current does not save it: a small board burns at a very small current.'), r: B('מגבלת הזרם מגנה על חוטים, לא על שבבים. לכן מודדים 5V במפצל לפני שמחברים את ה-Pico, ומסמנים כל מפצל.', 'A current limit guards wires, not chips. That is why you measure 5 V at the splitter before joining the Pico, and label every splitter.'), o: [B('הוא יעבוד מהר יותר', 'It will work faster'), B('הוא יישרף מיד', 'It will burn at once'), B('הספק יציל אותו', 'The supply will save it')], s: B('טעינו במפצל: החוט של VSYS (פין 39) נכנס למפצל ה-24V במקום למפצל ה-5V. מדליקים את הספק.', 'A mistake at the splitter: the wire of VSYS (pin 39) went into the 24 V splitter instead of the 5 V one. The supply goes on.') },
      q: B('ה-Pico מקבל 24V', 'The Pico gets 24 V'), s: B('טעינו במפצל: החוט של VSYS (פין 39) נכנס למפצל ה-24V במקום למפצל ה-5V. מרימים את המפסק.', 'A mistake at the splitter: the wire of VSYS (pin 39) went into the 24 V splitter instead of the 5 V one. The breaker goes up.'),
      o: [B('הוא יעבוד מהר יותר', 'It will work faster'), B('הוא יישרף מיד', 'It will burn at once'), B('הנתיך יציל אותו', 'The fuse will save it')], a: 1,
      make: function (d) { var p = id(d, 'pico'), w = p && wire(d, p, /^P39$/), h = split(d, '24'); if (!w || !h) return null; var n = V.copy(d); n.wires.forEach(function (x) { if (x.id === w.id) { var e = far(x, p); e[0] = h.id; e[1] = spare(d, h); } }); n.fail = {}; n.fail[p] = 'open'; return { d: n, after: n, from: OFF, to: UP, smoke: [p], dead: [p], mark: [w.id] }; },
      h: B('ה-Pico נשרף תוך רגע', 'The Pico burned in a moment'), p: B('VSYS בנוי לכל היותר ל-5.5V. ב-24V השבב שלו נפרץ, וכל המתח עובר דרכו. הנתיך של 5A לא עזר: כרטיס קטן נשרף גם מזרם קטן בהרבה.', 'VSYS is made for 5.5 V at most. At 24 V its chip breaks down, and all the voltage goes through it. The 5 A fuse did not help: a small board burns at a far smaller current.'),
      r: B('נתיך מגן על חוטים, לא על שבבים. לכן מודדים 5V במפצל לפני שמחברים את ה-Pico, ומסמנים כל מפצל.', 'A fuse guards wires, not chips. That is why you measure 5 V at the splitter before joining the Pico, and label every splitter.') },
    { k: 'rev5', q: B('פלוס ומינוס הפוכים במקלט', 'Plus and minus reversed at the receiver'), s: B('המחבר של המקלט נכנס הפוך: 5V על הפין − ומינוס על הפין +. מדליקים.', 'The plug of the receiver went in the wrong way round: 5 V on the − pin and minus on the + pin. Power on.'),
      o: [B('המקלט יישרף', 'The receiver will burn'), B('הוא פשוט לא יידלק', 'It will simply not wake up'), B('זה לא משנה', 'It does not matter')], a: 0,
      make: function (d) { var p = id(d, 'receiver'); if (!p || !wire(d, p, /P$/) || !wire(d, p, /M$/)) return null; var n = V.copy(d), ids = []; n.wires.forEach(function (w) { var e = touch(w, p, /[PM]$/); if (e) { e[1] = e[1].slice(0, -1) + (/P$/.test(e[1]) ? 'M' : 'P'); ids.push(w.id); } }); return { d: n, after: cutAll(n, ids), from: OFF, to: UP, smoke: [p], dead: [p], mark: ids }; },
      h: B('המקלט נשרף', 'The receiver burned'), p: B('בתוך כל כרטיס יש חלקים שמעבירים זרם רק בכיוון אחד. כשהופכים את המתח הם נפתחים כמו ברז, והזרם שורף אותם.', 'Every board has parts inside that pass current only one way. When the voltage is reversed they open like a tap, and the current burns them.'),
      r: B('צבעים קבועים מונעים את הטעות: פלוס אדום או כתום, מינוס שחור. במקלט בודקים את הסימון על המדבקה לפני שמכניסים את המחבר.', 'Fixed colours prevent it: plus is red or orange, minus is black. On the receiver check the marks on the sticker before the plug goes in.') },
    { k: 'swap', bench: { s: B('האדום והשחור של המנוע התחלפו. מדליקים, ודוחפים את הסטיק קדימה.', 'The red and the black of the motor changed places. Power on, and push the stick forward.'), p: B('כיוון הסיבוב נקבע לפי הצד שממנו נכנס הזרם. ברובוט עם שני מנועים צד אחד היה נוסע קדימה והשני אחורה.', 'The way a motor turns is set by the side where the current enters. On a robot with two motors one side would drive forward and the other back.') },
      q: B('הפכנו את שני החוטים של מנוע', 'The two leads of a motor are swapped'), s: B('האדום והשחור של מנוע ימין התחלפו. מתניעים ודוחפים את הסטיק קדימה.', 'The red and the black of the right motor changed places. Start, and push the stick forward.'),
      o: [B('המנוע יישרף', 'The motor will burn'), B('המנוע יעמוד', 'The motor will stand still'), B('המנוע יסתובב לצד השני', 'The motor will turn the other way')], a: 2,
      make: function (d) { var s = V.sideOf(d, 1) || V.sideOf(d, 0), n; if (!s) return null; var right = d.parts.filter(function (p) { return p.type === 'motor'; }).filter(function (p) { return /ימין|right/i.test(P.t(E.nameOf(d, p))); })[0] || s.m; n = V.copy(d); var ids = []; n.wires.forEach(function (w) { var e = touch(w, right.id); if (e) { e[1] = e[1] === 'MP' ? 'MM' : 'MP'; ids.push(w.id); } }); return { d: n, after: n, from: { breaker: true, estop: false, coil: true }, to: DRIVE, mark: ids, spin: 1 }; },
      h: B('שום דבר לא נשרף, אבל הכיוון הפוך', 'Nothing burned, but the direction is wrong'), p: B('כיוון הסיבוב נקבע לפי הצד שממנו נכנס הזרם. ברובוט עם שני מנועים צד אחד נוסע קדימה והשני אחורה, והרובוט מסתובב במקום.', 'The way a motor turns is set by the side where the current enters. On a robot with two motors one side drives forward and the other back, and the robot spins on the spot.'),
      r: B('בגלל זה בנסיעה הראשונה הגלגלים באוויר. מתקנים בהחלפת שני החוטים, או בהפיכת True ו-False בתוכנית.', 'That is why the wheels are off the ground at the first drive. Repair it by swapping the two leads, or True and False in the program.') },
    { k: 'short', q: B('כלי מתכת נוגע בפלוס ובמינוס', 'A metal tool touches plus and minus'), s: B('מפתח ברגים נפל על ההדקים B+ ו-B− של הבקר, כשהרובוט דלוק.', 'A spanner fell on terminals B+ and B− of the driver, with the robot on.'),
      o: [B('ניצוץ קטן, וממשיכים', 'A small spark, and on we go'), B('הנתיך הראשי נשרף ומנתק הכול', 'The main fuse melts and cuts everything'), B('המנועים יסתובבו מהר', 'The motors will turn fast')], a: 1,
      make: function (d) { var f = id(d, 'fuse40'), q = E.wiring(d).drivers[0]; if (!f || !q) return null; return { d: d, after: blow(d, f), from: DRIVE, to: DRIVE, spark: [q.id], pop: [f], hot: path(d), short: 1 }; },
      h: B('הנתיך של 40A נשרף, והכול כבה', 'The 40 A fuse melted, and everything went dark'), p: B('למתכת כמעט אין התנגדות, ולכן הזרם מזנק למאות אמפרים. הנתיך הוא חוט דק שנבנה להישרף ראשון: תוך חלקיק שנייה הוא נמס ופותח את המעגל, לפני שהכבלים מתחממים.', 'Metal has almost no resistance, so the current jumps to hundreds of amps. The fuse is a thin wire made to go first: within a fraction of a second it melts and opens the circuit, before the cables heat up.'),
      r: B('לא עובדים על הלוח כשהוא מחובר למצבר. מסירים טבעות ושעון, ולא מניחים כלים על הפלטה. נתיך שנשרף מחליפים רק אחרי שמצאו את הקצר.', 'Never work on the plate while the battery is joined. Take off rings and watches, and put no tools on the plate. Change a blown fuse only after the short was found.') },
    { k: 'psuShort', q: B('כלי מתכת נוגע בפלוס ובמינוס', 'A metal tool touches plus and minus'), s: B('מפתח ברגים נפל על ההדקים B+ ו-B− של הבקר, כשהספק דלוק.', 'A spanner fell on terminals B+ and B− of the driver, with the supply on.'),
      o: [B('הספק מגן על עצמו ונכבה', 'The supply protects itself and goes off'), B('החוטים יישרפו', 'The wires will burn'), B('המנוע יסתובב מהר', 'The motor will turn fast')], a: 0,
      make: function (d) { var q = E.wiring(d).drivers[0]; if (!id(d, 'psu') || !q) return null; return { d: d, after: d, from: DRIVE, to: { estop: false }, spark: [q.id], short: 1 }; },
      h: B('הספק זיהה קצר וכבה', 'The supply noticed the short and went off'), p: B('הספק של עמדת הניסוי מגביל את עצמו ל-5A. לכן מתחילים ממנו ולא ממצבר: גם כשטועים, הזרם נשאר קטן.', 'The supply of the test stand limits itself to 5 A. That is why you start with it and not with a battery: even after a mistake the current stays small.'),
      r: B('ברובוט יש מצבר, והוא דוחף מאות אמפרים. שם רק הנתיך עומד ביניכם לבין שרפה. מנתקים את הספק, מסירים את הכלי ובודקים קצר בצפצוף.', 'The robot has a battery, and it pushes hundreds of amps. There only the fuse stands between you and a fire. Unplug the supply, remove the tool, and test for a short with the beep.') },
    { k: 'thin', q: B('כבל דק מדי למנוע', 'A cable too thin for a motor'), s: B('נגמר הכבל העבה, וחיברו את המנוע בחוט דק של פקודות (⁦24 AWG⁩). הרובוט נוסע עם מטען.', 'The thick cable ran out, and the motor was joined with a thin command wire (24 AWG). The robot drives with a load.'),
      o: [B('המנוע יסתובב לאט יותר, וזהו', 'The motor will turn slower, and that is all'), B('החוט יתחמם והבידוד יימס', 'The wire will heat up and its cover will melt'), B('הנתיך יישרף מיד', 'The fuse will melt at once')], a: 1,
      make: function (d) { var s = V.sideOf(d, 0), w = s && wire(d, s.m.id), n; if (!w || !id(d, 'battery')) return null; n = V.copy(d); n.wires.forEach(function (x) { if (x.id === w.id) x.g = '24'; }); return { d: n, after: n, from: DRIVE, to: DRIVE, hot: [w.id], mark: [w.id], melt: [w.id] }; },
      h: B('החוט התלהט והבידוד נמס', 'The wire glowed and its cover melted'), p: B('לחוט הזה יש התנגדות גדולה פי 10 מלחוט שצריך להיות שם (⁦14 AWG⁩), ולכן אותו זרם מחמם אותו פי 10. ב-13.7A אלה כ-16W בכל מטר של חוט דק. הנתיך של 20A שותק, כי מבחינתו הזרם תקין.', 'This wire has about 10 times the resistance of the one that belongs there (14 AWG), so the same current heats it 10 times as much. At 13.7 A that is about 16 W in every metre of a thin wire. The 20 A fuse stays silent, because to it the current is normal.'),
      r: B('העובי נקבע לפי הזרם: ⁦10 AWG⁩ מהמצבר, ⁦14 AWG⁩ למנוע, ⁦18 AWG⁩ למעגל הבטיחות, ⁦24 AWG⁩ רק לפקודות. האתר כותב את העובי הנכון ליד כל כבל.', 'The size follows the current: 10 AWG from the battery, 14 AWG to a motor, 18 AWG for the safety circuit, 24 AWG only for commands. The site writes the right size beside every wire.') },
    { k: 'bigfuse', q: B('נתיך של 40A במקום 5A', 'A 40 A fuse in place of the 5 A one'), s: B('הנתיך הקטן נשרף, והיה בארגז רק נתיך של 40A. הכניסו אותו. עכשיו הממיר מקולקל מבפנים ומושך 30A.', 'The small fuse melted, and only a 40 A one was in the box. It went in. Now the converter is broken inside and draws 30 A.'),
      o: [B('הנתיך יישרף ויגן', 'The fuse will melt and protect'), B('החוט הדק יישרף במקום הנתיך', 'The thin wire will burn instead of the fuse'), B('שום דבר, 30A זה מעט', 'Nothing, 30 A is little')], a: 1,
      make: function (d) { var f = id(d, 'fuse'), b = id(d, 'buck'), w1 = f && wire(d, f, /^A$/), w2 = f && wire(d, f, /^B$/), w3 = b && wire(d, b, /^INP$/); if (!f || !w1 || !w2 || !w3 || !id(d, 'battery')) return null; return { d: blow(d, b), after: blow(d, b), from: { breaker: true, estop: true }, to: UP, hot: [w1.id, w2.id, w3.id], melt: [w1.id, w2.id, w3.id], smoke: [b], dead: [b] }; },
      h: B('הנתיך שלם, והחוט נשרף', 'The fuse is whole, and the wire burned'), p: B('30A הם פחות מ-40A, ולכן הנתיך לא מתערב. החוט של ⁦18 AWG⁩ בנוי לכ-10A. בזרם גדול פי 3 הוא מתחמם פי 9.', '30 A are less than 40 A, so the fuse does nothing. The 18 AWG wire is made for about 10 A. At 3 times the current it heats 9 times as much.'),
      r: B('הנתיך נבחר לפי החוט החלש ביותר שאחריו. מחליפים תמיד במספר זהה, ואף פעם לא בחוט או בנייר כסף.', 'A fuse is chosen by the weakest wire after it. Always replace it with the same number, and never with a wire or foil.') },
    { k: 'jam', q: B('גלגל נתקע', 'A wheel is stuck'), s: B('אבן נכנסה לגלגל ימין בזמן נסיעה, והמנוע לא מצליח להסתובב. הסטיק עדיין קדימה.', 'A stone got into the right wheel while driving, and the motor cannot turn. The stick is still forward.'),
      o: [B('המנוע ינוח ולא יקבל זרם', 'The motor will rest and draw no current'), B('הזרם יעלה, והנתיך של המנוע יישרף', 'The current will rise, and the fuse of the motor will melt'), B('כל הרובוט ייכבה', 'The whole robot will go off')], a: 1,
      make: function (d) { var s = V.sideOf(d, 0), w = s && wire(d, s.m.id), f = null, on = E.wiring(d).on; if (!s) return null; V.all(d, 'fuse20').forEach(function (p) { if (on.same(p.id, 'A', s.m.id, 'MP') || on.same(p.id, 'A', s.m.id, 'MM')) f = p.id; }); if (!f || !w) return null; var ids = d.wires.filter(function (x) { return touch(x, s.m.id) || touch(x, f); }).map(function (x) { return x.id; }); return { d: d, after: blow(d, f), from: DRIVE, to: DRIVE, stuck: s.m.id, hot: ids, pop: [f] }; },
      h: B('הנתיך של 20A נשרף, ורק צד אחד עצר', 'The 20 A fuse melted, and only one side stopped'), p: B('מנוע שמסתובב מייצר מתח נגדי שמגביל את הזרם. כשהוא תקוע אין מתח נגדי, והזרם קופץ הרבה מעל 13.7A. הנתיך שלו נשרף אחרי זמן קצר, והמנוע ניצל. הצד השני ממשיך, והרובוט פונה.', 'A turning motor makes a counter-voltage that limits its current. When it is stuck there is none, and the current jumps far above 13.7 A. Its fuse melts after a short time, and the motor is saved. The other side goes on, and the robot turns.'),
      r: B('רובוט שפתאום מושך לצד אחד: עוזבים מיד את הסטיק ולוחצים על החירום. מוצאים מה תקע את הגלגל לפני שמחליפים נתיך.', 'A robot that suddenly pulls to one side: let go of the stick and press the emergency stop. Find what blocked the wheel before changing the fuse.') },
    { k: 'tear', bench: { s: B('המנוע מסתובב, ומישהו נתקל בחוט שמגיע ללחצן החירום וקרע אותו.', 'The motor turns, and somebody caught the wire of the emergency stop and tore it.'), o: [B('המנוע ימשיך, בלי לחצן חירום', 'The motor will go on, with no emergency stop'), B('המנוע ייעצר מיד', 'The motor will stop at once'), B('הספק ייכבה', 'The supply will go off')], h: B('המנוע נעצר', 'The motor stopped'), p: B('אות ה-Enable עובר דרך מגע NC, שסגור כל הזמן. חוט קרוע נראה לבקר בדיוק כמו לחיצה: האות נעלם, והמנוע נעצר.', 'The enable signal passes through an NC contact, which is closed all the time. To the driver a torn wire looks just like a press: the signal is gone, and the motor stops.') },
      q: B('חוט של לחצן החירום נקרע בנסיעה', 'A wire of the emergency stop tears while driving'), s: B('הרובוט נוסע, וענף תפס את החוט שמגיע ללחצן החירום וקרע אותו.', 'The robot drives, and a branch caught the wire of the emergency stop and tore it.'),
      o: [B('הרובוט ימשיך, בלי לחצן חירום', 'The robot will go on, with no emergency stop'), B('הרובוט ייעצר מיד', 'The robot will stop at once'), B('הנתיך יישרף', 'The fuse will melt')], a: 1,
      make: function (d) { var p = id(d, 'estop'), w = p && wire(d, p, /^C$/); if (!w) return null; return { d: cut(d, w), after: cut(d, w), from: DRIVE, to: DRIVE, mark: [w.id], gone: w.id }; },
      h: B('הרובוט נעצר', 'The robot stopped'), p: B('הלחצן מחובר למגע NC, שסגור כל הזמן ומעביר זרם. חוט קרוע נראה למעגל בדיוק כמו לחיצה: הזרם נפסק, והמנועים נעצרים.', 'The button is wired to the NC contact, which is closed all the time and passes current. To the circuit a torn wire looks just like a press: the current stops, and so do the motors.'),
      r: B('זה הכלל של בטיחות: כל תקלה חייבת להוביל לעצירה, ולא לנסיעה. לכן לא מחברים את לחצן החירום ל-NO.', 'This is the rule of safety: every fault must lead to a stop, not to driving. That is why the emergency stop is never wired to NO.') },
    { k: 'no', bench: { s: B('החוט נכנס להדק NO במקום ל-NC. מדליקים ודוחפים את הסטיק כשהלחצן משוחרר, ואז לוחצים עליו.', 'The wire went to terminal NO instead of NC. Power on and push the stick with the button released, and then press it.'), o: [B('לחיצה תעצור את המנוע כרגיל', 'Pressing will stop the motor as usual'), B('הכול הפוך: המנוע יסתובב רק בלחיצה', 'All reversed: the motor will turn only when pressed'), B('הלחצן יישרף', 'The button will burn')], h: B('לחצו על החירום, והמנוע הסתובב', 'The emergency stop was pressed, and the motor turned'), p: B('המגע NO פתוח במנוחה ונסגר בלחיצה. לכן כשהלחצן משוחרר אות ה-Enable לא מגיע לבקר, ובלחיצה הוא מגיע. בדיוק ההפך ממה שצריך.', 'The NO contact is open at rest and closes when pressed. So with the button released the enable signal does not reach the driver, and pressing brings it. Exactly the opposite of what is needed.') },
      q: B('לחצן החירום מחובר ל-NO', 'The emergency stop is wired to NO'), s: B('החוט נכנס להדק NO במקום ל-NC. כולם חושבים שיש לחצן חירום. מנסים להתניע כשהלחצן משוחרר, ואז לוחצים עליו.', 'The wire went to terminal NO instead of NC. Everybody thinks there is an emergency stop. Try to start with the button released, and then press it.'),
      o: [B('לחיצה תעצור את הרובוט כרגיל', 'Pressing will stop the robot as usual'), B('הכול הפוך: רק לחיצה תאפשר לנסוע', 'All reversed: only pressing will let it drive'), B('הלחצן יישרף', 'The button will burn')], a: 1,
      make: function (d) { var p = id(d, 'estop'), w = p && wire(d, p, /^NC$/); if (!w) return null; var n = V.copy(d); n.wires.forEach(function (x) { var e = x.id === w.id && touch(x, p); if (e) e[1] = 'NO'; }); return { d: n, after: n, from: { breaker: true, estop: false, coil: true, go: 1 }, to: { breaker: true, estop: true, coil: true, go: 1 }, mark: [w.id] }; },
      h: B('לחצו על החירום, והרובוט נסע', 'The emergency stop was pressed, and the robot drove'), p: B('המגע NO פתוח במנוחה ונסגר בלחיצה. לכן כשהלחצן משוחרר אין מתח במעגל הבטיחות, ובלחיצה הוא מגיע. בדיוק ההפך ממה שצריך.', 'The NO contact is open at rest and closes when pressed. So with the button released the safety circuit has no voltage, and pressing brings it. Exactly the opposite of what is needed.'),
      r: B('לפני ההדלקה הראשונה בודקים בצפצוף: משוחרר מצפצף, לחוץ שותק. הבדיקה הזו נמצאת ב"מולטימטר" וב"שלב אחרי שלב".', 'Before the first switch-on test it with the beep: released beeps, pressed is silent. This test is in "Multimeter" and in "Step by step".') },
    { k: 'remote', bench: { s: B('הסטיק קדימה, המנוע מסתובב, והשלט נכבה.', 'The stick is forward, the motor turns, and the remote goes off.'), o: [B('המנוע ימשיך להסתובב', 'The motor will go on turning'), B('המנוע ייעצר לבד', 'The motor will stop by itself'), B('המנוע יסתובב אחורה', 'The motor will turn back')], h: B('המנוע נעצר תוך עשירית שנייה', 'The motor stopped within a tenth of a second') },
      q: B('הסוללה של השלט נגמרת בנסיעה', 'The battery of the remote runs out while driving'), s: B('הסטיק קדימה, הרובוט נוסע, והשלט נכבה.', 'The stick is forward, the robot drives, and the remote goes off.'),
      o: [B('הרובוט ימשיך ישר', 'The robot will go straight on'), B('הרובוט ייעצר לבד', 'The robot will stop by itself'), B('הרובוט ייסע אחורה', 'The robot will drive back')], a: 1,
      make: function (d) { return id(d, 'receiver') ? { d: d, after: d, from: DRIVE, to: { breaker: true, estop: false, coil: true, go: 0 }, air: id(d, 'receiver') } : null; },
      h: B('הרובוט נעצר תוך עשירית שנייה', 'The robot stopped within a tenth of a second'), p: B('התוכנית בודקת כל הזמן מתי הגיעה ההודעה האחרונה. עברו 100 אלפיות השנייה בלי הודעה? היא קוראת ל-stop(). החשמל תקין לגמרי: זו החלטה של התוכנה.', 'The program keeps checking when the last message arrived. A hundred milliseconds with no message? It calls stop(). The electricity is perfectly fine: this is a decision of the software.'),
      r: B('זה עובד רק אם מגדירים Failsafe בשלט, כך שהמקלט לא ישלח את הפקודה האחרונה שוב ושוב. בודקים את זה כשהגלגלים באוויר.', 'This works only if the failsafe of the remote is set, so that the receiver does not repeat the last command. Test it with the wheels off the ground.') }
  ];
  function cutAll(d, ids) { var n = V.copy(d); n.wires = n.wires.filter(function (w) { return ids.indexOf(w.id) < 0; }); return n; }
  /* the thick wires between the battery and the driver */
  function path(d) { var by = {}; d.parts.forEach(function (p) { by[p.id] = E.kindOf(p); }); return (d.wires || []).filter(function (w) { return w.g === '10' && by[w.a[0]] !== 'motor' && by[w.b[0]] !== 'motor'; }).map(function (w) { return w.id; }); }
  /* the cases that this design can show, each already made */
  function list(d) { return CASES.map(function (c) { var m = c.make(d); if (!m) return null; var bench = !!one(d, 'psu'), q = {}; Object.keys(c).forEach(function (k) { q[k] = bench && c.bench && c.bench[k] ? c.bench[k] : c[k]; }); return { k: c.k, c: q, m: m, prog: V.roles(d) }; }).filter(Boolean); }
  /* the switches at the start of a case, and at its end */
  function sw(d, x, end) { return V.stand(end ? x.m.after : x.k === 'no' ? x.m.d : d, end ? x.m.to : x.m.from, { prog: x.prog }); }
  P.robotWhatRules = { CASES: CASES, list: list, sw: sw };

  /* ================= the view ================= */
  var L = {
    h: B('מה יקרה אם', 'What if'), t: B('כאן מותר לטעות. בחרו טעות, נחשו מה יקרה, וראו את זה קורה במודל.', 'Here mistakes are allowed. Choose one, guess what will happen, and see it happen on the model.'),
    torn: B('החוט נקרע', 'The wire tore'), guess: B('מה יקרה?', 'What will happen?'), see: B('מפעילים...', 'Switching on...'), yes: B('ניחשתם נכון', 'You guessed right'), no: B('ניחשתם משהו אחר', 'You guessed something else'), real: B('ובמציאות', 'And in reality'), next: B('לטעות הבאה', 'To the next mistake'), all: B('לכל הטעויות', 'All the mistakes'), again: B('לראות שוב', 'See it again'), left: B('מה עוד עובד עכשיו', 'What still works now'),
    fin: B('עברתם על כל הטעויות. עכשיו אתם יודעים ממה להיזהר, ולמה.', 'You went over all the mistakes. Now you know what to be careful of, and why.')
  };
  P.robotWhat = function (cx) {
    var S = cx.S, W = cx.W, T = cx.T, btn = cx.btn, store = cx.store, h = cx.h, saved = cx.saved, g = null, pool = null, timer = 0, snd = P.robotSound;
    saved.w = saved.w || {};
    function cases() { if (!pool || pool.d !== store.d) pool = { d: store.d, l: list(store.d) }; return pool.l; }
    function live() { if (g && cases().indexOf(g.x) < 0) { clearTimeout(timer); g = null; } return g; }
    function design() { if (!live()) return null; var m = g.x.m; return g.step === 'told' ? m.after : g.step === 'ask' && (m.gone || g.x.k === 'bigfuse') ? store.d : m.d; }
    function stand() { var m = g.x.m, end = g.step === 'told' || (g.step === 'run' && !m.spark && !m.stuck); S.sw = V.stand(design(), end ? m.to : m.from, { prog: g.x.prog }); S.lastGo = S.sw.go; S.wave = null; W.jump = false; cx.forget(); }
    function look() { var m = g.x.m, p = (m.spark || m.smoke || [])[0] || m.stuck || m.air; if (p) h.focusPart(p); else if (m.mark && store.d.wires.some(function (w) { return w.id === m.mark[0]; })) h.focusWire(m.mark[0]); else h.plate(); }
    /* what is heard when the switches or the circuit change by themselves */
    function then(fn) { var s0 = S.sw, r0 = cx.now(); fn(); snd.turn(design(), { s: s0, r: r0 }, { s: S.sw, r: cx.now() }, { at: cx.touched(s0, S.sw) / 1000 }); }
    function pick(x) { clearTimeout(timer); snd.quiet(); g = { x: x, step: 'ask', guess: null }; S.fx = null; store.sel = null; W.sel = null; stand(); if (x.m.d.wires !== store.d.wires && !x.m.gone && x.m.mark && x.m.d.wires.length === store.d.wires.length && x.k !== 'thin') { snd.play('pull', 0.15); snd.play('join', 0.75); } h.render(); h.top(); look(); }
    function run(i) {
      var m = g.x.m; if (i !== null) g.guess = i; else { snd.quiet(); g.step = 'ask'; g.torn = null; stand(); }
      then(function () { g.step = 'run'; stand(); });
      if (m.gone) { snd.play('snap'); if (store.moved) store.moved('estop', T(L.torn), { at: [0, -3.4, 2.4], from: [0.9, 0.1, 1], tall: 15, ms: 4200 }); } if (m.air) snd.play('radioOff'); if (m.spark) { snd.play('spark', 0.04); snd.play('spark', 0.92); } if (m.smoke) snd.play('sizzle', 0.25); if (m.hot && !m.short) snd.play('cook', 0.1);
      S.fx = { t: performance.now(), smoke: m.smoke, hot: m.hot, spark: (m.spark || []).concat(m.short && m.pop ? m.pop : []) };
      var me = g, wait = m.stuck || m.melt ? 3800 : m.smoke || m.spark ? 2700 : 1600; h.render(); h.top();
      if (m.stuck) h.plate();
      timer = setTimeout(function () { if (g !== me || g.step !== 'run' || W.view !== 'what' || !W.on) return; tell(); }, wait);
    }
    function tell() {
      var m = g.x.m; if (m.pop) snd.play('blow'); then(function () { g.step = 'told'; stand(); }); snd.play(g.guess === g.x.c.a ? 'good' : 'so', 0.75); S.fx = { t: performance.now() - 2500, end: true, smoke: m.smoke, dead: m.dead, pop: m.pop };
      saved.w[g.x.k] = Math.max(saved.w[g.x.k] || 0, g.guess === g.x.c.a ? 2 : 1); cx.keep(); h.render(); h.top();
      if (m.pop && !m.short) h.focusPart(m.pop[0]); else if (m.spin || m.gone || m.air || g.x.k === 'no' || m.short) h.plate();
    }
    function listHtml() {
      var l = cases(), first = l.filter(function (x) { return !saved.w[x.k]; })[0];
      return '<div class="card lb-story"><h3>💥 ' + T(L.h) + '</h3><p>' + T(first ? L.t : L.fin) + '</p></div><div class="lh-list">' + l.map(function (x) { var v = saved.w[x.k]; return '<button type="button" class="lh-row' + (x === first ? ' next' : '') + '" data-lwc="' + x.k + '"><i>' + (v ? '✔' : '?') + '</i><span><b>' + T(x.c.q) + '</b></span></button>'; }).join('') + '</div>';
    }
    function html() {
      if (!live()) return listHtml();
      var c = g.x.c, l = cases(), i = l.indexOf(g.x), head = '<small class="muted">' + (i + 1) + ' / ' + l.length + '</small><h3>' + T(c.q) + '</h3>';
      if (g.step === 'ask') return '<div class="card lb-story on">' + head + '<p>' + T(c.s) + '</p></div><h3>' + T(L.guess) + '</h3><div class="lb-opts">' + c.o.map(function (o, q) { return '<button type="button" data-lwg="' + q + '">' + T(o) + '</button>'; }).join('') + '</div><div class="rf-acts">' + btn('data-lw="all"', T(L.all)) + '</div>';
      if (g.step === 'run') return '<div class="card lb-story on">' + head + '<p>' + T(L.see) + '</p></div>';
      var ok = g.guess === c.a, nx = l.slice(i + 1).concat(l.slice(0, i)).filter(function (x) { return !saved.w[x.k]; })[0];
      return '<div class="card lb-story ' + (ok ? 'won' : 'on') + '"><small class="muted">' + (ok ? '✔ ' + T(L.yes) : T(L.no)) + '</small><h3>' + T(c.h) + '</h3><p>' + T(c.p) + '</p><p class="lw-real"><b>' + T(L.real) + ':</b> ' + T(c.r) + '</p><div class="rf-acts">' + (nx ? btn('data-lwc="' + nx.k + '"', T(L.next), 'btn small') : '') + btn('data-lw="again"', '↻ ' + T(L.again)) + btn('data-lw="all"', T(L.all)) + '</div></div>' +
        (nx ? '' : '<p class="expect">' + T(L.fin) + '</p>') + '<h3>' + T(L.left) + '</h3>' + cx.lamps(true);
    }
    return {
      html: html, name: '💥 ', title: L.h, design: design, prog: function () { return live() ? g.x.prog : null; },
      done: function () { return cases().filter(function (x) { return saved.w[x.k]; }).length; }, of: function () { return cases().length; },
      open: function () { clearTimeout(timer); g = null; S.fx = null; S.sw = V.stand(store.d, {}); S.wave = null; cx.forget(); },
      scene: function (r) { if (!live()) return {}; var m = g.x.m; return { d: design(), look: r.look, amps: r.amps, mark: g.step === 'ask' || (g.step === 'told' && !m.melt) ? m.mark : null, burnt: g.step === 'told' ? m.melt : null, fx: S.fx, torn: m.gone && g.step !== 'ask' ? g.torn = g.torn || { w: store.d.wires.filter(function (w) { return w.id === m.gone; })[0], t: performance.now() } : null }; },
      runs: function () { return !!live(); }, stuck: function () { return live() && g.step === 'run' ? g.x.m.stuck : null; },
      click: function (b) {
        var v = b.getAttribute('data-lwc'); if (v) { pick(cases().filter(function (x) { return x.k === v; })[0]); return true; }
        if ((v = b.getAttribute('data-lwg')) !== null) { if (live() && g.step === 'ask') run(+v); return true; }
        v = b.getAttribute('data-lw'); if (!v) return false;
        if (v === 'all') { clearTimeout(timer); snd.quiet(); g = null; S.fx = null; S.sw = V.stand(store.d, {}); cx.forget(); h.render(); h.top(); h.plate(); }
        else if (v === 'again' && live()) { look(); run(null); }
        return true;
      }
    };
  };
})(window.PICO);
