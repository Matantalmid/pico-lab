/* The robot workshop: a guided tour with small tasks.
   A card floats over the workshop with one task at a time. Each task checks itself: it looks at the design
   (store.d, store.A), at the state of the page (the tool, the selection, the open tab) or at events the
   workshop reports through store.note(name) (the view turned, undo, the keys list...). When the check passes,
   the task is ticked and the next one comes up. "Show me" makes the button to use blink, or brings the part
   to the middle of the view.
   Progress is kept as `tour` inside the pico.robot key, which is saved with the student's account.
   To add a task: put an object in a chapter's `tasks` below, with an id that is not used yet. */
(function (P) {
  'use strict';
  var B = function (he, en) { return { he: he, en: en }; };

  /* ---------- small helpers for the checks ---------- */
  function good(c, p) { var g = c.A.G[p.id]; return g && !g.bad; }
  function parts(c, type, f) { return c.d.parts.filter(function (p) { return p.type === type && good(c, p) && (!f || f(p)); }); }
  function count(c, type, f) { return parts(c, type, f).length; }
  function selType(c) { var p = c.store.sel && c.D.find(c.d, c.store.sel); return p ? p.type : null; }
  function profiles(c) { return parts(c, 'profile', function (p) { return !p.cube; }); }

  /* ---------- the chapters ----------
     task: id, t (what to do), steps, why (how it works), show ({ sel, tab } or { part }), done(c, snap), snap(c) */
  var CH = [
    { id: 'cam', t: B('הבמה והמצלמה', 'The stage and the camera'),
      lead: B('קודם לומדים להסתכל על המודל מכל כיוון. כל המשימות כאן עובדות גם על במה ריקה.', 'First, learn to look at the model from every side. All the tasks here work on an empty stage too.'),
      tasks: [
        { id: 'c-orbit', t: B('סובבו את המבט', 'Turn the view'), steps: [B('לחצו על מקום ריק במודל, והחזיקו.', 'Press on an empty spot of the model, and hold.'), B('גררו ימינה ושמאלה, למעלה ולמטה.', 'Drag left and right, up and down.')],
          why: B('המצלמה מסתובבת סביב נקודה במרכז המבט. גרירה על חלק שנבחר מזיזה את החלק, ולכן מסובבים על מקום ריק. אפשר גם לגרור עם הלחצן הימני של העכבר.', 'The camera turns round a point in the middle of the view. Dragging on a selected part moves the part, so turn on an empty spot. The right mouse button works too.'),
          done: function (c) { return (c.ev.orbit || 0) >= 15; } },
        { id: 'c-zoom', t: B('קרבו והרחיקו', 'Zoom in and out'), steps: [B('שימו את הסמן על משהו שרוצים לראות מקרוב.', 'Put the pointer on something you want to see close up.'), B('גללו בגלגלת העכבר. במשטח מגע, הזיזו שתי אצבעות.', 'Scroll the mouse wheel. On a touchpad, move two fingers.')],
          why: B('הזום מתקרב אל הנקודה שמתחת לסמן, ולא אל מרכז המסך. כך מגיעים לחלק קטן בלי לחפש אותו.', 'The zoom moves towards the point under the pointer, not the middle of the screen. That way you reach a small part without hunting for it.'),
          done: function (c) { return (c.ev.zoom || 0) >= 3; } },
        { id: 'c-pan', t: B('הזיזו את המבט הצידה', 'Move the view sideways'), steps: [B('החזיקו את המקש Shift.', 'Hold the Shift key.'), B('גררו על המודל. אפשר גם לגרור עם הגלגלת לחוצה.', 'Drag on the model. Dragging with the wheel pressed works too.')],
          why: B('הזזה משנה את הנקודה שסביבה המצלמה מסתובבת. כך עוברים לעבוד על צד אחר של הרובוט.', 'Moving the view changes the point the camera turns round. That is how you move on to another side of the robot.'),
          done: function (c) { return (c.ev.pan || 0) >= 10; } },
        { id: 'c-cube', t: B('הסתכלו מהחזית בעזרת קוביית המבט', 'Look from the front with the view cube'), show: { sel: '#rf-cube' }, steps: [B('בפינה העליונה יש קובייה קטנה, שמסתובבת יחד עם המבט.', 'In the top corner there is a small cube that turns with the view.'), B('לחצו על הפאה "חזית".', 'Click its "Front" face.')],
          why: B('כל פאה מעבירה את המבט לכיוון אחד בדיוק: חזית, גב, ימין, שמאל, מעל ומתחת. מבט ישר עוזר ליישר חלקים. גם המקשים 1, 3 ו-7 עושים את זה.', 'Each face moves the view to exactly one direction: front, back, right, left, top and under. A straight view helps to line parts up. The keys 1, 3 and 7 do it too.'),
          done: function (c) { return (c.ev.look || 0) >= 1; } },
        { id: 'c-home', t: B('חזרו למבט הכללי', 'Go back to the overview'), show: { sel: '[data-cam="home"]' }, steps: [B('לחצו על הכפתור ⌂ שמתחת לקובייה, או על המקש Home.', 'Click the ⌂ button under the cube, or press the Home key.')],
          why: B('המבט הכללי מראה את כל הרובוט. כשהולכים לאיבוד במבט, זה הכפתור הראשון ללחוץ עליו.', 'The overview shows the whole robot. When you get lost in the view, this is the first button to press.'),
          done: function (c) { return (c.ev.home || 0) >= 1; } },
        { id: 'c-keys', t: B('פתחו את רשימת הקיצורים', 'Open the list of shortcuts'), show: { sel: '[data-cam="keys"]' }, steps: [B('לחצו על הכפתור ? שמתחת לכפתורי הזום.', 'Click the ? button under the zoom buttons.')],
          why: B('ברשימה יש את כל הפעולות של העכבר והמקלדת. כדאי לחזור אליה כשמשהו לא ברור.', 'The list has every mouse and keyboard action. It is worth coming back to when something is not clear.'),
          done: function (c) { return (c.ev.keys || 0) >= 1; } }
      ] },

    { id: 'first', t: B('פרופיל ראשון', 'A first profile'), start: 'empty',
      lead: B('הפרופיל הוא קורת אלומיניום עם חריצים לאורכה. ממנו בונים את השלדה, ואליו מבריגים כמעט כל חלק אחר.', 'A profile is an aluminium beam with slots along it. The frame is built from it, and nearly every other part bolts onto it.'),
      tasks: [
        { id: 'p-place', t: B('הניחו פרופיל על הקרקע', 'Put a profile on the ground'), show: { sel: '[data-tool="profile"]' }, steps: [B('בארגז החלקים, לחצו על "פרופיל אלומיניום" והחזיקו.', 'In the parts box, press "Aluminium profile" and hold.'), B('גררו אותו אל הקרקע, ושחררו כשהצללית ירוקה.', 'Drag it onto the ground, and let go when the ghost is green.')],
          why: B('צללית ירוקה פירושה שהחלק נכנס במקום הזה, ואדומה פירושה שלא. שורת הרמז שלמטה אומרת למה. אפשר גם ללחוץ על החלק בארגז ואז על המקום.', 'A green ghost means the part fits in that place, and red means it does not. The hint line below says why. You can also click the part in the box and then the place.'),
          done: function (c) { return profiles(c).length >= 1; } },
        { id: 'p-select', t: B('בחרו את הפרופיל', 'Select the profile'), show: { part: 'profile' }, steps: [B('לחצו על הפרופיל, בלי לגרור.', 'Click the profile, without dragging.'), B('מסביבו תופיע מסגרת כחולה, ולידו לוח עם הפרטים שלו.', 'A blue frame appears round it, and a panel with its details beside it.')],
          why: B('כל עריכה של חלק מתחילה בבחירה שלו. הלוח מראה רק את מה שאפשר לשנות בחלק הזה, והחצים על המודל מראים רק את הכיוונים שבהם הוא יכול לזוז.', 'Every edit of a part starts with selecting it. The panel shows only what can be changed in this part, and the arrows on the model show only the directions it can move in.'),
          done: function (c) { return selType(c) === 'profile'; } },
        { id: 'p-len', t: B('שנו את האורך ל-60 ס"מ', 'Change the length to 60 cm'), show: { sel: '[data-f="len"]', pick: 'profile' }, steps: [B('בלוח של הפרופיל, הקלידו 60 בשדה "אורך", ולחצו Enter.', 'In the profile\'s panel, type 60 in the "Length" field, and press Enter.'), B('אפשר גם לגרור את הקובייה הכתומה שבקצה הפרופיל.', 'You can also drag the orange cube at the end of the profile.')],
          why: B('כשמקלידים ערך, הוא מדויק. גרירה של הקובייה הכתומה מאריכה רק קצה אחד, והקצה השני נשאר במקומו.', 'A typed value is exact. Dragging the orange cube lengthens one end only, and the other end stays where it is.'),
          done: function (c) { return profiles(c).some(function (p) { return Math.abs(p.len - 60) < 0.01; }); } },
        { id: 'p-sec', t: B('החליפו את החתך של הפרופיל', 'Change the profile\'s section'), show: { sel: '[data-pick^="part|sec"]', pick: 'profile' }, steps: [B('בלוח, בשורה "חתך", בחרו 2020 או 4080.', 'In the panel, in the "Section" row, choose 2020 or 4080.')],
          why: B('המספרים הם המידות של החתך במילימטרים: 2020 הוא 20 על 20, ו-4080 הוא 40 על 80. חתך גדול יותר חזק יותר, וגם כבד יותר.', 'The numbers are the size of the section in millimetres: 2020 is 20 by 20, and 4080 is 40 by 80. A bigger section is stronger, and heavier too.'),
          done: function (c) { return profiles(c).some(function (p) { return p.sec && p.sec !== '4040'; }); } },
        { id: 'p-move', t: B('הזיזו את הפרופיל', 'Move the profile'), show: { sel: '[data-f="p.0"]', pick: 'profile' }, steps: [B('בחרו את הפרופיל, וגררו אחד החצים הישרים שעליו.', 'Select the profile, and drag one of the straight arrows on it.'), B('או לחצו על מקשי החצים במקלדת. עם Shift, כל לחיצה מזיזה 5 ס"מ.', 'Or press the arrow keys. With Shift, each press moves it 5 cm.')],
          why: B('החץ הירוק מרים את החלק, האדום מזיז אותו קדימה ואחורה, והכחול הצידה. כשהחלק מתקרב לפרופיל אחר, הוא נצמד אליו.', 'The green arrow lifts the part, the red one moves it forward and back, and the blue one sideways. When the part comes near another profile, it snaps to it.'),
          snap: function (c) { var o = {}; profiles(c).forEach(function (p) { o[p.id] = p.p.join(','); }); return o; },
          done: function (c, s) { return profiles(c).some(function (p) { return s[p.id] && s[p.id] !== p.p.join(','); }); } },
        { id: 'p-rot', t: B('סובבו את הפרופיל ב-90°', 'Turn the profile 90°'), show: { sel: '[data-rot]', pick: 'profile' }, steps: [B('בחרו את הפרופיל, ולחצו על המקש R.', 'Select the profile, and press the R key.'), B('או לחצו על אחד החצים המעוגלים שעליו.', 'Or click one of the curved arrows on it.')],
          why: B('פרופיל מסתובב ברבעי סיבוב, כי השלדה בנויה בזוויות ישרות. כך החלקים שמורכבים עליו נשארים מיושרים.', 'A profile turns in quarter turns, because the frame is built at right angles. That keeps the parts mounted on it lined up.'),
          snap: function (c) { var o = {}; profiles(c).forEach(function (p) { o[p.id] = p.ax; }); return o; },
          done: function (c, s) { return profiles(c).some(function (p) { return s[p.id] && s[p.id] !== p.ax; }); } },
        { id: 'p-undo', t: B('בטלו את הפעולה האחרונה, ובצעו אותה שוב', 'Undo the last action, and redo it'), show: { sel: '#rf-undo' }, steps: [B('לחצו על "בטלו", או על Ctrl+Z.', 'Click "Undo", or press Ctrl+Z.'), B('ואחר כך על "בצעו שוב", או על Ctrl+Y.', 'Then click "Redo", or press Ctrl+Y.')],
          why: B('הסדנה זוכרת 80 צעדים אחורה. אפשר לנסות כל רעיון, כי תמיד אפשר לחזור.', 'The workshop remembers 80 steps back. Any idea can be tried, because you can always go back.'),
          done: function (c) { return (c.ev.undo || 0) >= 1 && (c.ev.redo || 0) >= 1; } }
      ] },

    { id: 'frame', t: B('שלדה: איך פרופילים מתחברים', 'A frame: how profiles join'),
      lead: B('פרופילים מתחברים רק כשהם נוגעים זה בזה. אחר כך מאבטחים את החיבור בזווית, בקובייה או באלכסון.', 'Profiles join only when they touch. Then the joint is secured with a bracket, a cube or a diagonal.'),
      tasks: [
        { id: 'f-touch', t: B('הניחו פרופיל שני שנוגע בראשון', 'Put a second profile touching the first'), show: { sel: '[data-tool="profile"]' }, steps: [B('גררו פרופיל ושחררו אותו על פאה של הפרופיל הראשון.', 'Drag a profile and let it go on a face of the first profile.'), B('הוא יונח צמוד לפאה, וייצמד לקצה או לאמצע.', 'It goes down against the face, and snaps to the end or the middle.')],
          why: B('חלק שמשחררים על פאה של פרופיל נצמד אליה. בלי מגע אין חיבור: פרופיל שעומד לבד יופיע ברשימת הבעיות.', 'A part let go on a profile face is placed against it. With no contact there is no joint: a profile standing alone shows in the problems list.'),
          done: function (c) { return c.A.joints.length >= 1; } },
        { id: 'f-checks', t: B('פתחו את הלשונית "מה חסר"', 'Open the "What is missing" tab'), show: { sel: '[data-tab="checks"]' }, steps: [B('לחצו על "מה חסר" בסרגל העליון.', 'Click "What is missing" in the top bar.'), B('קראו את הבעיות, ולחצו על "הציגו" ליד אחת מהן.', 'Read the problems, and click "Show" beside one.')],
          why: B('התוכנה בודקת את התכנון כל הזמן. "חסימה" היא משהו שלא יכול להתקיים, ולכן הפעולה נדחית. "אזהרה" מותרת בזמן הבנייה, אבל הרובוט לא גמור. לכל אזהרה כתוב גם למה היא חשובה.', 'The program checks the design all the time. A "block" is something that cannot exist, so the action is refused. A "warning" is allowed while building, but the robot is not finished. Each warning also says why it matters.'),
          done: function (c) { return c.st.tab === 'checks'; } },
        { id: 'f-bracket', t: B('אבטחו את הפינה בזווית 90°', 'Secure the corner with a 90° bracket'), show: { sel: '[data-tool="bracket"]' }, steps: [B('בחרו "זווית 90°" בארגז.', 'Choose "Corner bracket" in the box.'), B('לחצו על אחד הפרופילים, קרוב לפינה שבה הם נוגעים.', 'Click one of the profiles, near the corner where they touch.')],
          why: B('זווית נכנסת רק לפינה פנימית בין שני פרופילים שנוגעים. רגל אחת שלה על פרופיל אחד, והשנייה על השני. בלי זווית, הפרופילים יכולים להסתובב זה ביחס לזה.', 'A bracket only fits an inside corner between two touching profiles. One leg lies on one profile, and the other on the second. With no bracket, the profiles can turn against each other.'),
          done: function (c) { return count(c, 'bracket') >= 1; } },
        { id: 'f-cube', t: B('הניחו קוביית פינה', 'Put down a corner cube'), show: { sel: '[data-tool="cube"]' }, steps: [B('גררו "קוביית פינה" אל הקרקע או אל פאה של פרופיל.', 'Drag a "Corner cube" onto the ground or a profile face.')],
          why: B('לקובייה יש פאה לכל כיוון, וקצה של פרופיל מתחבר לכל פאה. כך מחברים עד שישה פרופילים בפינה אחת, בלי זוויות.', 'A cube has a face in every direction, and a profile end joins each face. That joins up to six profiles at one corner, with no brackets.'),
          done: function (c) { return count(c, 'profile', function (p) { return p.cube; }) >= 1; } },
        { id: 'f-brace', t: B('חזקו את השלדה בפרופיל אלכסוני', 'Stiffen the frame with a diagonal profile'), show: { sel: '[data-tool="brace"]' }, steps: [B('בחרו "פרופיל אלכסוני", ולחצו על מקום בפרופיל אחד.', 'Choose "Diagonal profile", and click a place on one profile.'), B('הזיזו את הסמן אל פרופיל אחר. כשהצללית ירוקה, לחצו.', 'Move the pointer to another profile. When the ghost is green, click.')],
          why: B('מלבן יכול להתעקם למקבילית, ומשולש לא יכול. האלכסון סוגר משולש, ולכן הוא מקשיח את השלדה. הקצוות נצמדים לאמצע, לקצוות ולזוויות של 30°, 45° ו-60°.', 'A rectangle can fold into a parallelogram, and a triangle cannot. The diagonal closes a triangle, so it stiffens the frame. Its ends snap to the middle, the ends and to 30°, 45° and 60°.'),
          done: function (c) { return count(c, 'brace', function (p) { return !!p.a; }) >= 1; } },
        { id: 'f-mirror', t: B('שקפו את מה שבניתם לצד השני', 'Mirror what you built to the other side'), show: { sel: '#rf-mirror' }, steps: [B('הקו האדום על הקרקע הוא אמצע הרובוט.', 'The red line on the ground is the middle of the robot.'), B('לחצו על "שיקוף" בסרגל העליון.', 'Click "Mirror" in the top bar.')],
          why: B('רוב הרובוטים סימטריים. בונים צד אחד, והשיקוף מעתיק את כל החלקים לצד השני של הקו האדום, הפוכים.', 'Most robots are symmetrical. Build one side, and the mirror copies every part to the other side of the red line, flipped.'),
          done: function (c) { return (c.ev.mirror || 0) >= 1; } }
      ] },

    { id: 'drive', t: B('הנעה: איך הגלגלים מסתובבים', 'Drive: how the wheels turn'), start: 'frame',
      lead: B('המנוע מסובב גלגל שיניים, השרשרת מעבירה את הסיבוב לציר, והציר מסובב את הגלגל. כאן בונים את השרשרת הזו, חלק אחר חלק, על שלדה מוכנה.', 'The motor turns a sprocket, the chain passes the turning to a shaft, and the shaft turns the wheel. Here you build that chain of parts, one by one, on a ready frame.'),
      tasks: [
        { id: 'd-bearing', t: B('הרכיבו מיסב על פרופיל', 'Mount a bearing on a profile'), show: { sel: '[data-tool="bearing"]' }, steps: [B('גררו "מיסב" אל פאה של פרופיל, לא אל הקצה שלו.', 'Drag a "Bearing" onto a face of a profile, not onto its end.')],
          why: B('מיסב מוברג לחריץ שלאורך הפאה, ולכן הוא לא נכנס לקצה של פרופיל. הקדח שלו ניצב לפרופיל, ובו עובר הציר.', 'A bearing bolts into the slot along a face, so it does not fit on the end of a profile. Its bore lies across the profile, and the shaft runs through it.'),
          done: function (c) { return count(c, 'bearing') >= 1; } },
        { id: 'd-shaft', t: B('השחילו ציר דרך שני מיסבים', 'Slide a shaft through two bearings'), show: { sel: '[data-tool="shaft"]' }, steps: [B('הניחו מיסב שני על הפרופיל שמול הראשון. הוא יתיישר מולו.', 'Put a second bearing on the profile across from the first. It lines up with it.'), B('גררו "ציר" אל אחד המיסבים.', 'Drag a "Shaft" onto one of the bearings.')],
          why: B('ציר על מיסב אחד מתנדנד. כשהמיסבים על אותו קו, הציר עובר בשניהם ומתמרכז ביניהם.', 'A shaft on one bearing wobbles. When the bearings are on one line, the shaft runs through both and centres between them.'),
          done: function (c) { return c.d.parts.some(function (p) { var g = c.A.G[p.id]; return p.type === 'shaft' && g && !g.bad && g.supports && g.supports.length >= 2; }); } },
        { id: 'd-wheel', t: B('הרכיבו גלגל על קצה הציר', 'Put a wheel on the end of the shaft'), show: { sel: '[data-tool="wheel"]' }, steps: [B('גררו "רכזת וגלגל" אל הציר, קרוב לקצה שעליו הוא יורכב.', 'Drag "Hub and wheel" onto the shaft, near the end where it goes.')],
          why: B('הגלגל יושב על קצה הציר ומסתובב איתו. כדי שגלגל יקבל הנעה, צריך שהציר שלו יסתובב.', 'The wheel sits on the end of the shaft and turns with it. For a wheel to be driven, its shaft must turn.'),
          done: function (c) { return count(c, 'wheel') >= 1; } },
        { id: 'd-motor', t: B('הרכיבו מנוע על פרופיל', 'Mount a motor on a profile'), show: { sel: '[data-tool="motor"]' }, steps: [B('גררו "מנוע" אל פאה של פרופיל, ליד הציר.', 'Drag a "Motor" onto a profile face, near the shaft.')],
          why: B('המנוע מוברג לפרופיל, והציר הקטן שלו בולט הצידה. אפשר לבחור דגם בלוח: כל דגם במהירות ובהספק אחרים.', 'The motor bolts to the profile, and its small shaft sticks out sideways. The model is chosen in the panel: each has another speed and power.'),
          done: function (c) { return count(c, 'motor') >= 1; } },
        { id: 'd-spr', t: B('שימו גלגל שיניים על המנוע ועל הציר', 'Put a sprocket on the motor and on the shaft'), show: { sel: '[data-tool="sprocket"]' }, steps: [B('גררו "גלגל שיניים" אל המנוע.', 'Drag a "Sprocket" onto the motor.'), B('גררו עוד אחד אל הציר. הוא יעבור לאותו מישור כמו הראשון.', 'Drag another onto the shaft. It moves into the same plane as the first.')],
          why: B('שרשרת לא יכולה להתעקם הצידה, ולכן שני גלגלי השיניים חייבים להיות באותו מישור. גלגל שמתקרב למישור של גלגל אחר נצמד אליו.', 'A chain cannot bend sideways, so the two sprockets must be in one plane. A sprocket that comes near another one\'s plane snaps to it.'),
          done: function (c) { var s = parts(c, 'sprocket', function (p) { return !p.pulley; }); return s.some(function (p) { return c.A.G[p.on.id] && c.A.G[p.on.id].type === 'motor'; }) && s.some(function (p) { return c.A.G[p.on.id] && c.A.G[p.on.id].type === 'shaft'; }); } },
        { id: 'd-chain', t: B('חברו אותם בשרשרת', 'Join them with a chain'), show: { sel: '[data-tool="chain"]' }, steps: [B('בחרו "שרשרת" בארגז.', 'Choose "Chain" in the box.'), B('לחצו על גלגל שיניים אחד, ואז על השני.', 'Click one sprocket, then the other.')],
          why: B('יחס מספרי השיניים קובע את התמסורת: מ-12 שיניים ל-18 שיניים, הציר מסתובב לאט פי 1.5 מהמנוע, וחזק פי 1.5.', 'The ratio of the tooth counts sets the gearing: from 12 teeth to 18 teeth, the shaft turns 1.5 times slower than the motor, and 1.5 times stronger.'),
          done: function (c) { return count(c, 'chain', function (p) { return !p.belt; }) >= 1; } },
        { id: 'd-tab', t: B('ראו את המהירות בלשונית "תמסורת"', 'See the speed in the "Drive train" tab'), show: { sel: '[data-tab="drive"]' }, steps: [B('לחצו על "תמסורת" בסרגל העליון.', 'Click "Drive train" in the top bar.'), B('מצאו את מהירות הנסיעה בקמ"ש.', 'Find the driving speed in km/h.')],
          why: B('התוכנה עוקבת אחרי השרשראות מכל מנוע, ומחשבת כמה מהר מסתובב כל ציר, ומזה את מהירות הנסיעה לפי גודל הגלגל.', 'The program follows the chains from each motor, works out how fast each shaft turns, and from that the driving speed by the size of the wheel.'),
          done: function (c) { return c.st.tab === 'drive' && c.A.drive.wheels.some(function (w) { return w.kmh; }); } },
        { id: 'd-run', t: B('הפעילו את המנועים', 'Run the motors'), show: { sel: '#rf-run' }, steps: [B('לחצו על "מנועים" בסרגל העליון, והסתכלו על הגלגל.', 'Click "Motors" in the top bar, and watch the wheel.')],
          why: B('כל חלק מסתובב במהירות היחסית האמיתית שלו: גלגל שיניים גדול לאט יותר מקטן, והשרשרת רצה ביניהם.', 'Each part turns at its real relative speed: a big sprocket slower than a small one, with the chain running between them.'),
          done: function (c) { return !!c.store.run; } }
      ] },

    { id: 'check', t: B('כוח, יציבות ובדיקות', 'Power, stability and checks'),
      lead: B('רובוט צריך מקור כוח ומעגל בטיחות, וצריך לעמוד על הגלגלים בלי להתהפך. הסדנה בודקת את זה בשבילכם.', 'A robot needs a power source and a safety circuit, and must stand on its wheels without tipping over. The workshop checks that for you.'),
      tasks: [
        { id: 'e-power', t: B('הוסיפו מצבר, קופסת בקרה ולחצן חירום', 'Add a battery, a control box and an emergency stop'), show: { sel: '[data-tool="battery"]' }, steps: [B('גררו כל אחד מהם אל פאה של פרופיל.', 'Drag each of them onto a profile face.'), B('את לחצן החירום שימו במקום שקל להגיע אליו.', 'Put the emergency stop somewhere easy to reach.')],
          why: B('המצבר נותן 24V, קופסת הבקרה מכילה את ה-Pico ואת בקרי המנועים, ולחצן החירום מנתק את המנועים מיד. הם כבדים, ולכן משפיעים על מרכז הכובד.', 'The battery gives 24 V, the control box holds the Pico and the motor drivers, and the emergency stop cuts the motors at once. They are heavy, so they move the centre of gravity.'),
          done: function (c) { return count(c, 'battery') >= 1 && count(c, 'control') >= 1 && count(c, 'estop') >= 1; } },
        { id: 'e-drop', t: B('הנמיכו את הרובוט לקרקע', 'Drop the robot to the ground'), show: { sel: '#rf-drop' }, steps: [B('לחצו על "לקרקע" בסרגל העליון.', 'Click "To ground" in the top bar.')],
          why: B('הכפתור מוריד את כל הרובוט עד שהחלק הנמוך ביותר נוגע בקרקע. אם זה לא גלגל, הרובוט יישען עליו, ותופיע אזהרה.', 'The button lowers the whole robot until its lowest part touches the ground. If that is not a wheel, the robot rests on it, and a warning shows.'),
          done: function (c) { return (c.ev.drop || 0) >= 1; } },
        { id: 'e-person', t: B('הציבו דמות אדם לקנה מידה', 'Put up a person for scale'), show: { sel: '#rf-person' }, steps: [B('לחצו על "אדם" בסרגל העליון.', 'Click "Person" in the top bar.')],
          why: B('הדמות בגובה 175 ס"מ. כך רואים אם הרובוט בגודל הנכון לעבודה שלו. היא לא חלק מהתכנון.', 'The figure is 175 cm tall. It shows whether the robot is the right size for its job. It is not part of the design.'),
          done: function (c) { return !!c.store.person; } },
        { id: 'e-measure', t: B('מדדו מרחק', 'Measure a distance'), show: { sel: '#rf-measure' }, steps: [B('לחצו על "מדידה" בסרגל העליון.', 'Click "Measure" in the top bar.'), B('לחצו על שתי נקודות במודל.', 'Click two points on the model.')],
          why: B('המדידה מראה את המרחק הישר, וגם את המרחק לאורך כל ציר. כך בודקים מרווח, למשל אם הרובוט עובר מעל הערוגה.', 'The measurement shows the straight distance, and the distance along each axis too. That is how you check a gap, such as whether the robot clears the crop bed.'),
          done: function (c) { return !!c.st.measured; } },
        { id: 'e-sheet', t: B('פתחו את דף הבנייה', 'Open the build sheet'), show: { sel: '[data-tab="lists"]' }, steps: [B('לחצו על "רשימות" בסרגל העליון.', 'Click "Lists" in the top bar.'), B('לחצו על "דף בנייה להדפסה".', 'Click "Build sheet for printing".')],
          why: B('ברשימות יש כמה מכל חלק צריך, רשימת חיתוך לפרופילים, ומשקל משוער. דף הבנייה מרכז את כולם עם תמונה, להדפסה או להגשה.', 'The lists have how many of each part you need, a cutting list for the profiles, and an estimated weight. The build sheet puts them all together with a picture, to print or to hand in.'),
          done: function (c) { return (c.ev.sheet || 0) >= 1; } },
        { id: 'e-clean', t: B('אתגר: רשימת "מה חסר" ריקה', 'Challenge: an empty "What is missing" list'), show: { sel: '[data-tab="checks"]' }, steps: [B('פתחו את "מה חסר", ותקנו את הבעיות אחת אחרי השנייה.', 'Open "What is missing", and fix the problems one by one.'), B('הכפתור "הציגו" מראה איפה כל בעיה. אפשר גם לדלג על המשימה הזו.', 'The "Show" button shows where each problem is. You can also skip this task.')],
          why: B('רשימה ריקה פירושה שכל החלקים מחוברים כמו שצריך: כל ציר על שני מיסבים, כל גלגל מקבל הנעה, והרובוט יציב.', 'An empty list means every part is joined properly: every shaft on two bearings, every wheel driven, and the robot stable.'),
          done: function (c) { return c.d.parts.length > 0 && !c.A.blocks.length && !c.A.issues.length; } }
      ] },

    { id: 'free', t: B('חופש יצירה', 'Free to create'),
      lead: B('לא כל רעיון נמצא בארגז. בחלקים החופשיים בונים כל צורה, ובמפרקים בונים חלקים שזזים.', 'Not every idea is in the box. With free parts you build any shape, and with joints you build parts that move.'),
      tasks: [
        { id: 'x-box', t: B('הניחו קופסה חופשית, ותנו לה שם וצבע', 'Put down a free box, and give it a name and a colour'), show: { sel: '[data-tool="box"]' }, steps: [B('בחרו "קופסה" בקבוצה "חלקים חופשיים".', 'Choose "Box" in the "Free parts" group.'), B('הניחו אותה, ובלוח שלה כתבו שם ובחרו צבע.', 'Put it down, and in its panel write a name and choose a colour.')],
          why: B('חלק חופשי מייצג כל דבר שאין בארגז: מכל, חיישן, כלי עבודה. המשקל שלו נכנס לחישוב מרכז הכובד, והשם שלו מופיע ברשימת החלקים.', 'A free part stands for anything the box does not have: a tank, a sensor, a tool. Its weight counts in the centre of gravity, and its name shows in the parts list.'),
          done: function (c) { return count(c, 'shape', function (p) { return p.kind === 'box' && p.name && p.color && p.color !== '#8a9aa6'; }) >= 1; } },
        { id: 'x-arm', t: B('הניחו מקטע זרוע על הרובוט', 'Put an arm segment on the robot'), show: { sel: '[data-tool="arm"]' }, steps: [B('בחרו "מקטע זרוע", ולחצו על פאה של פרופיל.', 'Choose "Arm segment", and click a profile face.')],
          why: B('חלק חופשי שמונח על חלק אחר מתחבר אליו, וזז איתו. לכן כשמזיזים את השלדה, הזרוע זזה יחד איתה. בלוח, בסעיף "תנועה", רואים למה הוא מחובר.', 'A free part put on another part is attached to it, and moves with it. So when the frame moves, the arm moves with it. In the panel, under "Motion", you see what it is attached to.'),
          done: function (c) { return count(c, 'shape', function (p) { return p.kind === 'arm' && p.par; }) >= 1; } },
        { id: 'x-grip', t: B('הניחו תפסנית על קצה הזרוע', 'Put a gripper on the end of the arm'), show: { sel: '[data-tool="grip"]' }, steps: [B('בחרו "תפסנית", ולחצו על הקצה העליון של מקטע הזרוע.', 'Choose "Gripper", and click the top end of the arm segment.')],
          why: B('כל חלק שמחובר לחלק אחר זז איתו. כך נוצרת שרשרת: שלדה, זרוע ותפסנית.', 'Each part attached to another moves with it. That makes a chain: frame, arm and gripper.'),
          done: function (c) { return count(c, 'shape', function (p) { var q = p.par && c.D.find(c.d, p.par); return p.kind === 'grip' && q && q.type === 'shape' && q.kind === 'arm'; }) >= 1; } },
        { id: 'x-pose', t: B('הזיזו את הזרוע במחוון התנוחה', 'Move the arm with the pose slider'), show: { sel: '.rf-pose', pick: 'arm' }, steps: [B('בחרו את מקטע הזרוע.', 'Select the arm segment.'), B('בסעיף "תנועה", גררו את המחוון "תנוחה עכשיו".', 'Under "Motion", drag the "Pose now" slider.')],
          why: B('למקטע הזרוע יש ציר סיבוב בקצה התחתון. המחוון מראה את התנועה בלי לשנות את התכנון. בלוח קובעים את הציר ואת טווח התנועה.', 'The arm segment has a hinge at its bottom end. The slider shows the movement without changing the design. The axis and the range are set in the panel.'),
          done: function (c) { return (c.ev.pose || 0) >= 3; } },
        { id: 'x-free', t: B('סמנו את התכנון כקונספט חופשי', 'Mark the design as a free concept'), show: { sel: '[data-goal="free"]', tab: 'checks' }, steps: [B('פתחו את "מה חסר".', 'Open "What is missing".'), B('למעלה, לחצו על "קונספט חופשי".', 'At the top, click "A free concept".')],
          why: B('המשימות של הרובוט החקלאי לא מתאימות לכל רעיון. בקונספט חופשי הן מוסתרות, ונשארות רק הבדיקות שנכונות לכל רובוט.', 'The goals of the farm robot do not fit every idea. In a free concept they are hidden, and only the checks that hold for any robot remain.'),
          done: function (c) { return !!(c.d.meta && c.d.meta.goal === 'free'); } }
      ] },

    { id: 'save', t: B('נסיעה ושמירה', 'Driving and saving'), start: 'robot',
      lead: B('בסוף רואים את הרובוט נוסע, ושומרים את התכנון. הפרק מתחיל מהרובוט לדוגמה, כדי שיהיה רובוט שלם לנסות.', 'Finally, watch the robot drive, and save the design. The chapter starts from the example robot, so there is a whole robot to try.'),
      tasks: [
        { id: 's-drive', t: B('תנו לרובוט לנסוע', 'Let the robot drive'), show: { sel: '#rf-drive' }, steps: [B('לחצו על "נסיעה" בסרגל העליון.', 'Click "Drive" in the top bar.'), B('קראו בשורה שלמטה למה הוא נוסע כך. לחצו שוב כדי לעצור.', 'Read in the line below why it drives that way. Click again to stop.')],
          why: B('הנסיעה נקבעת לפי התמסורת שבניתם: מנוע לכל צד מאפשר פנייה במקום, מנוע אחד לשני הצדדים נוסע רק ישר, וגלגלי היגוי מפנים כמו במכונית.', 'The drive follows the train you built: a motor for each side turns on the spot, one motor for both sides only goes straight, and steered wheels turn like a car.'),
          done: function (c) { return !!c.store.drive; } },
        { id: 's-meta', t: B('תנו שם לרובוט, וכתבו מי תכנן אותו', 'Name the robot, and write who designed it'), show: { sel: '[data-t="meta.name"]', tab: 'save' }, steps: [B('פתחו את "תכנונים".', 'Open "Designs".'), B('מלאו את "שם הרובוט" ואת "מי תכנן".', 'Fill in "Robot name" and "Designed by".')],
          why: B('הפרטים נשמרים בתוך התכנון, ומופיעים בראש דף הבנייה. כך המרצה יודע של מי ההגשה.', 'The details are saved inside the design, and show at the top of the build sheet. That way the lecturer knows whose work it is.'),
          done: function (c) { return !!(c.d.meta && c.d.meta.name && c.d.meta.by); } },
        { id: 's-save', t: B('שמרו את התכנון בשם', 'Save the design by name'), show: { sel: '#rf-save-as', tab: 'save' }, steps: [B('בלשונית "תכנונים", כתבו שם בשדה "שם התכנון".', 'In the "Designs" tab, write a name in the "Design name" field.'), B('לחצו על "שמרו".', 'Click "Save".')],
          why: B('התכנון הנוכחי נשמר מעצמו, אבל רק אחד. שמירה בשם מאפשרת לשמור כמה גרסאות, ולחזור לכל אחת מהן. כל תכנון שמור מקבל תמונה קטנה.', 'The current design saves itself, but only one. Saving by name keeps several versions, and lets you go back to any of them. Each saved design gets a small picture.'),
          done: function (c) { return (c.ev.save || 0) >= 1; } },
        { id: 's-export', t: B('ייצאו את התכנון לקובץ', 'Export the design to a file'), show: { sel: '#rf-export', tab: 'save' }, steps: [B('בלשונית "תכנונים", לחצו על "ייצוא לקובץ".', 'In the "Designs" tab, click "Export to a file".')],
          why: B('הקובץ מעביר את התכנון למחשב אחר, או מגיש אותו. "ייבוא מקובץ" פותח אותו שוב.', 'The file moves the design to another computer, or hands it in. "Import from a file" opens it again.'),
          done: function (c) { return (c.ev.export || 0) >= 1; } }
      ] }
  ];
  var ALL = [];
  CH.forEach(function (ch, ci) { ch.tasks.forEach(function (t, ti) { ALL.push({ ch: ci, ti: ti, t: t }); }); });

  var L = {
    title: B('מדריך הסדנה', 'Workshop tour'), task: B('משימה', 'Task'), of: B('מתוך', 'of'),
    show: B('הראו לי', 'Show me'), skip: B('דלגו', 'Skip'), list: B('כל המשימות', 'All tasks'), back: B('חזרה למשימה', 'Back to the task'),
    why: B('איך זה עובד', 'How it works'), min: B('מזערו', 'Minimise'), close: B('סגרו את המדריך', 'Close the tour'),
    start: B('טענו את נקודת ההתחלה של הפרק', 'Load the chapter\'s starting point'),
    startNote: B('היא מחליפה את מה שעל הבמה. "בטלו" מחזיר את המצב הקודם.', 'It replaces what is on the stage. "Undo" brings it back.'),
    done: B('נהדר!', 'Well done!'), finished: B('סיימתם את כל המדריך!', 'You have finished the whole tour!'),
    finishedText: B('עכשיו אתם מכירים את כל הכלים של הסדנה. נסו לתכנן רובוט משלכם, ואם משהו לא ברור, הכפתור ? מציג את כל הקיצורים.', 'You now know every tool of the workshop. Try designing a robot of your own, and if something is not clear, the ? button lists every shortcut.'),
    again: B('התחילו מחדש', 'Start again'), noTarget: B('הכפתור יופיע אחרי הצעד הקודם, למשל אחרי שתבחרו חלק.', 'The button appears after the step before, for example once you select a part.'),
    skipped: B('דילגתם', 'skipped')
  };

  /* api: { store, st, D, T, esc, stage, view(), start(kind), openTab(t), load(), save(state), rerender() } */
  P.robotTour = function (api) {
    var T = api.T, esc = api.esc, store = api.store, st = api.st, D = api.D;
    var s = api.load() || {};
    var state = { open: !!s.open, cur: typeof s.cur === 'number' ? s.cur : 0, done: s.done || {}, min: !!s.min, list: false };
    var ev = {}, snap = null, flash = false, card = document.createElement('div');
    card.className = 'rf-float rf-tour'; card.id = 'rf-tour'; card.hidden = true;
    card.setAttribute('role', 'region'); card.setAttribute('aria-label', T(L.title));
    api.stage.appendChild(card);

    function persist() { api.save({ open: state.open, cur: state.cur, done: state.done, min: state.min }); }
    function ctx() { return { store: store, st: st, d: store.d, A: store.A, D: D, ev: ev }; }
    function finished() { return ALL.every(function (a) { return state.done[a.t.id]; }); }
    function firstOpen(from) {                      // the next task not done yet, from here on, then from the start
      for (var i = 0; i < ALL.length; i++) { var k = (from + i) % ALL.length; if (!state.done[ALL[k].t.id]) return k; }
      return -1;
    }
    function setCur(i) {
      state.cur = Math.max(0, Math.min(ALL.length - 1, i));
      ev = {}; flash = false;
      var t = ALL[state.cur].t;
      try { snap = t.snap ? t.snap(ctx()) : null; } catch (e) { snap = null; }
      persist(); render();
      setTimeout(check, 60);                        // a task already done on the stage is ticked at once
    }
    function check() {
      if (!state.open || flash || finished()) return;
      var a = ALL[state.cur], ok = false;
      if (state.done[a.t.id]) return;               // a done task picked from the list stays on screen to read
      try { ok = !!a.t.done(ctx(), snap); } catch (e) { ok = false; }
      if (!ok) return;
      state.done[a.t.id] = 1; flash = true; persist(); render();
      setTimeout(function () { if (!card.isConnected) return; var nx = firstOpen(state.cur + 1); if (nx < 0) { flash = false; persist(); render(); } else setCur(nx); }, 900);
    }
    function note(name) { ev[name] = (ev[name] || 0) + 1; check(); }

    /* blink a button, opening its tab first; or bring a part to the middle of the view */
    function show() {
      var t = ALL[state.cur].t, sh = t.show || {};
      if (sh.part) {
        var p = store.d.parts.filter(function (q) { return q.type === sh.part && !q.cube && store.A.G[q.id] && !store.A.G[q.id].bad; })[0], v = api.view();
        if (p && v) v.focus([p.id]);
        return;
      }
      if (sh.tab && st.tab !== sh.tab) api.openTab(sh.tab);
      if (sh.pick && !document.querySelector('#rf-stage ' + sh.sel)) {      // the field is in the panel of a part: select one first
        var want = store.d.parts.filter(function (q) { var g = store.A.G[q.id]; return g && !g.bad && (sh.pick === 'arm' ? q.kind === 'arm' : q.type === sh.pick && !q.cube); })[0];
        if (want) { store.select(want.id); var vv = api.view(); if (vv) vv.focus([want.id]); }
      }
      var el = sh.sel && document.querySelector('#rf-stage ' + sh.sel);
      var msg = card.querySelector('.rf-tour-miss');
      if (!el) { if (msg) msg.hidden = false; return; }
      if (msg) msg.hidden = true;
      if (el.scrollIntoView) el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      el.classList.remove('rf-pulse'); void el.offsetWidth; el.classList.add('rf-pulse');
      setTimeout(function () { el.classList.remove('rf-pulse'); }, 2600);
    }

    function render() {
      card.hidden = !state.open;
      if (!state.open) return;
      var nDone = ALL.filter(function (a) { return state.done[a.t.id]; }).length, pct = Math.round(nDone / ALL.length * 100);
      var head = '<div class="rf-tour-head"><b>🎓 ' + T(L.title) + '</b><span class="rf-tour-pct ltr">' + nDone + '/' + ALL.length + '</span>' +
        '<button type="button" class="rf-x" data-tour="min" title="' + T(L.min) + '" aria-label="' + T(L.min) + '">' + (state.min ? '▴' : '▾') + '</button>' +
        '<button type="button" class="rf-x" data-tour="close" title="' + T(L.close) + '" aria-label="' + T(L.close) + '">✕</button></div>' +
        '<div class="rf-tour-bar"><i style="width:' + pct + '%"></i></div>';
      if (state.min) { card.className = 'rf-float rf-tour min'; card.innerHTML = head; return; }
      card.className = 'rf-float rf-tour';
      var body;
      if (state.list) {
        body = '<div class="rf-tour-list">' + CH.map(function (ch, ci) {
          return '<div class="rf-tour-ch"><b>' + (ci + 1) + '. ' + esc(T(ch.t)) + '</b><ol>' + ch.tasks.map(function (t) {
            var k = ALL.findIndex ? ALL.findIndex(function (a) { return a.t === t; }) : ALL.map(function (a) { return a.t; }).indexOf(t);
            return '<li class="' + (state.done[t.id] ? 'ok' : '') + (k === state.cur ? ' cur' : '') + '"><button type="button" data-tour-go="' + k + '">' + (state.done[t.id] ? '✓ ' : '') + esc(T(t.t)) + '</button></li>';
          }).join('') + '</ol></div>';
        }).join('') + '</div><div class="rf-acts"><button type="button" class="btn small" data-tour="list">' + T(L.back) + '</button><button type="button" class="btn ghost small" data-tour="again">' + T(L.again) + '</button></div>';
      } else if (finished() && !flash && !state.review) {
        body = '<div class="rf-tour-done"><div class="rf-tour-trophy">🏆</div><b>' + T(L.finished) + '</b><p>' + T(L.finishedText) + '</p></div>' +
          '<div class="rf-acts"><button type="button" class="btn ghost small" data-tour="list">' + T(L.list) + '</button><button type="button" class="btn ghost small" data-tour="again">' + T(L.again) + '</button></div>';
      } else {
        var a = ALL[state.cur], ch = CH[a.ch], t = a.t;
        body = '<div class="rf-tour-ch-t">' + (a.ch + 1) + '. ' + esc(T(ch.t)) + ' · ' + T(L.task) + ' <span class="ltr">' + (a.ti + 1) + '</span> ' + T(L.of) + ' <span class="ltr">' + ch.tasks.length + '</span></div>' +
          (a.ti === 0 ? '<p class="rf-tour-lead">' + esc(T(ch.lead)) + '</p>' : '') +
          (a.ti === 0 && ch.start ? '<div class="rf-tour-start"><button type="button" class="btn ghost small" data-tour="start">' + T(L.start) + '</button><small class="muted">' + T(L.startNote) + '</small></div>' : '') +
          '<h4 class="rf-tour-t' + (flash || state.done[t.id] ? ' ok' : '') + '">' + (flash || state.done[t.id] ? '✓ ' : '') + esc(T(t.t)) + (flash ? ' <span class="rf-tour-yay">' + T(L.done) + '</span>' : '') + '</h4>' +
          '<ol class="rf-tour-steps">' + t.steps.map(function (x) { return '<li>' + P.rich(T(x)) + '</li>'; }).join('') + '</ol>' +
          '<details class="rf-tour-why"><summary>' + T(L.why) + '</summary><p>' + P.rich(T(t.why)) + '</p></details>' +
          '<p class="muted rf-tour-miss" hidden>' + T(L.noTarget) + '</p>' +
          '<div class="rf-acts">' + (t.show ? '<button type="button" class="btn small" data-tour="show">' + T(L.show) + '</button>' : '') +
          '<button type="button" class="btn ghost small" data-tour="skip">' + T(L.skip) + '</button><button type="button" class="btn ghost small" data-tour="list">' + T(L.list) + '</button></div>';
      }
      card.innerHTML = head + body;
    }

    card.addEventListener('click', function (e) {
      var b = e.target.closest('[data-tour], [data-tour-go]');
      if (!b) return;
      var v = b.getAttribute('data-tour'), go = b.getAttribute('data-tour-go');
      if (go !== null) { state.list = false; state.review = true; return setCur(+go); }
      if (v === 'close') { state.open = false; persist(); render(); api.rerender(); }
      else if (v === 'min') { state.min = !state.min; persist(); render(); }
      else if (v === 'list') { state.list = !state.list; render(); }
      else if (v === 'skip') { var nx = state.cur + 1 < ALL.length ? state.cur + 1 : firstOpen(0); setCur(nx < 0 ? state.cur : nx); }
      else if (v === 'show') show();
      else if (v === 'start') api.start(CH[ALL[state.cur].ch].start);
      else if (v === 'again') { state.done = {}; state.list = false; state.review = false; setCur(0); }
    });

    render();
    return {
      check: check, note: note, isOpen: function () { return state.open; },
      open: function () { state.open = true; state.min = false; var nx = firstOpen(state.cur); setCur(nx < 0 ? state.cur : nx); api.rerender(); },
      toggle: function () { if (state.open) { state.open = false; persist(); render(); api.rerender(); } else this.open(); },
      _state: state, _all: ALL
    };
  };
  P.robotTour.CHAPTERS = CH;
})(window.PICO);
