/* The farm-carrier robot as a parametric model, used by the workshop (robot-design.js) for the example robot.
   - PARTS: the bill of materials, taken from the project's cost table.
   - compute(dims): everything that follows from the five dimensions the
     students choose (lengths to cut, chain length, clearances, checks).
   This is a concept model: sizes and positions are right, small details
   (every bolt, every groove) are not. All lengths are in centimetres.
   Axes: x = forward, y = up, z = across. */
(function (P) {
  'use strict';
  var B = function (he, en) { return { he: he, en: en }; };

  var R = 15.25;          // wheel radius: a 12 inch tyre
  var TIRE_W = 14.5;      // tyre width (145/70-6)
  var PITCH = 1.27;       // 08B chain pitch
  var BEAR_H = 3.33;      // UCP204: shaft centre to mounting face
  var MOTOR_RPM = 75;
  function pd(n) { return PITCH / Math.sin(Math.PI / n); }      // sprocket pitch diameter

  var DEFAULTS = { L: 66, W: 84, H: 75, B: 48, G: 13 };
  var LIMITS = { L: [50, 120], W: [50, 120], H: [50, 120], B: [34, 100], G: [10, 20] };

  /* ---------- the parts: names and what each one does ---------- */
  var PARTS = {
    profile: { name: B('פרופיל אלומיניום 4040', '4040 aluminium profile'), role: B('השלדה: היא נושאת את הרובוט ואת הארגזים, עד 85 ק"ג.', 'The frame: carries the robot and the crates, up to 85 kg.'), to: B('כל שאר החלקים מוברגים אליו.', 'Every other part bolts onto it.'), note: B('נחתך לפי המידות. תוכנית החיתוך: "הרכבה", "חיתוך".', 'Cut to size. The cutting plan: "Build it", "Cutting".') },
    bracket: { name: B('זווית 90 מעלות ל-4040', '4040 corner bracket'), role: B('שומרת על הפינות ישרות, כדי שהשלדה לא תקרוס הצידה.', 'Keeps the corners square, so the frame does not fold sideways.'), to: B('בכל נקודה שבה נפגשות שתי קורות.', 'At every joint between two beams.'), note: B('5 אריזות של 5.', '5 packs of 5.') },
    tnut: { name: B('אומי פטיש M8', 'M8 T-nuts'), role: B('הם מחליקים לתוך החריץ של הפרופיל, ואליהם מבריגים את הברגים. כך מחברים חלקים בלי לקדוח.', 'They slide into the profile slot and take the bolts. This joins parts without drilling.'), to: B('בתוך חריצי הפרופיל.', 'Inside the profile slots.'), note: B('8 אריזות של 10.', '8 packs of 10.') },
    bolt: { name: B('ברגי אלן M8', 'M8 socket bolts'), role: B('מחברים את הזוויות, המיסבים והמנועים לאומי הפטיש.', 'Join brackets, bearings and motors to the T-nuts.'), to: B('לתוך אומי הפטיש.', 'Into the T-nuts.') },
    wheel: { name: B('גלגל שטח 12 אינץ\' (145/70-6)', '12 inch off-road wheel (145/70-6)'), role: B('אוחז בחול בלי לשקוע.', 'Grip in sand without sinking.'), to: B('על קצה הציר, דרך הרכזת.', 'On the end of the shaft, through the hub.') },
    hub: { name: B('רכזת (מתאם ציר לגלגל)', 'Hub (shaft to wheel adapter)'), role: B('מחברת את חישוק הגלגל לציר הפלדה.', 'Joins the wheel rim to the steel shaft.'), to: B('ננעלת על הציר, ומוברגת לחישוק בשלושה ברגים.', 'Locks on the shaft and bolts to the rim with three bolts.'), note: B('נמכרות בזוגות, וצריך להרחיב את החור שלהן ל-20 מ"מ בסדנה.', 'Sold in pairs. They need boring to 20 mm in a workshop.') },
    shaft: { name: B('ציר פלדה 20 מ"מ, אורך 30 ס"מ', '20 mm steel shaft, 30 cm long'), role: B('נושא את המשקל ומעביר את הסיבוב לגלגל.', 'Carries the weight and passes the rotation to the wheel.'), to: B('עובר דרך שני מיסבים, ועליו יושבים גלגלי השיניים והגלגל.', 'Passes through two bearings. The sprockets and the wheel sit on it.') },
    bearing: { name: B('מיסב בלוק UCP204', 'UCP204 pillow block bearing'), role: B('מחזיק את הציר במקומו, ומאפשר לו להסתובב בחלקות.', 'Holds the shaft in place and lets it turn smoothly.'), to: B('מוברג לתחתית המסילה, שניים לכל ציר.', 'Bolted under the rail. Two per shaft.'), note: B('4 אריזות של 2.', '4 packs of 2.') },
    key: { name: B('שגמים (6×6 ו-5×5 מ"מ)', 'Keys (6×6 and 5×5 mm)'), role: B('קוביית פלדה קטנה שנועלת את גלגל השיניים לציר, כדי שלא יחליק.', 'A small steel block that locks a sprocket to its shaft, so it cannot slip.'), to: B('במגרעת שבין הציר לגלגל השיניים.', 'In the groove between the shaft and the sprocket.') },
    sp12: { name: B('גלגל שיניים 12 שיניים (מנוע)', '12-tooth sprocket (motor)'), role: B('מעביר את הכוח מציר המנוע לשרשרת.', 'Passes power from the motor shaft to the chain.'), to: B('על ציר המנוע.', 'On the motor shaft.') },
    sp18: { name: B('גלגל שיניים 18 שיניים (מונע)', '18-tooth sprocket (driven)'), role: B('מקבל את הכוח מהמנוע. היחס 12:18 מאט את הגלגל ומגדיל את הכוח שלו.', 'Takes the power from the motor. The 12:18 ratio slows the wheel and strengthens it.'), to: B('על הציר האחורי.', 'On the rear shaft.') },
    sp15: { name: B('גלגל שיניים 15 שיניים (גישור)', '15-tooth sprocket (link)'), role: B('מסנכרן בין הגלגל האחורי לקדמי באותו צד, כך שכל ארבעת הגלגלים מניעים.', 'Synchronises the rear and front wheel on one side, so all four wheels drive.'), to: B('אחד על הציר האחורי ואחד על הקדמי, בכל צד.', 'One on the rear shaft and one on the front, on each side.') },
    chain: { name: B('שרשרת 08B', '08B roller chain'), role: B('מעבירה כוח מהמנוע לציר האחורי, ומהציר האחורי לקדמי.', 'Passes power: from the motor to the rear shaft, and from rear to front.'), to: B('נחתכת לשתי שרשראות קצרות ולשתיים ארוכות.', 'Cut into two short chains and two long ones.'), note: B('3 חתיכות באורך 1.524 מ\'.', '3 lengths of 1.524 m.') },
    masterlink: { name: B('חוליות חיבור 08B', '08B master links'), role: B('סוגרות כל שרשרת ללולאה סגורה.', 'Close each chain into a loop.'), to: B('בקצות כל שרשרת.', 'At the ends of each chain.') },
    idler: { name: B('גלגל מתיחה לשרשרת', 'Chain idler sprocket'), role: B('לוחץ על השרשרת הארוכה ושומר עליה מתוחה.', 'Presses on the long chain and keeps it tight.'), to: B('על תושבת במסילה, באמצע השרשרת הארוכה.', 'On a bracket on the rail, at the middle of the long chain.') },
    motor: { name: B('מנוע MY1016Z, 24V, 250W, 75 סל"ד', 'MY1016Z motor, 24 V, 250 W, 75 rpm'), role: B('מניע את הרובוט. יש מנוע בכל צד, וכשהמהירות בשני הצדדים שונה, הרובוט מסתובב.', 'Pushes the robot. One motor per side: different speeds on the two sides turn the robot.'), to: B('מוברג למסילות ומניע שרשרת.', 'Bolted to the rails, driving a chain.') },
    battery: { name: B('מצבר LiFePO4 24V 30Ah', 'LiFePO4 battery, 24 V 30 Ah'), role: B('מקור הכוח של כל הרובוט.', 'The power source for the whole robot.'), to: B('יושב על מדף בשלדה, וממנו יוצא הכבל למפסק.', 'On a shelf in the frame. The cable to the breaker leaves from it.') },
    estop: { name: B('לחצן חירום (פטרייה)', 'Emergency stop button'), role: B('לחיצה אחת מנתקת מיד את המנועים.', 'One press cuts the motors at once.'), to: B('מפעיל את הממסר, וזה מנתק את קו הפלוס.', 'Works the contactor, which cuts the positive line.') },
    breaker: { name: B('מפסק זרם DC 40A', 'DC circuit breaker, 40 A'), role: B('מנתק את המעגל מעצמו כשיש קצר או זרם חריג.', 'Trips by itself on a short or excess current.'), to: B('על קו הפלוס, מיד אחרי המצבר.', 'On the positive line, straight after the battery.') },
    contactor: { name: B('ממסר הספק 100A, סליל 24V', 'Power contactor 100 A, 24 V coil'), role: B('מתג לזרם חזק, שלחצן החירום שולט בו.', 'A heavy switch controlled by the emergency button.'), to: B('על קו הפלוס, אחרי המפסק.', 'On the positive line, after the breaker.') },
    driver: { name: B('בקר מנוע BTS7960', 'BTS7960 motor driver'), role: B('מעביר למנוע את הזרם החזק, לפי אותות ה-PWM שמגיעים מה-Pico.', 'Passes the heavy current to the motor, following PWM signals from the Pico.'), to: B('בין המצבר למנוע, ופיני הבקרה שלו מחוברים ל-Pico.', 'Between the battery and the motor. Control pins to the Pico.') },
    buck: { name: B('ממיר מתח 24V ל-5V', 'Buck converter, 24 V to 5 V'), role: B('מוריד את מתח המצבר ל-5V בשביל ה-Pico.', 'Lowers the battery voltage to 5 V for the Pico.'), to: B('מהמצבר אל ה-Pico.', 'From the battery to the Pico.') },
    pico: { name: B('Raspberry Pi Pico', 'Raspberry Pi Pico'), role: B('המוח: קורא את השלט, ומחליט באיזו מהירות יסתובב כל מנוע.', 'The brain: reads the remote and decides how fast each motor turns.'), to: B('מחובר למקלט הרדיו ולשני בקרי המנוע.', 'To the radio receiver and both motor drivers.'), note: B('כבר נמצא בכיתה, ולכן לא נכלל בעלות.', 'Already in the classroom, so not counted in the cost.') },
    radio: { name: B('שלט FlySky FS-i6 ומקלט', 'FlySky FS-i6 remote and receiver'), role: B('שולט ברובוט מרחוק.', 'Controls the robot from a distance.'), to: B('המקלט מתחבר ל-Pico דרך פין אחד.', 'The receiver connects to the Pico with one pin.') },
    wire: { name: B('כבל סיליקון 10AWG', '10 AWG silicone cable'), role: B('מוליך את הזרם החזק בלי להתחמם יותר מדי.', 'Carries the heavy current without overheating.'), to: B('בין המצבר, המפסקים, הבקרים והמנועים.', 'Between the battery, breakers, drivers and motors.') },
    xt90: { name: B('מחברי XT90', 'XT90 connectors'), role: B('מאפשרים לנתק את המצבר ולהחליף אותו בלי כלים.', 'Let you unplug and swap the battery without tools.'), to: B('בין המצבר לחיווט.', 'Between the battery and the wiring.') },
    ringterm: { name: B('נעלי כבל', 'Ring terminals'), role: B('חיבור חשמלי הדוק שלא משתחרר מרעידות.', 'A tight electrical joint that does not shake loose.'), to: B('על קצות הכבלים.', 'On the cable ends.') },
    charger: { name: B('מטען LiFePO4 29.2V 5A', 'LiFePO4 charger, 29.2 V 5 A'), role: B('טוען את המצבר.', 'Charges the battery.'), to: B('מתחבר לשקע של המצבר.', 'To the battery socket.') },
    deck: { name: B('משטח וארגזים', 'Deck and crates'), role: B('המטען שהרובוט נושא.', 'The load the robot carries.'), to: B('על המסגרת העליונה.', 'On the top frame.') }
  };
  /* ---------- an open chain round two sprockets, in the x-y plane ---------- */
  function belt(c1, r1, c2, r2) {
    var dx = c2[0] - c1[0], dy = c2[1] - c1[1], d = Math.sqrt(dx * dx + dy * dy), a = Math.atan2(dy, dx);
    var th = Math.acos(Math.max(-1, Math.min(1, (r1 - r2) / d)));
    var straight = Math.sqrt(Math.max(0, d * d - (r1 - r2) * (r1 - r2))), arc2 = r2 * 2 * th, arc1 = r1 * (2 * Math.PI - 2 * th);
    var len = 2 * straight + arc1 + arc2;
    var p1a = [c1[0] + r1 * Math.cos(a + th), c1[1] + r1 * Math.sin(a + th)], p2a = [c2[0] + r2 * Math.cos(a + th), c2[1] + r2 * Math.sin(a + th)];
    var p2b = [c2[0] + r2 * Math.cos(a - th), c2[1] + r2 * Math.sin(a - th)], p1b = [c1[0] + r1 * Math.cos(a - th), c1[1] + r1 * Math.sin(a - th)];
    function at(s) {
      s = ((s % len) + len) % len;
      var t, ang;
      if (s < straight) { t = s / straight; return [p1a[0] + (p2a[0] - p1a[0]) * t, p1a[1] + (p2a[1] - p1a[1]) * t, Math.atan2(p2a[1] - p1a[1], p2a[0] - p1a[0])]; }
      s -= straight;
      if (s < arc2) { ang = a + th - s / r2; return [c2[0] + r2 * Math.cos(ang), c2[1] + r2 * Math.sin(ang), ang - Math.PI / 2]; }
      s -= arc2;
      if (s < straight) { t = s / straight; return [p2b[0] + (p1b[0] - p2b[0]) * t, p2b[1] + (p1b[1] - p2b[1]) * t, Math.atan2(p1b[1] - p2b[1], p1b[0] - p2b[0])]; }
      s -= straight;
      ang = a - th - s / r1;
      return [c1[0] + r1 * Math.cos(ang), c1[1] + r1 * Math.sin(ang), ang - Math.PI / 2];
    }
    return { len: len, at: at, straight: straight, arc1: arc1, arc2: arc2 };
  }
  function links(len) { var n = Math.ceil(len / PITCH - 1e-6); return n % 2 ? n + 1 : n; }   // a chain closes on an even number of links

  /* ---------- everything that follows from the dimensions ---------- */
  function compute(d) {
    var o = { d: d, R: R };
    o.yRail = R + BEAR_H + 2;                 // centre of the lower rails
    o.zOut = d.W / 2 - 2; o.zIn = o.zOut - d.G;
    o.zWheel = d.W / 2 + 1.5 + TIRE_W / 2;
    o.z18 = o.zOut - 3.4; o.z15 = o.z18 - 3;  // sprocket planes, inside the rail gap
    o.legLen = d.H - 4 - (o.yRail + 2);
    o.spacer = d.G - 4; o.cross = d.W - 8;
    o.cuts = [
      { n: 6, len: d.L, what: B('קורות אורך: 4 מסילות ו-2 קורות עליונות', 'Long beams: 4 rails and 2 top') },
      { n: 4, len: o.legLen, what: B('רגליים', 'Legs') },
      { n: 2, len: o.cross, what: B('קורות רוחב עליונות', 'Top cross beams') },
      { n: 4, len: o.spacer, what: B('מרווחים בין המסילות', 'Rail spacers') }
    ];
    o.profile = o.cuts.reduce(function (a, c) { return a + c.n * c.len; }, 0);
    o.shaft = (o.zWheel + 2) - (o.zIn - 2.5);
    o.xr = -d.B / 2; o.xf = d.B / 2;
    o.xm = o.xr + 16; o.ym = o.yRail + 2 + 5.5;      // motor shaft
    o.r12 = pd(12) / 2; o.r15 = pd(15) / 2; o.r18 = pd(18) / 2;
    o.beltS = belt([o.xm, o.ym], o.r12, [o.xr, R], o.r18);
    o.beltL = belt([o.xr, R], o.r15, [o.xf, R], o.r15);
    o.linksS = links(o.beltS.len); o.linksL = links(o.beltL.len);
    o.chain = 2 * (o.linksS + o.linksL) * PITCH;
    o.wheelRpm = MOTOR_RPM * 12 / 18;
    o.kmh = o.wheelRpm / 60 * Math.PI * 2 * R / 100 * 3.6;
    o.clearRails = 2 * (o.zIn - 2);                    // free width between the inner rails
    o.clearMotors = 2 * (o.z18 - 19);                  // free width between the two motors
    o.clearH = d.H - 4 - 22;                           // free height under the battery
    o.track = 2 * o.zWheel;
    o.overallW = o.track + TIRE_W; o.overallL = Math.max(d.L, d.B + 2 * R);
    o.wheelGap = d.B - 2 * R;

    var ck = [], f1 = function (v) { return (Math.round(v * 10) / 10).toString(); };
    function add(lvl, he, en) { ck.push({ lvl: lvl, t: B(he, en) }); }
    if (o.wheelGap < 3) add('err', 'הגלגל הקדמי והגלגל האחורי נוגעים זה בזה. הגדילו את המרחק בין הצירים.', 'The front and rear wheels touch. Increase the distance between the shafts.');
    if (d.B > d.L - 16) add('err', 'הצירים רחוקים מדי זה מזה ביחס לאורך המסילות, ולכן גלגלי השיניים פוגעים במרווחים שבקצוות. הקטינו את המרחק בין הצירים, או האריכו את הרובוט.', 'The shafts are too far apart for the rail length: the sprockets hit the spacers at the ends. Reduce the shaft distance or lengthen the robot.');
    if (o.legLen < 12) add('err', 'הרגליים קצרות מדי, ואין מקום למנועים ולמצבר. הגביהו את הרובוט.', 'The legs are too short: no room for the motors and battery. Raise the robot.');
    if (o.clearMotors < 30) add('warn', 'בין שני המנועים נשארים רק ' + f1(o.clearMotors) + ' ס"מ, וצמחים רחבים ייפגעו. הרחיבו את הרובוט.', 'Only ' + f1(o.clearMotors) + ' cm is left between the two motors. Wide plants will be hit. Widen the robot.');
    if (d.H / o.track > 0.95) add('warn', 'הרובוט גבוה וצר, ולכן כשהארגזים מלאים הוא עלול להתהפך בשיפוע או בפנייה חדה.', 'The robot is tall and narrow: with full crates it may tip over on a slope or in a sharp turn.');
    if (!ck.length) add('ok', 'המידות מתאימות: הגלגלים, גלגלי השיניים, המנועים והמצבר נכנסים בלי להתנגש זה בזה.', 'The dimensions work: the wheels, sprockets, motors and battery fit without hitting each other.');
    o.checks = ck;
    o.ok = !ck.some(function (c) { return c.lvl === 'err'; });
    return o;
  }

  P.robot = { PARTS: PARTS, DEFAULTS: DEFAULTS, LIMITS: LIMITS, compute: compute, R: R,
    PITCH: PITCH, BEAR_H: BEAR_H, TIRE_W: TIRE_W, MOTOR_RPM: MOTOR_RPM, pd: pd, belt: belt, links: links };
})(window.PICO);
