/* Libraries a piece of code needs. P.libs.boxHTML(lines) reads the import
   lines and returns a box that says, in plain words, whether something must
   be installed on the board first, with a link, a download, a one-click
   install over USB (board.js) and step-by-step Thonny instructions.

   Three kinds of module:
   - built in: comes with MicroPython (machine, time, dht, neopixel...).
   - from the internet: a file from GitHub (ssd1306, sdcard, mfrc522...).
   - from this site: a short driver written here (pico_lcd.py and others),
     taken from the component's `driver` field. */
(function (P) {
  'use strict';
  var T = P.t, esc = P.esc;
  /* rich text, plus [shown](#/page) links to pages of the site */
  var R = function (v) { return P.rich(T(v)).replace(/\[([^\]]+)\]\((#\/[\w\/-]+)\)/g, '<a href="$2">$1</a>'); };
  var B = function (he, en) { return { he: he, en: en }; };

  var GH = 'https://github.com/', RAW = 'https://raw.githubusercontent.com/';
  var MPL = 'micropython/micropython-lib/master/micropython/drivers/';

  /* modules that come with MicroPython on the Pico 2. `note` is said aloud
     for the ones a beginner may think need installing. */
  var BUILTIN = {
    machine: 0, time: 0, utime: 0, math: 0, random: 0, urandom: 0, sys: 0, os: 0, gc: 0, micropython: 0,
    rp2: 0, struct: 0, ustruct: 0, framebuf: 0, array: 0, json: 0, ujson: 0, select: 0, _thread: 0,
    asyncio: 0, uasyncio: 0, binascii: 0, ubinascii: 0, collections: 0, re: 0, io: 0, errno: 0, mip: 0,
    neopixel: 1, onewire: 1, ds18x20: 1, dht: 1,
    network: 2, socket: 2, urequests: 2, requests: 2, ntptime: 2, bluetooth: 2,
    secrets: 3
  };

  /* libraries from the internet. pkg: the name Thonny's package search finds. */
  var NET = {
    ssd1306: { comp: 'oled', pkg: 'ssd1306', raw: RAW + MPL + 'display/ssd1306/ssd1306.py', page: GH + 'micropython/micropython-lib/tree/master/micropython/drivers/display/ssd1306',
      what: B('מציירת טקסט, קווים וצורות על מסך ה-OLED.', 'Draws text, lines and shapes on the OLED display.') },
    sdcard: { comp: 'sdcard', pkg: 'sdcard', raw: RAW + MPL + 'storage/sdcard/sdcard.py', page: GH + 'micropython/micropython-lib/tree/master/micropython/drivers/storage/sdcard',
      what: B('מאפשרת ללוח לקרוא ולכתוב קבצים על כרטיס זיכרון.', 'Lets the board read and write files on a memory card.') },
    nrf24l01: { comp: 'nrf24', pkg: 'nrf24l01', raw: RAW + MPL + 'radio/nrf24l01/nrf24l01.py', page: GH + 'micropython/micropython-lib/tree/master/micropython/drivers/radio/nrf24l01',
      what: B('שולחת ומקבלת הודעות בעזרת מודול הרדיו.', 'Sends and receives messages through the radio module.') },
    mfrc522: { comp: 'rc522', raw: RAW + 'danjperron/micropython-mfrc522/master/mfrc522.py', page: GH + 'danjperron/micropython-mfrc522',
      what: B('קוראת את המספר של כרטיס או של תג RFID.', 'Reads the number of an RFID card or tag.') }
  };

  var L = {
    h: B('ספריות', 'Libraries'),
    tag: B('מצריך ספרייה', 'Requires a library'),
    whatLib: B('[[library|ספרייה]] היא קובץ קוד שמישהו אחר כבר כתב, כדי שלא תצטרכו לכתוב הכול בעצמכם. הקובץ צריך להיות שמור על הלוח עצמו. אם הוא חסר, הלוח יציג את השגיאה `ImportError` ולא יריץ את התוכנית.',
      'A [[library|library]] is a code file someone else already wrote, so you do not have to write everything yourself. The file must be saved on the board itself. If it is missing, the board shows the error `ImportError` and does not run the program.'),
    need1: B('לפני שמריצים את הקוד, צריך להתקין על הלוח ספרייה אחת.', 'Before you run the code, one library must be installed on the board.'),
    needN: B('לפני שמריצים את הקוד, צריך להתקין על הלוח {n} ספריות.', 'Before you run the code, {n} libraries must be installed on the board.'),
    once: B('מתקינים פעם אחת בלבד. הקובץ נשאר על הלוח גם אחרי שמנתקים אותו, ולכן אם כבר התקנתם את הספרייה בשיעור קודם, אפשר לדלג על השלב הזה.', 'You install it only once. The file stays on the board even after you unplug it, so if you already installed this library in an earlier lesson, you can skip this step.'),
    none: B('לא צריך להתקין שום ספרייה. כל מה שהקוד הזה משתמש בו כבר נמצא בתוך MicroPython.', 'Nothing to install. Everything this code uses already comes with MicroPython.'),
    builtin: B('{m} כבר נמצא בתוך MicroPython, ולכן לא צריך להתקין אותו.', '{m} already comes with MicroPython, so there is nothing to install.'),
    builtinN: B('{m} כבר נמצאים בתוך MicroPython, ולכן לא צריך להתקין אותם.', '{m} already come with MicroPython, so there is nothing to install.'),
    own: B('הקובץ `secrets.py` הוא קובץ שאתם כותבים בעצמכם, כמו שמוסבר באתגר. אין מה להוריד.', 'The file `secrets.py` is one you write yourself, as the challenge explains. There is nothing to download.'),
    wifi: B('הקוד הזה משתמש ב-Wi-Fi, ולכן הוא רץ רק על לוח Pico 2 W, אחרי שצרבתם עליו את קושחת ה-W. איך יודעים איזה לוח יש לכם? ראו בדף [מתחילים](#/start).', 'This code uses Wi-Fi, so it runs only on a Pico 2 W, after you flash the W firmware onto it. How do you know which board you have? See the [Get started](#/start) page.'),
    fromNet: B('מהאינטרנט', 'From the internet'), fromSite: B('נכתבה באתר הזה', 'Written on this site'),
    install: B('התקינו על הלוח בלחיצה', 'Install on the board in one click'),
    installing: B('מתקין...', 'Installing...'), installed: B('הותקן על הלוח ✓', 'Installed on the board ✓'),
    failed: B('ההתקנה לא הצליחה. נסו שוב, או התקינו דרך Thonny.', 'The install did not work. Try again, or install through Thonny.'),
    netFail: B('לא הצלחתי להוריד את הקובץ מהאינטרנט. בדקו את החיבור לרשת, או התקינו דרך Thonny.', 'Could not download the file from the internet. Check the network connection, or install through Thonny.'),
    oneClickHint: B('הכפתור הזה עובד בדפדפן Chrome או Edge במחשב, כשהלוח מחובר בכבל USB. Thonny צריך להיות סגור, כי רק תוכנה אחת יכולה לדבר עם הלוח בכל רגע.', 'This button works in Chrome or Edge on a computer, with the board connected by USB. Close Thonny first, because only one program can talk to the board at a time.'),
    download: B('הורידו את הקובץ', 'Download the file'),
    source: B('הקוד המקורי ב-GitHub', 'The original code on GitHub'),
    comp: B('העמוד של הרכיב', 'The component page'),
    stepsH: B('או התקינו בעצמכם ב-Thonny, צעד אחר צעד', 'Or install it yourself in Thonny, step by step'),
    pkg: function (n) {
      return [
        B('חברו את הלוח למחשב בכבל USB, ופתחו את Thonny.', 'Connect the board to the computer with a USB cable, and open Thonny.'),
        B('בפינה הימנית התחתונה של Thonny ודאו שכתוב MicroPython (Raspberry Pi Pico). אם כתוב משהו אחר, לחצו שם ובחרו בו.', 'In the bottom-right corner of Thonny, check that it says MicroPython (Raspberry Pi Pico). If it says something else, click there and choose it.'),
        B('בתפריט העליון לחצו על Tools, ואחר כך על Manage packages.', 'In the top menu click Tools, then Manage packages.'),
        B('בתיבת החיפוש הקלידו `' + n + '`, ולחצו על הכפתור Search.', 'In the search box type `' + n + '`, and press the Search button.'),
        B('ברשימת התוצאות לחצו על `' + n + '`, ואחר כך על הכפתור Install. חכו עד שההתקנה מסתיימת, וסגרו את החלון.', 'In the list of results click `' + n + '`, then the Install button. Wait until it finishes, and close the window.'),
        B('אם החיפוש לא מוצא את הספרייה, הורידו את הקובץ בכפתור שלמעלה, והמשיכו לפי ההוראות לקובץ שבדף [ספריות](#/libraries).', 'If the search does not find it, download the file with the button above, and follow the steps for a file on the [Libraries](#/libraries) page.')
      ];
    },
    file: function (f) {
      return [
        B('לחצו על "הורידו את הקובץ" שלמעלה. הקובץ `' + f + '` יישמר בתיקיית ההורדות של המחשב.', 'Press "Download the file" above. The file `' + f + '` is saved in the computer\'s Downloads folder.'),
        B('חברו את הלוח למחשב בכבל USB, ופתחו את Thonny.', 'Connect the board to the computer with a USB cable, and open Thonny.'),
        B('בתפריט העליון לחצו על File ואחר כך על Open. אם Thonny שואל מאיפה לפתוח, בחרו This computer. מצאו את הקובץ בתיקיית ההורדות ופתחו אותו.', 'In the top menu click File, then Open. If Thonny asks where to open from, choose This computer. Find the file in Downloads and open it.'),
        B('עכשיו לחצו על File ואחר כך על Save as. כשThonny שואל איפה לשמור, בחרו Raspberry Pi Pico.', 'Now click File, then Save as. When Thonny asks where to save, choose Raspberry Pi Pico.'),
        B('בשורת השם הקלידו `' + f + '` בדיוק כך, באותיות קטנות ועם הסיומת. לחצו OK.', 'In the name box type `' + f + '` exactly like this, in small letters and with the ending. Press OK.'),
        B('סגרו את הלשונית של הקובץ וחזרו לקוד שלכם. אל תריצו את הספרייה עצמה, רק את הקוד שמשתמש בה.', 'Close the file\'s tab and go back to your own code. Do not run the library itself, only the code that uses it.')
      ];
    },
    check: function (m) {
      return B('בדיקה: בחלון Shell שבתחתית Thonny הקלידו `import ' + m + '` ולחצו Enter. אם לא הופיעה שום הודעה, הספרייה מותקנת. אם הופיעה `ImportError`, חזרו על השלבים.',
        'Check: in the Shell window at the bottom of Thonny type `import ' + m + '` and press Enter. If no message appears, the library is installed. If `ImportError` appears, go through the steps again.');
    }
  };

  /* the site's own drivers, by module name */
  function siteDrivers() {
    var out = {};
    P.components.forEach(function (c) {
      if (c.driver && !out[c.driver.file.replace(/\.py$/, '')]) out[c.driver.file.replace(/\.py$/, '')] = c;
    });
    return out;
  }

  /* the module names a piece of code imports, in order */
  function scan(lines) {
    var mods = [];
    [].concat(lines || []).join('\n').split('\n').forEach(function (s) {
      var m = /^\s*(?:from\s+([\w.]+)\s+import\b|import\s+([\w., ]+))/.exec(s);
      if (!m) return;
      (m[1] || m[2]).split(',').forEach(function (x) {
        var n = x.trim().split(/\s+/)[0].split('.')[0];
        if (n && mods.indexOf(n) < 0) mods.push(n);
      });
    });
    return mods;
  }

  /* what each module needs: {mod, kind:'builtin'|'net'|'site'|'other', ...} */
  function classify(lines) {
    var drv = siteDrivers();
    return scan(lines).map(function (m) {
      if (m in BUILTIN) return { mod: m, kind: 'builtin', level: BUILTIN[m] };
      if (NET[m]) return { mod: m, kind: 'net', file: m + '.py', info: NET[m] };
      if (drv[m]) return { mod: m, kind: 'site', file: drv[m].driver.file, comp: drv[m] };
      var c = P.components.filter(function (x) { return x.lib && x.lib.name.replace(/\.py$/, '') === m; })[0];
      return { mod: m, kind: 'other', comp: c };
    });
  }
  function needs(lines) { return classify(lines).filter(function (x) { return x.kind !== 'builtin'; }); }

  function fill(v, k, s) { return { he: v.he.replace(k, s), en: v.en.replace(k, s) }; }
  function stepsList(items) { return '<ol class="lib-steps">' + items.map(function (x) { return '<li>' + R(x) + '</li>'; }).join('') + '</ol>'; }

  function libCard(x) {
    var comp = x.comp || (x.info && P.componentById(x.info.comp));
    var what = x.info ? x.info.what : comp && comp.summary;
    var src = x.kind === 'net' ? T(L.fromNet) : x.kind === 'site' ? T(L.fromSite) : '';
    var btns = '';
    if (x.kind === 'net' || x.kind === 'site') {
      btns += '<button type="button" class="btn small" data-lib-install="' + esc(x.mod) + '">' + T(L.install) + '</button>' +
        '<button type="button" class="btn ghost small" data-lib-dl="' + esc(x.mod) + '">' + T(L.download) + '</button>';
    }
    if (x.info) btns += '<a class="btn ghost small" href="' + x.info.page + '" target="_blank" rel="noopener">' + T(L.source) + ' ↗</a>';
    if (comp) btns += '<a class="btn ghost small" href="#/components/' + comp.id + '">' + T(L.comp) + '</a>';
    var steps = x.kind === 'net' && x.info.pkg ? L.pkg(x.info.pkg) : x.kind === 'net' || x.kind === 'site' ? L.file(x.file) : null;
    return '<div class="lib-item">' +
      '<div class="lib-name"><b class="mono ltr">' + esc(x.file || x.mod) + '</b>' + (src ? ' <span class="lib-src">' + src + '</span>' : '') + '</div>' +
      (what ? '<p class="lib-what">' + esc(P.plain(T(what))) + '</p>' : '') +
      (x.kind === 'other' && comp && comp.lib ? '<p>' + R(comp.lib.how) + '</p>' : '') +
      '<div class="lib-btns">' + btns + '</div><p class="lib-msg muted" aria-live="polite"></p>' +
      (steps ? '<details class="lib-how"><summary>' + T(L.stepsH) + '</summary>' + stepsList(steps) + '<p class="muted">' + R(L.check(x.mod)) + '</p></details>' : '') +
      '</div>';
  }

  /* the whole box. opts.heading: also print an <h2>. */
  function boxHTML(lines, opts) {
    opts = opts || {};
    var all = classify(lines), need = all.filter(function (x) { return x.kind !== 'builtin'; });
    var special = all.filter(function (x) { return x.kind === 'builtin' && x.level === 1; }).map(function (x) { return '`' + x.mod + '`'; });
    var wifi = all.some(function (x) { return x.kind === 'builtin' && x.level === 2; });
    var head = opts.heading ? '<h2>' + T(L.h) + '</h2>' : '';
    var extra = (special.length ? '<p>' + R(fill(special.length > 1 ? L.builtinN : L.builtin, '{m}', special.join(', '))) + '</p>' : '') +
      (wifi ? '<p>' + R(L.wifi) + '</p>' : '') +
      (all.some(function (x) { return x.level === 3; }) ? '<p>' + R(L.own) + '</p>' : '');
    if (!need.length) return head + '<div class="card lib-box ok"><p><b>✓</b> ' + T(L.none) + '</p>' + extra + '</div>';
    return head + '<div class="card lib-box need" data-libs="' + esc(need.map(function (x) { return x.mod; }).join(',')) + '">' +
      '<p class="lib-lead"><b>' + T(need.length > 1 ? fill(L.needN, '{n}', need.length) : L.need1) + '</b></p>' +
      '<p class="muted">' + R(L.whatLib) + '</p>' +
      need.map(libCard).join('') +
      '<p class="muted lib-foot">' + T(L.oneClickHint) + ' ' + T(L.once) + '</p>' + extra + '</div>';
  }

  /* the text of a library file: from this site, or downloaded from GitHub */
  var cache = {};
  function source(mod) {
    var x = classify(['import ' + mod])[0];
    if (x.kind === 'site') return Promise.resolve({ file: x.file, text: x.comp.driver.code.join('\n') + '\n' });
    if (x.kind !== 'net') return Promise.reject(new Error('unknown'));
    if (cache[mod]) return Promise.resolve({ file: x.file, text: cache[mod] });
    return fetch(x.info.raw).then(function (r) {
      if (!r.ok) throw new Error('net');
      return r.text();
    }).then(function (t) { cache[mod] = t; return { file: x.file, text: t }; });
  }

  /* writes the file into /lib on the board through the raw REPL */
  function installCode(file, text) {
    return ['import os', 'try:', '    os.mkdir("lib")', 'except OSError:', '    pass',
      'with open("lib/' + file + '", "w") as f:', '    f.write(' + JSON.stringify(text) + ')',
      'print("@@saved", os.stat("lib/' + file + '")[6])'].join('\n');
  }

  function saveFile(name, text) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/x-python' }));
    a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }

  document.addEventListener('click', function (e) {
    var dl = e.target.closest('[data-lib-dl]'), ins = e.target.closest('[data-lib-install]');
    var b = dl || ins;
    if (!b) return;
    var mod = b.getAttribute(dl ? 'data-lib-dl' : 'data-lib-install');
    var msg = b.closest('.lib-item').querySelector('.lib-msg');
    msg.textContent = '';
    if (dl) {
      source(mod).then(function (s) { saveFile(s.file, s.text); }, function () { msg.textContent = T(L.netFail); });
      return;
    }
    var label = b.textContent;
    b.disabled = true; b.textContent = T(L.installing);
    source(mod).then(function (s) {
      return P.board.run(installCode(s.file, s.text)).then(function (out) {
        if (out && /@@saved \d+/.test(out)) { b.textContent = T(L.installed); b.classList.add('done'); return; }
        b.disabled = false; b.textContent = label; msg.textContent = T(L.failed);
      });
    }, function () { b.disabled = false; b.textContent = label; msg.textContent = T(L.netFail); });
  });

  /* every piece of code in a lesson: its code, a second program, and the task solutions */
  function lessonCode(l) {
    return [].concat(l.code || [], l.second ? l.second.code : [], (l.tasks || []).reduce(function (a, k) { return a.concat(k.code || []); }, []));
  }
  /* a small tag for lesson cards: "Requires a library", with a book icon. compact: the icon alone. */
  var BOOK = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" fill="currentColor" opacity=".25"/><path d="M4 20.5V5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5zm0 0A2.5 2.5 0 0 0 6.5 23H20v-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M8 7.5h8M8 11h6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
  function tagHTML(l, compact) {
    var n = needs(lessonCode(l));
    if (!n.length) return '';
    var names = n.map(function (x) { return x.file || x.mod; }).join(', '), label = T(L.tag);
    return '<span class="lib-tag' + (compact ? ' compact' : '') + '" title="' + esc(label + ': ' + names) + '">' + BOOK + (compact ? '' : '<span>' + label + '</span>') + '</span>';
  }

  P.libs = { lessonCode: lessonCode, tagHTML: tagHTML, scan: scan, classify: classify, needs: needs, boxHTML: boxHTML, source: source, NET: NET, BUILTIN: BUILTIN };
})(window.PICO);
