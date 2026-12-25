/* The robot workshop: "Wire ends". Making a good end on a wire: strip, insert, crimp or solder, and pull.
   P.robotEndsRules   the five kinds of ends, and what is wrong with an end that was made. No drawing
   P.robotEnds(cx)    the view, for robot-lab.js. The close-up is an SVG that covers the 3D model
   A mistake is not stopped on the way: it is found in the pull at the end, as in the workshop.
   Progress: the field `e` of pico.robot.lab = { end: 1 } */
(function (P) {
  'use strict';
  var E = P.robotElec, B = function (he, en) { return { he: he, en: en }; };

  /* ================= the ends =================
     awg: the wire. mm: how much to strip, lo and hi: what still works. od, cu: the wire over its cover and the copper, in mm. px: pixels in a mm of the drawing */
  var ENDS = [
    { k: 'ferrule', fits: ['screw'], awg: '18', od: 2.4, cu: 1.3, px: 23, mm: 8, lo: 7, hi: 9, col: '#d0232b', steps: ['notch', 'strip', 'crimp', 'pull'], n: B('שרוולית, להדק עם בורג', 'Ferrule, for a screw terminal'), w: B('בבקר, במפסק, בלחצנים ובממסר העזר', 'On the driver, the breaker, the buttons and the helper relay'),
      rule: B('מפשיטים כאורך צינור המתכת של השרוולית: 8 מ"מ.', 'Strip as long as the metal tube of the ferrule: 8 mm.'), why: B('בלי שרוולית הבורג מועך את הגידים הדקים, והם נחתכים או בורחים הצידה.', 'With no ferrule the screw crushes the thin strands, and they are cut or slip aside.'), good: B('הצינור מלא בנחושת, והבידוד נכנס לתוך הצווארון הצבעוני.', 'The tube is full of copper, and the cover enters the coloured collar.') },
    { k: 'lug', fits: ['ring8', 'ring5', 'spade'], awg: '10', od: 5.4, cu: 3, px: 14, mm: 8, lo: 7, hi: 9, col: '#d0232b', steps: ['notch', 'strip', 'tube', 'crimp', 'pull', 'heat'], n: B('נעל טבעת או נעל שטוח', 'Ring or spade terminal'), w: B('על המצבר, על פס המינוס ועל הממסר הגדול', 'On the battery, the negative busbar and the contactor'),
      rule: B('מפשיטים כאורך הצינור של הנעל ועוד 1 מ"מ: כאן 8 מ"מ.', 'Strip as long as the barrel of the terminal plus 1 mm: here 8 mm.'), why: B('כאן עובר כל הזרם של הרובוט. לחיצה חלשה מתחממת עד שהיא נמסה.', 'All the current of the robot passes here. A weak crimp heats up until it melts.'), good: B('רואים קצה נחושת קטן מצד הטבעת, והשרוול מכסה את כל הצינור.', 'A little copper shows on the ring side, and the sleeve covers the whole barrel.') },
    { k: 'lever', fits: ['lever'], awg: '18', od: 2.4, cu: 1.3, px: 20, mm: 11, lo: 10, hi: 12, col: '#ee7a22', steps: ['notch', 'strip', 'push', 'pull'], n: B('מחבר ידיות', 'Lever connector'), w: B('במפצלים של 24V, של 5V ושל המינוס', 'On the splitters of 24 V, 5 V and minus'),
      rule: B('המידה חרוטה על המחבר: 11 מ"מ.', 'The length is printed on the connector: 11 mm.'), why: B('זה הקצה הקל ביותר, אבל חוט שנכנס רק חצי דרך נראה מחובר ולא מחובר.', 'This is the easiest end, but a wire that is only half way in looks joined and is not.'), good: B('דרך הפלסטיק השקוף רואים שהנחושת הגיעה עד הסוף, ובחוץ אין נחושת חשופה.', 'Through the clear plastic you see that the copper reached the end, and there is no bare copper outside.') },
    { k: 'splice', fits: ['splice', 'lead'], awg: '14', od: 3.5, cu: 2, px: 17, mm: 7, lo: 6, hi: 8, col: '#d0232b', steps: ['notch', 'strip', 'tube', 'crimp', 'pull', 'heat'], n: B('מחבר לחיצה בין שני חוטים', 'Butt splice between two wires'), w: B('בבתי הנתיכים, בממיר ובחוטים של המנועים', 'On the fuse holders, the converter and the leads of the motors'),
      rule: B('מפשיטים חצי מאורך המחבר: 7 מ"מ מכל צד.', 'Strip half the length of the splice: 7 mm on each side.'), why: B('המנוע רועד כל הזמן. חיבור מפותל ביד עם איזולירבנד מתרופף תוך כמה נסיעות.', 'The motor shakes all the time. Wires twisted by hand with tape come loose within a few drives.'), good: B('שתי שקעים ברורים, אחד על כל חוט, והשרוול צמוד משני הצדדים.', 'Two clear dents, one on each wire, and the sleeve is tight on both sides.') },
    { k: 'solder', fits: ['solder'], awg: '10', od: 5.4, cu: 3, px: 14, mm: 7, lo: 6, hi: 8, col: '#d0232b', steps: ['notch', 'strip', 'tube', 'solder', 'pull', 'heat'], n: B('הלחמה', 'Soldering'), w: B('ב-XT90 ובלחצן החירום', 'On the XT90 and the emergency stop'),
      rule: B('מפשיטים כעומק השקע של הפין: 7 מ"מ.', 'Strip as deep as the cup of the pin: 7 mm.'), why: B('הבדיל צריך להינמס לתוך הגידים, ולא לשבת עליהם כמו טיפה.', 'The solder has to melt into the strands, and not sit on them like a drop.'), good: B('הבדיל חלק ומבריק, ורואים את צורת הגידים דרכו.', 'The solder is smooth and shiny, and the shape of the strands shows through it.'),
      note: B('מלחימים רק עם איש סגל, עם משקפי מגן ואוורור. אף פעם לא על מחבר שמחובר למצבר.', 'Solder only with staff, with safety glasses and fresh air. Never on a connector that is joined to a battery.') }
  ];
  var NOTCH = ['10', '14', '18', '24'];
  /* r: { awg, mm, tube, crimp: 0..1, crimp2, depth: 0..1, heat: 0..1.3 } -> what the pull shows */
  function verdict(e, r) {
    var out = [], two = e.k === 'splice';
    function add(k, holds, he, en) { out.push({ k: k, holds: holds, t: B(he, en) }); }
    if (NOTCH.indexOf(r.awg) > NOTCH.indexOf(e.awg)) add('nick', false, 'החריץ היה קטן מדי וחתך חלק מגידי הנחושת. נשארו פחות גידים, ולכן החוט נקרע.', 'The notch was too small and cut some of the copper strands. Fewer strands were left, so the wire broke.');
    if (r.mm < e.lo) add('short', false, 'הפשטתם מעט מדי. החיבור תפס בידוד במקום נחושת.', 'You stripped too little. The joint gripped the cover instead of the copper.');
    if (r.mm > e.hi) add('long', true, 'הפשטתם יותר מדי. נשארה נחושת חשופה בחוץ, והיא יכולה לגעת בהדק השכן ולעשות קצר.', 'You stripped too much. Bare copper is left outside, and it can touch the next terminal and make a short.');
    if (e.steps.indexOf('crimp') >= 0 && (r.crimp < 1 || (two && r.crimp2 < 1))) add('crimp', false, 'הצבת לא נסגרה עד הסוף, והלחיצה חלשה. צבת טובה נפתחת לבד רק כשהלחיצה גמורה.', 'The crimper did not close all the way, and the crimp is weak. A good crimper opens by itself only when the crimp is finished.');
    if (e.steps.indexOf('push') >= 0 && r.depth < 0.93) add('depth', false, 'החוט לא נכנס עד הסוף, והקפיץ לא תפס אותו.', 'The wire did not go all the way in, and the spring did not grip it.');
    if (e.steps.indexOf('solder') >= 0 && r.heat < 0.6) add('cold', false, 'הבדיל לא נמס לתוך הגידים. זו "הלחמה קרה": היא נראית מחוברת, ונשברת במשיכה.', 'The solder did not melt into the strands. This is a "cold joint": it looks joined, and breaks when pulled.');
    if (e.steps.indexOf('solder') >= 0 && r.heat > 0.95) add('hot', true, 'חיממתם יותר מדי זמן. הפלסטיק של המחבר התרכך, והפין זז ממקומו.', 'You heated for too long. The plastic of the connector softened, and the pin moved.');
    if (e.steps.indexOf('tube') >= 0 && !r.tube) add('tube', true, 'השרוול לא הושחל בזמן. עכשיו הוא כבר לא עובר, וצריך לחתוך ולהתחיל מחדש.', 'The sleeve was not put on in time. Now it no longer fits over, and you have to cut and start again.');
    return { faults: out, holds: out.every(function (f) { return f.holds; }), good: !out.length };
  }
  P.robotEndsRules = { ENDS: ENDS, NOTCH: NOTCH, verdict: verdict };

  /* ================= the view ================= */
  var L = {
    h: B('קצוות של כבלים', 'Wire ends'), t: B('חיבור רופף הוא אחת התקלות הנפוצות ברובוט. כאן מתרגלים קצה אחד מכל סוג, ובסוף מושכים ובודקים אם הוא מחזיק.', 'A loose joint is one of the most common faults on a robot. Here you practise one end of every kind, and at the end you pull and see if it holds.'), n: B('ברובוט שלכם:', 'On your robot:'), ends: B('קצוות', 'ends'),
    pins: B('ומחברי דופונט, החוטים הדקים של ה-Pico? קונים אותם מוכנים. ללחוץ אותם ביד קשה מאוד.', 'And the Dupont plugs, the thin wires of the Pico? Buy them ready made. Crimping them by hand is very hard.'), begin: B('להתחיל', 'Start'), all: B('לכל הקצוות', 'All the ends'), step: B('שלב', 'Step'), of: B('מתוך', 'of'),
    notch: B('באיזה חריץ של מסיר הבידוד?', 'Which notch of the wire stripper?'), notchT: B('קוראים את המספר שעל החוט, ובוחרים חריץ עם אותו מספר.', 'Read the number on the wire, and choose the notch with the same number.'), big: B('החריץ גדול מדי: הבידוד לא נחתך. נסו חריץ אחר.', 'The notch is too big: the cover was not cut. Try another one.'),
    strip: B('כמה להפשיט?', 'How much to strip?'), doStrip: B('להפשיט', 'Strip'), mm: B('מ"מ', 'mm'), tube: B('מה עכשיו?', 'What now?'), tubeT: B('הנעל מוכנה על השולחן, וגם שרוול מתכווץ.', 'The terminal is ready on the table, and so is a heat-shrink sleeve.'), tubeS: B('המחבר מוכן על השולחן, וגם שרוול מתכווץ.', 'The splice is ready on the table, and so is a heat-shrink sleeve.'), tubeP: B('המחבר מוכן על השולחן, וגם שרוול מתכווץ.', 'The connector is ready on the table, and so is a heat-shrink sleeve.'), yes: B('קודם להשחיל את השרוול על החוט', 'First put the sleeve on the wire'), no: B('ישר לחיבור, ואת השרוול אחר כך', 'Straight to the joint, the sleeve later'),
    crimp: B('ללחוץ בצבת', 'Crimp it'), crimpT: B('החזיקו את הכפתור לחוץ, כמו ידית של צבת. צבת טובה משמיעה נקישות, ונפתחת לבד כשהלחיצה גמורה.', 'Keep the button pressed, like the handle of a crimper. A good crimper clicks, and opens by itself when the crimp is finished.'), hold: B('החזיקו לחוץ', 'Press and hold'), left: B('צד ראשון', 'First side'), right: B('צד שני', 'Second side'), open: B('הצבת נפתחה. הלחיצה גמורה.', 'The crimper opened. The crimp is finished.'), half: B('הצבת עדיין סגורה.', 'The crimper is still closed.'), on: B('להמשיך', 'Go on'), pullNow: B('למשוך עכשיו', 'Pull now'),
    push: B('להכניס למחבר', 'Into the connector'), pushT: B('הידית למעלה והקפיץ פתוח. דחפו את החוט פנימה, ואז הורידו את הידית.', 'The lever is up and the spring is open. Push the wire in, and then lower the lever.'), depth: B('כמה עמוק', 'How deep'), close: B('להוריד את הידית', 'Lower the lever'),
    solder: B('להלחים', 'Solder'), solderT: B('מחממים את הפין ואת החוט יחד, ומוסיפים בדיל. עוזבים כשהבדיל נמס לתוך הגידים ומבריק. לא מוקדם מדי, ולא מאוחר מדי.', 'Heat the pin and the wire together, and add solder. Let go when the solder has melted into the strands and shines. Not too early, and not too late.'), warm: [B('קר. הבדיל עוד מוצק.', 'Cold. The solder is still solid.'), B('הבדיל נמס, אבל יושב כמו טיפה.', 'The solder melts, but sits like a drop.'), B('הבדיל נכנס לגידים ומבריק. עזבו!', 'The solder runs into the strands and shines. Let go!'), B('חם מדי! הפלסטיק מתרכך.', 'Too hot! The plastic is softening.')],
    pull: B('למשוך', 'Pull'), pullT: B('משכו ביד, בכוח. קצה טוב לא זז. עדיף שייצא עכשיו ולא בנסיעה.', 'Pull by hand, hard. A good end does not move. Better that it comes out now than while driving.'), pullB: B('משכו בכוח', 'Pull hard'),
    heat: B('לכווץ את השרוול', 'Shrink the sleeve'), heatT: B('מזיזים את השרוול מעל החיבור, ומחממים באקדח חום עד שהוא נצמד.', 'Move the sleeve over the joint, and heat it with a heat gun until it is tight.'),
    good: B('קצה מצוין!', 'An excellent end!'), out: B('החוט יצא', 'The wire came out'), torn: B('החוט נקרע', 'The wire broke'), stay: B('החוט מחזיק, אבל הקצה לא טוב', 'The wire holds, but the end is not good'), again: B('לחתוך ולנסות שוב', 'Cut and try again'), next: B('לקצה הבא', 'To the next end'), see: B('כך נראה קצה טוב:', 'This is what a good end looks like:'), fin: B('יש לכם ידיים טובות. בסדנה מתחילים על חתיכת חוט מיותרת, ורק אז על הכבלים של הרובוט.', 'You have good hands. In the workshop start on a spare piece of wire, and only then on the wires of the robot.')
  };
  P.robotEnds = function (cx) {
    var S = cx.S, W = cx.W, T = cx.T, btn = cx.btn, store = cx.store, h = cx.h, saved = cx.saved, g = null, view = null, press = null, snd = P.robotSound;
    saved.e = saved.e || {};
    function count(e) { var sh = E.shopping(store.d, store.A.G).ends, n = 0; Object.keys(sh).forEach(function (k) { if (e.fits.indexOf(k.split('|')[0]) >= 0) n += sh[k]; }); return n; }
    function begin(e) { g = { e: e, i: 0, r: { awg: null, mm: 4, tube: null, crimp: 0, crimp2: 0, depth: 0, heat: 0, shrink: 0 }, say: null, side: 0, done: null, t: 0 }; }
    function step() { return g.e.steps[g.i]; }
    function next() { g.i++; g.say = null; if (step() === 'heat' && !g.r.tube) g.i++; if (g.i >= g.e.steps.length) finish(); }
    function finish(k) {
      var v = verdict(g.e, g.r); if (k !== 'shrink') snd.play(v.holds ? 'thud' : v.faults[0].k === 'nick' ? 'snap' : 'pop'); snd.play(v.good ? 'win' : 'no', k === 'shrink' ? 0.1 : 0.45);
      g.done = v; if (g.done.good) { saved.e[g.e.k] = 1; cx.keep(); } }

    /* ---------- the close-up ---------- */
    var CY = 215;
    function rect(x, y, w, hh, fill, o) { return '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + Math.max(0, w).toFixed(1) + '" height="' + Math.max(0, hh).toFixed(1) + '" fill="' + fill + '" ' + (o || '') + '/>'; }
    function defs(e) {
      function lin(id, stops) { return '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1">' + stops.map(function (s) { return '<stop offset="' + s[0] + '" stop-color="' + s[1] + '"/>'; }).join('') + '</linearGradient>'; }
      return '<defs>' + lin('le-w', [[0, mix(e.col, 0.25)], [0.3, mix(e.col, 0.45)], [0.55, e.col], [1, mix(e.col, -0.45)]]) + lin('le-c', [[0, '#b8652b'], [0.35, '#f3b27a'], [0.6, '#d07f3e'], [1, '#7e3f17']]) + lin('le-m', [[0, '#9aa1a7'], [0.3, '#f7f9fa'], [0.6, '#b9c0c5'], [1, '#6c7379']]) + lin('le-s', [[0, '#e9edf0'], [0.35, '#ffffff'], [0.7, '#aab2b8'], [1, '#7d858b']]) + lin('le-g', [[0, '#c99a2e'], [0.3, '#ffe9a0'], [0.65, '#d9a93a'], [1, '#8a6212']]) + lin('le-t', [[0, '#3a3f45'], [0.3, '#70777e'], [0.55, '#2b2f34'], [1, '#121417']]) + lin('le-j', [[0, '#5d656c'], [0.5, '#8d969d'], [1, '#474e54']]) + lin('le-h', [[0, '#c4282f'], [1, '#7d1319']]) + '</defs>';
    }
    function mix(hex, k) { var n = parseInt(hex.slice(1), 16), c = [n >> 16, n >> 8 & 255, n & 255].map(function (v) { return Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)); }); return '#' + c.map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join(''); }
    /* a stripped wire that lies to the right of x: bare copper of `bare` pixels, then the cover */
    function wire(x, bare, nick, label) {
      var e = g.e, od = e.od * e.px, cu = e.cu * e.px, n = 5, s = '', i, th = cu / n;
      if (bare > 0) for (i = 0; i < n; i++) { var cutS = nick && (i === 0 || i === 1 || i === 4), len = cutS ? bare * (i === 1 ? 0.16 : 0.07) : bare; s += '<rect x="' + (x + bare - len).toFixed(1) + '" y="' + (CY - cu / 2 + i * th).toFixed(1) + '" width="' + (len + 8).toFixed(1) + '" height="' + (th * 1.12).toFixed(1) + '" rx="' + (th * 0.5).toFixed(1) + '" fill="url(#le-c)" stroke="#7e3f17" stroke-width=".7"/>'; }
      s += rect(x + bare, CY - od / 2, 1000 - x, od, 'url(#le-w)', 'rx="4" stroke="' + mix(e.col, -0.5) + '" stroke-width="1.5"');
      if (label) s += '<text x="' + Math.min(800, x + bare + 330) + '" y="' + (CY + 7) + '" text-anchor="middle" font-size="' + Math.min(26, od * 0.45).toFixed(0) + '" font-weight="700" fill="#fff" opacity=".92" direction="ltr">' + e.awg + ' AWG</text>';
      return s;
    }
    function ruler(x) { var px = g.e.px, s = rect(x - 12, 322, 17 * px + 24, 50, '#f6e7a8', 'rx="6" stroke="#a88a2c" stroke-width="1.5"'), i; for (i = 0; i <= 16; i++) s += '<path d="M' + (x + i * px).toFixed(1) + ' 322v' + (i % 5 ? 11 : 19) + '" stroke="#574a1a" stroke-width="' + (i % 5 ? 1.4 : 2.2) + '"/>' + (i % 5 && i !== 0 && px < 20 ? '' : i % 5 ? '' : '<text x="' + (x + i * px).toFixed(1) + '" y="361" text-anchor="middle" font-size="17" font-weight="700" fill="#574a1a">' + i + '</text>'); return s; }
    function stripper(x, gap) { var o = 34, w = 30; return '<path d="M' + (x - w) + ' 20h' + 2 * w + 'V' + (CY - gap - o) + 'l-' + (w - 7) + ' ' + o + 'h-14l-' + (w - 7) + ' -' + o + 'z" fill="url(#le-j)" stroke="#2f353a" stroke-width="2"/><path d="M' + (x - w) + ' 420h' + 2 * w + 'V' + (CY + gap + o) + 'l-' + (w - 7) + ' -' + o + 'h-14l-' + (w - 7) + ' ' + o + 'z" fill="url(#le-j)" stroke="#2f353a" stroke-width="2"/>'; }
    /* the jaws of the crimper, closed by k = 0..1 over the middle x, with a dent of depth d */
    function jaws(x, half, k, w) { var y = 150 * (1 - k) + 0; return '<g fill="url(#le-j)" stroke="#2f353a" stroke-width="2"><path d="M' + (x - w) + ' ' + (-20 - y) + 'h' + 2 * w + 'v' + (CY - half + 16) + 'q-' + w + ' ' + (-14) + ' -' + 2 * w + ' 0z"/><path d="M' + (x - w) + ' ' + (460 + y) + 'h' + 2 * w + 'v-' + (460 - CY - half + 4) + 'q-' + w + ' 14 -' + 2 * w + ' 0z"/></g>'; }
    /* a metal barrel from x0 to x1, squeezed by k in the middle */
    function barrel(x0, x1, half, k, fill, mid) { var m = mid === undefined ? (x0 + x1) / 2 : mid, w = Math.min(46, (x1 - x0) * 0.3), d = half * 0.36 * k; return '<path d="M' + x0 + ' ' + (CY - half) + 'H' + (m - w) + 'Q' + m + ' ' + (CY - half + d * 2) + ' ' + (m + w) + ' ' + (CY - half) + 'H' + x1 + 'V' + (CY + half) + 'H' + (m + w) + 'Q' + m + ' ' + (CY + half - d * 2) + ' ' + (m - w) + ' ' + (CY + half) + 'H' + x0 + 'z" fill="' + (fill || 'url(#le-m)') + '" stroke="#596066" stroke-width="2"/>'; }
    function sleeve(x0, x1, half) { return rect(x0, CY - half, x1 - x0, half * 2, 'url(#le-t)', 'rx="7" stroke="#0d0f11" stroke-width="1.5" opacity=".96"'); }
    function svg() {
      var e = g.e, r = g.r, st = g.done ? 'end' : step(), px = e.px, od = e.od * px, cu = e.cu * px, tip = 330, s = '', bare = r.mm * px, nick = r.awg !== null && NOTCH.indexOf(r.awg) > NOTCH.indexOf(e.awg), after = st !== 'notch' && st !== 'strip';
      if (!after) {
        s += wire(tip, 0, false, true);
        if (st === 'strip') s += '<path d="M' + (tip + bare) + ' ' + (CY - od / 2 - 12) + 'V' + (CY + od / 2 + 12) + '" stroke="#fff" stroke-width="3" stroke-dasharray="7 5"/>' + ruler(tip) + stripper(tip + bare, od / 2 - 3);
        else s += stripper(tip + 5 * px, od / 2 + 42);
        return wrap(s);
      }
      /* the wire sits in its joint. out: how far it came out in the pull */
      var v = verdict(e, r), pulled = g.done && !v.holds, out = pulled || st === 'tube' ? 170 : 0, joint = tip, shown = Math.max(0, bare), k = r.crimp, hold = press && press.k === 'pull' ? Math.min(1, g.t) * 7 * Math.sin(g.t * 60) : 0;
      var broke = pulled && v.faults[0].k === 'nick', x = joint + out + hold, half, len;
      if (e.k === 'ferrule') {
        len = 8 * px; half = cu / 2 + 5; var cx0 = joint + Math.min(len, bare) , entered = st === 'crimp' ? Math.min(1, g.t0 === undefined ? 1 : g.t0) : 1;
        s += wire(x, broke ? shown * 0.35 : shown, nick); var bx = joint + (r.mm < e.lo ? (bare - len) : 0) * 0.55;
        s += '<path d="M' + (bx + len - 2) + ' ' + (CY - half) + 'L' + (bx + len + 5.5 * px) + ' ' + (CY - od / 2 - 12) + 'V' + (CY + od / 2 + 12) + 'L' + (bx + len - 2) + ' ' + (CY + half) + 'z" fill="#c9ced3" fill-opacity=".72" stroke="#7b838a" stroke-width="2"/>' + barrel(bx - 6, bx + len, half, k);
        if (st === 'crimp') s += jaws(bx + len / 2, half, 0.35 + 0.65 * k, 74);
      } else if (e.k === 'lug') {
        len = 7 * px; half = cu / 2 + 9; var lx = joint + 5 - (r.mm < e.lo ? 0 : 0); s += r.tube === true && st !== 'end' && st !== 'heat' ? '' : '';
        s += wire(x, broke ? shown * 0.35 : shown, nick) + '<path fill-rule="evenodd" d="M' + (lx - 4) + ' ' + (CY - half + 6) + 'C' + (lx - 40) + ' ' + (CY - half) + ' ' + (lx - 60) + ' ' + (CY - 104) + ' ' + (lx - 145) + ' ' + (CY - 104) + 'a104 104 0 1 0 0 208C' + (lx - 60) + ' ' + (CY + 104) + ' ' + (lx - 40) + ' ' + (CY + half) + ' ' + (lx - 4) + ' ' + (CY + half - 6) + 'zM' + (lx - 145) + ' ' + (CY - 59) + 'a59 59 0 1 1 0 118a59 59 0 1 1 0 -118z" fill="url(#le-m)" stroke="#596066" stroke-width="2"/>' + barrel(lx, lx + len, half, k);
        if (r.mm >= e.lo && !pulled) s += rect(lx - 12, CY - cu / 2 + 4, 14, cu - 8, 'url(#le-c)', 'rx="3"');
        if (st === 'crimp') s += jaws(lx + len / 2, half, 0.35 + 0.65 * k, 60);
        if (r.tube) s += slide(lx - 6, lx + len + 74, half + 5, od, st);
      } else if (e.k === 'splice') {
        len = 15 * px; half = cu / 2 + 8; var c = joint - 4, L0 = c - len / 2, R0 = c + len / 2; x = c + 6 + out + hold + (r.mm < e.lo ? (7 - r.mm) * px * 0.5 : 0);
        s += rect(-20, CY - od / 2, L0 + 28 + (0), od, 'url(#le-w)', 'rx="4"') + rect(L0 - 2, CY - cu / 2, 40, cu, 'url(#le-c)') + wire(x, broke ? shown * 0.35 : shown, nick) + barrel(L0, c, half, r.crimp, null, L0 + len * 0.25) + barrel(c, R0, half, r.crimp2, null, c + len * 0.25) + '<path d="M' + c + ' ' + (CY - half) + 'V' + (CY + half) + '" stroke="#596066" stroke-width="2"/>';
        if (st === 'crimp') s += jaws(g.side ? c + len * 0.25 : L0 + len * 0.25, half, 0.35 + 0.65 * (g.side ? r.crimp2 : r.crimp), 46);
        if (r.tube) s += slide(L0 - 26, R0 + 40, half + 5, od, st);
      } else if (e.k === 'lever') {
        var bw = 17.5 * px, x1 = joint + 11 * px, x0 = x1 - bw, d = st === 'push' ? r.depth : r.depth, inX = joint + (1 - d) * 11 * px + out + hold; half = 78;
        s += rect(x0, CY - half, bw, half * 2 + 6, '#e9eef2', 'rx="12" stroke="#8d989f" stroke-width="2.5"') + rect(joint - 26, CY - 6 - cu / 2 - 12, 11 * px - 6, 10, 'url(#le-m)', 'rx="3"') + rect(joint - 26, CY + cu / 2 + 4, 11 * px - 6, 10, 'url(#le-m)', 'rx="3"') + rect(joint - 34, CY - cu / 2 - 24, 12, cu + 48, 'url(#le-m)', 'rx="3"');
        s += wire(inX, broke ? shown * 0.35 : shown, nick) + rect(x0, CY - half, bw, half * 2 + 6, '#dfe9f0', 'rx="12" opacity=".34"');
        var shut = st !== 'push'; s += '<g transform="rotate(' + (shut ? 0 : -58) + ' ' + (x0 + 40) + ' ' + (CY - half + 6) + ')">' + rect(x0 + 22, CY - half - 22, bw - 74, 30, '#f28a1c', 'rx="9" stroke="#a85a08" stroke-width="2.5"') + '</g><text x="' + (x0 + bw / 2) + '" y="' + (CY + half - 10) + '" text-anchor="middle" font-size="20" font-weight="700" fill="#6b767d" direction="ltr">11 mm</text>';
      } else {
        half = cu / 2 + 14; len = 8 * px; var sx = joint + 6, H = r.heat, sag = H > 0.95 ? (H - 0.95) * 50 : 0;
        s += '<path d="M-20 ' + (CY - 118) + 'H' + (sx - 74) + 'q24 ' + sag + ' 24 30v' + (176 + sag) + 'q-10 30 -40 30H-20z" fill="' + (H > 0.95 ? '#c99a00' : '#f2c21a') + '" stroke="#a37d00" stroke-width="2.5"/><text x="120" y="' + (CY + 10) + '" text-anchor="middle" font-size="42" font-weight="800" fill="#8d6c00" direction="ltr">XT90</text>';
        s += rect(sx - 60, CY - half + 6, 70, half * 2 - 12, 'url(#le-g)') + '<path d="M' + sx + ' ' + (CY - half) + 'h' + len + 'v' + (half * 0.55) + 'q-' + len * 0.5 + ' 18 -' + len + ' 0z" fill="url(#le-g)" stroke="#8a6212" stroke-width="2"/>' + wire(x, broke ? shown * 0.35 : shown, nick) + '<path d="M' + sx + ' ' + (CY + half) + 'h' + len + 'v-' + (half * 0.8) + 'q-' + len * 0.5 + ' -14 -' + len + ' 0z" fill="url(#le-g)" stroke="#8a6212" stroke-width="2"/>';
        if (H > 0.12) { var f = Math.min(1, H / 0.6), wet = H >= 0.6; s += wet ? '<path d="M' + (sx + 2) + ' ' + (CY - half + 8) + 'q' + len * 0.5 + ' -10 ' + (len - 4) + ' ' + (half * 0.42) + 'v' + (half * 1.1) + 'q-' + len * 0.5 + ' 16 -' + (len - 4) + ' 6z" fill="url(#le-s)" opacity=".86"/>' + (pulled ? '' : '<path d="M' + (sx + 14) + ' ' + (CY - half + 16) + 'q' + len * 0.35 + ' -8 ' + len * 0.6 + ' 8" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>') : '<ellipse cx="' + (sx + len * 0.45) + '" cy="' + (CY - half + 10) + '" rx="' + (len * 0.34 * f) + '" ry="' + (22 * f) + '" fill="#9aa2a8" stroke="#6c7379" stroke-width="2"/>'; }
        if (st === 'solder') { var hot = !!(press && press.k === 'heat'); s += '<g transform="translate(' + (sx + len * 0.55) + ' ' + (hot ? CY - half + 4 : CY - half - 46) + ') rotate(-28)"><path d="M0 0L-13 -46H13z" fill="#c9862f" stroke="#7e5217" stroke-width="2"/>' + rect(-15, -150, 30, 106, 'url(#le-m)', 'stroke="#596066" stroke-width="2"') + rect(-22, -330, 44, 184, '#1f5fb0', 'rx="10"') + '</g><path d="M' + (sx + len + 190) + ' 20Q' + (sx + len + 70) + ' 60 ' + (sx + len * 0.75) + ' ' + (hot ? CY - half + 2 : CY - half - 36) + '" stroke="#aeb6bc" stroke-width="9" fill="none" stroke-linecap="round"/>' + (hot ? '<g fill="none" stroke="#cfd6db" stroke-width="5" stroke-linecap="round" opacity=".7"><path d="M' + (sx + 10) + ' ' + (CY - half - 26) + 'q-18 -26 0 -50t0 -50"/><path d="M' + (sx + 46) + ' ' + (CY - half - 60) + 'q-16 -24 0 -44t0 -40"/></g>' : ''); }
        if (r.tube) s += slide(sx - 26, sx + len + 66, half + 4, od, st);
      }
      if (g.done && v.faults.some(function (f) { return f.k === 'long'; }) && !pulled) s += '<g fill="none" stroke="#c62f37" stroke-width="5"><ellipse cx="' + (joint + (e.k === 'ferrule' ? 14.6 : e.k === 'splice' ? 8 : e.k === 'lever' ? 11.8 : 8.6) * px) + '" cy="' + CY + '" rx="46" ry="' + (od / 2 + 26) + '"/></g>';
      if (st === 'tube') s += '<g transform="translate(-60 135)">' + sleeve(560, 720, 34) + '</g>';
      if (st === 'pull' && !g.done) s += '<g fill="none" stroke="#1f6feb" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" opacity="' + (press ? 1 : 0.55) + '"><path d="M760 ' + (CY - od / 2 - 40) + 'h96m-26 -24l26 24l-26 24"/></g>';
      return wrap(s);
    }
    /* the heat-shrink sleeve: it waits on the wire, then sits over the joint, and shrinks */
    function slide(x0, x1, half, od, st) { var on = st === 'heat' || (st === 'end' && g.r.shrink > 0), k = g.r.shrink, w = x1 - x0; return on ? sleeve(x0, x1, half + 15 * (1 - k)) + (st === 'heat' && press ? '<g fill="none" stroke="#ff8a00" stroke-width="6" stroke-linecap="round" opacity=".85">' + [0.2, 0.5, 0.8].map(function (q) { return '<path d="M' + (x0 + w * q) + ' ' + (CY + half + 92) + 'q-14 -18 0 -34t0 -34"/>'; }).join('') + '</g>' : '') : sleeve(690, 690 + w * 0.92, od / 2 + 9); }
    function wrap(s) { return '<svg viewBox="0 0 900 440" preserveAspectRatio="xMidYMid meet" role="img" aria-label="' + T(g.e.n) + '">' + defs(g.e) + s + '</svg>'; }

    /* ---------- the panel ---------- */
    function meter(v, zone) { return '<div class="le-bar" data-le="bar"><i style="width:' + Math.round(Math.min(1, v) * 100) + '%"></i>' + (zone ? '<u style="inset-inline-start:' + zone[0] * 100 + '%;width:' + (zone[1] - zone[0]) * 100 + '%"></u>' : '') + '</div>'; }
    function holdBtn(k, label) { return '<button type="button" class="btn le-hold" data-leh="' + k + '">' + T(label) + '</button>'; }
    function body() {
      if (!g) {
        var first = ENDS.filter(function (e) { return !saved.e[e.k]; })[0];
        return '<div class="card lb-story"><h3>🔧 ' + T(L.h) + '</h3><p>' + T(first ? L.t : L.fin) + '</p>' + (P.robotFilms ? P.robotFilms.btns(['cables']) : '') + '</div><div class="lh-list">' + ENDS.map(function (e) { var n = count(e); return '<button type="button" class="lh-row' + (e === first ? ' next' : '') + '" data-lee="' + e.k + '"><i>' + (saved.e[e.k] ? '✔' : ENDS.indexOf(e) + 1) + '</i><span><b>' + T(e.n) + '</b><small>' + T(e.w) + '</small></span>' + (n ? '<em>' + n + ' ' + T(L.ends) + '</em>' : '') + '</button>'; }).join('') + '</div><p class="muted lb-small">' + T(L.pins) + '</p>';
      }
      var e = g.e, r = g.r, st = step(), of = e.steps.length;
      function head(t, p) { return '<small class="muted">' + T(e.n) + ' · ' + T(L.step) + ' ' + (g.i + 1) + ' ' + T(L.of) + ' ' + of + '</small><h3>' + T(t) + '</h3>' + (p ? '<p>' + T(p) + '</p>' : ''); }
      if (g.done) {
        var v = g.done, nx = ENDS.slice(ENDS.indexOf(e) + 1).concat(ENDS.slice(0, ENDS.indexOf(e))).filter(function (x) { return !saved.e[x.k]; })[0];
        return '<div class="card lb-story ' + (v.good ? 'won' : 'burn') + '"><small class="muted">' + T(e.n) + '</small><h3>' + (v.good ? '🎉 ' : '') + T(v.good ? L.good : v.holds ? L.stay : v.faults[0].k === 'nick' ? L.torn : L.out) + '</h3>' + (v.good ? '<p>' + T(e.good) + '</p><p class="lw-real">' + T(e.why) + '</p>' : '<ul class="ls-bad">' + v.faults.map(function (f) { return '<li>' + T(f.t) + '</li>'; }).join('') + '</ul><p class="muted">' + T(L.see) + ' ' + T(e.good) + '</p>') + '<div class="rf-acts">' + (v.good ? (nx ? btn('data-lee="' + nx.k + '"', T(L.next), 'btn small') : '') : btn('data-lee="' + e.k + '"', '✂ ' + T(L.again), 'btn small')) + btn('data-le1="all"', T(L.all)) + '</div></div>' + (v.good && !nx ? '<p class="expect">' + T(L.fin) + '</p>' : '');
      }
      var out = '';
      if (st === 'notch') out = head(L.notch, L.notchT) + (g.say ? '<p class="callout">' + T(g.say) + '</p>' : '') + '<div class="le-notch" dir="ltr">' + NOTCH.map(function (n) { return '<button type="button" data-len="' + n + '"><i style="width:' + ({ 10: 26, 14: 20, 18: 14, 24: 9 })[n] + 'px;height:' + ({ 10: 26, 14: 20, 18: 14, 24: 9 })[n] + 'px"></i><b>' + n + '</b></button>'; }).join('') + '</div>' + (e.note ? '<p class="rw-note">' + T(e.note) + '</p>' : '');
      else if (st === 'strip') out = head(L.strip, e.rule) + '<label class="le-range"><b class="ltr" data-le="mm">' + r.mm + '</b> ' + T(L.mm) + '<input type="range" dir="ltr" min="2" max="16" step="1" value="' + r.mm + '" data-ler="mm" aria-label="' + T(L.strip) + '"></label><div class="rf-acts">' + btn('data-le1="go"', T(L.doStrip), 'btn') + '</div>';
      else if (st === 'tube') out = head(L.tube, e.k === 'lug' ? L.tubeT : e.k === 'splice' ? L.tubeS : L.tubeP) + '<div class="lb-opts">' + (e.k === 'splice' ? [['no', L.no], ['yes', L.yes]] : [['yes', L.yes], ['no', L.no]]).map(function (q) { return '<button type="button" data-let="' + q[0] + '">' + T(q[1]) + '</button>'; }).join('') + '</div>';
      else if (st === 'crimp') { var two = e.k === 'splice', q = g.side ? r.crimp2 : r.crimp; out = head(L.crimp, L.crimpT) + (two ? '<p><b>' + T(g.side ? L.right : L.left) + '</b></p>' : '') + meter(q) + '<p class="muted" data-le="say">' + (q >= 1 ? '✔ ' + T(L.open) : q > 0 ? T(L.half) : '') + '</p><div class="rf-acts">' + (q >= 1 ? btn('data-le1="go"', T(L.on), 'btn') : holdBtn('crimp', L.hold) + (q > 0 ? btn('data-le1="go"', T(two && !g.side ? L.on : L.pullNow)) : '')) + '</div>'; }
      else if (st === 'push') out = head(L.push, L.pushT) + '<label class="le-range">' + T(L.depth) + '<input type="range" dir="rtl" min="0" max="100" step="1" value="' + Math.round(r.depth * 100) + '" data-ler="depth" aria-label="' + T(L.depth) + '"></label><div class="rf-acts">' + btn('data-le1="go"', T(L.close), 'btn') + '</div>';
      else if (st === 'solder') out = head(L.solder, L.solderT) + meter(r.heat / 1.2) + '<p data-le="say"><b>' + T(L.warm[r.heat < 0.12 ? 0 : r.heat < 0.6 ? 1 : r.heat <= 0.95 ? 2 : 3]) + '</b></p><div class="rf-acts">' + holdBtn('heat', L.hold) + (r.heat > 0 ? btn('data-le1="go"', T(L.on)) : '') + '</div><p class="rw-note">' + T(e.note) + '</p>';
      else if (st === 'pull') out = head(L.pull, L.pullT) + meter(0) + '<div class="rf-acts">' + holdBtn('pull', L.pullB) + '</div>';
      else out = head(L.heat, L.heatT) + meter(r.shrink) + '<div class="rf-acts">' + holdBtn('shrink', L.hold) + '</div>';
      return '<div class="card lb-story on">' + out + '</div><div class="rf-acts">' + btn('data-le1="all"', T(L.all)) + '</div>';
    }
    /* the panel and the close-up, without drawing the model behind them again */
    function paint(all) {
      var n = document.querySelector('.le'); if (n && all !== false) { n.innerHTML = body(); }
      if (g) { mount(); if (view) view.innerHTML = svg(); } else unmount();
    }
    function mount() { var st = document.getElementById('rf-stage'); if (!st || (view && view.isConnected)) return; view = document.createElement('div'); view.className = 'le-view'; st.appendChild(view); }
    function unmount() { if (view) { view.remove(); view = null; } }

    /* ---------- holding a button ---------- */
    var raf = 0, last = 0;
    function start(k) { press = { k: k }; last = performance.now(); g.t = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); }
    function stop() { if (!press) return; var k = press.k; press = null; snd.hold(null); cancelAnimationFrame(raf); if (g && !g.done && W.view === 'ends') { if (k === 'pull') g.t = 0; paint(); } }
    function tick(now) {
      if (!press || !g || W.view !== 'ends' || !W.on) { press = null; snd.hold(null); return; }
      var dt = Math.min(0.08, (now - last) / 1000), r = g.r, v, end = false; last = now; g.t += dt;
      if (press.k === 'crimp') { var q = g.side ? 'crimp2' : 'crimp'; var c = Math.floor(r[q] * 9); r[q] = Math.min(1, r[q] + dt / 1.5); v = r[q]; end = v >= 1; if (end) snd.play('crimped'); else if (Math.floor(v * 9) > c) snd.play('ratchet'); }
      else if (press.k === 'heat') { r.heat = Math.min(1.2, r.heat + dt / 3.4); v = r.heat / 1.2; snd.hold('solder', r.heat < 0.12 ? 0 : v); var s = document.querySelector('.le [data-le="say"]'); if (s) s.innerHTML = '<b>' + T(L.warm[r.heat < 0.12 ? 0 : r.heat < 0.6 ? 1 : r.heat <= 0.95 ? 2 : 3]) + '</b>'; end = r.heat >= 1.2; }
      else if (press.k === 'shrink') { r.shrink = Math.min(1, r.shrink + dt / 1.6); v = r.shrink; end = v >= 1; snd.hold('gun', v); }
      else { v = Math.min(1, g.t / 1.3); snd.hold('strain', v); end = v >= 1 || (v > 0.45 && !verdict(g.e, r).holds); }
      var bar = document.querySelector('.le [data-le="bar"] i'); if (bar) bar.style.width = Math.round(v * 100) + '%';
      if (end) { var k = press.k; press = null; snd.hold(null); if (k === 'pull') { g.t = 0; var w = verdict(g.e, r); if (w.holds && g.e.steps[g.i + 1] === 'heat' && r.tube) { snd.play('thud'); next(); } else finish(k); } else if (k === 'shrink') finish(k); paint(); return; }
      paint(false); raf = requestAnimationFrame(tick);
    }
    function pd(e) { var b = e.target.closest && e.target.closest('[data-leh]'); if (!b || !g) return; e.preventDefault(); start(b.getAttribute('data-leh')); }
    function kd(e) { var b = e.target.closest && e.target.closest('[data-leh]'); if (!b || !g || (e.key !== ' ' && e.key !== 'Enter')) return; e.preventDefault(); if (e.type === 'keydown') { if (!press) start(b.getAttribute('data-leh')); } else stop(); }
    function inp(e) { var k = e.target.getAttribute && e.target.getAttribute('data-ler'); if (!k || !g) return; if (k === 'mm') { g.r.mm = +e.target.value; var n = document.querySelector('.le [data-le="mm"]'); if (n) n.textContent = g.r.mm; } else g.r.depth = e.target.value / 100; paint(false); }
    if (!P._endPad) {
      P._endPad = {}; document.addEventListener('pointerdown', function (e) { P._endPad.down(e); }, { passive: false }); ['pointerup', 'pointercancel', 'blur'].forEach(function (n) { window.addEventListener(n, function () { P._endPad.up(); }); });
      ['keydown', 'keyup'].forEach(function (n) { document.addEventListener(n, function (e) { P._endPad.key(e); }, true); }); document.addEventListener('input', function (e) { P._endPad.input(e); }); document.addEventListener('contextmenu', function (e) { if (e.target.closest && e.target.closest('[data-leh]')) e.preventDefault(); });
    }
    P._endPad.down = pd; P._endPad.up = stop; P._endPad.key = kd; P._endPad.input = inp;

    return {
      html: function () { setTimeout(function () { if (W.on && W.view === 'ends') paint(false); }, 0); return '<div class="le">' + body() + '</div>'; }, name: '🔧 ', title: L.h, runs: function () { return false; },
      done: function () { return ENDS.filter(function (e) { return saved.e[e.k]; }).length; }, of: function () { return ENDS.length; },
      open: function () { g = null; press = null; unmount(); }, leave: function () { g = null; press = null; unmount(); }, scene: function () { return null; },
      click: function (b) {
        var v = b.getAttribute('data-lee'); if (v) { begin(ENDS.filter(function (e) { return e.k === v; })[0]); paint(); h.top(); return true; }
        if ((v = b.getAttribute('data-len'))) { if (!g) return true; if (NOTCH.indexOf(v) < NOTCH.indexOf(g.e.awg)) { g.say = L.big; snd.play('no'); } else { g.r.awg = v; snd.play('metal'); next(); } paint(); return true; }
        if ((v = b.getAttribute('data-let'))) { if (!g) return true; g.r.tube = v === 'yes'; if (g.r.tube) snd.play('slide'); next(); paint(); return true; }
        if (b.hasAttribute('data-leh')) return true;
        v = b.getAttribute('data-le1'); if (!v) return false;
        if (v === 'all') { g = null; paint(); h.top(); return true; }
        if (!g) return true;
        if (step() === 'strip') snd.play('strip'); else if (step() === 'push') snd.play('lever');
        if (step() === 'crimp' && g.e.k === 'splice' && !g.side) { g.side = 1; g.say = null; } else next();
        paint(); return true;
      },
      _: { state: function () { return g; }, verdict: verdict }
    };
  };
})(window.PICO);
