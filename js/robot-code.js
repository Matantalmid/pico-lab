/* The robot workshop: from the wiring of the model to the real electronics. No drawing in this file.
   - tests(d): what to measure with a multimeter after each stage of the wiring, and at the first switch-on.
   - labels(d, A): the text of the numbered labels for the two ends of every wire.
   - program(d, A, which): the MicroPython program for the Pico, written from the wires of the design. */
(function (P) {
  'use strict';
  var B = function (he, en) { return { he: he, en: en }; };
  var E = P.robotElec;

  /* ================= the tests ================= */
  var MODE = {
    beep: B('צפצוף (רציפות), בלי מתח', 'Beep (continuity), no power'), ohm: B('התנגדות Ω, בלי מתח', 'Resistance Ω, no power'),
    volt: B('מתח ישר V⎓, עם מתח', 'DC volts V⎓, power on'), look: B('בעיניים', 'By eye')
  };
  function tests(d) {
    var out = [], by = {}, W = E.wiring(d);
    d.parts.forEach(function (p) { by[p.id] = p; });
    function list(k) { return d.parts.filter(function (p) { return E.kindOf(p) === k; }); }
    function one(k) { return list(k)[0]; }
    function nm(p) { return E.nameOf(d, p); }
    /* OUT+ and B− keep their sign on the right side inside a Hebrew line */
    function ltr(x) { return B(x.he.replace(/([A-Za-z0-9])([+−])(?=[^\w]|$)/g, '$1$2\u200e'), x.en); }
    function put(key, stage, mode, a, b, want, bad, ids, live) { out.push({ key: key, stage: stage, mode: mode, a: ltr(a), b: ltr(b), want: want, bad: ltr(bad), ids: ids.filter(Boolean).map(function (p) { return p.id; }), live: !!live }); }
    var buck = one('buck'), pico = one('pico'), rx = one('receiver'), xt = one('xt90'), brk = one('breaker'), con = one('contactor'), stop = one('estop'), go = one('start'), rel = one('relay'), bat = one('battery'), psu = !bat && one('psu'), drv = d.parts.filter(function (p) { return E.CHANNELS[E.kindOf(p)]; });
    var bts = list('driver').length > 0, yes = B('יש צפצוף', 'It beeps'), no = B('אין צפצוף', 'No beep');
    if (!drv.length) return out;
    var gnds = function (T) { return B(drv.map(function (p) { return 'GND של ' + nm(p).he; }).join(', ') + T.he, drv.map(function (p) { return 'GND of the ' + nm(p).en; }).join(', ') + T.en); };

    if (buck) put('v5short', 1, 'beep', B('OUT+ של הממיר', 'OUT+ of the converter'), B('OUT− של הממיר', 'OUT− of the converter'), no, B('יש קצר בין 5V למינוס. שלפו חוט אחר חוט ממפצל ה-5V עד שהצפצוף נפסק: החוט האחרון ששלפתם הוא הבעיה.', '5 V is shorted to minus. Pull the wires out of the 5 V splitter one by one until the beep stops: the last one is the fault.'), [buck]);
    if (pico) put('gnd', 1, 'beep', B('Pico, פין 38 (GND)', 'Pico, pin 38 (GND)'), gnds(rx ? B(', ו-− של המקלט', ', and − of the receiver') : B('', '')), B('יש צפצוף בכולם', 'It beeps at all of them'), B('בלי מינוס משותף ה-Pico והבקר לא מבינים זה את זה. בדקו את החוטים השחורים במפצל המינוס.', 'Without a common minus the Pico and the driver do not understand each other. Check the black wires at the minus splitter.'), [pico]);
    if (psu && stop && bts) {
      put('enStop', 1, 'beep', B('Pico, הפין של Enable', 'Pico, the enable pin'), B('R_EN של הבקר', 'R_EN of the driver'), B('יש צפצוף כשהלחצן משוחרר, ואין כשהוא לחוץ', 'It beeps with the button released, and not when it is pressed'), B('החוט צריך לעבור דרך C ו-NC. אם הצפצוף מופיע רק בלחיצה, הוא על NO.', 'The wire should run through C and NC. If it beeps only when pressed, it is on NO.'), [stop]);
      put('enPull', 1, 'ohm', B('R_EN של הבקר', 'R_EN of the driver'), B('מינוס, כשלחצן החירום לחוץ', 'minus, with the emergency stop pressed'), B('10kΩ או פחות', '10 kΩ or less'), B('חסר הנגד של 10kΩ בין ה-Enable למינוס. בלעדיו הבקר עלול להישאר פעיל כשהלחצן לחוץ.', 'The 10 kΩ resistor from enable to minus is missing. Without it the driver may stay on with the button pressed.'), drv);
    }
    W.motors.forEach(function (m) {
      if (!m.q) return;
      var p = by[m.id], n = nm(p), inLine = !!m.q.c.dir && list('fuse20').length > 0, t = m.q.c.m.map(function (x) { return E.termName(m.q.p, x).he; });
      put('coil' + m.id, 2, 'ohm', B(t[0] + ' של הבקר', t[0] + ' of the driver'), B(t[1] + ' של הבקר (' + n.he + ')' + (inLine ? '. הנתיך של 20A בפנים רק לבדיקה הזו' : ''), t[1] + ' of the driver (' + n.en + ')' + (inLine ? '. The 20 A fuse is in, only for this test' : '')), B('ערך נמוך, בערך 0.3 עד 5Ω', 'A low value, about 0.3 to 5 Ω'), B('אינסוף אומר שיש נתק: בדקו את המחברים, ושהנתיך של 20A נמצא במקום בזמן הבדיקה.', 'Infinite means a break: check the splices, and that the 20 A fuse is in place for this test.'), [p]);
      put('body' + m.id, 2, 'beep', B('חוט אחד של ' + n.he, 'One lead of the ' + n.en), B('גוף המתכת של המנוע', 'The metal body of the motor'), no, B('הבידוד של המנוע פגום. לא מחברים אותו.', 'The insulation of the motor is damaged. Do not connect it.'), [p]);
    });
    if (xt) put('minus', 3, 'beep', B('− בצד הרובוט של XT90', '− on the robot side of the XT90'), B(drv.map(function (p) { return 'B− של ' + nm(p).he; }).concat(buck ? ['IN− של הממיר'] : []).join(', '), drv.map(function (p) { return 'B− of the ' + nm(p).en; }).concat(buck ? ['IN− of the converter'] : []).join(', ')), B('יש צפצוף בכולם', 'It beeps at all of them'), B('חיבור רופף או חסר בקו המינוס. משכו בעדינות כל כבל שחור.', 'A loose or missing joint in the minus line. Pull every black cable gently.'), [xt]);
    if (xt) put('short', 4, 'beep', B('+ בצד הרובוט של XT90', '+ on the robot side of the XT90'), B('− בצד הרובוט של XT90', '− on the robot side of the XT90'), B('אין צפצוף. צפצוף קצר שנעלם הוא בסדר: אלה הקבלים שנטענים', 'No beep. A short beep that stops is fine: the capacitors are charging'), B('יש קצר. לא מחברים מקור כוח עד שמוצאים אותו. נתקו את B+ של הבקר ובדקו שוב.', 'There is a short. Connect no power source until it is found. Take B+ off the driver and test again.'), [xt]);
    if (brk && con) put('breaker', 4, 'beep', B('+ בצד הרובוט של XT90', '+ on the robot side of the XT90'), B('הדק 1 של הממסר', 'Terminal 1 of the contactor'), B('יש צפצוף כשהמפסק למעלה, ואין כשהוא למטה', 'It beeps with the breaker up, and not when it is down'), B('בדקו שהמצבר מגיע להדק 1 של המפסק, ושהברגים מהודקים על הנחושת ולא על הבידוד.', 'Check that the battery side reaches terminal 1 of the breaker, and that the screws press on copper, not on insulation.'), [brk]);
    if (con) put('open', 4, 'beep', B('הדק 1 של הממסר', 'Terminal 1 of the contactor'), B('הדק 2 של הממסר', 'Terminal 2 of the contactor'), no, B('המגע הראשי סגור גם בלי סליל. נעל כבל אולי נוגעת בשני הברגים, או שהממסר פגום.', 'The main contact is closed with no coil. A lug may touch both studs, or the contactor is faulty.'), [con]);
    if (psu && xt) put('plus', 4, 'beep', B('+ בצד הרובוט של XT90', '+ on the robot side of the XT90'), B('B+ של הבקר, ו-IN+ של הממיר', 'B+ of the driver, and IN+ of the converter'), B('יש צפצוף בשניהם', 'It beeps at both'), B('חיבור רופף או חסר במפצל ה-24V.', 'A loose or missing joint at the 24 V splitter.'), [xt]);
    if (con && stop) put('stopNc', 5, 'beep', B('C של לחצן החירום', 'C of the emergency stop'), B('NC של לחצן החירום', 'NC of the emergency stop'), B('יש צפצוף כשהוא משוחרר, ואין כשהוא לחוץ', 'It beeps when released, and not when pressed'), B('אם זה הפוך, החוט יושב על NO. בחיבור כזה הלחצן לא יעצור.', 'If it is the other way round, the wire sits on NO. Wired like that the button will not stop anything.'), [stop]);
    if (go) put('startNo', 5, 'beep', B('13 של לחצן ההתנעה', '13 of the start button'), B('14 של לחצן ההתנעה', '14 of the start button'), B('יש צפצוף רק בזמן הלחיצה', 'It beeps only while pressed'), B('צפצוף קבוע אומר שהמגע הוא NC, או שהלחצן ננעל. צריך מגע NO שחוזר.', 'A constant beep means an NC contact, or a button that locks. It must be an NO contact that springs back.'), [go]);
    if (con) put('coil', 5, 'ohm', B('A1 של הממסר', 'A1 of the contactor'), B('A2 של הממסר', 'A2 of the contactor'), B('עשרות עד מאות Ω. לא 0 ולא אינסוף', 'Tens to hundreds of Ω. Not 0 and not infinite'), B('0 אומר קצר בסליל או ברכיב ההגנה. אינסוף אומר שהסליל קרוע.', '0 means a short in the coil or in its protection part. Infinite means a broken coil.'), [con]);
    if (rel) put('relayNo', 5, 'beep', B('11 של ממסר העזר', '11 of the helper relay'), B('14 של ממסר העזר', '14 of the helper relay'), no, B('צפצוף במנוחה אומר שהחוט יושב על 12 (NC). העבירו אותו ל-14.', 'A beep at rest means the wire sits on 12 (NC). Move it to 14.'), [rel]);

    /* the first switch-on, in this order. The wheels are off the ground */
    var src = bat || psu;
    if (src && xt) put('src', 7, 'volt', B('+ בצד המקור של XT90, כשהוא עוד פתוח', '+ on the source side of the XT90, while it is still open'), B('− באותו צד', '− on the same side'), bat ? bts ? B('24 עד 27V, עם סימן חיובי', '24 to 27 V, with a positive sign') : B('24 עד 29.2V, עם סימן חיובי', '24 to 29.2 V, with a positive sign') : B('23.5 עד 24.5V, עם סימן חיובי', '23.5 to 24.5 V, with a positive sign'), B('סימן מינוס אומר שהקטבים הפוכים. אל תחברו את ה-XT90 לפני שמתקנים.', 'A minus sign means reversed poles. Do not join the XT90 before fixing it.'), [xt], true);
    if (buck) put('v5', 7, 'volt', B('OUT+ של הממיר', 'OUT+ of the converter'), B('OUT− של הממיר. ' + (bat ? 'הנתיכים של 20A בחוץ, לחצן החירום לחוץ' : 'לחצן החירום לחוץ'), 'OUT− of the converter. ' + (bat ? 'The 20 A fuses are out, the emergency stop is pressed' : 'The emergency stop is pressed')), B('4.9 עד 5.2V', '4.9 to 5.2 V'), B('אם אין 5V, נתקו מיד ובדקו את IN+ ו-IN−. מעל 5.3V לא מחברים את ה-Pico.', 'With no 5 V, disconnect at once and check IN+ and IN−. Above 5.3 V do not connect the Pico.'), [buck], true);
    if (rx) put('ibus', 7, 'volt', B('i-BUS SERVO S של המקלט, כשהחוט ל-Pico מנותק', 'i-BUS SERVO S of the receiver, with its wire to the Pico off'), B('− של המקלט, כשהשלט דלוק', '− of the receiver, with the remote on'), B('עד 3.3V', 'Up to 3.3 V'), B('מעל 3.4V צריך מחלק מתח (1kΩ ו-2kΩ) בין המקלט ל-Pico.', 'Above 3.4 V add a voltage divider (1 kΩ and 2 kΩ) between the receiver and the Pico.'), [rx], true);
    if (con) {
      put('dead', 7, 'volt', B('B+ של הבקר', 'B+ of the driver'), B('B− של הבקר, כשלחצן החירום לחוץ', 'B− of the driver, with the emergency stop pressed'), B('0V', '0 V'), B('יש מתח למנועים כשהלחצן לחוץ. נתקו מיד ובדקו את מעגל החירום.', 'The motors have power with the button pressed. Disconnect at once and check the stop circuit.'), drv, true);
      if (go) put('wait', 7, 'volt', B('B+ של הבקר', 'B+ of the driver'), B('B− של הבקר, אחרי שמשחררים את לחצן החירום', 'B− of the driver, after releasing the emergency stop'), B('עדיין 0V. רק לחיצה על ההתנעה מביאה את מתח המצבר', 'Still 0 V. Only the start button brings the battery voltage'), B('המתח חזר לבד: בדקו שסליל הממסר מקבל פלוס רק מ-14 של ממסר העזר.', 'Power came back by itself: check that the contactor coil gets plus only from 14 of the helper relay.'), [go], true);
      put('cut', 7, 'volt', B('B+ של הבקר', 'B+ of the driver'), B('B− של הבקר, כשלוחצים על החירום', 'B− of the driver, while pressing the emergency stop'), B('נשמעת נקישה, והמתח יורד ל-0 בתוך כמה שניות', 'A click is heard, and the voltage falls to 0 within a few seconds'), B('הלחצן לא מנתק. לא מכניסים את הנתיכים של 20A.', 'The button does not cut. Do not put the 20 A fuses in.'), [stop], true);
    } else if (psu && stop) put('enLive', 7, 'volt', B('R_EN של הבקר, כשתוכנית 2 רצה והמתג חמוש', 'R_EN of the driver, with program 2 running and armed'), B('מינוס', 'minus'), B('3.3V בערך. בלחיצה על החירום יורד ל-0', 'About 3.3 V. Pressing the emergency stop takes it to 0'), B('הלחצן לא מנתק את ה-Enable. לא מחברים את המנוע.', 'The button does not cut the enable line. Do not connect the motor.'), [stop], true);
    put('spin', 7, 'look', B('תוכנית 2, מנוע אחד לאט', 'Program 2, one motor slowly'), B(psu ? 'ידיים ושיער רחוק מהשרשרת' : 'הגלגלים באוויר, ואף אחד לא נוגע בשרשרת', psu ? 'Hands and hair away from the chain' : 'The wheels are in the air, and nobody touches the chain'), B('המנוע מסתובב לאט, לכיוון של הסטיק, ונעצר כשמשחררים אותו', 'The motor turns slowly, the way of the stick, and stops when it is let go'), B('כיוון הפוך: שנו את FLIP בתוכנית. לא זז: בדקו שהמתג חמוש, ושיש מתח ב-B+.' + (bts ? ' ב-BTS7960 נסו גם VCC מ-3V3 (פין 36) במקום 5V.' : ''), 'Wrong way: change FLIP in the program. Not moving: check that the switch is armed, and that B+ has voltage.' + (bts ? ' On a BTS7960 also try VCC from 3V3 (pin 36) instead of 5 V.' : '')), drv, true);
    put('lost', 7, 'look', B('מכבים את השלט באמצע סיבוב', 'Switch the remote off in the middle of a turn'), B('', ''), B('המנוע נעצר מיד', 'The motor stops at once'), B('הגדירו בשלט Failsafe לערוץ 5 במצב כבוי, ובדקו שוב.', 'Set the failsafe of channel 5 to off in the remote, and test again.'), drv, true);
    return out;
  }

  /* ================= labels for the wires ================= */
  function labels(d, A) {
    return E.steps(d, A.G).map(function (s) { return { no: s.no, c: s.w.c, g: s.w.g, len: s.len, stage: s.stage, a: s.a.name, b: s.b.name }; });
  }

  /* ================= the program ================= */
  /* what the wires say: the pin of the remote, and the pins, the side and the direction of every motor */
  function map(d, A) {
    var W = E.wiring(d), rx = W.receivers.filter(function (r) { return r.ibus.some(function (g) { return g.io % 4 === 1 && g.io < 22; }); })[0], out = { rx: rx ? rx.ibus.filter(function (g) { return g.io % 4 === 1 && g.io < 22; })[0].io : null, motors: [], missing: [] };
    if (!rx) out.missing.push(B('המקלט לא מחובר לפין RX של ה-Pico', 'The receiver is not wired to an RX pin of the Pico'));
    W.motors.forEach(function (m) {
      var g = A.G[m.id], q = m.q, n = E.nameOf(d, m.p);
      function io(t) { var x = q.s[t].io[0]; return x ? x.io : null; }
      if (!q) return out.missing.push(B(n.he + ' לא מחובר לבקר', 'The ' + n.en + ' is not wired to a driver'));
      var pins = q.c.sig.map(io);
      if (q.c.pwm.concat(q.c.dir || []).some(function (t) { return io(t) === null; })) return out.missing.push(B('לבקר של ' + n.he + ' חסר חוט אות', 'The driver of the ' + n.en + ' lacks a signal wire'));
      out.motors.push({ id: m.id, name: n, dual: !!q.c.dir, pwm: q.c.pwm.map(io), dir: q.c.dir ? io(q.c.dir) : null, en: q.c.en.map(io).filter(function (v, i, a) { return v !== null && a.indexOf(v) === i; }), right: g.c[2] >= 0, flip: m.dir * (g.out || 1) < 0, pins: pins });
    });
    if (!W.motors.length) out.missing.push(B('אין מנוע בתכנון', 'There is no motor in the design'));
    return out;
  }
  function program(d, A, which, t) {
    var M = map(d, A), T = t || function (x) { return x.he; }, L = [], he = function (h, e) { return T(B(h, e)); };
    if (M.missing.length) return { missing: M.missing, map: M };
    function add() { for (var i = 0; i < arguments.length; i++) L.push(arguments[i]); }
    function c(h, e) { L.push('# ' + he(h, e)); }
    var dual = M.motors.some(function (m) { return m.dual; }), single = M.motors.some(function (m) { return !m.dual; }), drive = which !== 1;
    c(['', 'תוכנית 1: בדיקת השלט. המנועים לא זזים.', 'תוכנית 2: מנוע אחד, לאט.', 'תוכנית 3: נסיעה.'][which], ['', 'Program 1: testing the remote. No motor moves.', 'Program 2: one motor, slowly.', 'Program 3: driving.'][which]);
    c('נכתבה לפי החיווט במודל. שיניתם חיווט? צרו אותה מחדש.', 'Written from the wiring of the model. Changed the wiring? Make it again.');
    add('from machine import Pin, UART' + (drive ? ', PWM, WDT' : ''), 'import time', '');
    c('המקלט: חוט i-BUS אחד', 'The receiver: one i-BUS wire');
    add('IBUS_RX = ' + M.rx, 'UART_ID = ' + ([1, 13, 17].indexOf(M.rx) >= 0 ? 0 : 1));
    c('הערוצים בשלט: פנייה, נסיעה ומתג חימוש', 'The channels: turn, drive and the arming switch');
    add('CH_TURN = 1', 'CH_GO = 2', 'CH_ARM = 5');
    if (drive) {
      add('');
      c('מהירות מרבית, מ-0 עד 1. מתחילים נמוך.', 'Top speed, from 0 to 1. Start low.');
      add('MAX_SPEED = ' + (which === 2 ? '0.2' : '0.4'));
      c('כמה המהירות יכולה לעלות בכל 20 אלפיות שנייה', 'How much the speed may rise every 20 milliseconds');
      add('RAMP = ' + (which === 2 ? '0.01' : '0.02'));
    }
    add('', '', 'class Remote:', '    def __init__(self):',
      '        self.uart = UART(UART_ID, baudrate=115200, tx=Pin(IBUS_RX - 1), rx=Pin(IBUS_RX), rxbuf=256)',
      "        self.buf = b''", '        self.ch = [1500] * 10', '        self.last = None', '',
      '    def update(self):', '        n = self.uart.any()', '        if n:', '            self.buf = (self.buf + self.uart.read(n))[-128:]',
      '        while len(self.buf) >= 32:', "            if self.buf[0] != 0x20 or self.buf[1] != 0x40:", '                self.buf = self.buf[1:]', '                continue',
      '            f = self.buf[:32]', '            if (0xFFFF - sum(f[:30])) & 0xFFFF != f[30] | (f[31] << 8):', '                self.buf = self.buf[1:]', '                continue',
      '            self.ch = [(f[2 + 2 * i] | (f[3 + 2 * i] << 8)) & 0x0FFF for i in range(10)]', '            self.last = time.ticks_ms()', '            self.buf = self.buf[32:]', '',
      '    def alive(self):', '        # ' + he('הגיעה הודעה תקינה ב-100 אלפיות השנייה האחרונות', 'a good message arrived in the last 100 milliseconds'), '        return self.last is not None and time.ticks_diff(time.ticks_ms(), self.last) < 100', '',
      '    def stick(self, n):', '        # ' + he('מ-1- עד 1, עם אזור מת באמצע', 'from -1 to 1, with a dead zone in the middle'), '        v = (self.ch[n - 1] - 1500) / 500', '        return 0 if abs(v) < 0.06 else max(-1, min(1, v))', '',
      '    def armed(self):', '        return self.alive() and self.ch[CH_ARM - 1] > 1700', '', '', 'remote = Remote()', "led = Pin('LED', Pin.OUT)", '');
    if (!drive) {
      add('while True:', '    remote.update()', '    led.value(remote.alive())', '    if remote.alive():', "        print('go %5.2f  turn %5.2f  armed %s  channels %s' % (remote.stick(CH_GO), remote.stick(CH_TURN), remote.armed(), remote.ch[:6]))", '    else:', "        print('" + 'no signal' + "')", '    time.sleep_ms(200)', '');
      return { text: L.join('\n'), map: M };
    }
    if (single) add('', 'class Bts7960:', '    # ' + he('שתי כניסות מהירות, אחת לכל כיוון, וקו Enable', 'two speed inputs, one for each way, and an enable line'), '    def __init__(self, fwd, back, enable, flip):',
      '        self.en = [Pin(p, Pin.OUT, value=0) for p in enable]', '        self.pwm = [PWM(Pin(fwd)), PWM(Pin(back))]', '        self.flip = flip', '        for p in self.pwm:', '            p.freq(15000)', '            p.duty_u16(0)', '',
      '    def enable(self, on):', '        for p in self.en:', '            p.value(1 if on else 0)', '',
      '    def speed(self, v):', '        if self.flip:', '            v = -v', '        d = int(min(1, abs(v)) * 65535)', '        self.pwm[1 if v >= 0 else 0].duty_u16(0)', '        self.pwm[0 if v >= 0 else 1].duty_u16(d)', '');
    if (dual) add('', 'class Mdds30:', '    # ' + he('כניסת מהירות וכניסת כיוון. מתגים: 1, 3, 4, 6 למעלה, 2 ו-5 למטה', 'a speed input and a direction input. Switches: 1, 3, 4, 6 up, 2 and 5 down'), '    def __init__(self, an, direction, flip):',
      '        self.dir = Pin(direction, Pin.OUT, value=0)', '        self.pwm = PWM(Pin(an))', '        self.pwm.freq(1000)', '        self.pwm.duty_u16(0)', '        self.flip = flip', '',
      '    def enable(self, on):', '        if not on:', '            self.pwm.duty_u16(0)', '',
      '    def speed(self, v):', '        if self.flip:', '            v = -v', '        self.dir.value(1 if v >= 0 else 0)', '        self.pwm.duty_u16(int(min(1, abs(v)) * 65535))', '');
    add('');
    c('המנועים. מסתובב הפוך? החליפו את הערך האחרון בין True ל-False.', 'The motors. Turning the wrong way? Swap the last value between True and False.');
    function make(m) { return m.dual ? 'Mdds30(' + m.pwm[0] + ', ' + m.dir + ', ' + (m.flip ? 'True' : 'False') + ')' : 'Bts7960(' + m.pwm[0] + ', ' + m.pwm[1] + ', [' + m.en.join(', ') + '], ' + (m.flip ? 'True' : 'False') + ')'; }
    var R = M.motors.filter(function (m) { return m.right; }), Lf = M.motors.filter(function (m) { return !m.right; });
    if (which === 2) {
      add('MOTORS = ['); M.motors.forEach(function (m) { add('    ' + make(m) + ',  # ' + T(m.name)); }); add(']');
      c('איזה מנוע לבדוק: 0 הוא הראשון ברשימה', 'Which motor to test: 0 is the first in the list');
      add('TEST = 0', 'active = [MOTORS[TEST]]', '', '', 'def targets():', '    return [remote.stick(CH_GO)]', '');
    } else {
      if (R.length) { add('RIGHT = ['); R.forEach(function (m) { add('    ' + make(m) + ',  # ' + T(m.name)); }); add(']'); } else add('RIGHT = []');
      if (Lf.length) { add('LEFT = ['); Lf.forEach(function (m) { add('    ' + make(m) + ',  # ' + T(m.name)); }); add(']'); } else add('LEFT = []');
      add('active = RIGHT + LEFT', '', '', 'def targets():', '    # ' + he('נסיעה כמו טנק: כל צד מקבל מהירות משלו', 'like a tank: each side gets its own speed'), '    go, turn = remote.stick(CH_GO), remote.stick(CH_TURN)', '    right, left = go - turn, go + turn', '    big = max(1, abs(right), abs(left))', '    return [right / big] * len(RIGHT) + [left / big] * len(LEFT)', '');
    }
    add('', 'def stop():', '    for i, m in enumerate(active):', '        now[i] = 0', '        m.speed(0)', '        m.enable(False)', '', '',
      'now = [0] * len(active)', 'ready = False', 'stop()');
    c('אם התוכנית נתקעת, ה-Pico מתאפס והמנועים נעצרים', 'If the program hangs, the Pico restarts and the motors stop');
    add('dog = WDT(timeout=1000)', '', 'while True:', '    dog.feed()', '    remote.update()',
      '    if not remote.armed():', '        # ' + he('אין אות, או שהמתג כבוי: עוצרים מיד', 'no signal, or the switch is off: stop at once'), '        ready = False', '        stop()',
      '    elif not ready:', '        # ' + he('מתחילים רק כשהסטיק באמצע', 'start only with the stick in the middle'), '        if remote.stick(CH_GO) == 0 and remote.stick(CH_TURN) == 0:', '            ready = True', '            for m in active:', '                m.enable(True)',
      '    else:', '        for i, want in enumerate(targets()):', '            want *= MAX_SPEED', '            step = RAMP if abs(want) > abs(now[i]) else RAMP * 3', '            now[i] += max(-step, min(step, want - now[i]))', '            active[i].speed(now[i])',
      '    led.value(ready)', '    time.sleep_ms(20)', '');
    return { text: L.join('\n'), map: M };
  }

  P.robotCode = { MODE: MODE, tests: tests, labels: labels, map: map, program: program };
})(window.PICO);
