/* The robot workshop: the electrical parts and their wires. No drawing in this file.
   - KINDS: every electrical part, its terminals, and what fits each terminal in reality.
     Sizes and terminal places come from js/robot-elec-data.js (made from the 3D models).
   - A design keeps its wires in d.wires: { id, a: [partId, terminal], b: [...], g: gauge, c: colour, via: [...], ok }.
   - nets() follows the wires and tells what each terminal is joined to, check() finds mistakes,
     power() says what happens when the breaker is on, and steps() gives the order of assembly.
   Lengths are in centimetres, like the rest of the workshop. */
(function (P) {
  'use strict';
  var B = function (he, en) { return { he: he, en: en }; };
  var DATA = P.robotElecData || {};

  /* ---------- what a wire end looks like ---------- */
  var FITS = {
    ring8: { name: B('נעל טבעת M8', 'M8 ring terminal'), max: 4 },
    ring5: { name: B('נעל טבעת M5', 'M5 ring terminal'), max: 2 },
    screw: { name: B('קצה חשוף של 8 מ"מ, עם שרוולית', '8 mm of bare wire, with a ferrule'), max: 2 },
    spade: { name: B('נעל שטוח נקבה 6.3 מ"מ', '6.3 mm female spade'), max: 1 },
    solder: { name: B('הלחמה ושרוול מתכווץ', 'Solder and heat-shrink'), max: 1 },
    lever: { name: B('קצה חשוף של 11 מ"מ, מתחת לידית', '11 mm of bare wire, under the lever'), max: 1 },
    pin: { name: B('מחבר דופונט נקבה', 'Female Dupont connector'), max: 1 },
    splice: { name: B('מחבר לחיצה, עם שרוול מתכווץ', 'Butt splice, with heat-shrink'), max: 1 },
    lead: { name: B('מחבר לחיצה אל החוט של החלק', 'Butt splice to the part\'s own lead'), max: 1 },
    grove: { name: B('כבל Grove שמגיע עם הבקר', 'The Grove cable that comes with the driver'), max: 1 }
  };
  /* wire sizes: outside radius of a silicone wire (cm), and what it is for */
  var GAUGES = {
    '10': { name: '10 AWG', r: 0.275, amp: 60, bend: 2.2 },
    '14': { name: '14 AWG', r: 0.175, amp: 20, bend: 1.4 },
    '18': { name: '18 AWG', r: 0.115, amp: 10, bend: 1 },
    '24': { name: '24 AWG', r: 0.075, amp: 2, bend: 0.6 }
  };
  var COLORS = {
    red: { name: B('אדום', 'red'), hex: '#d0232b' }, black: { name: B('שחור', 'black'), hex: '#1b1d20' }, yellow: { name: B('צהוב', 'yellow'), hex: '#e9b91f' },
    green: { name: B('ירוק', 'green'), hex: '#2f9e55' }, blue: { name: B('כחול', 'blue'), hex: '#2f6fd6' }, white: { name: B('לבן', 'white'), hex: '#e8ebee' },
    orange: { name: B('כתום', 'orange'), hex: '#ee7a22' }, purple: { name: B('סגול', 'purple'), hex: '#8a52c9' }, brown: { name: B('חום', 'brown'), hex: '#7a4b2a' }, grey: { name: B('אפור', 'grey'), hex: '#8b949b' }
  };

  /* ---------- Raspberry Pi Pico: the 40 pins ---------- */
  var PICO = {}, PINS = ['GP0', 'GP1', 'GND', 'GP2', 'GP3', 'GP4', 'GP5', 'GND', 'GP6', 'GP7', 'GP8', 'GP9', 'GND', 'GP10', 'GP11', 'GP12', 'GP13', 'GND', 'GP14', 'GP15',
    'GP16', 'GP17', 'GND', 'GP18', 'GP19', 'GP20', 'GP21', 'GND', 'GP22', 'RUN', 'GP26', 'GP27', 'AGND', 'GP28', 'VREF', '3V3', '3V3_EN', 'GND', 'VSYS', 'VBUS'];
  PINS.forEach(function (n, i) { PICO['P' + (i + 1)] = { n: n, pin: i + 1, fit: 'pin', w: 'logic', io: /^GP/.test(n) ? +n.slice(2) : undefined, gnd: /GND$/.test(n) }; });
  var RX = [1, 5, 9, 13, 17, 21];                    // the pins that can be the RX of a UART

  /* ---------- the parts ----------
     w: heavy (motor current), ctl (a thin 24 V feed), logic (5 V and signals).
     want: what the terminal should be joined to when everything is on: '24', '0', '5'. */
  var CH = {};
  ['CH1', 'CH2', 'CH3', 'CH4', 'CH5', 'CH6', 'BVCC', 'IBUS', 'SENS'].forEach(function (c) {
    var nm = { BVCC: 'B/VCC', IBUS: 'i-BUS SERVO', SENS: 'i-BUS SENS' }[c] || c;
    CH[c + 'S'] = { n: nm + ' S', fit: 'pin', w: 'logic', out: c !== 'BVCC' && c !== 'SENS' };
    CH[c + 'P'] = { n: nm + ' +', fit: 'pin', w: 'logic', rail: '5' };
    CH[c + 'M'] = { n: nm + ' −', fit: 'pin', w: 'logic', rail: '0' };
  });
  function many(prefix, n, t) { var o = {}; for (var i = 1; i <= n; i++) { o[prefix + i] = { n: String(i) }; Object.keys(t).forEach(function (k) { o[prefix + i][k] = t[k]; }); } return o; }

  var KINDS = {
    battery: { name: B('מצבר LiFePO4 24V 30Ah', 'LiFePO4 battery 24 V 30 Ah'), size: [19.2, 16.2, 17.1], kg: 6.85,
      role: B('מקור הכוח של הרובוט. המעגל שבתוכו (BMS) מרשה עד 30A ברציפות.', 'The robot\'s power source. The circuit inside it (BMS) allows up to 30 A continuously.'),
      T: { P: { n: '+', fit: 'ring8', w: 'heavy' }, N: { n: '−', fit: 'ring8', w: 'heavy' } } },
    fuse40: { name: B('בית נתיך MAXI עם נתיך 40A', 'MAXI fuse holder with a 40 A fuse'), size: [6.0, 2.6, 2.2], kg: 0.05, extra: true,
      role: B('הנתיך הראשי. יושב על כבל הפלוס, צמוד למצבר, ומגן על הכבל עוד לפני המפסק.', 'The main fuse. It sits on the plus cable right by the battery, and protects the cable even before the breaker.'),
      T: { A: { n: B('קצה 1', 'end 1'), fit: 'splice', w: 'heavy' }, B: { n: B('קצה 2', 'end 2'), fit: 'splice', w: 'heavy' } }, join: [['A', 'B']] },
    fuse20: { name: B('בית נתיך MAXI עם נתיך 20A', 'MAXI fuse holder with a 20 A fuse'), size: [6.0, 2.6, 2.2], kg: 0.05, extra: true,
      role: B('נתיך למנוע אחד. מנוע תקוע מושך הרבה יותר מ-13.7A, והנתיך מנתק אותו לפני שהוא נשרף.', 'A fuse for one motor. A jammed motor draws far more than its 13.7 A, and the fuse cuts it before it burns.'),
      T: { A: { n: B('קצה 1', 'end 1'), fit: 'splice', w: 'heavy' }, B: { n: B('קצה 2', 'end 2'), fit: 'splice', w: 'heavy' } }, join: [['A', 'B']] },
    xt90: { name: B('זוג מחברי XT90', 'XT90 connector pair'), size: [6.2, 2.1, 1.0], kg: 0.03,
      role: B('ניתוק המצבר ביד, בלי כלים. צד אחד על כבל המצבר והצד השני על חיווט הרובוט.', 'Disconnects the battery by hand, with no tools: one half on the battery cable, the other on the robot wiring.'),
      T: { AP: { n: B('צד המצבר +', 'battery side +'), fit: 'solder', w: 'heavy' }, AM: { n: B('צד המצבר −', 'battery side −'), fit: 'solder', w: 'heavy' }, BP: { n: B('צד הרובוט +', 'robot side +'), fit: 'solder', w: 'heavy' }, BM: { n: B('צד הרובוט −', 'robot side −'), fit: 'solder', w: 'heavy' } },
      join: [['AP', 'BP'], ['AM', 'BM']] },
    breaker: { name: B('מפסק DC 40A', 'DC breaker 40 A'), size: [1.8, 8.1, 7.5], kg: 0.12,
      role: B('מנתק את הפלוס לבד כשיש קצר, וגם משמש מתג ראשי. אם מסומנים עליו + ו-−, מחברים לפיהם.', 'Cuts the plus by itself on a short, and serves as the main switch. If it carries + and − marks, follow them.'),
      T: { 1: { n: B('1 (מהמצבר)', '1 (from the battery)'), fit: 'screw', w: 'heavy', want: '24' }, 2: { n: B('2 (לרובוט)', '2 (to the robot)'), fit: 'screw', w: 'heavy' } },
      join: [['1', '2', 'breaker']] },
    contactor: { name: B('ממסר CZW100A, סליל 24V', 'Contactor CZW100A, 24 V coil'), size: [5.8, 9.8, 5.6], kg: 0.43,
      role: B('מתג גדול שסליל קטן מפעיל. לחצן החירום מנתק את הסליל, והממסר מנתק את כל זרם המנועים.', 'A large switch worked by a small coil. The emergency stop cuts the coil, and the contactor cuts all the motor current.'),
      T: { 1: { n: B('1 (כניסה)', '1 (in)'), fit: 'ring8', w: 'heavy', want: '24' }, 2: { n: B('2 (יציאה)', '2 (out)'), fit: 'ring8', w: 'heavy' }, A1: { n: B('A1 (סליל +)', 'A1 (coil +)'), fit: 'spade', w: 'ctl', coil: 1 }, A2: { n: B('A2 (סליל −)', 'A2 (coil −)'), fit: 'spade', w: 'ctl', coil: 1 } },
      join: [['1', '2', 'coil']] },
    estop: { name: B('לחצן חירום 22 מ"מ', '22 mm emergency stop'), size: [7.0, 7.0, 9.0], kg: 0.15,
      role: B('בלחיצה הוא פותח את המגע שמזין את סליל הממסר, והמנועים נעצרים. המגע שלו חלש מדי לזרם של המנועים.', 'Pressing it opens the contact that feeds the contactor coil, and the motors stop. Its own contact is too weak for motor current.'),
      T: { C: { n: 'C', fit: 'solder', w: 'ctl' }, NC: { n: 'NC', fit: 'solder', w: 'ctl' }, NO: { n: 'NO', fit: 'solder', w: 'ctl' } },
      join: [['C', 'NC', 'estop'], ['C', 'NO', 'pressed']] },
    driver: { name: B('בקר מנוע BTS7960', 'BTS7960 motor driver'), size: [5.0, 5.0, 4.3], kg: 0.07,
      role: B('מקבל פקודות חלשות מה-Pico ומעביר את הזרם החזק למנוע אחד, בשני הכיוונים.', 'Takes weak commands from the Pico and passes the strong current to one motor, both ways.'),
      T: { BP: { n: 'B+', fit: 'screw', w: 'heavy', want: '24' }, BM: { n: 'B−', fit: 'screw', w: 'heavy', want: '0' }, MP: { n: 'M+', fit: 'screw', w: 'heavy' }, MM: { n: 'M−', fit: 'screw', w: 'heavy' },
        RPWM: { n: 'RPWM', fit: 'pin', w: 'logic', sig: 'pwm' }, LPWM: { n: 'LPWM', fit: 'pin', w: 'logic', sig: 'pwm' }, REN: { n: 'R_EN', fit: 'pin', w: 'logic', sig: 'en' }, LEN: { n: 'L_EN', fit: 'pin', w: 'logic', sig: 'en' },
        RIS: { n: 'R_IS', fit: 'pin', w: 'logic', opt: 1 }, LIS: { n: 'L_IS', fit: 'pin', w: 'logic', opt: 1 }, VCC: { n: 'VCC', fit: 'pin', w: 'logic', want: '5' }, GND: { n: 'GND', fit: 'pin', w: 'logic', want: '0' } },
      join: [['BM', 'GND']] },
    buck: { name: B('ממיר מתח 24V ל-5V, ‏3A', 'Converter 24 V to 5 V, 3 A'), size: [6.0, 2.7, 1.4], kg: 0.05,
      role: B('מוריד את 24V של המצבר ל-5V בשביל ה-Pico, המקלט והבקרים.', 'Brings the battery\'s 24 V down to 5 V for the Pico, the receiver and the drivers.'),
      T: { INP: { n: 'IN+', fit: 'lead', w: 'ctl', want: '24' }, INM: { n: 'IN−', fit: 'lead', w: 'ctl', want: '0' }, OUTP: { n: 'OUT+ 5V', fit: 'lead', w: 'logic' }, OUTM: { n: 'OUT−', fit: 'lead', w: 'logic' } },
      join: [['INM', 'OUTM']] },
    pico: { name: B('Raspberry Pi Pico', 'Raspberry Pi Pico'), size: [5.1, 2.1, 1.3], kg: 0.01,
      role: B('המוח של הרובוט: קורא את השלט דרך המקלט ושולח פקודות לבקרי המנוע.', 'The robot\'s brain: reads the remote through the receiver and sends commands to the motor drivers.'), T: PICO },
    receiver: { name: B('מקלט FS-iA6B', 'FS-iA6B receiver'), size: [4.7, 2.62, 1.5], kg: 0.015,
      role: B('קולט את השלט. חוט i-BUS אחד מעביר ל-Pico את כל הערוצים.', 'Hears the remote. One i-BUS wire carries all the channels to the Pico.'), T: CH },
    busbar: { name: B('פס חיבורים למינוס', 'Negative busbar'), size: [7.5, 2.2, 2.0], kg: 0.08, extra: true,
      role: B('כל חוטי המינוס נפגשים כאן, ולא על הדק קטן של אחד הבקרים.', 'All the negative wires meet here, and not on a small terminal of one driver.'),
      T: (function () { var o = many('T', 6, { fit: 'ring5', w: 'heavy', max: 2 }); o.T1 = { n: '1 (M8)', fit: 'ring8', w: 'heavy' }; return o; })(),
      join: [['T1', 'T2'], ['T2', 'T3'], ['T3', 'T4'], ['T4', 'T5'], ['T5', 'T6']] },
    lever: { name: B('מחבר ידיות, 5 כניסות', '5-way lever connector'), size: [3.0, 1.9, 0.9], kg: 0.006, extra: true,
      role: B('מחבר עד חמישה חוטים יחד, בלי הלחמה. שימושי לפיצול של 5V ושל המינוס.', 'Joins up to five wires with no soldering. Useful for splitting 5 V and ground.'),
      T: many('L', 5, { fit: 'lever', w: 'ctl' }), join: [['L1', 'L2'], ['L2', 'L3'], ['L3', 'L4'], ['L4', 'L5']] },
    fuse: { name: B('בית נתיך עם נתיך 5A', 'Fuse holder with a 5 A fuse'), size: [4.5, 2.0, 1.2], kg: 0.015, extra: true,
      role: B('מגן על החוטים הדקים שיוצאים מקו ה-24V. המפסק הראשי גדול מדי בשבילם.', 'Protects the thin wires that leave the 24 V line. The main breaker is far too large for them.'),
      T: { A: { n: B('כניסה', 'in'), fit: 'lead', w: 'ctl' }, B: { n: B('יציאה', 'out'), fit: 'lead', w: 'ctl' } }, join: [['A', 'B']] },
    duo: { name: B('בקר מנועים כפול MDDS30', 'MDDS30 dual motor driver'), size: [10.2, 8.1, 4.2], kg: 0.2, extra: true,
      role: B('בקר אחד לשני המנועים, עד 35V ו-30A לכל מנוע, ולכן הוא מתאים גם למצבר מלא (29.2V). הוא לא מפעיל מנוע בהדלקה אם הפקודה אינה אפס.', 'One driver for both motors, up to 35 V and 30 A for each, so it also suits a full battery (29.2 V). At power-up it does not run a motor unless the command is zero.'),
      T: { MLA: { n: 'MLA', fit: 'screw', w: 'heavy', p: [-4.1, -4.05, 1.2], d: [0, -1, 0] }, MLB: { n: 'MLB', fit: 'screw', w: 'heavy', p: [-2.9, -4.05, 1.2], d: [0, -1, 0] }, BP: { n: 'B+', fit: 'screw', w: 'heavy', want: '24', p: [-0.7, -4.05, 1.2], d: [0, -1, 0] }, BM: { n: 'B−', fit: 'screw', w: 'heavy', want: '0', p: [0.7, -4.05, 1.2], d: [0, -1, 0] }, MRA: { n: 'MRA', fit: 'screw', w: 'heavy', p: [2.9, -4.05, 1.2], d: [0, -1, 0] }, MRB: { n: 'MRB', fit: 'screw', w: 'heavy', p: [4.1, -4.05, 1.2], d: [0, -1, 0] },
        AN1: { n: B('AN1 (מהירות שמאל)', 'AN1 (left speed)'), fit: 'grove', w: 'logic', sig: 'pwm', p: [-2.2, 3.6, 1.5], d: [0, 0, 1] }, AN2: { n: B('AN2 (מהירות ימין)', 'AN2 (right speed)'), fit: 'grove', w: 'logic', sig: 'pwm', p: [-1.6, 3.6, 1.5], d: [0, 0, 1] }, IN1: { n: B('IN1 (כיוון שמאל)', 'IN1 (left direction)'), fit: 'grove', w: 'logic', sig: 'dir', p: [0.6, 3.6, 1.5], d: [0, 0, 1] }, IN2: { n: B('IN2 (כיוון ימין)', 'IN2 (right direction)'), fit: 'grove', w: 'logic', sig: 'dir', p: [1.2, 3.6, 1.5], d: [0, 0, 1] }, GND: { n: 'GND', fit: 'grove', w: 'logic', want: '0', p: [2.4, 3.6, 1.5], d: [0, 0, 1] } },
      join: [['BM', 'GND']] },
    start: { name: B('לחצן התנעה ירוק 22 מ"מ', 'Green 22 mm start button'), size: [5.0, 5.2, 6.2], kg: 0.06, extra: true,
      role: B('מגע NO: מחובר רק בזמן הלחיצה. אחרי שמשחררים את לחצן החירום המנועים מקבלים מתח רק כשלוחצים כאן.', 'A NO contact: joined only while pressed. After the emergency stop is released, the motors get power only when this is pressed.'),
      T: { 13: { n: '13', fit: 'screw', w: 'ctl', p: [-0.8, -2.6, 1.2], d: [0, -1, 0] }, 14: { n: '14', fit: 'screw', w: 'ctl', p: [0.8, -2.6, 1.2], d: [0, -1, 0] } },
      join: [['13', '14', 'start']] },
    relay: { name: B('ממסר עזר 24V עם בסיס', '24 V helper relay with a socket'), size: [2.3, 7.4, 6.5], kg: 0.07, extra: true,
      role: B('זוכר שלחצו על לחצן ההתנעה: המגע שלו ממשיך להזין את הסליל שלו. כשלחצן החירום נלחץ הוא נופל, ונשאר למטה עד ההתנעה הבאה.', 'Remembers that start was pressed: its own contact keeps feeding its coil. When the emergency stop is pressed it drops, and stays down until the next start.'),
      T: { 12: { n: '12 (NC)', fit: 'screw', w: 'ctl', p: [-0.7, 3.7, 1.2], d: [0, 1, 0] }, 14: { n: '14 (NO)', fit: 'screw', w: 'ctl', p: [0, 3.7, 1.2], d: [0, 1, 0] }, 11: { n: '11 (COM)', fit: 'screw', w: 'ctl', p: [0.7, 3.7, 1.2], d: [0, 1, 0] }, A1: { n: B('A1 (סליל +)', 'A1 (coil +)'), fit: 'screw', w: 'ctl', coil: 1, p: [-0.5, -3.7, 1.2], d: [0, -1, 0] }, A2: { n: B('A2 (סליל −)', 'A2 (coil −)'), fit: 'screw', w: 'ctl', coil: 1, p: [0.5, -3.7, 1.2], d: [0, -1, 0] } },
      join: [['11', '14', 'coil'], ['11', '12', 'rest']] },
    psu: { name: B('ספק 24V 5A סגור', 'Enclosed 24 V 5 A supply'), size: [16.5, 6.5, 3.6], kg: 0.6, extra: true,
      role: B('מקור הכוח של עמדת הניסוי: ספק שולחני סגור, כמו של מחשב נייד, או ספק מעבדה. הוא מגביל את הזרם בעצמו. לא משתמשים בספק שהדקי ה-220V שלו חשופים.', 'The power source of the test stand: an enclosed desktop supply, like a laptop\'s, or a lab supply. It limits the current by itself. Never use a supply with bare mains terminals.'),
      T: { P: { n: '+', fit: 'screw', w: 'heavy', p: [8.2, 0.7, 1.8], d: [1, 0, 0] }, N: { n: '−', fit: 'screw', w: 'heavy', p: [8.2, -0.7, 1.8], d: [1, 0, 0] } } },
    motor: { name: B('מנוע MY1016Z', 'MY1016Z motor'), T: { MP: { n: B('חוט אדום', 'red lead'), fit: 'lead', w: 'heavy' }, MM: { n: B('חוט שחור', 'black lead'), fit: 'lead', w: 'heavy' } } }
  };
  /* the sizes and terminal places measured on the 3D models (mm there, cm here) */
  Object.keys(KINDS).forEach(function (k) {
    var q = DATA[k];
    if (!q) return;
    if (q.size && k !== 'motor') KINDS[k].size = q.size.map(function (v) { return v / 10; });
    Object.keys(q.t || {}).forEach(function (id) { var t = KINDS[k].T[id]; if (t) { t.p = q.t[id].slice(0, 3).map(function (v) { return v / 10; }); t.d = q.t[id].slice(3, 6); } });
  });
  /* a part with no 3D model yet: its terminals stand along its two long sides */
  Object.keys(KINDS).forEach(function (k) {
    var ids = Object.keys(KINDS[k].T), s = KINDS[k].size || [10, 10, 10];
    ids.forEach(function (id, i) {
      var t = KINDS[k].T[id];
      if (t.p) return;
      var half = Math.ceil(ids.length / 2), side = i < half ? -1 : 1, q = i % half;
      t.p = [((q + 0.5) / half - 0.5) * s[0] * 0.9, side * s[1] / 2, s[2] * 0.5]; t.d = [0, side, 0];
    });
  });

  /* which electrical part a part of the design is (null for a mechanical part) */
  function kindOf(p) { return !p ? null : p.type === 'elec' ? (KINDS[p.kind] ? p.kind : null) : p.type === 'battery' || p.type === 'estop' || p.type === 'motor' ? p.type : null; }
  function isSource(p) { var k = kindOf(p); return k === 'battery' || k === 'psu'; }
  function terms(p) { var k = kindOf(p); return k ? KINDS[k].T : {}; }
  function term(p, id) { return terms(p)[id]; }
  function L2(v) { return typeof v === 'string' ? B(v, v) : v; }

  /* ---------- where a terminal is in the world ----------
     The 3D models have z out of the mounting face. g is the resolved part of robot-design.js; g.base is
     the middle of its mounting face, and g.ex, g.ey, g.ez are the directions of the model's axes. */
  function at(g, v) { return [0, 1, 2].map(function (i) { return g.base[i] + g.ex[i] * v[0] + g.ey[i] * v[1] + g.ez[i] * v[2]; }); }
  function dirOf(g, v) { return [0, 1, 2].map(function (i) { return g.ex[i] * v[0] + g.ey[i] * v[1] + g.ez[i] * v[2]; }); }
  function place(g, id) {
    var t = g && !g.bad && g.base && term(g.part, id);
    return t && t.p ? { p: at(g, t.p), d: dirOf(g, t.d) } : null;
  }

  /* ---------- the nets: what is joined to what ----------
     state.breaker (on), state.estop (pressed), state.coils ({ partId: closed }) */
  function key(e) { return e[0] + '.' + e[1]; }
  /* the branch of a single motor: the four narrow power terminals of a BTS7960, the outputs of the dual driver, and the leads of the motor.
     14 AWG goes there, behind the 20 A fuse of that motor. Everywhere else motor current needs 10 AWG */
  function atDriver(by, w) { return [w.a, w.b].some(function (e) { var k = kindOf(by[e[0]]); return k === 'motor' || (k === 'driver' && /^(BP|BM|MP|MM)$/.test(e[1])) || (k === 'duo' && /^M/.test(e[1])); }); }
  var THICK = { xt90: 1, breaker: 1, contactor: 1, busbar: 1, fuse20: 1, fuse40: 1 };
  /* opt.thick: only what can carry motor current. opt.pull: a kind of fuse that is taken out */
  function union(d, state, opt) {
    var up = {}; opt = opt || {};
    function root(k) { if (up[k] === undefined) up[k] = k; while (up[k] !== k) { up[k] = up[up[k]]; k = up[k]; } return k; }
    function tie(a, b) { up[root(a)] = root(b); }
    d.parts.forEach(function (p) {
      var k = kindOf(p);
      if (!k || (opt.thick && !THICK[k]) || (opt.pull && opt.pull[k])) return;
      (KINDS[k].join || []).forEach(function (j) {
        if (j[2] === 'pressed') return;
        if (j[2] === 'breaker' && !state.breaker) return;
        if (j[2] === 'estop' && state.estop) return;
        if (j[2] === 'coil' && !(state.coils && state.coils[p.id])) return;
        if (j[2] === 'rest' && state.coils && state.coils[p.id]) return;
        if (j[2] === 'start' && !state.start) return;
        tie(p.id + '.' + j[0], p.id + '.' + j[1]);
      });
      if (k === 'pico') { var gn = null; Object.keys(PICO).forEach(function (t) { if (PICO[t].gnd) { if (gn) tie(p.id + '.' + gn, p.id + '.' + t); gn = t; } }); }
      if (k === 'receiver') ['P', 'M'].forEach(function (r) { ['CH2', 'CH3', 'CH4', 'CH5', 'CH6', 'BVCC', 'IBUS', 'SENS'].forEach(function (c) { tie(p.id + '.CH1' + r, p.id + '.' + c + r); }); });
    });
    var byId = {}; if (opt.thick) d.parts.forEach(function (p) { byId[p.id] = p; });
    (d.wires || []).forEach(function (w) { if (!opt.thick || w.g === '10' || (w.g === '14' && atDriver(byId, w))) tie(key(w.a), key(w.b)); });
    return root;
  }
  /* the voltage of every net, worked out until nothing changes: contactors and relays close when their coil is fed,
     converters give 5 V when they are fed. sw.coils says which coils were closed a moment ago, so that a relay that holds itself stays closed */
  function hasCoil(p) { var k = kindOf(p); return k === 'contactor' || k === 'relay'; }
  function live(d, sw) {
    var st = { breaker: sw.breaker, estop: sw.estop, start: sw.start, coils: sw.coils || {} }, bats = d.parts.filter(function (p) { return p.type === 'battery' || (kindOf(p) === 'psu' && sw.breaker); }), r, V, turn = 0, moved = true;
    while (moved && turn++ < 8) {
      moved = false; r = union(d, st); V = {};
      bats.forEach(function (b) { V[r(b.id + '.N')] = '0'; });
      bats.forEach(function (b) { var k = r(b.id + '.P'); V[k] = V[k] === '0' ? 'short' : '24'; });
      d.parts.forEach(function (p) {
        if (kindOf(p) !== 'buck' || V[r(p.id + '.INP')] !== '24' || V[r(p.id + '.INM')] !== '0') return;
        var o = r(p.id + '.OUTP');
        if (V[o] === undefined) V[o] = '5'; else if (V[o] !== '5') V[o] = 'short';
      });
      if (!sw.freeze) d.parts.forEach(function (p) {
        if (!hasCoil(p)) return;
        var a = V[r(p.id + '.A1')], b = V[r(p.id + '.A2')], on = kindOf(p) === 'relay' ? (a === '24' && b === '0') || (a === '0' && b === '24') : a === '24' && b === '0';
        if (!!st.coils[p.id] !== on) { var c = {}; Object.keys(st.coils).forEach(function (q) { c[q] = st.coils[q]; }); c[p.id] = on; st.coils = c; moved = true; }
      });
    }
    return { root: r, V: V, coils: st.coils, of: function (pid, t) { return V[r(pid + '.' + t)]; }, same: function (a, at1, b, bt) { return r(a + '.' + at1) === r(b + '.' + bt); } };
  }

  /* ---------- who drives what: the wires behind each driver and each motor ----------
     m: the two motor terminals. sig: the inputs. fwd, back: which input gets the speed for each way. need: what else the inputs want */
  var CHANNELS = {
    driver: [{ m: ['MP', 'MM'], sig: ['RPWM', 'LPWM', 'REN', 'LEN'], pwm: ['RPWM', 'LPWM'], en: ['REN', 'LEN'] }],
    duo: [{ side: B('שמאל', 'left'), m: ['MLA', 'MLB'], sig: ['AN1', 'IN1'], pwm: ['AN1'], dir: 'IN1', en: [] }, { side: B('ימין', 'right'), m: ['MRA', 'MRB'], sig: ['AN2', 'IN2'], pwm: ['AN2'], dir: 'IN2', en: [] }]
  };
  function wiring(d) {
    var all = {}, on = null;
    d.parts.forEach(function (p) { if (hasCoil(p)) all[p.id] = true; });
    on = live(d, { breaker: true, estop: false, coils: all, freeze: true });        // every switch closed: the wiring as drawn
    function list(k) { return d.parts.filter(function (p) { return kindOf(p) === k; }); }
    var out = { on: on, motors: [], drivers: [], receivers: [], picos: list('pico') };
    out.gpio = function (pid, t) {                    // the Pico pins on the same net as this terminal
      var r = on.root(pid + '.' + t), hit = [];
      out.picos.forEach(function (q) { Object.keys(PICO).forEach(function (tk) { if (PICO[tk].io !== undefined && on.root(q.id + '.' + tk) === r) hit.push({ part: q.id, t: tk, io: PICO[tk].io, pin: PICO[tk].pin }); }); });
      return hit;
    };
    /* one entry for every motor output: a BTS7960 has one, the dual driver has two */
    d.parts.forEach(function (p) {
      (CHANNELS[kindOf(p)] || []).forEach(function (c) {
        var s = {};
        c.sig.forEach(function (t) { s[t] = { io: out.gpio(p.id, t), v: on.of(p.id, t) }; });
        out.drivers.push({ id: p.id, p: p, c: c, s: s, motors: [] });
      });
    });
    list('motor').forEach(function (m) {
      var x = { id: m.id, p: m, driver: null, q: null, dir: 0, half: false };
      out.drivers.forEach(function (q) {
        var P1 = q.c.m[0], M1 = q.c.m[1], pp = on.same(m.id, 'MP', q.id, P1), mm = on.same(m.id, 'MM', q.id, M1), pm = on.same(m.id, 'MP', q.id, M1), mp = on.same(m.id, 'MM', q.id, P1);
        if (pp && mm) { x.driver = q.id; x.q = q; x.dir = 1; } else if (pm && mp) { x.driver = q.id; x.q = q; x.dir = -1; } else if ((pp || mm || pm || mp) && !x.driver) { x.half = true; }
      });
      if (x.q) x.q.motors.push(m.id);
      out.motors.push(x);
    });
    list('receiver').forEach(function (p) {
      var ib = out.gpio(p.id, 'IBUSS'), ch = [];
      for (var i = 1; i <= 6; i++) if (out.gpio(p.id, 'CH' + i + 'S').length) ch.push(i);
      out.receivers.push({ id: p.id, ibus: ib, ch: ch });
    });
    return out;
  }

  /* ---------- the checks ---------- */
  function fitOf(p, id) { var t = term(p, id); return FITS[t.fit]; }
  function maxOf(p, id) { var t = term(p, id); return t.max || FITS[t.fit].max; }
  function nameOf(d, p) {                             // "BTS7960 motor driver 2": numbered when there is more than one
    var k = kindOf(p), nm = KINDS[k].name, same = d.parts.filter(function (q) { return kindOf(q) === k; }), i = same.indexOf(p) + 1;
    if (p.name) return B(p.name, p.name);
    return same.length > 1 ? B(nm.he + ' ' + i, nm.en + ' ' + i) : nm;
  }
  /* the name of a terminal, and of a part with its terminal. Each piece keeps its own reading direction, so B− and M+ never turn over inside a Hebrew line */
  var FSI = '\u2068', PDI = '\u2069';
  function termName(p, t) { var x = term(p, t), n = x && L2(x.n); return !x ? B('?', '?') : kindOf(p) === 'pico' ? B(x.n + ' (פין ' + x.pin + ')', x.n + ' (pin ' + x.pin + ')') : n; }
  function endName(d, e) {
    var p = d.parts.filter(function (q) { return q.id === e[0]; })[0];
    if (!p || !term(p, e[1])) return B('?', '?');
    var n = nameOf(d, p), x = termName(p, e[1]);
    return B(FSI + n.he + PDI + ', ' + FSI + x.he + PDI, n.en + ', ' + x.en);
  }
  function hasElec(d) { return !!(d.wires && d.wires.length) || d.parts.some(function (p) { return p.type === 'elec'; }); }

  function check(d) {
    var out = [], ws = d.wires || [], by = {}, count = {};
    if (!hasElec(d)) return out;
    function add(lvl, k, ids, wires, he, en, why) { out.push({ lvl: lvl, key: k, ids: ids || [], wires: wires || [], t: B(he, en), why: why || null }); }
    d.parts.forEach(function (p) { by[p.id] = p; });
    ws.forEach(function (w) { [w.a, w.b].forEach(function (e) { (count[key(e)] = count[key(e)] || []).push(w.id); }); });
    var W = wiring(d), on = W.on, N = function (p) { return nameOf(d, p); };
    function label(v) { return { '24': '24V', '0': 'מינוס', '5': '5V', short: 'קצר' }[v]; }
    function labelE(v) { return { '24': '24 V', '0': 'minus', '5': '5 V', short: 'a short' }[v]; }
    function list(k) { return d.parts.filter(function (p) { return kindOf(p) === k; }); }
    /* a design runs from its battery, or, on a test stand, from an enclosed supply that limits its own current */
    var bats = list('battery'), bat = bats[0], psu = !bat && list('psu')[0], src = bat || psu, shut = {}, drv = [];
    d.parts.forEach(function (p) { if (hasCoil(p)) shut[p.id] = true; if (CHANNELS[kindOf(p)]) drv.push(p); });
    function ways(q) { return N(q.p).he + (q.c.side ? ', צד ' + q.c.side.he : ''); }
    function waysE(q) { return N(q.p).en + (q.c.side ? ', ' + q.c.side.en + ' side' : ''); }
    /* half of a dual driver that nobody uses */
    function idle(q) { return !!q.c.side && !q.motors.length && !q.c.m.concat(q.c.sig).some(function (t) { return count[q.id + '.' + t]; }) && W.drivers.some(function (o) { return o.id === q.id && o.motors.length; }); }
    var thick = union(d, { breaker: true, estop: false, coils: shut }, { thick: true });

    /* a short: the plus and the minus of the battery, or of the 5 V, meet */
    var shorted = Object.keys(on.V).some(function (k) { return on.V[k] === 'short'; });
    if (shorted) add('err', 'short', src ? [src.id] : [], ws.filter(function (w) { return on.V[on.root(key(w.a))] === 'short'; }).map(function (w) { return w.id; }), 'קצר: הפלוס והמינוס מחוברים זה לזה.', 'A short: plus and minus are joined.', B('בקצר הזרם עולה למאות אמפרים. הכבל נשרף, והמצבר עלול להתלקח.', 'In a short the current rises to hundreds of amps. The cable burns, and the battery may catch fire.'));

    /* every terminal that must see a certain voltage */
    if (!shorted) d.parts.forEach(function (p) {
      var k = kindOf(p), T = terms(p);
      if (!k || isSource(p)) return;
      Object.keys(T).forEach(function (id) {
        var t = T[id], v = on.of(p.id, id), used = count[p.id + '.' + id];
        if (t.want && v === t.want && !used && k !== 'breaker' && k !== 'contactor') add('todo', 'open', [p.id], [], N(p).he + ': להדק ' + L2(t.n).he + ' צריך להגיע חוט משלו, ועדיין אין.', N(p).en + ': terminal ' + L2(t.n).en + ' needs a wire of its own, and has none yet.', B('בלי החוט הזה הזרם יחזור דרך חוטי האות הדקים.', 'Without it the current returns through the thin signal wires.'));
        if (t.want) {
          if (v === undefined) { if (k !== 'breaker' && k !== 'contactor' || !used) add('todo', 'open', [p.id], [], N(p).he + ': ההדק ' + L2(t.n).he + ' צריך להגיע ל' + (t.want === '0' ? 'מינוס' : '-' + label(t.want)) + ', ועדיין לא מחובר.', N(p).en + ': terminal ' + L2(t.n).en + ' must reach ' + labelE(t.want) + ', and is not connected yet.'); }
          else if (v !== t.want) add('err', 'wrong', [p.id], used, N(p).he + ': להדק ' + L2(t.n).he + ' מגיע ' + label(v) + ' במקום ' + label(t.want) + '.', N(p).en + ': terminal ' + L2(t.n).en + ' gets ' + labelE(v) + ' instead of ' + labelE(t.want) + '.', t.want === '5' && v === '24' ? B('24V על רכיב של 5V שורף אותו מיד.', '24 V on a 5 V part burns it at once.') : B('חיבור הפוך שורף את רוב הרכיבים מיד.', 'A reversed connection burns most parts at once.'));
        } else if (t.w === 'logic' && v === '24') add('err', 'over', [p.id], used, N(p).he + ': 24V מגיעים להדק ' + L2(t.n).he + ', שמיועד ל-5V או ל-3.3V.', N(p).en + ': 24 V reaches terminal ' + L2(t.n).en + ', made for 5 V or 3.3 V.', B('24V על רכיב של 5V שורף אותו מיד.', '24 V on a 5 V part burns it at once.'));
        else if (t.rail && v !== undefined && v !== t.rail) add('err', 'wrong', [p.id], used, N(p).he + ': להדק ' + t.n + ' מגיע ' + label(v) + ' במקום ' + label(t.rail) + '.', N(p).en + ': terminal ' + t.n + ' gets ' + labelE(v) + ' instead of ' + labelE(t.rail) + '.', B('חיבור הפוך שורף את רוב הרכיבים מיד.', 'A reversed connection burns most parts at once.'));
        else if (k === 'pico' && v === '5' && t.n !== 'VSYS' && t.n !== 'VBUS') add('err', 'five', [p.id], used, 'Pico: ‏5V מגיעים לפין ' + t.n + ', שמיועד ל-3.3V.', 'Pico: 5 V reaches pin ' + t.n + ', made for 3.3 V.', B('הזינו את ה-Pico רק דרך VSYS (פין 39).', 'Feed the Pico only through VSYS (pin 39).'));
        else if (k === 'pico' && v === '5' && t.n === 'VBUS') add('warn', 'vbus', [p.id], used, 'ה-Pico מוזן דרך VBUS. עדיף VSYS (פין 39).', 'The Pico is fed through VBUS. VSYS (pin 39) is better.', B('VBUS מחובר ישירות לשקע ה-USB, ולכן ה-5V יחזרו אל המחשב.', 'VBUS is joined straight to the USB socket, so the 5 V would go back into the computer.'));
        else if (k === 'pico' && v === '0' && !t.gnd && used) add('err', 'pin0', [p.id], used, 'Pico: הפין ' + t.n + ' מחובר למינוס.', 'Pico: pin ' + t.n + ' is joined to minus.', null);
      });
    });

    /* power for the Pico and the receiver */
    list('pico').forEach(function (p) {
      if (on.of(p.id, 'P39') === undefined && on.of(p.id, 'P40') === undefined) add('todo', 'open', [p.id], [], 'ל-Pico אין מתח. חברו 5V מהממיר אל VSYS (פין 39).', 'The Pico has no power. Bring 5 V from the converter to VSYS (pin 39).');
      if (on.of(p.id, 'P38') === undefined) add('todo', 'open', [p.id], [], 'ה-GND של ה-Pico לא מחובר למינוס המשותף.', 'The Pico\'s GND is not joined to the common minus.', B('בלי מינוס משותף הבקרים והמקלט לא מבינים את האותות של ה-Pico.', 'Without a common minus the drivers and the receiver cannot read the Pico\'s signals.'));
    });
    W.receivers.forEach(function (r) {
      var p = by[r.id];
      if (on.of(p.id, 'CH1P') === undefined || on.of(p.id, 'CH1M') === undefined) add('todo', 'open', [p.id], [], 'למקלט חסר מתח: + ל-5V ו-− למינוס.', 'The receiver needs power: + to 5 V and − to minus.');
      if (!r.ibus.length && !r.ch.length) add('todo', 'open', [p.id], [], 'האות של המקלט לא מגיע ל-Pico. חברו את i-BUS SERVO S לפין RX, למשל GP1.', 'The receiver\'s signal does not reach the Pico. Join i-BUS SERVO S to an RX pin, such as GP1.');
      else if (r.ibus.length && !r.ibus.some(function (q) { return RX.indexOf(q.io) >= 0; })) add('warn', 'rx', [p.id], count[p.id + '.IBUSS'], 'ה-i-BUS מחובר ל-GP' + r.ibus[0].io + ', שאינו פין RX. השתמשו ב-' + RX.map(function (q) { return 'GP' + q; }).join(', ') + '.', 'i-BUS is on GP' + r.ibus[0].io + ', which is not an RX pin. Use ' + RX.map(function (q) { return 'GP' + q; }).join(', ') + '.');
    });

    /* the signals of the drivers */
    var pwm = {};
    W.drivers.forEach(function (q) {
      var p = q.p, T0 = terms(p);
      if (idle(q)) return;
      q.c.sig.forEach(function (t) {
        var s = q.s[t];
        if (s.io.length || (q.c.en.indexOf(t) >= 0 && s.v === '5')) return;
        if (s.v === undefined) add('todo', 'open', [p.id], [], N(p).he + ': הכניסה ' + L2(T0[t].n).he + ' לא מחוברת ל-Pico.', N(p).en + ': input ' + L2(T0[t].n).en + ' is not joined to the Pico.');
      });
      var one = q.c.dir ? [q.c.pwm[0], q.c.dir] : q.c.pwm;
      if (q.s[one[0]].io.length && q.s[one[1]].io.length && q.s[one[0]].io[0].t === q.s[one[1]].io[0].t) add('err', 'samePwm', [p.id], (count[p.id + '.' + one[0]] || []).concat(count[p.id + '.' + one[1]] || []), ways(q) + ': ' + one[0] + ' ו-' + one[1] + ' מחוברים לאותו פין, ולכן אי אפשר לשלוט במנוע.', waysE(q) + ': ' + one[0] + ' and ' + one[1] + ' are on the same pin, so the motor cannot be controlled.');
      q.c.pwm.forEach(function (t) {
        var g = q.s[t].io[0];
        if (!g) return;
        var ch = (Math.floor(g.io / 2) % 8) + (g.io % 2 ? 'B' : 'A'), old = pwm[g.part + ch];
        if (old && old.io !== g.io) add('err', 'pwmCh', [p.id], count[p.id + '.' + t], 'GP' + g.io + ' ו-GP' + old.io + ' משתמשים באותו ערוץ PWM ‏(' + ch + '), ולכן שתי הכניסות יקבלו אותה מהירות.', 'GP' + g.io + ' and GP' + old.io + ' share one PWM channel (' + ch + '), so both inputs get the same speed.', B('ב-Pico הפינים GPn ו-GPn+16 חולקים ערוץ PWM. בחרו פין אחר.', 'On the Pico, GPn and GPn+16 share a PWM channel. Choose another pin.'));
        else pwm[g.part + ch] = g;
      });
      if (!q.motors.length) add('todo', 'open', [p.id], [], ways(q) + ' לא מחובר לשום מנוע.', waysE(q) + ' is not joined to any motor.');
      if (q.motors.length > 1) add('warn', 'two', [p.id].concat(q.motors), [], ways(q) + ' מפעיל ' + q.motors.length + ' מנועים. לכל מנוע צריך יציאה משלו.', waysE(q) + ' drives ' + q.motors.length + ' motors. Each motor needs an output of its own.');
    });
    W.motors.forEach(function (m) {
      var p = by[m.id], a = on.of(m.id, 'MP'), b = on.of(m.id, 'MM'), u = (count[m.id + '.MP'] || []).concat(count[m.id + '.MM'] || []);
      if (a === '24' || b === '24') add('err', 'direct', [m.id], u, N(p).he + ' מחובר ישירות ל-24V, בלי בקר.', N(p).en + ' is joined straight to 24 V, with no driver.', B('כך הוא ירוץ במלוא המהירות ברגע שהמתח יעלה, ואי אפשר יהיה לעצור אותו מהשלט.', 'It would run at full speed as soon as power comes on, with no way to stop it from the remote.'));
      else if (m.driver && !psu && ['MP', 'MM'].some(function (t) { var o = m.q.c.m[(t === 'MP') === (m.dir > 0) ? 0 : 1]; return thick(m.id + '.' + t) !== thick(m.driver + '.' + o); })) add('err', 'path', [m.id], u, N(p).he + ': הדרך אל הבקר עוברת בחוט דק, או בחלק שלא מיועד לזרם של מנוע.', N(p).en + ': the way to its driver runs through a thin wire, or a part not made for motor current.', B('שני הכבלים של המנוע הולכים ישר לבקר, ב-14 AWG או עבה יותר.', 'Both motor cables go straight to the driver, in 14 AWG or thicker.'));
      else if (!m.driver) add('todo', 'open', [m.id], [], m.half ? N(p).he + ': שני החוטים צריכים להגיע אל שני הדקי המנוע של אותו בקר.' : N(p).he + ' לא מחובר לבקר.', m.half ? N(p).en + ': both leads must reach the two motor terminals of the same driver.' : N(p).en + ' is not joined to a driver.');
    });

    /* protection: what stays live when the breaker is off, or the stop is pressed */
    if (bat && !shorted) {
      var off = live(d, { breaker: false, estop: false, start: true, coils: shut }), stop = live(d, { breaker: true, estop: true, start: true, coils: shut });
      drv.forEach(function (q) {
        /* the whole way of the motor current must be thick, not only each wire by itself */
        [['BP', bat.id + '.P', 'B+', 'לפלוס של המצבר', 'the battery\'s plus'], ['BM', bat.id + '.N', 'B−', 'למינוס של המצבר', 'the battery\'s minus']].forEach(function (z) {
          var v = on.of(q.id, z[0]);
          if ((v === '24' || v === '0') && count[q.id + '.' + z[0]] && thick(q.id + '.' + z[0]) !== thick(z[1])) add('err', 'path', [q.id], count[q.id + '.' + z[0]], N(by[q.id]).he + ': הדרך מ-' + z[2] + ' ' + z[3] + ' עוברת בחוט דק, או בחלק שלא מיועד לזרם של מנוע.', N(by[q.id]).en + ': the way from ' + z[2] + ' to ' + z[4] + ' runs through a thin wire, or a part not made for motor current.', B('כל הדרך צריכה להיות ב-10 AWG (ובהדקים של הבקר 14 AWG), דרך XT90, נתיך MAXI, מפסק, ממסר ופס חיבורים בלבד. מחבר ידיות ולחצן חירום יתחממו ויישרפו.', 'The whole way must be 10 AWG (14 AWG at the terminals of the driver), through the XT90, MAXI fuses, breaker, contactor and busbar only. A lever connector or the stop button would overheat.'));
        });
        if (off.of(q.id, 'BP') === '24') add('err', 'noBreaker', [q.id], [], N(by[q.id]).he + ' מחובר למצבר בלי לעבור במפסק.', N(by[q.id]).en + ' is joined to the battery without passing the breaker.', B('בקצר שום דבר לא ינתק את הזרם.', 'Nothing would cut the current in a short.'));
        else if (stop.of(q.id, 'BP') === '24') add('err', 'noStop', [q.id], [], 'לחצן החירום לא מנתק את ' + N(by[q.id]).he + '.', 'The emergency stop does not cut ' + N(by[q.id]).en + '.', B('הפלוס של הבקרים צריך לעבור במגע הראשי של הממסר, וסליל הממסר צריך לעבור בלחצן.', 'The drivers\' plus must pass the main contact of the contactor, and its coil must pass the button.'));
      });
      d.parts.filter(hasCoil).forEach(function (p) {
        var a = on.of(p.id, 'A1'), b = on.of(p.id, 'A2'), con = kindOf(p) === 'contactor';
        if (a === undefined || b === undefined) add('todo', 'open', [p.id], [], N(p).he + ': הסליל לא מוזן. צד אחד שלו דרך לחצן החירום ל-24V, והצד השני למינוס.', N(p).en + ': the coil is not fed. One side goes through the emergency stop to 24 V, the other to minus.');
        else if (con && a === '0' && b === '24') add('err', 'coilRev', [p.id], (count[p.id + '.A1'] || []).concat(count[p.id + '.A2'] || []), N(p).he + ': הסליל הפוך. A1 הולך לפלוס ו-A2 למינוס.', N(p).en + ': the coil is reversed. A1 goes to plus and A2 to minus.', B('בין הדקי הסליל יש רכיב הגנה, ובחיבור הפוך הוא מקצר אותם.', 'A protection part sits across the coil, and a reversed connection shorts it.'));
        else if (a === b) add('err', 'coil', [p.id], [], N(p).he + ': שני צדי הסליל מחוברים לאותו מקום, ולכן הוא לא ייסגר.', N(p).en + ': both sides of the coil are joined to the same place, so it will not close.');
      });
    }

    /* the test stand: the stop button has no contactor, so it must take the enable signal away from every driver */
    if (psu && !shorted) {
      var held = live(d, { breaker: true, estop: true, start: true, coils: shut });
      W.drivers.forEach(function (q) {
        if (idle(q) || held.of(q.id, 'BP') !== '24') return;
        var soft = q.c.en.length ? q.c.en : q.c.pwm;
        if (soft.some(function (t) { return held.of(q.id, t) === '5' || q.s[t].io.some(function (g) { return held.same(q.id, t, g.part, g.t); }); })) add('err', 'noStop', [q.id], [], 'לחצן החירום לא עוצר את ' + ways(q) + '.', 'The emergency stop does not halt ' + waysE(q) + '.', B('בעמדת הניסוי החוט אל R_EN ו-L_EN עובר דרך C ו-NC של הלחצן. בלחיצה הבקר נשאר בלי אישור לעבוד.', 'On the test stand the wire to R_EN and L_EN runs through C and NC of the button. Pressing it leaves the driver without permission to run.'));
        else if (q.c.en.length) add('info', 'pull', [q.id], [], 'הוסיפו נגד 10kΩ בין R_EN למינוס.', 'Add a 10 kΩ resistor between R_EN and minus.', B('כשלחצן החירום פתוח החוט באוויר, והנגד מבטיח שהבקר יקרא אותו ככבוי.', 'With the stop pressed the wire hangs free, and the resistor makes sure the driver reads it as off.'));
      });
    }
    /* a start button: power must not come back by itself */
    var again = false;
    if (src && !shorted && list('contactor').length) {
      var up1 = live(d, { breaker: true, start: true }), up2 = live(d, { breaker: true, coils: up1.coils }), dn = live(d, { breaker: true, estop: true, coils: up2.coils }), back = live(d, { breaker: true, coils: dn.coils });
      var shutNow = function (x) { return list('contactor').some(function (p) { return x.coils[p.id]; }); };
      again = shutNow(back);
      if (list('start').length && shutNow(up1) && !shutNow(up2)) add('warn', 'noLatch', list('start').map(function (p) { return p.id; }), [], 'המנועים מקבלים מתח רק כל עוד מחזיקים את לחצן ההתנעה.', 'The motors have power only while the start button is held.', B('המגע 11–14 של ממסר העזר צריך להזין את הסליל שלו עצמו, במקביל ללחצן.', 'Contact 11–14 of the helper relay should feed its own coil, side by side with the button.'));
      if (list('start').length && again) add('warn', 'startBy', list('start').map(function (p) { return p.id; }), [], 'יש לחצן התנעה, אבל המנועים מקבלים מתח גם בלי ללחוץ עליו.', 'There is a start button, but the motors get power without pressing it.', B('סליל הממסר צריך לקבל פלוס רק דרך לחצן ההתנעה והמגע 11–14 של ממסר העזר.', 'The contactor coil should get plus only through the start button and contact 11–14 of the helper relay.'));
    }

    list('estop').forEach(function (p) { if (count[p.id + '.NO']) add('err', 'stopNo', [p.id], count[p.id + '.NO'], N(p).he + ': מחובר ל-NO, ולכן הלחיצה מפעילה במקום לעצור. חברו ל-NC.', N(p).en + ': wired to NO, so pressing it switches on instead of stopping. Use NC.'); });
    /* the protection itself */
    if (bat && W.drivers.length && !shorted) {
      list('breaker').forEach(function (p) {
        if (on.of(p.id, '1') === '24' && off.of(p.id, '1') !== '24' && off.of(p.id, '2') === '24') add('err', 'brkDir', [p.id], (count[p.id + '.1'] || []).concat(count[p.id + '.2'] || []), N(p).he + ' מחובר הפוך: המצבר צריך להגיע להדק 1.', N(p).en + ' is the wrong way round: the battery should reach terminal 1.', B('מפסק DC שיש לו כיוון עלול שלא לכבות את הקשת כשהוא הפוך.', 'A DC breaker with a direction may fail to put out the arc when reversed.'));
      });
      if (bats.length > 1) add('warn', 'bats', bats.map(function (p) { return p.id; }), [], 'יש יותר ממצבר אחד.', 'There is more than one battery.', B('מצברים במקביל מזרימים זה לזה זרם גדול ברגע החיבור.', 'Batteries in parallel push a large current into each other the moment they are joined.'));
      if (!list('xt90').length) add('warn', 'noXt', [bat.id], [], 'אין XT90 בין המצבר לרובוט.', 'There is no XT90 between the battery and the robot.', B('בלעדיו אי אפשר לנתק את המצבר ביד, בלי כלים.', 'Without it the battery cannot be disconnected by hand, with no tools.'));
      var bare = union(d, { breaker: false, estop: false, coils: {} }, { pull: { xt90: 1 } });
      list('xt90').forEach(function (p) {
        if (['P', 'N'].some(function (t) { var r = bare(bat.id + '.' + t); return bare(p.id + '.BP') === r || bare(p.id + '.BM') === r; })) add('err', 'xtRev', [p.id], [], N(p).he + ' הפוך: המצבר צריך להגיע לצד המצבר.', N(p).en + ' is the wrong way round: the battery should reach the battery side.', B('בצד הרובוט הפינים חשופים. אם המצבר מחובר אליהם, נגיעה בכלי מתכת יוצרת קצר גם כשהמחבר פתוח.', 'The robot side has bare pins. With the battery on them, a metal tool makes a short even when the connector is open.'));
      });
      var first = list('fuse40').some(function (p) { return bare(p.id + '.A') === bare(bat.id + '.P'); });
      if (list('fuse40').length && !first) add('warn', 'mainLate', list('fuse40').map(function (p) { return p.id; }), [], 'הנתיך של 40A לא צמוד למצבר.', 'The 40 A fuse is not right by the battery.', B('הוא צריך להיות הדבר הראשון על כבל הפלוס, לפני ה-XT90 והמפסק. כל מה שלפניו לא מוגן.', 'It should be the first thing on the plus cable, before the XT90 and the breaker. Everything before it is unprotected.'));
      var noMain = union(d, { breaker: true, estop: false, coils: shut }, { pull: { fuse40: 1 } }), noMot = union(d, { breaker: true, estop: false, coils: shut }, { pull: { fuse20: 1 } });
      W.drivers.forEach(function (q) {
        if (on.of(q.id, 'BP') !== '24' || idle(q)) return;
        if (noMain(q.id + '.BP') === noMain(bat.id + '.P')) add('warn', 'noMain', [bat.id], [], 'אין נתיך 40A על כבל הפלוס, ליד המצבר.', 'There is no 40 A fuse on the plus cable, by the battery.', B('הכבל שבין המצבר למפסק לא מוגן: אם הוא נשפשף, רק ה-BMS עומד בינו לבין שרפה.', 'The cable from the battery to the breaker is unprotected: if it chafes, only the BMS stands between it and a fire.'));
        /* the 20 A fuse stands before the driver, or between the driver and its motor */
        var past = noMot(q.id + '.BP') === noMot(bat.id + '.P') && (!q.motors.length || q.motors.some(function (id) { var x = noMot(id + '.MP'), y = noMot(id + '.MM'), u = noMot(q.id + '.' + q.c.m[0]), v = noMot(q.id + '.' + q.c.m[1]); return (x === u && y === v) || (x === v && y === u); }));
        if (past) add('warn', 'noMot', [q.id].concat(q.motors), q.motors.length ? count[q.motors[0] + '.MP'] : count[q.id + '.BP'], 'אין נתיך 20A בדרך אל המנוע של ' + ways(q) + '.', 'There is no 20 A fuse on the way to the motor of ' + waysE(q) + '.', B('המפסק הראשי לא ייפול כשמנוע אחד תקוע, והמנוע יישרף.', 'The main breaker does not trip when one motor is jammed, and the motor burns.'));
      });
      out = out.filter(function (c, i) { return c.key !== 'noMain' || out.findIndex(function (x) { return x.key === 'noMain'; }) === i; });
    }
    var noFuse = union(d, { breaker: true, estop: false, coils: shut }, { pull: { fuse: 1 } });

    /* the wires themselves */
    ws.forEach(function (w, i) {
      var pa = by[w.a[0]], pb = by[w.b[0]], ta = pa && term(pa, w.a[1]), tb = pb && term(pb, w.b[1]);
      if (!ta || !tb) return;
      var no = i + 1, heavy = ta.w === 'heavy' && tb.w === 'heavy', v = on.V[on.root(key(w.a))];
      var slim = !!psu || atDriver(by, w), need = slim ? '14 AWG' : '10 AWG';
      if (heavy && w.g !== '10' && !(w.g === '14' && slim)) add('err', 'thin', [], [w.id], 'כבל ' + no + ' מוליך את זרם המנועים, ו-' + GAUGES[w.g].name + ' דק מדי בשבילו. צריך ' + need + '.', 'Wire ' + no + ' carries the motor current, and ' + GAUGES[w.g].name + ' is too thin for it. Use ' + need + '.', B('חוט דק מתחמם, והבידוד שלו נמס.', 'A thin wire heats up until its insulation melts.'));
      [[pa, ta], [pb, tb]].forEach(function (q) { if (w.g === '10' && (q[1].fit === 'pin' || q[1].fit === 'lever' || q[1].fit === 'spade' || q[1].fit === 'grove')) add('err', 'thick', [q[0].id], [w.id], 'כבל ' + no + ': ‏10 AWG עבה מדי להדק ' + L2(q[1].n).he + '.', 'Wire ' + no + ': 10 AWG is too thick for terminal ' + L2(q[1].n).en + '.'); });
      if (w.g === '10' && (kindOf(pa) === 'driver' || kindOf(pb) === 'driver')) add('info', 'tight', [], [w.id], 'כבל ' + no + ': ‏10 AWG כנראה לא ייכנס להדק הירוק של הבקר. עדיף 14 AWG עם שרוולית.', 'Wire ' + no + ': 10 AWG probably does not fit the green terminal of the driver. 14 AWG with a ferrule is better.');
      if (w.g === '24' && v === '24') add('warn', 'thin24', [], [w.id], 'כבל ' + no + ' מוליך 24V. השתמשו לפחות ב-18 AWG.', 'Wire ' + no + ' carries 24 V. Use at least 18 AWG.');
      if (w.g !== '10' && !(w.g === '14' && atDriver(by, w)) && v === '24' && bat && noFuse(key(w.a)) === noFuse(bat.id + '.P') && !(kindOf(pa) === 'fuse' && tb.w === 'heavy') && !(kindOf(pb) === 'fuse' && ta.w === 'heavy')) add('err', 'nofuse', [], [w.id], 'כבל ' + no + ' הוא חוט דק שמחובר ל-24V בלי נתיך 5A בדרך.', 'Wire ' + no + ' is a thin wire on 24 V with no 5 A fuse on the way.', B('המפסק הראשי ייפול רק ב-40A, והחוט הדק יישרף הרבה לפני כן. הוסיפו בית נתיך של 5A.', 'The main breaker trips only at 40 A, and the thin wire burns long before that. Add a 5 A fuse holder.'));
      if (v === '24' && w.c === 'black') add('warn', 'color', [], [w.id], 'כבל ' + no + ' הוא פלוס 24V בצבע שחור.', 'Wire ' + no + ' is 24 V plus in black.', B('שחור שמור למינוס. בצבע מטעה קל לטעות כשמתקנים.', 'Black is kept for minus. A misleading colour invites mistakes during repairs.'));
      if (v === '0' && w.c === 'red') add('warn', 'color', [], [w.id], 'כבל ' + no + ' הוא מינוס בצבע אדום.', 'Wire ' + no + ' is minus in red.', B('אדום שמור לפלוס.', 'Red is kept for plus.'));
    });
    Object.keys(count).forEach(function (k) {
      var pid = k.slice(0, k.indexOf('.')), tid = k.slice(k.indexOf('.') + 1), p = by[pid];
      if (p && term(p, tid) && count[k].length > maxOf(p, tid)) add('err', 'crowd', [pid], count[k], N(p).he + ': על ההדק ' + L2(term(p, tid).n).he + ' יש ' + count[k].length + ' חוטים, ונכנסים בו עד ' + maxOf(p, tid) + '.', N(p).en + ': terminal ' + L2(term(p, tid).n).en + ' holds ' + count[k].length + ' wires, and takes up to ' + maxOf(p, tid) + '.', B('פצלו בעזרת מחבר ידיות או פס חיבורים.', 'Split with a lever connector or a busbar.'));
    });

    /* things to know before building; they do not count as mistakes */
    var bts = list('driver').map(function (p) { return p.id; }), duos = list('duo').map(function (p) { return p.id; });
    if (bat && bts.length) add('warn', 'v27', bts, [], 'BTS7960 מדורג עד 27V, ומצבר LiFePO4 טעון מגיע ל-29.2V.', 'The BTS7960 is rated to 27 V, and a full LiFePO4 battery reaches 29.2 V.', B('השאירו אותו לעמדת הניסוי, עם ספק 24V. לרובוט המלא בחרו את הבקר הכפול MDDS30, שמדורג עד 35V.', 'Keep it for the test stand, with a 24 V supply. For the full robot choose the MDDS30 dual driver, rated to 35 V.'));
    if (duos.length) add('info', 'dip', duos, [], 'לפני החיבור כוונו את המתגים הקטנים של MDDS30: ‏1, 3, 4, 6 למעלה (ON) ו-2, 5 למטה.', 'Before wiring, set the small switches of the MDDS30: 1, 3, 4, 6 up (ON) and 2, 5 down.', B('כך הוא מקבל מה-Pico מהירות ב-AN וכיוון ב-IN, לכל מנוע בנפרד. את 7 ו-8 קובעים לפי סוג המצבר במדריך.', 'It then takes speed on AN and direction on IN from the Pico, for each motor. Set 7 and 8 for the battery type, by the manual.'));
    if (list('pico').length && on.of(list('pico')[0].id, 'P39') === '5') add('info', 'usb', [list('pico')[0].id], [], 'אל תחברו USB ל-Pico כשהממיר עובד, אלא אם הוספתם דיודת שוטקי בקו ל-VSYS.', 'Do not plug USB into the Pico while the converter is on, unless there is a Schottky diode on the line to VSYS.', B('בלי הדיודה, ה-5V של הממיר וה-5V של המחשב מתנגשים.', 'Without the diode, the converter\'s 5 V and the computer\'s 5 V fight each other.'));
    if (W.receivers.some(function (r) { return r.ibus.length; })) add('info', 'ibus33', W.receivers.map(function (r) { return r.id; }), [], 'לפני שמחברים את i-BUS ל-Pico, מדדו במולטימטר שהאות לא עובר 3.3V.', 'Before joining i-BUS to the Pico, measure that the signal does not pass 3.3 V.');
    if (W.receivers.length) add('info', 'failsafe', W.receivers.map(function (r) { return r.id; }), [], 'הגדירו עצירה כשהשלט נכבה: ב-Failsafe של השלט, וגם בתוכנית של ה-Pico.', 'Set up a stop for when the remote goes off: in the remote\'s Failsafe, and in the Pico program too.', B('המקלט עלול להמשיך לשלוח את הפקודה האחרונה גם כשהשלט כבוי, ואז הרובוט ימשיך לנסוע. ב-Pico: לעצור בערך של ה-Failsafe וגם כשאין אות, ולהפעיל Watchdog.', 'The receiver may go on sending the last command after the remote is off, and the robot would keep driving. In the Pico: stop on the Failsafe value and when there is no signal, and turn on the watchdog.'));
    if (list('estop').length && again && W.motors.length) add('info', 'restart', list('estop').map(function (p) { return p.id; }), [], 'שחרור לחצן החירום מחזיר מתח למנועים מיד. לפני השחרור: הסטיק באמצע, ואף אחד לא ליד הגלגלים.', 'Releasing the emergency stop gives the motors power at once. Before releasing it: stick in the middle, and nobody near the wheels.', B('ברובוט שעובד ליד אנשים מוסיפים לחצן התנעה נפרד, כך ששחרור לבדו לא מפעיל כלום.', 'A robot that works near people gets a separate start button, so that releasing alone switches nothing on.'));
    if (src && drv.length) add('info', 'marks', drv.map(function (q) { return q.id; }), [], 'את הדקי הבקר מחברים לפי הכיתוב על הכרטיס שלכם, לא לפי המיקום במודל.', 'Join the terminals of the driver by the print on your own board, not by their place in the model.', B('סדר ההדקים במודל הוא הערכה. היפוך של B+ ו-B− שורף את הבקר.', 'The order of the terminals in the model is an estimate. Swapping B+ and B− burns the driver.'));
    if (psu) add('info', 'psu', [psu.id], [], 'הספק של 5A מספיק למנוע שמסתובב בלי עומס. אם הוא נכבה לרגע בהתחלה, האיצו לאט יותר.', 'A 5 A supply is enough for a motor turning with no load. If it cuts out for a moment at the start, speed up more slowly.', B('לספק כזה יש הגנת זרם, ולכן בעמדה אין צורך בנתיכים ובמפסק של הרובוט.', 'Such a supply guards its own current, so the stand does not need the fuses and the breaker of the robot.'));
    if (bat && drv.length) {
      var boxed = ['base', 'lid'].every(function (k) { return d.parts.some(function (p) { return p.type === 'cover' && p.kind === k; }); });
      add('info', 'cover', [bat.id].concat(list('contactor').map(function (p) { return p.id; })), [], 'כסו את הקטבים של המצבר ואת ברגי הממסר בכיסויי גומי, ' + (boxed ? 'וסגרו את המכסה עם גומיית האיטום לפני נסיעה בשדה.' : 'וסגרו את הפלטה בקופסת פלסטיק אטומה (IP54 ומעלה), כשהידית של המפסק הראשי נגישה מבחוץ.'), 'Cover the battery posts and the contactor studs with rubber boots, ' + (boxed ? 'and close the lid with its seal before driving in the field.' : 'and close the plate in a sealed plastic box (IP54 or better), with the handle of the main breaker within reach from outside.'), B('כלי מתכת שנופל על שני הקטבים יוצר קצר. גשם ובוץ על הכרטיסים עושים אותו דבר לאט יותר.', 'A metal tool that falls across the two posts makes a short. Rain and mud on the boards do the same more slowly.'));
    }
    /* a dual driver has two entries, and the same message must not appear twice */
    var seen = {};
    return out.filter(function (c) { var k = c.key + c.t.he; if (seen[k]) return false; return (seen[k] = true); });
  }

  /* ---------- switching on ----------
     sw: { breaker, estop, start, coils: what was closed a moment ago, go: 1 forward, 0 stop, -1 back, hold: power came back while the stick was pushed }. A motor turns only when everything behind it works. */
  function power(d, sw) {
    var W = wiring(d), L = live(d, sw), motors = {}, lit = {}, wires = {}, faults = check(d), err = faults.some(function (c) { return c.lvl === 'err' && ['short', 'over', 'wrong', 'five'].indexOf(c.key) >= 0; });
    var pico = W.picos.filter(function (p) { return L.of(p.id, 'P39') === '5' || L.of(p.id, 'P40') === '5'; })[0];
    var rx = W.receivers.filter(function (r) { return L.of(r.id, 'CH1P') === '5' && L.of(r.id, 'CH1M') === '0' && (r.ibus.length || r.ch.length); })[0];
    if (pico) lit[pico.id] = 1;
    W.receivers.forEach(function (r) { if (L.of(r.id, 'CH1P') === '5' && L.of(r.id, 'CH1M') === '0') lit[r.id] = 1; });
    d.parts.forEach(function (p) { if (hasCoil(p) && L.coils[p.id]) lit[p.id] = 1; });
    W.motors.forEach(function (m) {
      motors[m.id] = 0;
      if (err || !m.driver || !pico || !rx) return;
      if (faults.some(function (c) { return c.lvl === 'todo' && c.ids.indexOf(m.driver) >= 0; })) return;      // a driver with a missing wire is never switched on
      var q = m.q, T0 = terms(q.p), ok = L.of(q.id, 'BP') === '24' && L.of(q.id, 'BM') === '0' && (!T0.VCC || L.of(q.id, 'VCC') === '5');
      /* a signal counts only while its wire is whole: on the test stand the stop button opens the enable line */
      function heard(t) { return q.s[t].io.some(function (g) { return L.same(q.id, t, g.part, g.t); }); }
      ok = ok && q.c.en.every(function (t) { return heard(t) || L.of(q.id, t) === '5'; });
      if (ok && (q.c.dir ? heard(q.c.pwm[0]) && heard(q.c.dir) : heard(q.c.pwm[sw.go < 0 ? 1 : 0]))) motors[m.id] = sw.hold && q.c.dir ? 0 : m.dir * (sw.go || 0);      // the dual driver waits for a zero command after power comes back
      if (ok) lit[q.id] = 1;
    });
    (d.wires || []).forEach(function (w) { var v = L.V[L.root(key(w.a))]; wires[w.id] = v || 'off'; });
    return { motors: motors, lit: lit, wires: wires, coils: L.coils, bad: err, pico: !!pico, rx: !!rx };
  }

  /* ---------- a new wire: the size and the colour it would have in reality ---------- */
  function suggest(d, a, b) {
    var by = {}; d.parts.forEach(function (p) { by[p.id] = p; });
    var ta = term(by[a[0]], a[1]), tb = term(by[b[0]], b[1]), W = wiring(d), va = W.on.of(a[0], a[1]), vb = W.on.of(b[0], b[1]), v = va || vb;
    var heavy = ta.w === 'heavy' && tb.w === 'heavy', logic = ta.w === 'logic' || tb.w === 'logic', g = heavy ? (atDriver(by, { a: a, b: b }) ? '14' : '10') : logic && v !== '24' ? '24' : '18', c;
    var ids = [a[1], b[1]], plus = ids.some(function (t) { return /^(P|AP|BP|INP|OUTP|MP|VCC|P39|P40|A1|C|NC)$/.test(t) || /P$/.test(t) && !/^L|^T/.test(t); }), minus = ids.some(function (t) { return /^(N|AM|BM|INM|OUTM|MM|GND|A2)$/.test(t) || /M$/.test(t); });
    if (v === '24') c = 'red'; else if (v === '0') c = 'black'; else if (v === '5') c = 'orange';
    else if (ids.indexOf('RPWM') >= 0) c = 'yellow'; else if (ids.indexOf('LPWM') >= 0) c = 'green'; else if (ids.indexOf('REN') >= 0) c = 'blue'; else if (ids.indexOf('LEN') >= 0) c = 'purple';
    else if (ids.some(function (t) { return /S$/.test(t); })) c = 'white'; else c = plus && !minus ? 'red' : minus ? 'black' : 'orange';
    return { g: g, c: c };
  }
  /* may these two terminals be joined at all? A message when not */
  function joinError(d, a, b) {
    if (a[0] === b[0] && a[1] === b[1]) return B('שני הקצוות על אותו הדק.', 'Both ends are on the same terminal.');
    if ((d.wires || []).some(function (w) { return (key(w.a) === key(a) && key(w.b) === key(b)) || (key(w.a) === key(b) && key(w.b) === key(a)); })) return B('שני ההדקים האלה כבר מחוברים.', 'These two terminals are already joined.');
    return null;
  }
  function addWire(d, a, b, o) {
    var s = suggest(d, a, b), w = { a: a.slice(), b: b.slice(), g: (o && o.g) || s.g, c: (o && o.c) || s.c };
    if (o && o.via && o.via.length) w.via = o.via;
    d.wires = d.wires || []; d.wseq = (d.wseq || 0) + 1; w.id = 'w' + d.wseq; d.wires.push(w);
    return w;
  }
  /* wires of parts that are gone, or that point at a terminal that does not exist */
  function prune(d) {
    if (!d.wires) return;
    var by = {}; d.parts.forEach(function (p) { by[p.id] = p; });
    if (!Array.isArray(d.wires)) { delete d.wires; return; }
    d.wires = d.wires.filter(function (w) { return w && /^w\d+$/.test(w.id) && COLORS[w.c] && Array.isArray(w.a) && Array.isArray(w.b) && by[w.a[0]] && by[w.b[0]] && term(by[w.a[0]], w.a[1]) && term(by[w.b[0]], w.b[1]) && GAUGES[w.g]; });
    d.wires.forEach(function (w) { if (w.via) { w.via = (Array.isArray(w.via) ? w.via : []).filter(function (q) { return q && by[q.on] && Array.isArray(q.o) && q.o.length === 3 && q.o.every(isFinite); }); if (!w.via.length) delete w.via; } });
    if (!d.wires.length) delete d.wires;
  }

  /* ---------- the path of a wire ----------
     It leaves each terminal straight, runs along the main directions a little above the mounting face, and keeps
     out of the other parts as well as it can. Clips the student added (`via`) come before all of that. */
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function len(a) { return Math.hypot(a[0], a[1], a[2]); }
  function add3(a, b, k) { return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; }
  var CACHE = {}, CN = 0, LAST = {};
  function route(d, G, w, i) {
    var A = place(G[w.a[0]], w.a[1]), Z = place(G[w.b[0]], w.b[1]);
    if (!A || !Z) return null;
    var gz = GAUGES[w.g], lead = gz.bend + gz.r * 2, a1 = add3(A.p, A.d, lead), z1 = add3(Z.p, Z.d, lead), pts;
    var vias = (w.via || []).map(function (q) { var g = G[q.on]; return g && !g.bad && g.c ? [g.c[0] + q.o[0], g.c[1] + q.o[1], g.c[2] + q.o[2]] : null; }).filter(Boolean);
    var gate = (w.via || []).length === 1 && w.via[0].thru && G[w.via[0].on];
    if (vias.length && !gate) pts = [A.p, a1].concat(vias, [z1, Z.p]);
    else {
      var boxes = [], skip = {}, ck;
      skip[w.a[0]] = skip[w.b[0]] = 1;
      Object.keys(G).forEach(function (id) { var g = G[id]; if (g.bad || !g.box || g.soft || ['bracket', 'label', 'shape', 'shaft', 'chain'].indexOf(g.type) >= 0) return; boxes.push([g.box.min, g.box.max, skip[id] ? 0.7 : 1, id]); });
      ck = JSON.stringify([a1, z1, w.g, i % 5, gate ? vias[0] : 0, boxes.length, boxes.reduce(function (s, b) { return s + b[0][0] * 3 + b[0][1] * 7 + b[0][2] * 13 + b[1][0] + b[1][1] + b[1][2]; }, 0)]);
      var mid = CACHE[ck];
      if (!mid && P.robotElec.fast) {              // while something is dragged: the last path if its ends stand still, or a plain one
        var l = LAST[w.id];
        mid = l && len(sub(l[0], a1)) < 0.01 && len(sub(l[l.length - 1], z1)) < 0.6 ? l : [a1, z1];
      }
      if (!mid) {
        if (CN++ > 600) { CACHE = {}; CN = 0; }
        /* both parts on one face: the wire is laid on that face, like a loom on a plate */
        var ga = G[w.a[0]], gb = G[w.b[0]], one = ga.part.on && gb.part.on && ga.part.on.id === gb.part.on.id && ga.k === gb.k && ga.sg === gb.sg && ga.part.type !== 'motor' && gb.part.type !== 'motor';
        var host = one && G[ga.part.on.id];
        if (gate) mid = CACHE[ck] = gated(gate, vias[0], ga, gb, a1, z1, A.d, Z.d, G, boxes, gz.r, i);
        else mid = CACHE[ck] = one && host && host.box ? lay(a1, z1, { k: ga.k, sg: ga.sg, at: ga.base[ga.k], lo: host.box.min, hi: host.box.max }, boxes.filter(function (b) { return b[3] !== host.id; }), gz.r, i) : tidy(a1, z1, A.d, Z.d, boxes, gz.r, i);
      }
      if (!P.robotElec.fast) LAST[w.id] = mid;
      pts = [A.p].concat(mid, [Z.p]);
    }
    var sum = 0, sm = smooth(pts, gz.bend);
    for (var k = 1; k < sm.length; k++) sum += len(sub(sm[k], sm[k - 1]));
    return { pts: sm, len: sum, a: A, b: Z };
  }
  /* a wire that leaves a closed box: along the plate to its gland, straight through it, and on outside */
  function gated(gate, p, ga, gb, a1, z1, da, dz, G, boxes, r, i) {
    var plate = G[gate.host], inA = !!(ga.part.on && ga.part.on.id === gate.host) && !(gb.part.on && gb.part.on.id === gate.host && gb.part.kind !== 'xt90'), n = (gate.glands[0] || {}).n || [0, -1, 0];
    if (ga.part.kind === 'xt90') inA = false;
    var into = add3(p, n, -1.4), out = add3(p, n, 1.6), s = inA ? a1 : z1, e = inA ? z1 : a1, de = inA ? dz : da;
    var x = lay(s, into, { k: plate.k, sg: plate.sg, at: plate.c[plate.k] + plate.sg * 0.3, lo: plate.box.min, hi: plate.box.max }, boxes.filter(function (b) { return b[3] !== gate.host; }), r, i), y = tidy(out, e, n, de, boxes, r, i);
    var pts = x.concat(y);
    return inA ? pts : pts.reverse();
  }
  function cost(path, boxes, r) {
    var c = 0;
    for (var i = 1; i < path.length; i++) {
      var v = sub(path[i], path[i - 1]), l = len(v), n = Math.max(1, Math.ceil(l / 0.8));
      if (l < 0.01) continue;
      c += l + 1.2;
      for (var s = 0; s < n; s++) {
        var q = add3(path[i - 1], v, (s + 0.5) / n);
        for (var b = 0; b < boxes.length; b++) {
          var m = boxes[b][0], x = boxes[b][1];
          if (q[0] > m[0] - r && q[0] < x[0] + r && q[1] > m[1] - r && q[1] < x[1] + r && q[2] > m[2] - r && q[2] < x[2] + r) c += 26 * boxes[b][2] * l / n;
        }
      }
    }
    return c;
  }
  /* along a face: down to it, straight runs with square corners between the parts, and up to the other terminal */
  function lay(a, z, f, boxes, r, i) {
    var k = f.k, u = (k + 1) % 3, v = (k + 2) % 3, lvl = f.at + f.sg * (0.3 + r + (i % 4) * (0.25 + r)), side = ((i * 7) % 9 - 4) * 0.22, best = null, bc = Infinity;
    function P3(x, y, l) { var p = [0, 0, 0]; p[u] = x; p[v] = y; p[k] = l; return p; }
    function tryIt(p) { var c = cost(p, boxes, r); if (c < bc) { bc = c; best = p; } }
    var au = a[u], av = a[v], zu = z[u], zv = z[v], A = P3(au, av, lvl), Z = P3(zu, zv, lvl);
    tryIt([a, A, P3(zu, av, lvl), Z, z]); tryIt([a, A, P3(au, zv, lvl), Z, z]);
    for (var q = 0; q <= 22; q++) {
      var t = q / 22, mu = f.lo[u] + 0.8 + (f.hi[u] - f.lo[u] - 1.6) * t + side, mv = f.lo[v] + 0.8 + (f.hi[v] - f.lo[v] - 1.6) * t + side;
      tryIt([a, A, P3(mu, av, lvl), P3(mu, zv, lvl), Z, z]); tryIt([a, A, P3(au, mv, lvl), P3(zu, mv, lvl), Z, z]);
    }
    /* a longer way round when the short ones cross a part */
    if (bc > Math.abs(au - zu) + Math.abs(av - zv) + 30) for (q = 0; q <= 12; q++) for (var q2 = 0; q2 <= 12; q2++) {
      var m1 = f.lo[u] + 0.8 + (f.hi[u] - f.lo[u] - 1.6) * q / 12 + side, m2 = f.lo[v] + 0.8 + (f.hi[v] - f.lo[v] - 1.6) * q2 / 12 + side;
      tryIt([a, A, P3(m1, av, lvl), P3(m1, m2, lvl), P3(zu, m2, lvl), Z, z]); tryIt([a, A, P3(au, m2, lvl), P3(m1, m2, lvl), P3(m1, zv, lvl), Z, z]);
    }
    var out = [best[0]];
    for (q = 1; q < best.length; q++) if (len(sub(best[q], out[out.length - 1])) > 0.05) out.push(best[q]);
    return out;
  }
  var ORDERS = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  function tidy(a, z, da, dz, boxes, r, i) {
    var lane = (i % 5 - 2) * (r * 2 + 0.12), best = null, bc = Infinity;
    function tryIt(p) { var c = cost(p, boxes, r); if (c < bc) { bc = c; best = p; } }
    if (len(sub(a, z)) < 7) tryIt([a, z]);           // only a short hop goes straight across
    /* out by `off` along a direction, across, and back: over the parts, or round them */
    var outs = [[0, 0, 0]];
    [da, dz].forEach(function (v) { [1.5, 3.5, 6, 10].forEach(function (k) { outs.push([v[0] * k, v[1] * k, v[2] * k]); }); });
    [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].forEach(function (v) { [2.5, 5, 9].forEach(function (k) { outs.push([v[0] * k, v[1] * k, v[2] * k]); }); });
    outs.forEach(function (o) {
      var a2 = [a[0] + o[0], a[1] + o[1], a[2] + o[2]];
      ORDERS.forEach(function (or) {
        var p = [a, a2], q = a2.slice(), main = 0;
        /* cross at the height the path went out to, and come back to it only at the end */
        for (var k = 0; k < 3; k++) if (Math.abs(o[k]) > Math.abs(o[main])) main = k;
        var ord = len(o) ? or.filter(function (x) { return x !== main; }).concat([main]) : or;
        for (k = 0; k < 3; k++) { q = q.slice(); q[ord[k]] = z[ord[k]]; p.push(q); }
        tryIt(p);
      });
    });
    /* drop points that do nothing, and shift the middle into its own lane so that parallel wires stay apart */
    var out = [best[0]];
    for (var k = 1; k < best.length; k++) if (len(sub(best[k], out[out.length - 1])) > 0.05) out.push(best[k]);
    for (k = 1; k < out.length - 1; k++) { var t = sub(out[k + 1], out[k - 1]), ax = Math.abs(t[0]) <= Math.abs(t[1]) && Math.abs(t[0]) <= Math.abs(t[2]) ? 0 : Math.abs(t[1]) <= Math.abs(t[2]) ? 1 : 2; out[k] = out[k].slice(); out[k][ax] += lane; }
    return out;
  }
  /* round every corner with an arc no tighter than the wire can bend */
  function smooth(pts, bend) {
    var out = [pts[0]];
    for (var i = 1; i < pts.length - 1; i++) {
      var p = pts[i], u = sub(pts[i - 1], p), v = sub(pts[i + 1], p), lu = len(u), lv = len(v);
      if (lu < 1e-4 || lv < 1e-4) continue;
      var c = Math.min(bend * 1.6, lu * 0.48, lv * 0.48), s = add3(p, u, c / lu), e = add3(p, v, c / lv);
      for (var k = 0; k <= 5; k++) { var t = k / 5, x = (1 - t) * (1 - t), y = 2 * t * (1 - t), z = t * t; out.push([0, 1, 2].map(function (q) { return s[q] * x + p[q] * y + e[q] * z; })); }
    }
    out.push(pts[pts.length - 1]);
    return out;
  }
  /* what to cut: the path, a tenth more for slack, rounded up to a whole centimetre */
  function cutLen(l) { return Math.ceil(l * 1.1 + 1.5); }

  /* ---------- the order of assembly: signals first, the battery last ---------- */
  var STAGES = [
    B('אותות: Pico, בקרים ומקלט', 'Signals: Pico, drivers and receiver'), B('‏5V ומינוס של האלקטרוניקה', '5 V and minus of the electronics'), B('מנועים', 'Motors'),
    B('קו המינוס הראשי', 'The main minus line'), B('קו הפלוס הראשי', 'The main plus line'), B('מעגל החירום וההתנעה', 'The stop and start circuit'), B('אחרון: הכבלים של מקור הכוח', 'Last: the cables of the power source')
  ];
  /* what to watch for on one wire */
  function notes(by, w, W) {
    var out = [], ends = [w.a, w.b].map(function (e) { return { k: kindOf(by[e[0]]), t: e[1] }; }), v = W.on.V[W.on.root(key(w.a))];
    function any(k, re) { return ends.some(function (e) { return e.k === k && (!re || re.test(e.t)); }); }
    if (any('driver', /^(BP|BM|MP|MM)$/) || any('duo', /^(B|M)/)) out.push(B('חברו לפי הכיתוב שעל הכרטיס, לא לפי המיקום במודל.', 'Follow the print on the board, not the place in the model.'), B('שרוולית על הקצה, להדק חזק, ואז למשוך את הכבל כדי לוודא שהוא לא יוצא.', 'A ferrule on the end, tighten well, then pull the cable to make sure it stays in.'));
    if (any('xt90', /^A/)) out.push(B('הלחימו את ה-XT90 על השולחן, לפני שהכבל נוגע במצבר. לצד המצבר הולך החצי שהמגעים שלו מוסתרים (נקבה).', 'Solder the XT90 on the bench, before the cable touches the battery. The battery side gets the half with hidden contacts (female).'));
    if (any('battery', /^P$/)) out.push(B('הנתיך של 40A נשאר בחוץ. אחרי ההידוק מכסים את הקוטב בכיסוי גומי.', 'Leave the 40 A fuse out. Once tightened, cover the post with a rubber boot.'));
    if (any('battery', /^N$/)) out.push(B('זה הכבל האחרון. כלי שנוגע בו ובפלוס ביחד יוצר קצר, לכן קודם מכסים את הפלוס.', 'This is the last cable. A tool that touches it and the plus together makes a short, so cover the plus first.'));
    if (any('contactor', /^[12]$/)) out.push(B('שרוול מתכווץ על הצוואר של הנעל, ושתי הנעליים פונות לכיוונים מנוגדים. נעל שמסתובבת ונוגעת בבורג השני עוקפת את לחצן החירום.', 'Heat-shrink on the barrel of the lug, and the two sides point apart. A lug that turns and touches the other stud bypasses the emergency stop.'));
    if (any('contactor', /^A/)) out.push(B('A1 הוא הפלוס ו-A2 המינוס. אם בין ההדקים של הממסר שלכם אין רכיב הגנה קטן, הוסיפו דיודה 1N4007, עם הפס שלה אל A1.', 'A1 is plus and A2 is minus. If your contactor has no small protection part between the tabs, add a 1N4007 diode with its band towards A1.'));
    if (any('fuse', /^A$/) && w.g !== '10') out.push(B('הקטע הזה עוד לא מוגן בנתיך, לכן משאירים אותו קצר ככל האפשר.', 'This piece is not protected by the fuse yet, so keep it as short as you can.'));
    if (any('duo', /^(AN|IN|GND)/)) out.push(B('חותכים את כבל ה-Grove באמצע: צד אחד נכנס לבקר, ואת החוטים של הצד השני מחברים למחברי דופונט.', 'Cut the Grove cable in the middle: one side plugs into the driver, and the wires of the other side get Dupont connectors.'));
    if (any('relay', /^1/)) out.push(B('בדקו על דופן הממסר איזה מגע הוא 11, איזה 14 ואיזה 12. המספרים על הבסיס עוזרים.', 'Check on the side of the relay which contact is 11, which is 14 and which is 12. The numbers on the socket help.'));
    if (any('psu')) out.push(B('הספק מנותק מהחשמל. בדקו במולטימטר איזה חוט הוא הפלוס לפני שמחברים.', 'The supply is unplugged. Check with a multimeter which wire is plus before joining it.'));
    if (any('estop', /^C|^NC/) && v === undefined) out.push(B('הלחצן נמצא על קו ה-Enable. בין NC למינוס מוסיפים נגד 10kΩ, במחבר הידיות.', 'The button sits on the enable line. Add a 10 kΩ resistor from NC to minus, in the lever connector.'));
    if (any('receiver')) out.push(B('בדקו על המקלט איזו שורת פינים היא האות, איזו + ואיזו −.', 'Check on the receiver which row of pins is signal, which is + and which is −.'));
    if (any('buck') && v === '5') out.push(B('בממיר שבקישור החוט הזה צהוב.', 'On the converter in the link this lead is yellow.'));
    return out;
  }
  function steps(d, G) {
    var W = wiring(d), by = {}; d.parts.forEach(function (p) { by[p.id] = p; });
    return (d.wires || []).map(function (w, i) {
      var ka = kindOf(by[w.a[0]]), kb = kindOf(by[w.b[0]]), v = W.on.V[W.on.root(key(w.a))], has = function (k) { return ka === k || kb === k; }, st, r = route(d, G, w, i);
      var toMotor = has('motor') || [w.a, w.b].some(function (e, q) { return ((q ? kb : ka) === 'driver' && /^M[PM]$/.test(e[1])) || ((q ? kb : ka) === 'duo' && /^M/.test(e[1])); });
      if (has('battery') || has('fuse40') || has('psu')) st = 6; else if (toMotor) st = 2; else if (v === undefined) st = 0;
      else if (w.g === '10' || w.g === '14') st = v === '0' ? 3 : 4; else if (v === '5' || (v === '0' && !has('contactor') && !has('relay'))) st = 1; else st = 5;
      var flip = ka === 'battery' || ka === 'psu', A = flip ? w.b : w.a, Z = flip ? w.a : w.b;      // the battery end is always done last
      return { w: w, no: i + 1, stage: st, last: (has('battery') || has('psu')) && (w.a[1] === 'N' || w.b[1] === 'N') ? 1 : 0, notes: notes(by, w, W), len: r ? cutLen(r.len) : 0, a: { name: endName(d, A), fit: by[A[0]] && term(by[A[0]], A[1]) ? fitOf(by[A[0]], A[1]).name : null }, b: { name: endName(d, Z), fit: by[Z[0]] && term(by[Z[0]], Z[1]) ? fitOf(by[Z[0]], Z[1]).name : null } };
    }).sort(function (x, y) { return x.stage - y.stage || x.last - y.last || x.no - y.no; });
  }
  /* the wire to buy: by size and colour, in metres; and the ends, by kind */
  function shopping(d, G) {
    var wire = {}, ends = {};
    steps(d, G).forEach(function (s) {
      var k = s.w.g + '|' + s.w.c; wire[k] = (wire[k] || 0) + s.len;
      [s.w.a, s.w.b].forEach(function (e) { var p = d.parts.filter(function (q) { return q.id === e[0]; })[0], f = p && term(p, e[1]).fit; if (f) ends[f + (f === 'ring8' || f === 'ring5' ? '|' + s.w.g : '')] = (ends[f + (f === 'ring8' || f === 'ring5' ? '|' + s.w.g : '')] || 0) + 1; });
    });
    return { wire: wire, ends: ends };
  }
  /* which Pico pin does what, for the program */
  function pinMap(d) {
    var W = wiring(d), rows = [], by = {}; d.parts.forEach(function (p) { by[p.id] = p; });
    W.drivers.forEach(function (q) { q.c.sig.forEach(function (t) { var g = q.s[t].io[0], x = L2(term(q.p, t).n), old = g && rows.filter(function (y) { return y.io === g.io; })[0]; if (!g) return; if (old) { old.to = B(old.to.he + ' ו-' + x.he, old.to.en + ' and ' + x.en); return; } rows.push({ io: g.io, pin: g.pin, to: B(nameOf(d, by[q.id]).he + ', ' + x.he, nameOf(d, by[q.id]).en + ', ' + x.en) }); }); });
    W.receivers.forEach(function (r) { if (r.ibus[0]) rows.push({ io: r.ibus[0].io, pin: r.ibus[0].pin, to: B(nameOf(d, by[r.id]).he + ', i-BUS', nameOf(d, by[r.id]).en + ', i-BUS') }); });
    return rows.sort(function (a, b) { return a.io - b.io; });
  }

  P.robotElec = {
    KINDS: KINDS, FITS: FITS, GAUGES: GAUGES, COLORS: COLORS, STAGES: STAGES, PICO: PICO, CHANNELS: CHANNELS, kindOf: kindOf, isSource: isSource, hasCoil: hasCoil, terms: terms, term: term, place: place, at: at, nameOf: nameOf, endName: endName, termName: termName, hasElec: hasElec,
    live: live, wiring: wiring, check: check, power: power, suggest: suggest, joinError: joinError, addWire: addWire, prune: prune, route: route, cutLen: cutLen, steps: steps, shopping: shopping, pinMap: pinMap, maxOf: maxOf, L2: L2, fast: false
  };
})(window.PICO);
