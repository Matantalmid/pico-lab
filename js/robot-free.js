/* The free-build workshop: the page around the 3D editor.
   `store` holds the design, the selection and the active tool; every edit
   passes through robotDesign.attempt, which refuses what cannot exist.
   Panels: parts (palette + the selected part), what is missing, drive train,
   lists (parts, cutting, weight), saving. */
(function (P) {
  'use strict';
  var B = function (he, en) { return { he: he, en: en }; };
  var L = {
    lead: B('קחו חלקים מהארגז, הניחו אותם על המודל וחברו אותם. כל חלק מתחבר רק למקום שבו הוא באמת מתאים: מיסב לחריץ של פרופיל, ציר למיסב, גלגל שיניים לציר. זה מודל להמחשה: הוא בודק שהחלקים מתחברים ונכנסים למקומם, אבל לא שהם חזקים מספיק.',
      'Take parts from the box, put them on the model and join them. Each part only goes where it really fits: a bearing on a profile slot, a shaft in a bearing, a sprocket on a shaft. This is a concept model: it checks that parts fit and connect, not that they are strong enough.'),
    tabs: { checks: B('מה חסר', 'What is missing'), drive: B('תמסורת', 'Drive train'), build: B('הרכבה', 'Build it'), wiring: B('חיווט', 'Wiring'), lists: B('רשימות', 'Lists'), save: B('תכנונים', 'Designs') },
    box: B('ארגז חלקים', 'Parts box'), boxTip: B('גררו חלק אל המודל', 'Drag a part onto the model'),
    home: B('מבט כללי', 'Overview'), zin: B('קירוב', 'Zoom in'), zout: B('הרחקה', 'Zoom out'),
    cube: { px: B('חזית', 'Front'), nx: B('גב', 'Back'), pz: B('ימין', 'Right'), nz: B('שמאל', 'Left'), py: B('מעל', 'Top'), ny: B('מתחת', 'Under') },
    person: B('אדם', 'Person'), personTip: B('דמות אדם בגובה 175 ס"מ ליד הרובוט, כדי לראות את הגודל האמיתי שלו', 'A person 175 cm tall beside the robot, to show its real size'),
    copied: B('הועתק. Ctrl+V מדביק עותק.', 'Copied. Ctrl+V pastes a copy.'), pasted: B('הודבק עותק ליד המקור.', 'A copy was pasted beside the original.'),
    pasteNone: B('עדיין לא הועתק חלק. בחרו חלק ולחצו Ctrl+C.', 'Nothing has been copied yet. Select a part and press Ctrl+C.'),
    pasteNo: B('את החלק הזה אי אפשר להדביק. הניחו חלק חדש מהארגז.', 'This part cannot be pasted. Put down a new one from the box.'),
    copy: B('שכפלו', 'Duplicate'), copyNo: B('אין מקום פנוי ליד החלק בשביל עותק.', 'There is no free room beside the part for a copy.'),
    canvasLabel: B('מודל תלת-ממדי של הרובוט. הכפתור ? מציג את קיצורי המקלדת.', 'A 3D model of the robot. The ? button lists the keyboard shortcuts.'),
    keysH: B('קיצורי עכבר ומקלדת', 'Mouse and keyboard shortcuts'),
    keys: [
      [B('גרירה', 'Drag'), B('מסובבת את המבט. על החלק שנבחר היא מזיזה אותו.', 'Turns the view. On the selected part it moves the part.')],
      [B('Shift + גרירה', 'Shift + drag'), B('מזיזה את המבט. גם גרירה בגלגלת לחוצה עושה זאת.', 'Moves the view. Dragging with the wheel pressed does the same.')],
      [B('גלגלת', 'Wheel'), B('מקרבת ומרחיקה, אל הנקודה שמתחת לסמן.', 'Zooms in and out, towards the point under the pointer.')],
      [B('לחיצה כפולה', 'Double click'), B('מביאה את החלק למרכז המבט.', 'Brings the part to the middle of the view.')],
      ['F', B('מתמקד בחלק שנבחר, או בכל הרובוט.', 'Focuses on the selected part, or on the whole robot.')],
      ['Home', B('מבט כללי על כל הרובוט.', 'An overview of the whole robot.')],
      ['1 3 7', B('מבט מהחזית, מהצד ומלמעלה.', 'The view from the front, the side and the top.')],
      ['+ −', B('קירוב והרחקה.', 'Zoom in and out.')],
      ['← → ↑ ↓', B('מזיזים את החלק שנבחר ב-0.5 ס"מ. עם Shift, ב-5 ס"מ.', 'Move the selected part by 0.5 cm. With Shift, by 5 cm.')],
      ['PgUp PgDn', B('מרימים ומורידים את החלק שנבחר.', 'Raise and lower the selected part.')],
      ['R', B('מסובב את החלק ב-90°. עם Shift, לכיוון ההפוך.', 'Turns the part 90°. With Shift, the other way.')],
      ['Ctrl+C Ctrl+V', B('מעתיקים את החלק שנבחר, יחד עם כל מה שמורכב עליו, ומדביקים עותק לידו.', 'Copy the selected part, with everything mounted on it, and paste a copy beside it.')],
      ['Ctrl+D', B('משכפל את החלק שנבחר: העתקה והדבקה בלחיצה אחת.', 'Duplicates the selected part: copy and paste in one press.')],
      ['Ctrl+Z  Ctrl+Y', B('ביטול, וביצוע מחדש.', 'Undo, and redo.')],
      ['Delete', B('מוחק את החלק שנבחר.', 'Deletes the selected part.')],
      ['Esc', B('מבטל את הבחירה, או מפסיק להניח חלק.', 'Clears the selection, or stops placing a part.')],
      [B('Shift + לחיצה', 'Shift + click'), B('בזמן הנחת חלק: החלק נשאר ביד, להנחה נוספת.', 'While placing a part: the part stays in hand, for another one.')]
    ],
    rot: B('סיבוב ב-90°', 'Turn 90°'), rotAx: [B('סביב X', 'about X'), B('סביב Y (אנכי)', 'about Y (upright)'), B('סביב Z', 'about Z')], rotProf: B('סביב הפרופיל', 'around the profile'),
    mirrorS: B('שיקוף', 'Mirror'), dropS: B('לקרקע', 'To ground'), runS: B('מנועים', 'Motors'),
    dragTip: B('שחררו את החלק על נקודה ירוקה.', 'Let go of the part on a green spot.'),
    groups: { frame: B('שלדה', 'Frame'), drive: B('הנעה', 'Drive'), power: B('כוח ובקרה', 'Power and control'), elec: B('אלקטרוניקה', 'Electronics'), made: B('חלקים שמייצרים', 'Parts to make'), load: B('מטען', 'Load'), free: B('חלקים חופשיים', 'Free parts') },
    rot15: B('סיבוב ב-15°', 'Turn 15°'), swing: B('סביב הציר האנכי', 'round the upright axis'), tilt: B('הטיה למעלה', 'tilt up'),
    ang: { rx: B('סיבוב סביב X', 'Turn about X'), ry: B('סיבוב סביב Y (אנכי)', 'Turn about Y (upright)'), rz: B('סיבוב סביב Z', 'Turn about Z'), yaw: B('כיוון (במבט מלמעלה)', 'Direction (seen from above)'), pitch: B('שיפוע מהאופק', 'Slope from level') },
    deg: B('°', '°'), rise: B('עולה', 'Rises'), over: B('לאורך', 'over'),
    endA: B('הקצה הראשון לאורך הפרופיל', 'First end along its profile'), endB: B('הקצה השני לאורך הפרופיל', 'Second end along its profile'), joins: B('מחבר בין שני פרופילים.', 'Joins two profiles.'),
    driveS: B('נסיעה', 'Drive'), driveTip: B('הרובוט נוסע על המשטח לפי מה שהמנועים והשרשראות באמת עושים', 'The robot drives on the pad the way its motors and chains really make it'),
    bore: B('קוטר הציר', 'Shaft diameter'), boreOf: B('הקוטר נקבע לפי המיסב שהציר עובר בו', 'The diameter follows the bearing the shaft runs in'), maxAng: B('זווית היגוי מרבית', 'Largest steering angle'),
    tiltB: B('הטו את הפרופיל בכל זווית', 'Tilt the profile to any angle'), tiltNote: B('הפרופיל יהפוך לפרופיל אלכסוני, ואז אפשר לסובב אותו בכל זווית. אפשר רק כשאין עליו חלקים.', 'The profile becomes a diagonal profile, which turns to any angle. Only when nothing is mounted on it.'),
    teethPul: B('שיניים', 'Teeth'), beltLen: B('אורך הרצועה', 'Belt length'), teethW: B('שיניים', 'teeth'), trackLen: B('אורך הזחל', 'Track length'),
    driveMsg: {
      steer: B('מנוע אחד מניע את שני הצדדים, וגלגלי ההיגוי מפנים את הרובוט ימינה ושמאלה. ככל שהמרחק בין הצירים קצר יותר, הפנייה חדה יותר.', 'One motor drives both sides, and the steered wheels turn the robot left and right. The shorter the distance between the axles, the sharper the turn.'),
      none: B('אין גלגל שמקבל הנעה ממנוע, ולכן הרובוט לא ייסע. חברו גלגל למנוע דרך ציר ושרשרת.', 'No wheel is driven by a motor, so the robot will not drive. Join a wheel to a motor through a shaft and a chain.'),
      turn: B('לכל צד יש מנוע משלו, ולכן הרובוט פונה במקום: צד אחד נוסע קדימה והשני אחורה. לחצו שוב על "נסיעה" כדי לעצור.', 'Each side has its own motor, so the robot turns on the spot: one side drives forward and the other back. Press "Drive" again to stop.'),
      straight: B('מנוע אחד מניע את שני הצדדים, ולכן הרובוט נוסע רק ישר, קדימה ואחורה. כדי לפנות צריך מנוע נפרד לכל צד.', 'One motor drives both sides, so the robot only goes straight, forward and back. To turn it needs a separate motor for each side.'),
      circle: B('רק צד אחד מקבל הנעה, ולכן הרובוט מסתובב במעגל סביב הצד השני.', 'Only one side is driven, so the robot goes round in a circle about the other side.'),
      uneven: B('לכל צד יש מנוע משלו, אבל צד אחד מהיר יותר מהשני, ולכן במקום לנסוע ישר הרובוט נוסע בעיקול לכיוון הצד האיטי. כדי לנסוע ישר צריך את אותה מהירות בשני הצדדים: אותו דגם מנוע, אותם גלגלי שיניים ואותו גודל גלגל. לחצו שוב על "נסיעה" כדי לעצור.', 'Each side has its own motor, but one side is faster than the other, so instead of driving straight the robot curves towards the slower side. To drive straight both sides need the same speed: the same motor model, the same sprockets and the same wheel size. Press "Drive" again to stop.')
    },
    mo: { h: B('תנועה', 'Motion'), par: B('מחובר אל', 'Attached to'), noPar: B('לא מחובר לחלק אחר', 'Not attached to another part'), attach: B('חברו אל חלק', 'Attach to a part'), detach: B('נתקו', 'Detach'),
      pick: B('לחצו על החלק שאליו מחברים. Esc מבטל.', 'Click the part to attach to. Esc cancels.'),
      kind: B('מפרק', 'Joint'), kinds: { none: B('קבוע', 'Fixed'), hinge: B('ציר סיבוב', 'Hinge'), slide: B('מסילה', 'Slide') },
      ax: B('סביב איזה ציר', 'About which axis'), axS: B('לאורך איזה ציר', 'Along which axis'), lo: B('מ-', 'From'), hi: B('עד', 'To'),
      piv: B('מקום הציר', 'Where the pivot is'), pivs: { c: B('מרכז', 'Centre'), '-x': B('X−', 'X−'), '+x': B('X+', 'X+'), '-y': B('למטה', 'Bottom'), '+y': B('למעלה', 'Top'), '-z': B('Z−', 'Z−'), '+z': B('Z+', 'Z+') },
      pose: B('תנוחה עכשיו', 'Pose now'),
      tip: B('חלקים שמחוברים לחלק הזה זזים יחד איתו. הכפתור "מנועים" מניע את כל המפרקים לאורך הטווח שלהם.', 'Parts attached to this one move with it. The "Motors" button sweeps every joint through its range.') },
    names: B('שמות', 'Names'), namesTip: B('כותב מעל כל חלק את השם שנתתם לו', 'Writes above each part the name you gave it'),
    sf: { name: B('שם החלק', 'Part name'), note: B('הערה', 'Note'), color: B('צבע', 'Colour'), noColor: B('בלי צבע', 'No colour'), kg: B('משקל', 'Weight'), sx: B('אורך (X)', 'Length (X)'), sy: B('גובה (Y)', 'Height (Y)'), sz: B('רוחב (Z)', 'Width (Z)'), d: B('קוטר', 'Diameter'), len: B('אורך', 'Length'), ax: B('כיוון', 'Direction'), text: B('הטקסט', 'The text') },
    kgU: B('ק"ג', 'kg'),
    motorFacts: B('מהירות', 'Speed'), watt: B('הספק', 'Power'), volt: B('מתח', 'Voltage'), wheelFacts: B('קוטר חיצוני', 'Outer diameter'), perTurn: B('מרחק בכל סיבוב', 'Distance per turn'),
    goalH: B('למה מיועד התכנון', 'What the design is for'), goals: { farm: B('הרובוט החקלאי', 'The farm robot'), free: B('קונספט חופשי', 'A free concept') },
    goalFree: B('בקונספט חופשי המשימות של הרובוט החקלאי לא נבדקות. נשארות רק הבדיקות שנכונות לכל רובוט.', 'In a free concept the goals of the farm robot are not checked. Only the checks that hold for any robot remain.'),
    whyW: B('למה זה חשוב', 'Why it matters'),
    partNotesH: B('החלקים שקיבלו שם או הערה', 'Parts with a name or a note'),
    metaH: B('על התכנון', 'About the design'), metaName: B('שם הרובוט', 'Robot name'), metaBy: B('מי תכנן', 'Designed by'), metaNotes: B('הרעיון בכמה מילים', 'The idea in a few words'),
    metaLead: B('הפרטים האלה נשמרים עם התכנון ומופיעים בדף הבנייה.', 'These details are saved with the design and appear on the build sheet.'),
    byW: B('תכנון', 'Designed by'),
    undo: B('בטלו', 'Undo'), redo: B('בצעו שוב', 'Redo'), run: B('הפעלת מנועים', 'Run the motors'), bed: B('ערוגה', 'Crop bed'), measure: B('מדידה', 'Measure'),
    drop: B('הנמיכו לקרקע', 'Drop to ground'), mirror: B('שיקוף לצד השני', 'Mirror to the other side'),
    views: { iso: B('מבט כללי', 'Overview'), front: B('חזית', 'Front'), side: B('צד', 'Side'), top: B('מעל', 'Top') },
    idle: B('גררו חלק מהארגז אל המודל, או לחצו על חלק כדי לבחור אותו. גררו על מקום ריק כדי לסובב את המבט, וגללו כדי לקרב אל הסמן. הכפתור ? מציג את כל הקיצורים.', 'Drag a part from the box onto the model, or click a part to select it. Drag on an empty spot to turn the view, and scroll to zoom towards the pointer. The ? button lists all the shortcuts.'),
    wireTip: B('לחצו על הדק ואז על ההדק השני, ונוצר כבל ביניהם. לחצו על כבל כדי לבחור אותו.', 'Click a terminal and then the other one, and a wire joins them. Click a wire to select it.'),
    powerTip: B('החיצים בכבלים מראים לאן הזרם זורם. לחצו על כבל כדי לראות כמה.', 'The arrows in the wires show where the current goes. Tap a wire to see how much.'),
    meterTip: B('לחצו על הדק אחד ואז על הדק שני. החוד האדום ראשון, והשחור אחריו.', 'Tap one terminal and then another. The red probe first, and the black one after it.'),
    stepTip: B('החלק המסומן הוא של השלב הזה. סובבו את המודל כדי לראות אותו מכל צד.', 'The marked part belongs to this step. Turn the model to see it from every side.'),
    sizeTip: B('כותבים את המידה שנמדדה, והמודל משתנה מיד.', 'Write the size you measured, and the model changes at once.'), drillTip: B('החורים מסומנים גם על הפלטה במודל.', 'The holes are marked on the plate of the model too.'),
    cutTip: B('המספרים על הפרופילים הם אותם מספרים שבתוכנית החיתוך.', 'The numbers on the profiles are the same as in the cutting plan.'), moveTip: B('החלק העליון של העמדה הוא הצד הימני של הרובוט.', 'The upper part of the stand is the right side of the robot.'),
    codeTip: B('התוכנית נכתבת לפי הכבלים שבמודל.', 'The program follows the wires of the model.'),
    buildTip: B('הכבל המודגש הוא הבא בתור. סובבו את המודל כדי לראות לאן הוא מגיע.', 'The highlighted wire is the next one. Turn the model to see where it goes.'),
    selTip: B('החצים הישרים מזיזים את החלק, והחצים המעוגלים מסובבים אותו ב-90°. גם מקשי החצים מזיזים אותו, ואפשר להקליד ערך מדויק בלוח.', 'Straight arrows move the part, curved arrows turn it 90°. The arrow keys move it too, and you can type an exact value in the panel.'),
    tool: {
      elec: B('לחצו על פלטה, או על פאה של פרופיל. את הכבלים מחברים אחר כך בלשונית "חיווט".', 'Click a plate, or a face of a profile. The wires are joined afterwards in the "Wiring" tab.'),
      profile: B('לחצו על הקרקע, או על פאה של פרופיל אחר. המקש R מחליף את הכיוון.', 'Click the ground, or a face of another profile. The R key changes direction.'),
      bracket: B('לחצו על פרופיל, ליד פינה שבה הוא נוגע בפרופיל אחר.', 'Click a profile near a corner where it touches another profile.'),
      bearing: B('לחצו על פאה של פרופיל. הקדח של המיסב יהיה ניצב לפרופיל.', 'Click a face of a profile. The bearing bore lies across the profile.'),
      shaft: B('לחצו על מיסב, והציר יושחל דרכו. אפשר ללחוץ גם על מצמד שמותקן על מנוע.', 'Click a bearing, and the shaft slides through it. A coupling on a motor works too.'),
      sprocket: B('לחצו על ציר, או על מנוע.', 'Click a shaft, or a motor.'),
      wheel: B('לחצו על ציר, ליד הקצה שעליו יורכב הגלגל.', 'Click a shaft, near the end where the wheel goes.'),
      motor: B('לחצו על פאה של פרופיל.', 'Click a face of a profile.'),
      chain: B('לחצו על גלגל שיניים אחד, ואז על השני.', 'Click one sprocket, then the other.'),
      coupling: B('שחררו אותו על מנוע, והמצמד יתלבש על הציר שלו, ואז אפשר לגרור אליו ציר. אפשר גם לשחרר אותו על ציר, ואז המנוע הקרוב ביותר יוזז ויוגבה כדי להתיישר מולו.', 'Drop it on a motor: the coupling goes on its shaft, and a shaft can then be dragged onto it. Or drop it on a shaft: the nearest motor is moved and raised to line up with it.'),
      coupling2: B('עכשיו לחצו על החלק השני, ציר או מנוע. הציר חייב לשבת על מיסבים משלו.', 'Now click the other part: a shaft or a motor. The shaft must sit on bearings of its own.'),
      chain2: B('עכשיו לחצו על גלגל השיניים השני. הוא חייב להיות באותו מישור כמו הראשון.', 'Now click the second sprocket. It must be in the same plane.'),
      idler: B('לחצו על שרשרת.', 'Click a chain.'),
      battery: B('לחצו על פאה של פרופיל.', 'Click a face of a profile.'), control: B('לחצו על פאה של פרופיל.', 'Click a face of a profile.'), estop: B('לחצו על פאה של פרופיל, במקום שקל להגיע אליו.', 'Click a face of a profile, somewhere easy to reach.'),
      deck: B('לחצו על הפאה העליונה של פרופיל.', 'Click the top face of a profile.'),
      cube: B('לחצו על הקרקע, או על פאה של פרופיל. לקובייה יש פאה לכל כיוון, ואליה מתחברים קצוות של פרופילים.', 'Click the ground, or a face of a profile. The cube has a face in every direction, for the ends of profiles.'),
      plate: B('לחצו על פאה של פרופיל. אחר כך אפשר להרכיב על הפלטה מנוע, מיסבים, מצבר או גלגל מסתובב.', 'Click a face of a profile. Then a motor, bearings, a battery or a caster can mount on the plate.'),
      caster: B('לחצו על הפאה התחתונה של פרופיל או של פלטה.', 'Click the bottom face of a profile or a plate.'),
      measure: B('לחצו על שתי נקודות כדי למדוד את המרחק ביניהן.', 'Click two points to measure the distance between them.'),
      pulley: B('לחצו על ציר, או על מנוע. הרצועה תחבר אותו לגלגל רצועה אחר באותו מישור.', 'Click a shaft, or a motor. The belt will join it to another pulley in the same plane.'),
      belt: B('לחצו על גלגל רצועה אחד, ואז על השני.', 'Click one belt pulley, then the other.'),
      belt2: B('עכשיו לחצו על גלגל הרצועה השני. הוא חייב להיות באותו מישור כמו הראשון.', 'Now click the second belt pulley. It must be in the same plane.'),
      track: B('לחצו על גלגל אחד, ואז על גלגל שני באותו צד של הרובוט ובאותו גודל.', 'Click one wheel, then a second wheel on the same side of the robot and of the same size.'),
      track2: B('עכשיו לחצו על הגלגל השני. הזחל יעבור מסביב לשניהם.', 'Now click the second wheel. The track will run round both.'),
      steer: B('לחצו על הפאה התחתונה של פרופיל, בקדמת הרובוט.', 'Click the bottom face of a profile, at the front of the robot.'),
      arm: B('לחצו על הקרקע, או על חלק. המקטע מגיע עם ציר סיבוב בקצה התחתון, ואפשר להניח עליו עוד מקטע.', 'Click the ground, or a part. The segment comes with a hinge at its bottom end, and another segment can go on top of it.'),
      grip: B('לחצו על קצה של מקטע זרוע, או על כל חלק אחר.', 'Click the end of an arm segment, or any other part.'),
      brace: B('לחצו על מקום בפרופיל שבו האלכסון יתחיל.', 'Click the place on a profile where the diagonal will start.'),
      brace2: B('הזיזו את הסמן אל פרופיל אחר: הצללית מראה איפה האלכסון יעבור. לחצו כדי לחבר, או Esc כדי לבטל.', 'Move the pointer to another profile: the ghost shows where the diagonal will run. Click to join, or Esc to cancel.'),
      box: B('לחצו על הקרקע, או על כל חלק. קבעו בלוח את המידות, את הצבע ואת השם.', 'Click the ground, or any part. Set the sizes, the colour and the name in the panel.'),
      panel: B('לחצו על הקרקע, או על כל חלק. לוח הוא קופסה דקה: אחרי ההנחה אפשר לסובב אותו ולשנות את המידות שלו.', 'Click the ground, or any part. A panel is a thin box: once it is down you can turn it and change its sizes.'),
      cyl: B('לחצו על הקרקע, או על כל חלק. קבעו בלוח את הקוטר, את האורך ואת הכיוון.', 'Click the ground, or any part. Set the diameter, the length and the direction in the panel.'),
      label: B('כתבו את הטקסט בלוח, ולחצו על המקום שבו התווית תופיע.', 'Write the text in the panel, and click where the label should appear.')
    },
    why: {
      loose: B('בלי זווית, שני הפרופילים יכולים להחליק ולהסתובב זה ביחס לזה, והשלדה תתעקם תחת עומס.', 'With no bracket the two profiles can slide and turn against each other, and the frame will twist under load.'),
      apart: B('חלק שלא מחובר לשלדה לא נושא עומס, ולא יזוז יחד עם הרובוט.', 'A part that is not joined to the frame carries no load, and will not move with the robot.'),
      emptyBearing: B('מיסב קיים כדי להחזיק ציר מסתובב. בלי ציר הוא רק משקל מיותר.', 'A bearing is there to hold a turning shaft. With no shaft it is only extra weight.'),
      noChain: B('גלגל שיניים מעביר כוח רק דרך שרשרת. בלי שרשרת הציר שלו לא מקבל ולא מעביר תנועה.', 'A sprocket passes force only through a chain. With no chain its shaft neither gets nor gives motion.'),
      motorBare: B('המנוע מסתובב, אבל שום דבר לא מחבר את הציר שלו לגלגלים.', 'The motor turns, but nothing joins its shaft to the wheels.'),
      wheelFree: B('גלגל בלי הנעה רק מתגלגל. על חול רך הוא עלול להיגרר במקום להסתובב.', 'A wheel with no drive only rolls. In soft sand it may be dragged instead of turning.'),
      slack: B('שרשרת רפויה קופצת מהשיניים כשהמנוע מתחיל לפעול או משנה כיוון.', 'A slack chain jumps off the teeth when the motor starts or changes direction.'),
      floating: B('המשקל, מרכז הכובד והיציבות מחושבים רק כשהגלגלים עומדים על הקרקע.', 'The weight, the centre of gravity and the stability are worked out only when the wheels stand on the ground.'),
      tip: B('כשמרכז הכובד מחוץ לשטח שבין נקודות המגע, הכובד מסובב את הרובוט סביב הקצה שלו.', 'When the centre of gravity is outside the area between the contact points, gravity turns the robot about its edge.'),
      tall: B('ככל שמרכז הכובד גבוה יותר והרובוט צר יותר, שיפוע קטן יותר מספיק כדי להפוך אותו.', 'The higher the centre of gravity and the narrower the robot, the smaller the slope that tips it over.'),
      speeds: B('גלגלים שמסתובבים במהירויות שונות נאבקים זה בזה, מבזבזים אנרגיה ושוחקים את הצמיגים.', 'Wheels turning at different speeds fight each other, waste energy and wear the tyres.'),
      volt: B('מתח כפול מהמתח שהמנוע מיועד לו מעביר בו זרם כפול בערך, והסלילים שלו מתחממים עד שהם נשרפים.', 'Twice the voltage the motor is made for drives about twice the current through it, and its windings heat up until they burn.'),
      braceFree: B('אלכסון מקשיח את השלדה רק כשהוא סוגר משולש עם שני פרופילים. קצה שתלוי באוויר לא מעביר כוח.', 'A diagonal stiffens the frame only when it closes a triangle with two profiles. An end hanging in the air passes no force.'),
      deckAir: B('משטח שנשען על פרופיל אחד מתנדנד ועלול ליפול יחד עם המטען.', 'A deck resting on one profile rocks, and may fall together with the load.')
    },
    coupInfo: B('המצמד מחבר את ציר המנוע לציר אחר, וכך הציר מסתובב בדיוק במהירות של המנוע (1:1). הציר חייב לשבת על שני מיסבים משלו, כדי שהמשקל והמשיכה של השרשראות לא יעמיסו על המנוע.', 'The coupling joins the motor shaft to the shaft: the shaft turns at exactly the motor speed (1:1). The shaft must sit on two bearings of its own, so the weight and the chain pull do not fall on the motor.'),
    coupW: B('מצמד', 'coupling'),
    stop: B('סיימו להניח (Esc)', 'Stop placing (Esc)'),
    opt: { sec: B('חתך', 'Section'), wide: B('הצד הרחב', 'Wide side'), wheelD: B('קוטר הגלגל', 'Wheel size'), model: B('דגם', 'Model'), casterD: B('גודל הגלגל', 'Wheel size'), la: B('אורך לאורך הפרופיל', 'Length along the profile'), lt: B('רוחב', 'Width'), len: B('אורך', 'Length'), dir: B('כיוון', 'Direction'), teeth: B('שיניים', 'Teeth'), lx: B('אורך', 'Length'), lz: B('רוחב', 'Width'), crates: B('ארגזים', 'Crates') },
    dirs: { x: B('לאורך', 'Along'), z: B('לרוחב', 'Across'), y: B('אנכי', 'Upright') },
    wides: { x: B('קדימה', 'Forward'), y: B('למעלה', 'Up'), z: B('הצידה', 'Sideways') }, inch: B('אינץ\x27', 'in'),
    used: B('בשימוש', 'used'), ofTable: B('בטבלה', 'in the table'),
    handsS: B('בונים', 'Build'), handsTip: B('בונים את מה שעל הבמה בסדנה, צעד אחר צעד', 'Build what is on the stage in the workshop, step by step'),
    wayLab: B('מבינים את החשמל', 'Understand the electricity'), wayLabT: B('רואים את הזרם, מודדים, מוצאים תקלות, ולבסוף מחווטים לבד.', 'See the current, measure, find faults, and finally wire it alone.'), labS: B('חשמל', 'Electricity'),
    waysH: B('בונים צעד אחר צעד', 'Build step by step'), wayRobot: B('בונים את הרובוט', 'Build the robot'), wayRobotT: B('סדנה עם שולחן וכלים. גוררים כל חלק למקום, מהדקים ברגים ומחברים כבלים. בלי ידע קודם.', 'A workshop with a bench and tools. Drag every part to its place, tighten bolts and join wires. No experience needed.'),
    wayBench: B('בונים את עמדת הניסוי', 'Build the test stand'), wayBenchT: B('קצר יותר: מנוע אחד, שתי שרשראות ולוח בקרה.', 'Shorter: one motor, two chains and a control board.'), freeH: B('או מתכננים לבד', 'Or design your own'),
    startH: B('נקודת התחלה', 'Where to start'), startEmpty: B('במה ריקה', 'Empty stage'), startFrame: B('שלדה בסיסית', 'Basic frame'), startWired: B('הרובוט עם החיווט', 'The wired robot'), startBench: B('עמדת ניסוי', 'Test stand'), startRobot: B('הרובוט לדוגמה', 'The example robot'),
    tipsH: B('איך מתחילים', 'How to start'),
    tourS: B('מדריך', 'Tour'), tourH: B('חדשים בסדנה?', 'New to the workshop?'), tourGo: B('התחילו את המדריך', 'Start the tour'),
    tourLead: B('מדריך קצר עם משימות פשוטות: איך מסתכלים על המודל, איך מחברים חלקים, ואיך בונים רובוט שנוסע.', 'A short tour with simple tasks: how to look at the model, how parts join, and how to build a robot that drives.'),
    tips: [B('גררו "פרופיל אלומיניום" מהארגז אל הקרקע, ובחרו את החתך שלו. אחרי שהוא מונח, אפשר לשנות בלוח את האורך ואת הכיוון שלו.', 'Drag an "Aluminium profile" from the box onto the ground, and choose its section. Its length and direction are changed in the panel once it is down.'),
      B('לחצו על הפרופיל, והרימו אותו בעזרת החץ הירוק. הגלגלים צריכים מקום מתחתיו.', 'Click the profile and lift it with the green arrow. The wheels need room under it.'),
      B('הוסיפו מיסבים, צירים, גלגלי שיניים, גלגלים ומנוע. כדי להגיע לצד התחתון של פרופיל, סובבו את המבט אל מתחת לרצפה.', 'Add bearings, shafts, sprockets, wheels and a motor. To reach the underside of a profile, turn the view to below the floor.'),
      B('בנו צד אחד של הרובוט, ואז לחצו על "שיקוף לצד השני". בסוף, לחצו על "הנמך לקרקע".', 'Build one side of the robot, then press "Mirror to the other side". At the end press "Drop to ground".')],
    batNote: B('דף המוצר ודף הנתונים של המצבר נותנים מידות שונות. בדקו מול הספק לפני שמכינים לו מקום.', 'The product page and the data sheet of the battery give different sizes. Check with the supplier before making room for it.'),
    startNote: B('טעינה של נקודת התחלה מחליפה את כל מה שנמצא על הבמה. הכפתור "בטלו" מחזיר את המצב הקודם.', 'Loading a starting point replaces what is on the stage. "Undo" brings it back.'),
    selH: B('החלק שנבחר', 'The selected part'), none: B('לא נבחר חלק.', 'No part is selected.'),
    f: { len: B('אורך', 'Length'), x: B('מיקום X (קדימה)', 'Position X (forward)'), y: B('מיקום Y (גובה)', 'Position Y (height)'), z: B('מיקום Z (הצידה)', 'Position Z (across)'),
      s: B('מיקום לאורך הפרופיל', 'Position along the profile'), sShaft: B('החלקה דרך המיסב', 'Slide through the bearing'), sSpr: B('מיקום על הציר', 'Position on the shaft'),
      n: B('מספר שיניים', 'Tooth count'), lift: B('הגבהה בפלטות', 'Raised on plates'), u: B('הזזה הצידה', 'Sideways shift'), v: B('הזזה לרוחב הפאה', 'Shift across the face'), lx: B('אורך', 'Length'), lz: B('רוחב', 'Width'), crates: B('ארגזים', 'Crates') },
    face: B('על איזו פאה', 'Which face'), faces: { '+y': B('למעלה', 'Top'), '-y': B('למטה', 'Bottom'), '+x': B('קדימה', 'Front'), '-x': B('אחורה', 'Back'), '+z': B('צד Z+', 'Side Z+'), '-z': B('צד Z−', 'Side Z−') },
    flip: B('הפכו כיוון', 'Flip direction'), turn: B('סובב ב-90°', 'Turn 90°'), otherEnd: B('העבר לקצה השני', 'Move to the other end'), otherSpan: B('העבר לצד השני של השרשרת', 'Move to the other run of the chain'),
    del: B('מחקו', 'Delete'), dup: B('הנח עוד אחד כזה', 'Place another like it'), tension: B('מתח את השרשרת', 'Tension the chain'),
    delAsk: B('חלקים נוספים תלויים בחלק הזה, והם יימחקו יחד איתו', 'more parts hang on this one and will be deleted with it'), delAll: B('מחקו הכול', 'Delete them all'), cancel: B('ביטול', 'Cancel'),
    pitch: B('קוטר חלוקה', 'Pitch diameter'), links: B('חוליות', 'links'), slack: B('רפיון', 'Slack'), ratio: B('יחס', 'Ratio'), chainLen: B('אורך', 'Length'),
    tensionNo: B('אין מנוע בשרשרת הזאת. הזיזו את אחד הצירים, או הוסיפו גלגל מתיחה.', 'There is no motor on this chain. Move one of the shafts, or add an idler.'),
    cm: B('ס"מ', 'cm'), mm: B('מ"מ', 'mm'),
    missionsH: B('משימות', 'Missions'), problemsH: B('בעיות בתכנון', 'Problems in the design'), allGood: B('אין בעיות. כל מה שנמצא על הבמה מחובר כמו שצריך.', 'No problems. Everything on the stage is joined properly.'),
    emptyStage: B('הבמה ריקה. התחילו בהנחת פרופיל ראשון מארגז החלקים.', 'The stage is empty. Start with a first profile from the parts box.'),
    show: B('הציגו', 'Show'),
    driveH: B('מה מסובב את מה', 'What turns what'), driveLead: B('התוכנה עוקבת אחרי השרשראות מכל מנוע, ומחשבת באיזו מהירות מסתובב כל ציר. שרשרת שעוברת מגלגל של N1 שיניים לגלגל של N2 שיניים מכפילה את המהירות ב-N1/N2, ואת המומנט ב-N2/N1.', 'The program walks from each motor through the chains and works out how fast each shaft turns. A chain from an N1-tooth sprocket to an N2-tooth one multiplies the speed by N1/N2, and the torque by N2/N1.'),
    noMotor: B('עדיין אין מנוע. הניחו מנוע על פרופיל, הרכיבו גלגל שיניים על הציר שלו, וחברו אותו בשרשרת לציר.', 'There is no motor yet. Put a motor on a profile, a sprocket on its shaft, and chain it to a shaft.'),
    motor: B('מנוע', 'Motor'), shaft: B('ציר', 'Shaft'), rpm: B('סל"ד', 'rpm'), torque: B('מומנט', 'torque'), wheelsN: B('גלגלים', 'wheels'), kmh: B('קמ"ש', 'km/h'),
    chainW: B('שרשרת', 'chain'), noChain: B('בלי שרשרת', 'no chain'), undriven: B('צירים שאינם מקבלים הנעה', 'Shafts that are not driven'),
    resH: B('תוצאה', 'Result'), perMotor: B('לכל מנוע', 'Per motor'), speed: B('מהירות נסיעה', 'Driving speed'), push: B('כוח דחיפה אידאלי', 'Ideal pushing force'), wheelTq: B('מומנט בגלגלים', 'Torque at the wheels'),
    pushNote: B('כוח הדחיפה מחושב כהספק של המנוע חלקי המהירות, בלי הפסדים ובלי החלקה. במציאות הוא נמוך יותר.', 'The pushing force is the motor power divided by the speed, with no losses and no slipping. In reality it is lower.'),
    bomH: B('רשימת חלקים', 'Parts list'), part: B('חלק', 'Part'), usedC: B('כמות', 'Quantity'),
    cutsH: B('רשימת חיתוך לפרופיל', 'Cutting list for the profile'), pieces: B('יח\'', 'pcs'), total: B('סה"כ', 'Total'),
    chainsH: B('שרשראות', 'Chains'), weightH: B('משקל משוער', 'Estimated weight'), kg: B('ק"ג', 'kg'), weightNote: B('החישוב מבוסס על משקל טיפוסי של כל חלק, בלי המטען. זו הערכה בלבד.', 'From a typical weight for each part, without the load. This is an estimate.'),
    comH: B('גובה מרכז הכובד', 'Height of the centre of gravity'),
    sheet: B('דף בנייה להדפסה', 'Build sheet for printing'), print: B('הדפיסו', 'Print'), close: B('סגרו', 'Close'), sheetH: B('דף בנייה: רובוט סבל חקלאי', 'Build sheet: farm carrier robot'),
    sheetNote: B('זה מודל להמחשה. המידות של החלקים הקנויים הן הנחות, ולכן אמתו אותן מול החלקים עצמם לפני שאתם חותכים.', 'A concept model. The sizes of bought parts are assumptions: check them against the real parts before cutting.'),
    saveH: B('התכנונים שלי', 'My designs'), saveLead: B('התכנון נשמר מעצמו בדפדפן הזה. כאן אפשר לשמור כמה תכנונים, כל אחד בשם משלו, ולהעביר תכנון למחשב אחר כקובץ.', 'The design saves itself in this browser. Here you can keep several designs by name, and move a design to another computer as a file.'),
    name: B('שם התכנון', 'Design name'), saveAs: B('שמרו', 'Save'), load: B('פתחו', 'Open'), noSaved: B('עדיין לא נשמרו תכנונים.', 'No designs saved yet.'),
    exp: B('ייצוא לקובץ', 'Export to a file'), imp: B('ייבוא מקובץ', 'Import from a file'), badFile: B('הקובץ הזה אינו תכנון של רובוט.', 'That file is not a robot design.'),
    saved: B('נשמר.', 'Saved.'), measured: B('מרחק לפי צירים', 'Distance by axis'),
    mirrorNone: B('אין מה לשקף. בנו חלקים בצד אחד של הקו האדום שבאמצע.', 'Nothing to mirror: build parts on one side of the red centre line.'),
    loading: B('טוען את התצוגה התלת-ממדית...', 'Loading the 3D view...'),
    noThree: B('התצוגה התלת-ממדית לא נטענה. בפעם הראשונה היא צריכה חיבור לאינטרנט, או את הקובץ three.min.js שבתיקייה js/vendor.', 'The 3D view did not load. It needs an internet connection the first time, or the file three.min.js in the folder js/vendor.')
  };
  var PALETTE = [
    ['frame', 'profile', B('פרופיל אלומיניום', 'Aluminium profile')], ['frame', 'brace', B('פרופיל אלכסוני', 'Diagonal profile')], ['frame', 'bracket', B('זווית 90°', 'Corner bracket')], ['frame', 'cube', B('קוביית פינה', 'Corner cube')], ['frame', 'plate', B('פלטה', 'Plate')],
    ['drive', 'bearing', B('מיסב', 'Bearing')], ['drive', 'shaft', B('ציר', 'Shaft')], ['drive', 'sprocket', B('גלגל שיניים', 'Sprocket')],
    ['drive', 'wheel', B('רכזת וגלגל', 'Hub and wheel')], ['drive', 'caster', B('גלגל מסתובב', 'Caster')], ['drive', 'motor', B('מנוע', 'Motor')], ['drive', 'coupling', B('מצמד', 'Coupling')],['drive', 'chain', B('שרשרת', 'Chain')], ['drive', 'idler', B('גלגל מתיחה', 'Idler')],
    ['drive', 'pulley', B('גלגל רצועה', 'Belt pulley')], ['drive', 'belt', B('רצועת שיניים', 'Timing belt')], ['drive', 'track', B('זחל', 'Track')], ['drive', 'steer', B('גלגל היגוי', 'Steered wheel')],
    ['power', 'battery', B('מצבר', 'Battery')], ['power', 'control', B('קופסת בקרה', 'Control box')], ['power', 'estop', B('לחצן חירום', 'Emergency stop')],
    ['elec', 'pico', B('Pico', 'Pico')], ['elec', 'driver', B('בקר BTS7960', 'BTS7960 driver')], ['elec', 'receiver', B('מקלט FS-iA6B', 'FS-iA6B receiver')],
    ['elec', 'buck', B('ממיר ל-5V', '5 V converter')], ['elec', 'breaker', B('מפסק 40A', 'Breaker 40 A')], ['elec', 'contactor', B('ממסר 100A', 'Contactor 100 A')],
    ['elec', 'xt90', B('מחבר XT90', 'XT90')], ['elec', 'busbar', B('פס מינוס', 'Minus busbar')], ['elec', 'lever', B('מחבר ידיות', 'Lever connector')], ['elec', 'fuse', B('נתיך 5A', '5 A fuse')],
    ['elec', 'fuse20', B('נתיך 20A', '20 A fuse')], ['elec', 'fuse40', B('נתיך 40A', '40 A fuse')], ['elec', 'duo', B('בקר כפול MDDS30', 'MDDS30 dual driver')], ['elec', 'start', B('לחצן התנעה', 'Start button')], ['elec', 'relay', B('ממסר עזר', 'Helper relay')], ['elec', 'psu', B('ספק 24V', '24 V supply')],
    ['made', 'mount', B('תושבת מנוע', 'Motor bracket')], ['made', 'guard', B('מגן שרשרת', 'Chain guard')], ['made', 'tray', B('מגש מצבר', 'Battery tray')], ['made', 'cover', B('מכסה אלקטרוניקה', 'Electronics cover')],
    ['load', 'deck', B('משטח וארגזים', 'Deck and crates')],
    ['free', 'box', B('קופסה', 'Box')], ['free', 'cyl', B('גליל', 'Cylinder')], ['free', 'panel', B('לוח', 'Panel')], ['free', 'label', B('תווית טקסט', 'Text label')],
    ['free', 'arm', B('מקטע זרוע', 'Arm segment')], ['free', 'grip', B('תפסנית', 'Gripper')]
  ];
  var SHAPE_COLOR = '#8a9aa6';
  /* which tile of the parts box a part on the stage belongs to */
  function kindOf(p) {
    if (p.cube) return 'cube';
    if (p.type === 'shape') return p.kind === 'cyl' || p.kind === 'arm' || p.kind === 'grip' ? p.kind : 'box';
    if (p.type === 'sprocket' && p.pulley) return 'pulley';
    if (p.type === 'chain' && p.belt) return 'belt';
    if (p.type === 'elec') return p.kind;
    return p.type;
  }
  var INFO = { profile: 'profile', bracket: 'bracket', bearing: 'bearing', shaft: 'shaft', wheel: 'wheel', motor: 'motor', chain: 'chain', idler: 'idler', battery: 'battery', estop: 'estop', deck: 'deck' };
  var XINFO = {
    mount: { role: B('מושב מפלדה 6 מ"מ למנוע MY1016Z. הוא שוכב על שתי המסילות, ובתוכו חריץ שהשרשרת עוברת בו.', 'A seat of 6 mm steel for the MY1016Z motor. It lies on the two rails, with a slot for the chain to pass.'), to: B('מניחים אותו על המנוע, והוא מסתדר לבד. קובץ לחיתוך: "הרכבה", "חיתוך".', 'Put it on the motor and it finds its place. The cutting file: "Build it", "Cutting".') },
    guard: { role: B('מכסה את השרשרת, כדי שאצבעות, חוטים וצמחים לא ייתפסו בה. לכל צד שלושה חלקים: מעל גלגל המנוע, מתחת למסילות ומעליהן.', 'Covers the chain, so that fingers, wires and plants are not caught. Each side has three pieces: over the motor sprocket, under the rails and on top of them.'), to: B('מניחים על שרשרת. כל הנחה מוסיפה את החלק הבא.', 'Put it on a chain. Each time adds the next piece.') },
    tray: { role: B('מגש מאלומיניום 3 מ"מ ורצועה, שמחזיקים את המצבר על קורה אופקית.', 'A tray of 3 mm aluminium and a strap, which hold the battery on a level beam.'), to: B('מניחים על המצבר. אם יש עוד קורה מתחתיו, המגש נשען גם עליה.', 'Put it on the battery. With another beam below, the tray rests on that one too.') },
    cover: { role: B('קופסה שקופה מעל האלקטרוניקה, עם פס של מעברי כבלים אטומים בתחתית.', 'A clear box over the electronics, with a strip of sealed cable glands at the bottom.'), to: B('מניחים על פלטה שיש עליה רכיבים: קודם הפס, ואז המכסה.', 'Put it on a plate with parts: first the strip, then the lid.') },
    pulley: { role: B('גלגל לרצועת שיניים. רצועה שקטה וקלה יותר משרשרת, לא צריכה שימון, ומתאימה לכוחות קטנים ובינוניים. היחס בין מספרי השיניים קובע את המהירות ואת המומנט, בדיוק כמו בשרשרת.', 'A pulley for a timing belt. A belt is quieter and lighter than a chain, needs no oil, and suits small and medium forces. The ratio between the tooth counts sets the speed and the torque, just as with a chain.'), to: B('יושב על ציר או על הציר של מנוע, ומתחבר ברצועה לגלגל רצועה אחר באותו מישור.', 'Sits on a shaft or a motor shaft, and is belted to another pulley in the same plane.') },
    belt: { role: B('רצועת שיניים HTD 5M: השיניים שלה נכנסות לשיניים של הגלגלים, ולכן היא לא מחליקה. רצועות נמכרות באורכים קבועים, לפי מספר השיניים.', 'An HTD 5M timing belt: its teeth sit in the teeth of the pulleys, so it does not slip. Belts are sold in fixed lengths, by tooth count.'), to: B('עוברת בין שני גלגלי רצועה. אם האורך לא יוצא בדיוק, מזיזים את הצירים מעט.', 'Runs between two belt pulleys. If the length does not come out exactly, the shafts are moved a little.') },
    track: { role: B('זחל גומי מפזר את המשקל על שטח גדול, ולכן הרובוט לא שוקע בחול או בבוץ. הוא מחבר את שני הגלגלים, כך שמספיק שאחד מהם יקבל הנעה. רובוט עם זחלים פונה כמו טנק: צד אחד מהר יותר מהשני.', 'A rubber track spreads the weight over a large area, so the robot does not sink in sand or mud. It ties the two wheels together, so one of them being driven is enough. A tracked robot turns like a tank: one side faster than the other.'), to: B('עובר מסביב לשני גלגלים באותו צד, באותו גודל ובאותו מישור.', 'Runs round two wheels on the same side, of the same size and in the same plane.') },
    steer: { role: B('גלגל שזרוע היגוי מסובבת ימינה ושמאלה, כמו במכונית. כך רובוט עם מנוע אחד לשני הצדדים יכול לפנות. ככל שהזווית גדולה יותר והמרחק בין הצירים קטן יותר, הפנייה חדה יותר.', 'A wheel that a steering arm turns left and right, as in a car. With it a robot with one motor for both sides can turn. The bigger the angle and the shorter the distance between the axles, the sharper the turn.'), to: B('מוברג לפאה התחתונה של פרופיל או של פלטה. את הזרוע מסובב סרוו או מפעיל ליניארי.', 'Bolts to the bottom face of a profile or a plate. A servo or a linear actuator turns the arm.') },
    arm: { role: B('חלק של זרוע: מוט עם מפרק סיבוב בקצה התחתון. מניחים מקטע על מקטע, וכל אחד זז יחד עם זה שמתחתיו.', 'A piece of an arm: a bar with a hinge at its bottom end. Segments go one on another, and each moves with the one below it.'), to: B('בסעיף "תנועה" קובעים את הציר ואת טווח התנועה. הכפתור "מנועים" מניע את כל הזרוע.', 'Set the axis and the range in "Motion". The "Motors" button moves the whole arm.') },
    grip: { role: B('תפסנית בקצה הזרוע: כף ושתי אצבעות, לאיסוף פירות או להרמת חפצים.', 'A gripper at the end of the arm: a palm and two fingers, to pick fruit or lift objects.'), to: B('מניחים אותה על קצה של מקטע זרוע, והיא זזה יחד איתו.', 'Put it on the end of an arm segment, and it moves with it.') },
    cube: { role: B('מחברת עד שישה קצוות של פרופילים בפינה אחת, בלי זוויות.', 'Joins up to six profile ends at one corner, with no brackets.'), to: B('קצה של פרופיל נלחץ על כל פאה שלה, וברג אחד נכנס דרך המרכז.', 'A profile end presses on each face, with one bolt through the middle.') },
    plate: { role: B('משטח שטוח שאפשר להבריג אליו כל חלק, גם במקום שאין בו פרופיל.', 'A flat surface any part can bolt onto, even where there is no profile.'), to: B('מוברגת לפאה של פרופיל באומי פטיש, וחלקים מוברגים לצד החיצוני שלה.', 'Bolts to a profile face with T-nuts, and parts bolt to its outer face.') },
    brace: { role: B('פרופיל בזווית, שסוגר משולש עם שני פרופילים של השלדה. מלבן יכול להתעקם למקבילית, ומשולש לא יכול. לכן אלכסון אחד מקשיח פינה הרבה יותר מזווית.', 'A profile at an angle, closing a triangle with two profiles of the frame. A rectangle can fold into a parallelogram, and a triangle cannot. So one diagonal stiffens a corner far more than a bracket.'), to: B('כל קצה שלו מתחבר לפרופיל במחבר זווית מתכוונן. אי אפשר להרכיב עליו חלקים אחרים.', 'Each of its ends joins a profile with an adjustable angle joint. Other parts cannot be mounted on it.') },
    box: { role: B('חלק חופשי: כל מה שאין בארגז החלקים, למשל כלי עבודה, מכל, מכסה או חיישן. אתם קובעים את המידות, הצבע, השם והמשקל.', 'A free part: whatever the parts box does not have, such as a tool, a tank, a cover or a sensor. You set its sizes, colour, name and weight.'), to: B('הוא עומד במקום שבו הנחתם אותו ולא חוסם חלקים אחרים. המשקל שלו נכנס לחישוב מרכז הכובד.', 'It stays where you put it and does not block other parts. Its weight counts towards the centre of gravity.') },
    cyl: { role: B('חלק חופשי עגול: מכל, צינור, רולר, עדשה או מנוע שאין בארגז.', 'A round free part: a tank, a pipe, a roller, a lens or a motor the box does not have.'), to: B('הוא עומד במקום שבו הנחתם אותו ולא חוסם חלקים אחרים. המשקל שלו נכנס לחישוב מרכז הכובד.', 'It stays where you put it and does not block other parts. Its weight counts towards the centre of gravity.') },
    label: { role: B('הערה שכתובה בתוך המודל, כדי להסביר רעיון או לסמן מקום.', 'A note written inside the model, to explain an idea or to mark a place.'), to: B('היא לא חלק של הרובוט: אין לה משקל, והיא לא מופיעה ברשימת החלקים.', 'It is not a part of the robot: it has no weight and is not in the parts list.') },
    sprocket: { role: B('מעביר את הסיבוב מציר לשרשרת, ומהשרשרת לציר. היחס בין מספרי השיניים של שני גלגלים קובע את המהירות ואת המומנט.', 'Passes the turning from a shaft to a chain, and from the chain to a shaft. The ratio between the tooth counts of two sprockets sets the speed and the torque.'), to: B('יושב על ציר או על הציר של מנוע, ומתחבר בשרשרת לגלגל שיניים שנמצא באותו מישור.', 'Sits on a shaft or on a motor shaft, and is chained to a sprocket in the same plane.') },
    caster: { role: B('גלגל חופשי שמסתובב לכל כיוון. כך אפשר לבנות רובוט עם שני גלגלים מונעים ותמיכה שלישית.', 'A free wheel that turns any way. With it a robot can have two driven wheels and a third support.'), to: B('מוברג לפאה התחתונה של פרופיל או של פלטה. הגובה שלו חייב להתאים לגובה של שאר הגלגלים.', 'Bolts to the bottom face of a profile or a plate. Its height must match the other wheels.') }
  };

  /* a small picture of every part for the parts box, drawn once with the same models the editor uses */
  var THUMBS = null;
  function makeThumbs(THREE) {
    if (THUMBS) return;
    THUMBS = {};
    try {
      var D = P.robotDesign, S = 160, r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }), kit = P.robotKit(THREE);
      r.setSize(S, S, false); kit.look.light(r); kit.look.size(S, 1);
      if (THREE.sRGBEncoding) r.outputEncoding = THREE.sRGBEncoding;
      var d = D.template(P.robot.DEFAULTS), A = D.analyse(d), pick = {}, small = D.newDesign();
      D.push(small, { type: 'profile', p: [0, 2, 0], ax: 'x', len: 26 });
      D.push(small, { type: 'deck', p: [0, 4, 0], lx: 50, lz: 44, crates: 1 });
      var As = D.analyse(small);
      d.parts.forEach(function (p) { var g = A.G[p.id]; if (!g.bad && !pick[p.type]) pick[p.type] = g; });
      pick.profile = As.G[small.parts[0].id]; pick.deck = As.G[small.parts[1].id];
      pick.coupling = { id: 'thumb', type: 'coupling', part: {}, c: [0, 0, 0], axis: 2, out: 1, motor: null };
      var more = D.newDesign(), mp = D.push(more, { type: 'profile', p: [0, 30, 0], ax: 'x', len: 30 });
      var mPlate = D.push(more, { type: 'plate', on: { id: mp, f: '+y', s: 0 }, la: 20, lt: 16, v: 0 }), mCaster = D.push(more, { type: 'caster', on: { id: mp, f: '-y', s: 0 }, d: 100 });
      var mCube = D.push(more, { type: 'profile', p: [80, 2, 0], ax: 'x', len: 4, cube: true });
      var mBox = D.push(more, { type: 'shape', kind: 'box', p: [200, 10, 0], s: [20, 16, 16], color: '#4f8fc0' }), mCyl = D.push(more, { type: 'shape', kind: 'cyl', p: [260, 10, 0], d: 12, len: 20, ax: 'y', color: '#d08a3c' });
      var mPanel = D.push(more, { type: 'shape', kind: 'box', p: [320, 10, 0], s: [26, 1, 18], color: '#6aa56a' }), mLabel = D.push(more, { type: 'label', p: [380, 10, 0], text: 'Abc' }), Am = D.analyse(more);
      pick.plate = Am.G[mPlate]; pick.caster = Am.G[mCaster]; pick.cube = Am.G[mCube];
      var mBr = D.newDesign(), mBrId = D.push(mBr, { type: 'brace', p: [0, 20, 0], len: 40, yaw: 0, pitch: 40 });
      pick.brace = D.analyse(mBr).G[mBrId];
      /* the drive parts that need a whole little train: two pulleys and a belt, two wheels and a track, a steered wheel */
      var tr = D.newDesign(), tp = D.push(tr, { type: 'profile', p: [0, 40, 0], ax: 'x', len: 90 });
      var tb1 = D.push(tr, { type: 'bearing', on: { id: tp, f: '+y', s: -30 } }), tb2 = D.push(tr, { type: 'bearing', on: { id: tp, f: '+y', s: 30 } });
      var ts1 = D.push(tr, { type: 'shaft', on: { id: tb1, s: 0 }, len: 24 }), ts2 = D.push(tr, { type: 'shaft', on: { id: tb2, s: 0 }, len: 24 });
      var tq1 = D.push(tr, { type: 'sprocket', pulley: true, on: { id: ts1, s: -4 }, n: 24 }), tq2 = D.push(tr, { type: 'sprocket', pulley: true, on: { id: ts2, s: -4 }, n: 24 });
      var tbelt = D.push(tr, { type: 'chain', belt: true, a: tq1, b: tq2 });
      var tw1 = D.push(tr, { type: 'wheel', on: { id: ts1 }, end: 1 }), tw2 = D.push(tr, { type: 'wheel', on: { id: ts2 }, end: 1 }), ttr = D.push(tr, { type: 'track', a: tw1, b: tw2 });
      var tst = D.push(tr, { type: 'steer', on: { id: tp, f: '-y', s: 0 }, d: 100 }), At = D.analyse(tr);
      pick.pulley = At.G[tq1]; pick.belt = At.G[tbelt]; pick.track = At.G[ttr]; pick.steer = At.G[tst];
      var ar = D.newDesign(), tarm = D.push(ar, { type: 'shape', kind: 'arm', p: [0, 15, 0], s: [5, 30, 5], color: '#e0a33a' }), tgrip = D.push(ar, { type: 'shape', kind: 'grip', p: [40, 5, 0], s: [12, 10, 5], color: '#d2554b' }), Aa = D.analyse(ar);
      pick.arm = Aa.G[tarm]; pick.grip = Aa.G[tgrip];
      var we = D.newDesign(), wp0 = D.push(we, { type: 'profile', p: [0, 60, 0], ax: 'x', len: 280 }), wn = 0;      // the electrical parts, each on a face that looks up
      Object.keys(P.robotElec.KINDS).forEach(function (k) {
        if (k === 'motor') return;
        var q = k === 'battery' || k === 'estop' ? { type: k, real: k === 'battery' ? 'page' : 1 } : { type: 'elec', kind: k };
        q.on = { id: wp0, f: '+y', s: -137 + 13.5 * wn++ }; we.parts.push(q); q.id = 'e' + wn;
        pick[k] = null; we['_' + k] = q.id;
      });
      var Aw = D.resolve(we); Object.keys(P.robotElec.KINDS).forEach(function (k) { if (we['_' + k]) pick[k] = Aw[we['_' + k]]; });
      var wd = D.wired(P.robot.DEFAULTS), Awd = D.resolve(wd);
      wd.parts.forEach(function (p) { if (P.robotSheet.SOFT[p.type] && !pick[p.type] && !(p.type === 'cover' && p.kind === 'base')) pick[p.type] = Awd[p.id]; });
      pick.box = Am.G[mBox]; pick.cyl = Am.G[mCyl]; pick.panel = Am.G[mPanel]; pick.label = Am.G[mLabel];
      pick.bolt = { type: 'bolt' };
      PALETTE.concat([['', 'bolt']]).forEach(function (q) {
        var g = pick[q[1]];
        if (!g) return;
        var sc = new THREE.Scene(), grp = new THREE.Group(), sun = new THREE.DirectionalLight(0xffffff, 0.8);
        sc.add(new THREE.HemisphereLight(0xffffff, 0x9a8f7a, 0.75)); sun.position.set(2, 4, 3); sc.add(sun);
        if (g.type === 'bolt') {                     // a bolt over the T-nut it goes into
          grp.add(kit.bolts([{ p: [0, 0, 0], n: [0, 1, 0], m: 'M8', l: 16 }])); (kit.model('tnut') || []).forEach(function (b) { var tn = new THREE.Mesh(b.geo, b.mat); tn.position.y = -2.4; grp.add(tn); });
        } else grp.add(kit.mesh(g));
        if (g.type === 'chain' || g.type === 'track') { grp.add(kit.mesh(g.A)); grp.add(kit.mesh(g.B)); }
        sc.add(grp);
        var box = new THREE.Box3().setFromObject(grp), c = box.getCenter(new THREE.Vector3()), rad = box.getSize(new THREE.Vector3()).length() / 2;
        var cam = new THREE.PerspectiveCamera(26, 1, 0.1, 5000), dir = new THREE.Vector3(0.9, 0.62, 1.15).normalize();
        cam.position.copy(c).addScaledVector(dir, rad / Math.sin(13 * Math.PI / 180) * 0.92); cam.lookAt(c);
        r.render(sc, cam);
        THUMBS[q[1]] = r.domElement.toDataURL('image/png');
      });
      kit.dispose(); r.dispose();
      if (r.forceContextLoss) r.forceContextLoss();
    } catch (e) { /* the box falls back to names only */ }
  }

  P.viewRobotFree = function (root, loadThree) {
    var T = P.t, esc = P.esc, D = P.robotDesign, RB = P.robot;
    function f1(v) { return (Math.round(v * 10) / 10).toString(); }
    function f2(v) { return (Math.round(v * 100) / 100).toString(); }
    function ls(key, val) {
      try { if (val === undefined) return JSON.parse(localStorage.getItem(key)); localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* ignore */ }
      return null;
    }
    function valid(d) {
      var ok = d && Array.isArray(d.parts) && d.parts.every(function (p) { return p && /^[\w-]{1,40}$/.test(p.id) && typeof p.type === 'string' && D.NAMES[p.type]; });
      if (ok && d.wires) P.robotElec.prune(d);       // a file from outside: only wires that make sense stay
      if (ok) P.robotBuild.clean(d);
      return ok;
    }

    var saved = ls('pico.robot.free'), d0 = valid(saved) ? saved : D.newDesign();
    var ui = ls('pico.robot.ui') || {};              // how the workshop looks on this computer; not a part of the design
    var store = { d: d0, A: D.analyse(d0), sel: null, tool: null, run: false, bed: true, person: ui.person === true, names: ui.names !== false, label: T(L.canvasLabel),
      wire: { on: false, view: 'join', from: null, via: [], sel: null, cur: null, flash: [], sw: { breaker: false, estop: true, go: 0 } }, motorDir: null,
      build: { on: false, view: 'steps', cur: null, all: false, vis: null, nums: null, open: null } };
    var dragT = null;
    var st = { tab: null, hist: [], fut: [], opts: { profile: { ax: 'x', len: 40, sec: '4040', wide: null }, cube: { sec: '4040' }, plate: { la: 20, lt: 20 }, shaft: { len: 30 }, sprocket: { n: 15 }, wheel: { d: 12 }, caster: { d: 100 }, steer: { d: 100, max: 30 }, bearing: { dia: 20 }, pulley: { n: 20 }, arm: { s: [5, 30, 5], color: '#e0a33a', kg: 0.4, name: '' }, grip: { s: [12, 10, 5], color: '#d2554b', kg: 0.3, name: '' }, brace: { sec: '4040' }, box: { s: [20, 20, 20], color: SHAPE_COLOR, kg: 0, name: '' }, panel: { s: [40, 0.6, 30], color: SHAPE_COLOR, kg: 0, name: '' }, cyl: { d: 10, len: 20, ax: 'y', color: SHAPE_COLOR, kg: 0, name: '' }, label: { text: '' }, motor: { model: 'my1016' }, deck: { lx: 60, lz: 80, crates: 2 } }, confirmDel: false, hint: null, measured: null, base: null, changed: false }, view = null;

    /* the model fills the screen; the toolbar, the parts box and the panels float over it */
    root.innerHTML = '<div class="rf-stage" id="rf-stage"><div class="rf-canvas" id="rf-canvas"><p class="muted rb-msg">' + T(L.loading) + '</p></div>' +
      '<div class="rf-top" id="rf-bar"></div>' +
      '<div class="rf-left"><div class="rf-cubebox"><div class="rf-cube" id="rf-cube">' + ['px', 'nx', 'pz', 'nz', 'py', 'ny'].map(function (f) { return '<button type="button" class="f-' + f + '" data-look="' + f + '">' + T(L.cube[f]) + '</button>'; }).join('') + '</div></div>' +
      '<div class="rf-zoom"><button type="button" data-cam="home" title="' + T(L.home) + '" aria-label="' + T(L.home) + '">⌂</button><button type="button" data-cam="in" title="' + T(L.zin) + '" aria-label="' + T(L.zin) + '">+</button><button type="button" data-cam="out" title="' + T(L.zout) + '" aria-label="' + T(L.zout) + '">−</button><button type="button" data-cam="keys" title="' + T(L.keysH) + '" aria-label="' + T(L.keysH) + '">?</button></div></div>' +
      '<div class="rf-float rf-keys" id="rf-keys" hidden></div>' +
      '<div class="rf-float rf-inspbox" id="rf-inspbox" hidden></div>' +
      '<div class="rf-float rf-drawer" id="rf-drawer" hidden><div class="rf-drawer-head"><b id="rf-drawer-title"></b><button type="button" class="rf-x" id="rf-drawer-close" aria-label="' + T(L.close) + '">✕</button></div><div class="rf-drawer-body" id="rf-panel"></div></div>' +
      '<aside class="rf-float rf-parts" id="rf-parts"></aside>' +
      '<div class="rf-hint" id="rf-hint" role="status" aria-live="polite"></div><img class="rf-dragimg" id="rf-dragimg" alt="" hidden></div><input type="file" id="rf-file" accept=".json,application/json" hidden>';
    var stage = document.getElementById('rf-stage'), panel = document.getElementById('rf-panel'), host = document.getElementById('rf-canvas'), hintEl = document.getElementById('rf-hint'), bar = document.getElementById('rf-bar'),
      partsEl = document.getElementById('rf-parts'), inspBox = document.getElementById('rf-inspbox'), drawer = document.getElementById('rf-drawer'), cubeEl = document.getElementById('rf-cube'), dragImg = document.getElementById('rf-dragimg'), keysEl = document.getElementById('rf-keys');

    /* ---------- the store: every change to the design comes through here ---------- */
    function persist() { ls('pico.robot.free', store.d); }
    function remember(d) { st.hist.push(JSON.stringify(d)); if (st.hist.length > 80) st.hist.shift(); st.fut = []; }
    function setDesign(d, A, sel) {
      store.d = d; store.A = A || D.analyse(d);
      if (sel !== undefined) store.sel = sel;
      if (store.sel && !D.find(d, store.sel)) store.sel = null;
      st.confirmDel = false; st.hint = null; persist(); render();
    }
    store.apply = function (res, sel) { if (res.design.meta) delete res.design.meta.ready; remember(store.d); setDesign(res.design, res.A, sel); };
    store.tryAdd = function (type, hit, opts) {
      var pr = D.propose(store.d, store.A, type, hit, opts);
      if (pr.err) return { ok: false, t: pr.err };
      var id, res = D.attempt(store.d, store.A, function (n) {
        if (pr.apply) { var stop = pr.apply(n); if (stop) return stop; id = n.parts[n.parts.length - 1].id; return; }
        id = D.push(n, pr.part);
      });
      res.newId = id;
      return res;
    };
    store.addCoupling = function (a, b) {
      var res = D.attempt(store.d, store.A, function (n) { return D.couple(n, store.A, a, b); });
      if (res.ok) store.apply(res, res.design.parts[res.design.parts.length - 1].id); else { store.hint(res.t, false); if (view) view.refresh(); }
    };
    store.addLink = function (type, a, b) {          // a chain, a timing belt or a track, between the two parts clicked
      var part = type === 'track' ? { type: 'track', a: a, b: b } : { type: 'chain', a: a, b: b };
      if (type === 'belt') part.belt = true;
      var id, res = D.attempt(store.d, store.A, function (n) { id = D.push(n, part); });
      if (res.ok) store.apply(res, id); else { store.hint(res.t, false); if (view) view.refresh(); }
      return res;
    };
    store.toolDone = function (msg) { setTool(null); if (msg) store.hint(msg, false); };
    store.edit = function (fn, sel) {
      var res = D.attempt(store.d, store.A, fn);
      if (res.ok) store.apply(res, sel); else { store.hint(res.t, false); renderInspector(); }
      return res.ok;
    };
    store.dragStart = function () { st.base = { d: store.d, A: store.A }; st.changed = false; P.robotElec.fast = true; };
    store.dragTo = function (fn) {
      var res = D.attempt(st.base.d, st.base.A, function (n) { return fn(n, st.base.A); });
      if (res.ok) { store.d = res.design; store.A = res.A; st.changed = true; if (view) view.refresh(); renderInspector(); }
      return res;
    };
    store.dragEnd = function () { P.robotElec.fast = false; if (st.changed) { remember(st.base.d); persist(); render(); } st.base = null; };
    /* a mark on the design that moves nothing: a step that was done, a test that passed. It is not a change to undo */
    store.mark = function (fn) { var n = D.clone(store.d); fn(n); store.d = n; persist(); };
    store.select = function (id) { if (id && wirePanel.lab.full()) { store.sel = store.sel === id ? null : id; store.wire.sel = null; render(); panel.scrollTop = 0; if (store.sel) { var kp = D.find(store.d, id); if (kindOfElec(kp)) view.facePart(id); else { store.sel = null; render(); } } else wiringView(); return; } if (store.build.on) { if (id && store.build.view === 'steps') buildPanel.pick(id); return; } store.sel = id; st.confirmDel = false; st.hint = null; store.wire.flash = []; if (id) store.wire.sel = null; if (id && st.tab !== 'wiring') st.tab = null; render(); };
    /* ---------- the "Build it" tab (robot-build-ui.js) ---------- */
    /* the card of the current step back into sight, after the button at its end was pressed */
    function showCard() { var c = panel.querySelector('.rw-step'), r = c && c.getBoundingClientRect(), q = panel.getBoundingClientRect(); if (r && (r.top < q.top || r.bottom > q.bottom)) panel.scrollTop += r.top - q.top - 8; }
    function saveFile(name, text, type) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: type })); a.download = name; a.click(); }
    var buildPanel = P.robotBuildPanel(store, {
      ways: function () { return ways(); }, load: function (d, done) { replace(d); store.mark(function (n) { n.done = done; }); store.build.view = 'steps'; store.build.cur = null; render(); panel.scrollTop = 0; buildPanel.look(); },
      render: function () { render(); }, top: function () { panel.scrollTop = 0; }, card: showCard, wiring: function () { openTab('wiring'); }, file: saveFile, print: function (html, page) { paper(html, page); },
      hands: function () { openHands(); }, focus: function (ids, near) { if (view) view.focusStep(ids, near); }, face: function (id) { if (view) view.facePart(id); }, fit: function () { if (view) view.fit(); }
    });
    /* ---------- building with the hands (robot-play.js, robot-play-ui.js) ---------- */
    var hands = P.robotPlayUi ? P.robotPlayUi(store, {
      engine: function () { return view && view.play; }, thumb: function (k) { return THUMBS && THUMBS[k]; }, ui: function () { return ui; }, saveUi: function (u) { ls('pico.robot.ui', u); },
      touch: function () { return !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches); }, refresh: function () { if (view) view.refresh(); },
      closed: function () { render(); if (view) view.fit(); }, drive: function () { setDrive(true); }, real: function () { store.build.view = 'steps'; openTab('build'); }, volt: function () { openLab('power'); }
    }, stage) : null;
    /* `kind`: load this example first. Without it the design on the stage is built */
    function openHands(kind) {
      if (!hands || hands.isOpen()) return;
      if (kind && !(store.d.meta && store.d.meta.ready === kind)) { replace(kind === 'bench' ? D.bench(T) : D.wired(RB.DEFAULTS, T)); store.mark(function (n) { (n.meta = n.meta || {}).ready = kind; }); }
      if (!store.d.parts.length) return;
      if (store.drive) setDrive(false);
      if (tour && tour.isOpen()) tour.toggle();
      store.tool = null; store.sel = null; store.picking = null; store.run = false; st.tab = null; store.wire.from = null; st.wantHands = false; render();
      if (!hands.open()) st.wantHands = true;        // the 3D part is still loading: it opens as soon as it is there
    }
    function kindOfElec(p) { return P.robotElec.kindOf(p); }
    /* ---------- the wiring tab (robot-wire.js) ---------- */
    P.robotSound.use({ ui: function () { return ui; }, saveUi: function (u) { ls('pico.robot.ui', u); } });
    var wirePanel = P.robotWirePanel(store, {
      render: function () { render(); }, hint: function (t, ok) { store.hint(t, ok); }, wiring: function () { if (view) view.wiring(); },
      lab: function () { return (ls('pico.robot') || {}).lab; }, saveLab: function (x) { var cur = ls('pico.robot') || {}; cur.lab = x; ls('pico.robot', cur); },
      load: function () { start('wired'); }, top: function () { panel.scrollTop = 0; }, card: showCard, file: saveFile, print: function (html, page) { paper(html, page); },
      plate: function () { wiringView(); }, focusWire: function (id) { if (view) view.focusWire(id); }, focusPart: function (id) { if (view) { if (wirePanel.lab.full()) view.facePart(id); else view.focusPart(id); } }
    });
    store.wireLab = wirePanel.lab; store.wireScene = wirePanel.lab.scene;
    store.wireTerminal = wirePanel.terminal; store.wireClip = wirePanel.clip;
    store.wirePick = function (id) { store.wire.sel = store.wire.sel === id ? null : id; store.sel = null; if (store.wire.view === 'build' && id) store.wire.cur = id; render(); };
    /* the tab decides what the model shows: terminals to click, live wires and turning motors, or one wire at a time */
    function syncWire() {
      var W = store.wire, on = st.tab === 'wiring';
      if (W.on !== on) { if (!on && wirePanel.lab.has(W.view)) { wirePanel.lab.open('home'); W.view = 'home'; } W.on = on; W.from = null; W.via = []; W.flash = []; if (on && store.drive) setDrive(false); }
      var bon = st.tab === 'build';
      if (store.build.on !== bon) { store.build.on = bon; if (bon) { store.sel = null; if (store.tool) setTool(null); if (store.drive) setDrive(false); } }
      buildPanel.sync();
      stage.classList.toggle('rf-wiring', on || bon); stage.classList.toggle('rf-wide', bon || (on && W.view !== 'join' && !store.tool));
      var full = wirePanel.lab.full(); stage.classList.toggle('rf-lab', full); if (!(hands && hands.isOpen())) document.body.classList.toggle('rp-on', full);
      var turn = on && wirePanel.lab.has(W.view) ? wirePanel.lab.motors() || (W.view === 'power' ? P.robotElec.power(store.d, W.sw).motors : null) : null;
      store.motorDir = turn && Object.keys(turn).some(function (k) { return turn[k]; }) ? turn : null;
    }
    store.rotate = function (k, dir) {
      var id = store.sel, p = id && D.find(store.d, id), g = p && store.A.G[id];
      /* a free part and a diagonal turn in steps of 15°, on their own; everything else in quarter turns */
      if (g && !g.bad && (p.type === 'shape' || p.type === 'brace')) return store.edit(function (n) { return D.turn(n, id, k, 15 * (dir || 1)); });
      if (!g || g.bad || !(p.type === 'profile' || (p.type === 'deck' && k === 1) || (D.SLOT[p.type] && k === g.a))) return;
      /* a deck or a free part that rests on the turning profiles turns with them */
      store.edit(function (n) { return D.rotate(n, store.A, D.carried(n, store.A, id), k, dir || 1); });
    };
    /* ---------- the guided tour (robot-tour.js): its progress is kept in pico.robot, which is saved with the account ---------- */
    var tour = null;
    store.note = function (name) { if (tour) tour.note(name); };
    if (P.robotTour) tour = P.robotTour({
      store: store, st: st, D: D, T: T, esc: esc, stage: stage, view: function () { return view; },
      start: function (kind) { start(kind); },
      openTab: function (t) { st.tab = t; renderBar(); renderPanel(); },
      load: function () { return (ls('pico.robot') || {}).tour; },
      save: function (t) { var cur = ls('pico.robot') || {}; cur.tour = t; ls('pico.robot', cur); },
      rerender: function () { renderBar(); renderInspector(); }
    });
    store.camMoved = function (th, ph) { cubeEl.style.transform = 'rotateX(' + (ph - Math.PI / 2) + 'rad) rotateY(' + (-th) + 'rad)'; };
    store.hint = function (t, ok) { st.hint = t ? { t: t, ok: ok } : null; renderHint(); };
    store.measured = function (v) { st.measured = v; renderHint(); if (tour) tour.check(); };
    /* ---------- attaching, poses and the drive on the pad ---------- */
    st.pose = {}; store.pose = st.pose; store.picking = null; store.drive = false;
    store.pickDone = function (to) {
      var id = store.picking;
      store.picking = null;
      if (!to || !D.find(store.d, id)) return store.hint(null);
      store.edit(function (n) { return D.attach(n, id, to); }, id);
    };
    /* how the robot will move, from the drive train: the speed of each side in cm per second, and whether the sides are independent */
    function drivePlan() {
      var ws = store.A.drive.wheels.filter(function (w) { return w.kmh; }), side = { '-1': [], '1': [] }, zs = [];
      ws.forEach(function (w) { side[w.side].push(w); zs.push(store.A.G[w.id].c[2]); });
      if (!ws.length) return null;
      function speed(list) { return list.length ? list.reduce(function (a, w) { return a + w.kmh; }, 0) / list.length / 3.6 * 100 : 0; }
      function motors(list) { var m = {}; list.forEach(function (w) { m[w.motor] = 1; }); return Object.keys(m).sort().join(','); }
      var both = side['-1'].length && side['1'].length;
      var plan = { left: speed(side['-1']), right: speed(side['1']), track: Math.max(20, Math.max.apply(null, zs) - Math.min.apply(null, zs)), mode: !both ? 'circle' : motors(side['-1']) === motors(side['1']) ? 'straight' : 'turn' };
      /* one motor for both sides and steered wheels: the robot turns like a car. Base = the distance between the steered and the driven axle */
      var steers = store.d.parts.filter(function (p) { return p.type === 'steer' && !store.A.G[p.id].bad; });
      if (plan.mode === 'straight' && steers.length) {
        var sx = steers.reduce(function (a, p) { return a + store.A.G[p.id].c[0]; }, 0) / steers.length, wx = ws.reduce(function (a, w) { return a + store.A.G[w.id].c[0]; }, 0) / ws.length;
        if (Math.abs(sx - wx) > 5) { plan.mode = 'steer'; plan.base = Math.abs(sx - wx); plan.sgn = sx > wx ? 1 : -1; plan.max = Math.min.apply(null, steers.map(function (p) { return p.max || 30; })); }
      }
      return plan;
    }
    function setDrive(on) {
      if (!on) { if (store.drive) { store.drive = false; if (view) view.drive(null); render(); } return; }
      var plan = drivePlan();
      if (!plan) return store.hint(L.driveMsg.none, false);
      store.tool = null; store.sel = null; store.picking = null; store.drive = true;
      if (view) { view.toolChanged(); view.drive(plan); }
      /* two motors at different speeds: the robot curves, and the message says so */
      var uneven = plan.mode === 'turn' && Math.abs(plan.left - plan.right) > 0.05 * Math.max(plan.left, plan.right);
      render(); store.hint(L.driveMsg[uneven ? 'uneven' : plan.mode], true);
    }
    function setTool(type) {
      if (store.drive) setDrive(false);
      store.picking = null;
      store.tool = type ? { type: type, opts: st.opts[type] } : null;
      st.hint = null; st.measured = null;
      if (type) { store.sel = null; st.tab = null; }      // the options of the part in hand show where the drawer was
      if (view) view.toolChanged();
      render();
    }
    /* what was already built and tested stays marked when a change of the model is undone */
    function marks(d) { ['done', 'tests', 'play'].forEach(function (k) { if (store.d[k]) d[k] = store.d[k]; else delete d[k]; }); return d; }
    function undo() { if (!st.hist.length) return; store.note('undo'); st.fut.push(JSON.stringify(store.d)); setDesign(marks(JSON.parse(st.hist.pop()))); }
    function redo() { if (!st.fut.length) return; store.note('redo'); st.hist.push(JSON.stringify(store.d)); setDesign(marks(JSON.parse(st.fut.pop()))); }
    function replace(d) { remember(store.d); store.sel = null; setDesign(d); if (view) view.fit(); }

    /* ---------- toolbar, hint line ---------- */
    function renderBar() {
      var chip = function (id, label, on, dis) { return '<button type="button" class="chip' + (on ? ' on' : '') + '" id="' + id + '"' + (dis ? ' disabled' : '') + '>' + label + '</button>'; };
      var n = store.A.blocks.length + store.A.issues.length;
      bar.innerHTML = '<div class="rf-grp">' + chip('rf-tour-btn', '🎓 ' + T(L.tourS), tour && tour.isOpen()) + (hands && store.d.parts.length ? chip('rf-hands', '🛠️ ' + T(L.handsS)) : '') + (P.robotFilms ? '<button type="button" class="chip" data-film="">🎬 ' + T(B('סרטונים', 'Films')) + '</button>' : '') + (P.robotElec.hasElec(store.d) ? '<button type="button" class="chip" data-lab="1">⚡ ' + T(L.labS) + '</button>' : '') + '</div><div class="rf-grp">' +
        chip('rf-undo', '↶ ' + T(L.undo), false, !st.hist.length) + chip('rf-redo', '↷ ' + T(L.redo), false, !st.fut.length) + '<span class="rf-sep"></span>' +
        chip('rf-mirror', '⇋ ' + T(L.mirrorS)) + chip('rf-drop', '⤓ ' + T(L.dropS)) + chip('rf-measure', T(L.measure), store.tool && store.tool.type === 'measure') + '<span class="rf-sep"></span>' +
        chip('rf-run', '▶ ' + T(L.runS), store.run) + chip('rf-drive', T(L.driveS), store.drive) + chip('rf-bed', T(L.bed), store.bed) + chip('rf-person', T(L.person), store.person) + chip('rf-names', T(L.names), store.names) + '</div><div class="rf-grp">' +
        Object.keys(L.tabs).map(function (t) { return '<button type="button" class="chip' + (st.tab === t ? ' on' : '') + '" data-tab="' + t + '">' + T(L.tabs[t]) + (t === 'checks' && n ? ' <span class="rf-count">' + n + '</span>' : '') + '</button>'; }).join('') + '</div>';
      [['rf-hands', L.handsTip], ['rf-mirror', L.mirror], ['rf-drop', L.drop], ['rf-run', L.run], ['rf-person', L.personTip], ['rf-names', L.namesTip], ['rf-drive', L.driveTip]].forEach(function (q) { var b = document.getElementById(q[0]); if (b) b.title = T(q[1]); });
    }
    function renderHint() {
      var h = st.hint, t = store.tool, text, cls = '';
      if (h && h.t) { text = T(h.t); cls = h.ok ? ' ok' : ' bad'; }
      else if (t) text = T(dragT && dragT.live ? L.dragTip : L.tool[(t.type === 'chain' || t.type === 'coupling' || t.type === 'brace' || t.type === 'belt' || t.type === 'track') && view && view.chainPicked() ? t.type + '2' : t.type] || L.tool.elec);
      else if (store.build.on && store.d.parts.length) text = T(store.build.view === 'steps' ? L.stepTip : L[{ sizes: 'sizeTip', cut: 'cutTip', move: 'moveTip' }[store.build.view] || 'drillTip']);
      else if (store.wire.on && !store.sel) text = T(store.wire.view === 'join' ? L.wireTip : store.wire.view === 'power' ? L.powerTip : store.wire.view === 'meter' || store.wire.view === 'fault' ? L.meterTip : store.wire.view === 'code' ? L.codeTip : L.buildTip);
      else text = T(store.sel ? L.selTip : L.idle);
      if (st.measured && t && t.type === 'measure') text += ' ' + T(L.measured) + ': X ' + f1(st.measured[0]) + ' · Y ' + f1(st.measured[1]) + ' · Z ' + f1(st.measured[2]) + ' ' + T(L.cm);
      hintEl.hidden = !(h && h.t) && !t && !store.sel && !store.d.parts.length && !store.build.on && !store.wire.on;      // the first cards already say how to begin
      hintEl.className = 'rf-hint' + cls;
      hintEl.innerHTML = esc(text) + (t ? ' <button type="button" class="btn ghost small" id="rf-stop">' + T(L.stop) + '</button>' : '');
    }

    /* ---------- parts panel: palette, tool options, selected part ---------- */
    function usedOf(type) {                          // how many of this part are on the stage (nothing when none)
      var n = store.d.parts.filter(function (p) { return kindOf(p) === type && !store.A.G[p.id].bad; }).length;
      return n ? String(n) : '';
    }
    function num(label, path, val, step, min, max, unit) {
      return '<label class="rf-f"><span>' + T(label) + '</span><span class="rf-in"><input type="number" data-f="' + path + '" value="' + (Math.round(val * 100) / 100) + '" step="' + step + '"' + (min !== undefined ? ' min="' + min + '"' : '') + (max !== undefined ? ' max="' + max + '"' : '') + '>' + (unit ? '<i>' + T(unit) + '</i>' : '') + '</span></label>';
    }
    /* a row of choice buttons. `where` is 'opt' for the part about to be placed, 'part' for the selected one */
    function chips(label, where, key, list, cur) {
      return '<div class="rf-f"><span>' + T(label) + '</span><span class="chips" style="margin:0">' + list.map(function (q) {
        return '<button type="button" class="chip' + (String(cur) === String(q[0]) ? ' on' : '') + '" data-pick="' + where + '|' + key + '|' + q[0] + '">' + esc(typeof q[1] === 'string' ? q[1] : T(q[1])) + '</button>';
      }).join('') + '</span></div>';
    }
    /* a text field and a colour field: `path` is "opt.key" for the part about to be placed, "key" for the selected part, "meta.key" for the design */
    function text(label, path, val, max) { return '<label class="rf-f"><span>' + T(label) + '</span><span class="rf-in"><input type="text" class="rf-text" data-t="' + path + '" value="' + esc(val || '') + '" maxlength="' + (max || 40) + '"></span></label>'; }
    function colour(path, val, clear) { return '<label class="rf-f"><span>' + T(L.sf.color) + '</span><span class="rf-in"><input type="color" data-t="' + path + '" value="' + esc(/^#[0-9a-f]{6}$/i.test(val || '') ? val : SHAPE_COLOR) + '">' + (clear ? '<button type="button" class="btn ghost small" data-act="uncolor">' + T(L.sf.noColor) + '</button>' : '') + '</span></label>'; }
    function sizeFields(pre, s) { return num(L.sf.sx, pre + 's.0', s[0], 0.5, 0.2, 300, L.cm) + num(L.sf.sy, pre + 's.1', s[1], 0.5, 0.2, 300, L.cm) + num(L.sf.sz, pre + 's.2', s[2], 0.5, 0.2, 300, L.cm); }
    function axList() { return [['x', L.dirs.x], ['z', L.dirs.z], ['y', L.dirs.y]]; }
    var SEC_LIST = ['2020', '2040', '4040', '4080'].map(function (s) { return [s, s]; });
    function wideList(ax) { return ['y', 'x', 'z'].filter(function (a) { return a !== ax; }).map(function (a) { return [a, L.wides[a]]; }); }
    function secIsRect(sec) { var h = D.SECS[sec] && D.SECS[sec].h; return h && h[0] !== h[1]; }
    function defWide(ax) { return ax === 'y' ? 'x' : 'y'; }
    function wheelList() { return D.WHEELS.map(function (w) { return [w, w + '″']; }); }
    function boreList() { return Object.keys(D.BEARS).map(function (k) { return [k, D.BEARS[k].name + ' · ' + k + ' mm']; }); }
    function casterList() { return Object.keys(D.CASTERS).map(function (k) { return [k, k + ' mm']; }); }
    function motorList() { return Object.keys(D.MOTORS).map(function (k) { return [k, D.MOTORS[k].name]; }); }
    function toolOptions() {
      var t = store.tool, o, html = '';
      if (!t || !st.opts[t.type]) return '';
      o = st.opts[t.type];
      if (t.type === 'profile') {
        html = chips(L.opt.sec, 'opt', 'sec', SEC_LIST, o.sec) + num(L.opt.len, 'opt.len', o.len, 0.5, 4, 300, L.cm) + '<div class="rf-f"><span>' + T(L.opt.dir) + '</span><span class="chips" style="margin:0">' + ['x', 'z', 'y'].map(function (a) { return '<button type="button" class="chip' + (o.ax === a ? ' on' : '') + '" data-ax="' + a + '">' + T(L.dirs[a]) + '</button>'; }).join('') + '</span></div>';
        if (secIsRect(o.sec)) html += chips(L.opt.wide, 'opt', 'wide', wideList(o.ax), o.wide && o.wide !== o.ax ? o.wide : defWide(o.ax));
      }
      if (t.type === 'cube') html = chips(L.opt.sec, 'opt', 'sec', [['2020', '2020'], ['4040', '4040']], o.sec);
      if (t.type === 'plate') html = num(L.opt.la, 'opt.la', o.la, 1, 4, 150, L.cm) + num(L.opt.lt, 'opt.lt', o.lt, 1, 4, 150, L.cm);
      if (t.type === 'wheel') html = chips(L.opt.wheelD, 'opt', 'd', wheelList(), o.d);
      if (t.type === 'caster') html = chips(L.opt.casterD, 'opt', 'd', casterList(), o.d);
      if (t.type === 'motor') html = chips(L.opt.model, 'opt', 'model', motorList(), o.model);
      if (t.type === 'shaft') html = num(L.opt.len, 'opt.len', o.len, 0.5, 6, 100, L.cm);
      if (t.type === 'sprocket') html = num(L.opt.teeth, 'opt.n', o.n, 1, 9, 45);
      if (t.type === 'pulley') html = num(L.teethPul, 'opt.n', o.n, 1, 12, 72);
      if (t.type === 'bearing') html = chips(L.bore, 'opt', 'dia', boreList(), o.dia);
      if (t.type === 'steer') html = chips(L.opt.casterD, 'opt', 'd', casterList(), o.d) + num(L.maxAng, 'opt.max', o.max, 5, 5, 60, L.deg);
      if (t.type === 'arm' || t.type === 'grip') html = text(L.sf.name, 'opt.name', o.name) + sizeFields('opt.', o.s) + num(L.sf.kg, 'opt.kg', o.kg || 0, 0.1, 0, 500, L.kgU) + colour('opt.color', o.color);
      if (t.type === 'deck') html = num(L.opt.lx, 'opt.lx', o.lx, 1, 10, 200, L.cm) + num(L.opt.lz, 'opt.lz', o.lz, 1, 10, 200, L.cm) + num(L.opt.crates, 'opt.crates', o.crates, 1, 0, 4);
      if (t.type === 'brace') html = chips(L.opt.sec, 'opt', 'sec', [['2020', '2020'], ['4040', '4040']], o.sec);
      if (t.type === 'box' || t.type === 'panel') html = text(L.sf.name, 'opt.name', o.name) + sizeFields('opt.', o.s) + num(L.sf.kg, 'opt.kg', o.kg || 0, 0.1, 0, 500, L.kgU) + colour('opt.color', o.color);
      if (t.type === 'cyl') html = text(L.sf.name, 'opt.name', o.name) + num(L.sf.d, 'opt.d', o.d, 0.5, 0.2, 300, L.cm) + num(L.sf.len, 'opt.len', o.len, 0.5, 0.2, 300, L.cm) + chips(L.sf.ax, 'opt', 'ax', axList(), o.ax) + num(L.sf.kg, 'opt.kg', o.kg || 0, 0.1, 0, 500, L.kgU) + colour('opt.color', o.color);
      if (t.type === 'label') html = text(L.sf.text, 'opt.text', o.text);
      return '<div class="card rf-opts">' + html + '</div>';
    }
    function faceButtons(g, p) {
      var pg = store.A.G[p.on.id];
      return '<div class="rf-f"><span>' + T(L.face) + '</span><span class="chips" style="margin:0">' + ['+y', '-y', '+x', '-x', '+z', '-z'].filter(function (f) { return D.face(f).k !== pg.ax; }).map(function (f) {
        return '<button type="button" class="chip' + (p.on.f === f ? ' on' : '') + '" data-face="' + f + '">' + T(L.faces[f]) + '</button>';
      }).join('') + '</span></div>';
    }
    /* what a part is called in the lists: the name the student gave it, or the name of its kind */
    function partName(p) { var tile = PALETTE.filter(function (q) { return q[1] === kindOf(p); })[0]; return p.name || (tile ? T(tile[2]) : p.type); }
    /* motion: what the part is attached to, and whether it turns on a hinge or slides on a rail */
    function motionHtml(p) {
      var j = p.joint, par = p.par && D.find(store.d, p.par), kind = j ? j.t : 'none', unit = kind === 'slide' ? L.cm : L.deg;
      var html = '<div class="rf-own"><b>' + T(L.mo.h) + '</b><div class="rf-f"><span>' + (par ? T(L.mo.par) + ': <b>' + esc(partName(par)) + '</b>' : T(L.mo.noPar)) + '</span><span class="rf-in">' +
        (par ? '<button type="button" class="btn ghost small" data-act="detach">' + T(L.mo.detach) + '</button>' : '') + '<button type="button" class="btn ghost small" data-act="attach">' + T(L.mo.attach) + '</button></span></div>' +
        chips(L.mo.kind, 'joint', 't', ['none', 'hinge', 'slide'].map(function (k) { return [k, L.mo.kinds[k]]; }), kind);
      if (j) {
        html += chips(kind === 'slide' ? L.mo.axS : L.mo.ax, 'joint', 'ax', [['x', 'X'], ['y', 'Y'], ['z', 'Z']], j.ax || 'y') +
          num(L.mo.lo, 'joint.lo', +j.lo || 0, kind === 'slide' ? 1 : 15, kind === 'slide' ? -300 : -360, 0, unit) + num(L.mo.hi, 'joint.hi', +j.hi || 0, kind === 'slide' ? 1 : 15, 0, kind === 'slide' ? 300 : 360, unit);
        if (kind === 'hinge') html += chips(L.mo.piv, 'joint', 'piv', ['c', '-x', '+x', '-y', '+y', '-z', '+z'].map(function (k) { return [k, L.mo.pivs[k]]; }), j.piv || 'c');
        html += '<label class="rf-f"><span>' + T(L.mo.pose) + '</span><span class="rf-in"><input type="range" class="rf-pose" data-pose="' + p.id + '" min="' + (+j.lo || 0) + '" max="' + (+j.hi || 0) + '" step="' + (kind === 'slide' ? 0.5 : 1) + '" value="' + (st.pose[p.id] || 0) + '"></span></label>';
      }
      return html + '<p class="muted" style="font-size:.82rem;margin:4px 0 0">' + T(L.mo.tip) + '</p></div>';
    }
    function inspectorHtml() {
      var id = store.sel, p = id && D.find(store.d, id), g = p && store.A.G[id], html, acts = '';
      if (!p || !g) return '<p class="muted">' + T(L.none) + '</p>';
      var kind = kindOf(p), name = PALETTE.filter(function (q) { return q[1] === kind; })[0][2], ek = p.type === 'elec' && P.robotElec.KINDS[kind], info = ek ? { role: ek.role, to: B('', '') } : XINFO[kind] || RB.PARTS[INFO[p.type]];
      if (ek) name = ek.name;
      html = '<h3>' + esc(p.name || T(name)) + (p.type === 'profile' ? ' <span class="ltr">' + D.secOf(p) + '</span>' : '') + (p.name ? ' <small class="muted">' + esc(T(name)) + '</small>' : '') + '</h3>';
      if (g.bad) return html + '<p class="callout">' + esc(T(D.MSG[g.bad])) + '</p><div class="rf-acts"><button type="button" class="btn ghost small" data-act="del">' + T(L.del) + '</button></div>';
      var rotB = function (axes, label) { return '<div class="rf-f"><span>' + T(L.rot) + '</span><span class="chips" style="margin:0">' + axes.map(function (k) { return '<button type="button" class="chip" data-rot="' + k + '">↻ ' + T(label || L.rotAx[k]) + '</button>'; }).join('') + '</span></div>'; };
      if (p.type === 'profile' && p.cube) html += chips(L.opt.sec, 'part', 'sec', [['2020', '2020'], ['4040', '4040']], D.secOf(p)) + num(L.f.x, 'p.0', p.p[0], 0.5) + num(L.f.y, 'p.1', p.p[1], 0.5, 0) + num(L.f.z, 'p.2', p.p[2], 0.5);
      else if (p.type === 'profile') {
        html += chips(L.opt.sec, 'part', 'sec', SEC_LIST, D.secOf(p));
        if (secIsRect(D.secOf(p))) html += chips(L.opt.wide, 'part', 'wide', wideList(p.ax), p.wide && p.wide !== p.ax ? p.wide : defWide(p.ax));
        html += num(L.f.len, 'len', p.len, 0.5, 4, 300, L.cm) + num(L.f.x, 'p.0', p.p[0], 0.5) + num(L.f.y, 'p.1', p.p[1], 0.5, 0) + num(L.f.z, 'p.2', p.p[2], 0.5) + rotB([0, 1, 2]);
      }
      else if (p.type === 'shape') {
        html += (p.kind === 'cyl' ? num(L.sf.d, 'd', p.d, 0.5, 0.2, 300, L.cm) + num(L.sf.len, 'len', p.len, 0.5, 0.2, 300, L.cm) + chips(L.sf.ax, 'part', 'ax', axList(), p.ax || 'y') : sizeFields('', p.s)) +
          num(L.f.x, 'p.0', p.p[0], 0.5) + num(L.f.y, 'p.1', p.p[1], 0.5, 0) + num(L.f.z, 'p.2', p.p[2], 0.5) + num(L.sf.kg, 'kg', p.kg || 0, 0.1, 0, 500, L.kgU) +
          '<div class="rf-f"><span>' + T(L.rot15) + '</span><span class="chips" style="margin:0">' + [0, 1, 2].map(function (k) { return '<button type="button" class="chip" data-rot="' + k + '">↻ ' + T(L.rotAx[k]) + '</button>'; }).join('') + '</span></div>' +
          num(L.ang.rx, 'ang.0', (p.rot || [0, 0, 0])[0], 15, -180, 180, L.deg) + num(L.ang.ry, 'ang.1', (p.rot || [0, 0, 0])[1], 15, -180, 180, L.deg) + num(L.ang.rz, 'ang.2', (p.rot || [0, 0, 0])[2], 15, -180, 180, L.deg);
      }
      else if (p.type === 'brace' && p.a) {          // joined to two profiles: its ends slide along them, and the rest follows
        var jd = g.dir, jrun = Math.hypot(jd[0], jd[2]) * g.len;
        html += chips(L.opt.sec, 'part', 'sec', [['2020', '2020'], ['4040', '4040']], p.sec === '2020' ? '2020' : '4040') +
          '<p>' + T(L.f.len) + ' <b class="ltr">' + f1(g.len) + '</b> ' + T(L.cm) + ' · ' + T(L.ang.pitch) + ' <b class="ltr">' + f1(Math.asin(Math.min(1, Math.abs(jd[1]))) * 180 / Math.PI) + '°</b></p>' +
          num(L.endA, 'ea.s', p.ea.s || 0, 0.5, undefined, undefined, L.cm) + num(L.endB, 'eb.s', p.eb.s || 0, 0.5, undefined, undefined, L.cm) +
          '<p class="muted rf-role">' + T(L.joins) + ' ' + T(L.rise) + ' <span class="ltr">' + f1(Math.abs(jd[1]) * g.len) + '</span> ' + T(L.cm) + ' ' + T(L.over) + ' <span class="ltr">' + f1(jrun) + '</span> ' + T(L.cm) + '.</p>';
      }
      else if (p.type === 'brace') {
        var bd = D.braceDir(p), run = Math.hypot(bd[0], bd[2]) * p.len;
        html += chips(L.opt.sec, 'part', 'sec', [['2020', '2020'], ['4040', '4040']], p.sec === '2020' ? '2020' : '4040') + num(L.f.len, 'len', p.len, 0.5, 4, 300, L.cm) +
          num(L.ang.pitch, 'ang.pitch', p.pitch || 0, 15, -90, 90, L.deg) + num(L.ang.yaw, 'ang.yaw', p.yaw || 0, 15, 0, 360, L.deg) +
          num(L.f.x, 'p.0', p.p[0], 0.5) + num(L.f.y, 'p.1', p.p[1], 0.5, 0) + num(L.f.z, 'p.2', p.p[2], 0.5) +
          '<div class="rf-f"><span>' + T(L.rot15) + '</span><span class="chips" style="margin:0"><button type="button" class="chip" data-rot="1">↻ ' + T(L.swing) + '</button><button type="button" class="chip" data-rot="2">↗ ' + T(L.tilt) + '</button></span></div>' +
          '<p class="muted rf-role">' + T(L.rise) + ' <span class="ltr">' + f1(Math.abs(bd[1]) * p.len) + '</span> ' + T(L.cm) + ' ' + T(L.over) + ' <span class="ltr">' + f1(run) + '</span> ' + T(L.cm) + '</p>';
      }
      else if (p.type === 'label') html += text(L.sf.text, 'text', p.text, 60) + num(L.f.x, 'p.0', p.p[0], 0.5) + num(L.f.y, 'p.1', p.p[1], 0.5, 0) + num(L.f.z, 'p.2', p.p[2], 0.5);
      else if (p.type === 'deck') html += num(L.f.lx, 'lx', p.lx, 1, 10, 200, L.cm) + num(L.f.lz, 'lz', p.lz, 1, 10, 200, L.cm) + num(L.f.crates, 'crates', p.crates, 1, 0, 4) + num(L.f.x, 'p.0', p.p[0], 0.5) + num(L.f.z, 'p.2', p.p[2], 0.5) + rotB([1]);
      else if (D.SLOT[p.type]) {
        html += num(L.f.s, 'on.s', p.on.s, 0.5, undefined, undefined, L.cm) + rotB([g.a], L.rotProf);
        if (p.type === 'bearing') html += chips(L.bore, 'part', 'dia', boreList(), p.dia || 20);
        if (p.type === 'steer') html += chips(L.opt.casterD, 'part', 'd', casterList(), p.d || 100) + num(L.maxAng, 'max', p.max || 30, 5, 5, 60, L.deg);
        if (p.type === 'motor' || p.type === 'bearing' || p.type === 'caster' || p.type === 'steer') html += num(L.f.lift, 'lift', p.lift || 0, 0.1, 0, 8, L.cm);
        if (p.type === 'motor') { html += chips(L.opt.model, 'part', 'model', motorList(), p.model || 'my1016') + num(L.f.u, 'u', p.u || 0, 0.1, -15, 15, L.cm); acts += '<button type="button" class="btn ghost small" data-act="flipOut">' + T(L.flip) + '</button>'; }
        if (p.type === 'caster') html += chips(L.opt.casterD, 'part', 'd', casterList(), p.d || 100);
        if (p.type === 'plate') html += num(L.opt.la, 'la', p.la, 1, 4, 150, L.cm) + num(L.opt.lt, 'lt', p.lt, 1, 4, 150, L.cm) + num(L.f.v, 'v', p.v || 0, 0.5, undefined, undefined, L.cm);
        if (p.type === 'battery' && p.real) html += chips(P.robotWireText.model, 'part', 'real', [['page', '192 × 162 × 171'], ['data', '213 × 138 × 229']], p.real) + '<p class="muted rf-role">' + T(L.batNote) + '</p>';
        if (p.type === 'battery' || p.type === 'control' || p.type === 'elec') { html += num(L.f.v, 'v', p.v || 0, 0.5, undefined, undefined, L.cm); acts += '<button type="button" class="btn ghost small" data-act="turn">' + T(L.turn) + '</button>'; }
        html += faceButtons(g, p);
      } else if (p.type === 'shaft') html += '<p class="muted rf-role">' + T(L.bore) + ': <b class="ltr">' + (g.bore || 20) + ' mm</b> · ' + T(L.boreOf) + '</p>' + num(L.f.len, 'len', p.len, 0.5, 6, 100, L.cm) + (g.coup ? '' : num(L.f.sShaft, 'on.s', p.on.s, 0.5, undefined, undefined, L.cm));
      else if (p.type === 'sprocket') {
        html += (p.pulley ? num(L.teethPul, 'n', p.n, 1, 12, 72) : num(L.f.n, 'n', p.n, 1, 9, 45)) + (store.A.G[p.on.id].type === 'shaft' ? num(L.f.sSpr, 'on.s', p.on.s, 0.1, undefined, undefined, L.cm) : '') +
          '<p class="muted">' + T(L.pitch) + ': <b class="ltr">' + f1(g.rp * 20) + '</b> ' + T(L.mm) + '</p>';
      } else if (p.type === 'wheel') { html += chips(L.opt.wheelD, 'part', 'd', wheelList(), p.d || 12); acts += '<button type="button" class="btn ghost small" data-act="flipEnd">' + T(L.otherEnd) + '</button>'; }
      else if (p.type === 'coupling') html += '<p>' + T(L.coupInfo) + '</p>';
      else if (p.type === 'idler') acts += '<button type="button" class="btn ghost small" data-act="flipSpan">' + T(L.otherSpan) + '</button>';
      else if (p.type === 'chain' && g.isBelt) html += '<p><b class="ltr">' + g.n + '</b> ' + T(L.teethW) + ' · ' + T(L.beltLen) + ' <b class="ltr">' + f1(g.n * g.pitch) + '</b> ' + T(L.cm) + ' · ' + T(L.slack) + ' <b class="ltr">' + f1(g.slack * 10) + '</b> ' + T(L.mm) + '</p><p>' + T(L.ratio) + ': <b class="ltr">' + g.A.n + ' : ' + g.B.n + '</b></p>';
      else if (p.type === 'track') html += '<p>' + T(L.trackLen) + ' <b class="ltr">' + f1(g.belt.len) + '</b> ' + T(L.cm) + '</p>';
      else if (p.type === 'chain') {
        html += '<p><b class="ltr">' + g.n + '</b> ' + T(L.links) + ' · ' + T(L.chainLen) + ' <b class="ltr">' + f1(g.n * RB.PITCH) + '</b> ' + T(L.cm) + ' · ' + T(L.slack) + ' <b class="ltr">' + f1(g.slack * 10) + '</b> ' + T(L.mm) + '</p>' +
          '<p>' + T(L.ratio) + ': <b class="ltr">' + g.A.n + ' : ' + g.B.n + '</b></p>';
        acts += '<button type="button" class="btn ghost small" data-act="tension">' + T(L.tension) + '</button>';
      }
      /* the facts of the model that was chosen, not of the default one */
      if (p.type === 'motor') { var mo = D.motorOf(p); html += '<p class="muted rf-role"><b>' + esc(T(mo.name)) + '</b><br>' + T(L.motorFacts) + ' <span class="ltr">' + mo.rpm + '</span> ' + T(L.rpm) + ' · ' + T(L.watt) + ' <span class="ltr">' + mo.w + ' W</span> · ' + T(L.volt) + ' <span class="ltr">' + mo.v + ' V</span> · <span class="ltr">' + f1(mo.kg) + '</span> ' + T(L.kg) + '</p>'; }
      if (p.type === 'wheel') { var wr = D.wheelR(p); html += '<p class="muted rf-role">' + T(L.wheelFacts) + ' <span class="ltr">' + f1(wr * 2) + '</span> ' + T(L.cm) + ' · ' + T(L.perTurn) + ' <span class="ltr">' + f1(2 * Math.PI * wr) + '</span> ' + T(L.cm) + '</p>'; }
      if (info && !(p.type === 'motor' && p.model && p.model !== 'my1016')) html += '<p class="muted rf-role">' + esc(T(info.role)) + ' ' + esc(T(info.to)) + '</p>';
      if (P.robotFilms) html += P.robotFilms.btns(P.robotFilms.of(p.type === 'elec' ? p.kind : p.type), 2);
      if (p.p) html += motionHtml(p);
      /* what the student adds to any part: a name, a note and a colour */
      if (p.type !== 'label') html += '<div class="rf-own">' + text(L.sf.name, 'name', p.name) + text(L.sf.note, 'note', p.note, 120) + colour('color', p.color, !!p.color && p.type !== 'shape') + '</div>';
      var deps = D.dependents(store.d, id).length;
      if (st.confirmDel) acts = '<span class="rf-ask">' + deps + ' ' + T(L.delAsk) + '.</span><button type="button" class="btn small" data-act="delAll">' + T(L.delAll) + '</button><button type="button" class="btn ghost small" data-act="delNo">' + T(L.cancel) + '</button>';
      else acts += (p.type === 'profile' || p.type === 'shape' || p.type === 'label' || (p.type === 'brace' && !p.a) ? '<button type="button" class="btn ghost small" data-act="copy" title="Ctrl+D">' + T(L.copy) + '</button>' : '') + (st.opts[p.type] || D.SLOT[p.type] || p.type === 'wheel' || p.type === 'bracket' ? '<button type="button" class="btn ghost small" data-act="dup">' + T(L.dup) + '</button>' : '') + '<button type="button" class="btn ghost small" data-act="del">' + T(L.del) + '</button>';
      return html + '<div class="rf-acts">' + acts + '</div>';
    }
    /* the ways in: building with the hands comes first, for someone who has never built anything */
    function ways() {
      var volt = '<button type="button" class="rf-way" data-lab="1"><i>⚡</i><span><b>' + T(L.wayLab) + '</b><small>' + T(L.wayLabT) + '</small></span></button>';
      return '<div class="rf-ways">' + [['robot', '🤖', L.wayRobot, L.wayRobotT, ' main'], ['bench', '🔧', L.wayBench, L.wayBenchT, '']].map(function (q) { return '<button type="button" class="rf-way' + q[4] + '" data-hands="' + q[0] + '"><i>' + q[1] + '</i><span><b>' + T(q[2]) + '</b><small>' + T(q[3]) + '</small></span></button>'; }).join('') + volt + (P.robotFilms ? '<button type="button" class="rf-way" data-film=""><i>🎬</i><span><b>' + T(P.robotFilms.text.lib) + '</b><small>' + T(P.robotFilms.text.way) + '</small></span></button>' : '') + '</div>';
    }
    function startButtons() { return '<div class="rf-acts">' + [['wired', L.startWired], ['bench', L.startBench], ['robot', L.startRobot], ['frame', L.startFrame], ['empty', L.startEmpty]].map(function (q, i) { return '<button type="button" class="btn small' + (i ? ' ghost' : '') + '" data-start="' + q[0] + '">' + T(q[1]) + '</button>'; }).join('') + '</div>'; }
    /* the small panel beside the model: the selected part, the options of the part being placed, or the first steps */
    function renderInspector() {
      var cur = store.tool && store.tool.type, html = '';
      if (!st.tab) {
        if (cur && st.opts[cur]) html = toolOptions();
        else if (store.sel) html = '<div class="rf-insp" id="rf-insp">' + inspectorHtml() + '</div>';
        else if (!store.d.parts.length && !cur) html = '<b>' + T(L.waysH) + '</b>' + ways() + '<b>' + T(L.freeH) + '</b>' + (tour && !tour.isOpen() ? '<div class="rf-tour-invite"><b>🎓 ' + T(L.tourH) + '</b><p>' + T(L.tourLead) + '</p><button type="button" class="btn small" id="rf-tour-start">' + T(L.tourGo) + '</button></div>' : '') + '<b>' + T(L.tipsH) + '</b><ol class="rf-tips">' + L.tips.map(function (t) { return '<li>' + esc(T(t)) + '</li>'; }).join('') + '</ol>' + startButtons();
      }
      inspBox.hidden = !html; inspBox.innerHTML = html;
    }
    /* the parts box: a picture of each part, to drag onto the model */
    function renderParts() {
      var cur = store.tool && store.tool.type, html = '<div class="rf-parts-head"><b>' + T(L.box) + '</b><small>' + T(L.boxTip) + '</small></div><div class="rf-parts-body">';
      Object.keys(L.groups).forEach(function (gk) {
        html += '<div class="rf-group"><div class="eyebrow">' + T(L.groups[gk]) + '</div><div class="rf-pal">' + PALETTE.filter(function (q) { return q[0] === gk; }).map(function (q) {
          var u = usedOf(q[1]), img = THUMBS && THUMBS[q[1]];
          return '<button type="button" class="rf-tile' + (cur === q[1] ? ' on' : '') + '" data-tool="' + q[1] + '" title="' + esc(T(q[2])) + '">' + (img ? '<img src="' + img + '" alt="" draggable="false">' : '<span class="rf-noimg"></span>') +
            '<b>' + esc(T(q[2])) + '</b>' + (u ? '<small class="ltr">' + u + '</small>' : '') + '</button>';
        }).join('') + '</div></div>';
      });
      partsEl.innerHTML = html + '</div>';
    }

    /* ---------- what is missing ---------- */
    /* a free concept is not measured by the goals of the farm robot */
    function isFree() { return !!(store.d.meta && store.d.meta.goal === 'free'); }
    function missions() { var free = isFree(), wheels = store.d.parts.some(function (p) { return p.type === 'wheel' || p.type === 'caster' || p.type === 'steer'; }); return store.A.missions.filter(function (m) { return !(free && m.farm) && (wheels || !m.wheels); }); }
    function checksPanel() {
      var A = store.A, list = A.blocks.map(function (b) { return { lvl: 'err', key: b.key, t: b.t, ids: b.ids }; }).concat(A.issues);
      list.sort(function (a, b) { return (a.lvl === 'err' ? 0 : 1) - (b.lvl === 'err' ? 0 : 1); });
      var free = isFree();
      panel.innerHTML = '<h3>' + T(L.goalH) + '</h3><div class="chips" style="margin:0 0 6px">' + ['farm', 'free'].map(function (gk) { return '<button type="button" class="chip' + ((gk === 'free') === free ? ' on' : '') + '" data-goal="' + gk + '">' + T(L.goals[gk]) + '</button>'; }).join('') + '</div>' +
        (free ? '<p class="muted" style="font-size:.85rem">' + T(L.goalFree) + '</p>' : '') +
        '<h3>' + T(L.missionsH) + '</h3><div class="card"><ul class="checks">' + missions().map(function (m) {
        return '<li class="ck ' + (m.ok ? 'ok' : 'todo') + '"><span class="ck-dot"></span><span>' + esc(T(m.t)) + '</span></li>';
      }).join('') + '</ul></div><h3>' + T(L.problemsH) + (list.length ? ' (' + list.length + ')' : '') + '</h3><div class="card">' +
        (!store.d.parts.length ? '<p class="muted">' + T(L.emptyStage) + '</p>' : !list.length ? '<p class="expect" style="margin:0">' + T(L.allGood) + '</p>' :
          '<ul class="checks">' + list.map(function (c, i) {
            return '<li class="ck ' + c.lvl + '"><span class="ck-dot"></span><span>' + esc(T(c.t)) + (c.ids.length ? ' <button type="button" class="btn ghost small rf-show" data-issue="' + i + '">' + T(L.show) + '</button>' : '') +
              (L.why[c.key] ? '<small class="muted rf-why"><b>' + T(L.whyW) + ':</b> ' + esc(T(L.why[c.key])) + '</small>' : '') + '</span></li>';
          }).join('') + '</ul>') + '</div>';
      panel._list = list;
    }

    /* ---------- the drive train ---------- */
    function drivePanel() {
      var A = store.A, dr = A.drive, html = '<h3>' + T(L.driveH) + '</h3><p>' + T(L.driveLead) + '</p>';
      function node(n) {
        var kmh = n.kmh || 0;
        var h = '<div class="rf-node ' + n.type + '" data-sel="' + n.id + '"><b>' + T(n.type === 'motor' ? L.motor : L.shaft) + '</b> <span class="ltr">' + f1(n.rpm) + '</span> ' + T(L.rpm) +
          (n.type === 'shaft' ? ' · ' + T(L.torque) + ' <span class="ltr">×' + f2((n.mrpm || RB.MOTOR_RPM) / n.rpm) + '</span>' : '') +
          (n.wheels ? ' · ' + n.wheels + ' ' + T(L.wheelsN) + ' · <b class="ltr">' + f1(kmh) + '</b> ' + T(L.kmh) : '') + '</div>';
        n.sprockets.forEach(function (s) {
          if (s.to) h += '<div class="rf-link"><span class="rf-gear" data-sel="' + s.id + '">⚙ ' + s.n + '</span><span class="rf-ch" data-sel="' + s.chain + '">' + T(L.chainW) + ' · ' + s.links + ' ' + T(L.links) + '</span><span class="rf-gear">⚙ ' + s.toN + '</span><small class="ltr">' + s.n + ':' + s.toN + ' = ×' + f2(s.n / s.toN) + '</small></div><div class="rf-sub">' + node(s.to) + '</div>';
          else if (!s.chain) h += '<div class="rf-link"><span class="rf-gear" data-sel="' + s.id + '">⚙ ' + s.n + '</span><small>' + T(L.noChain) + '</small></div>';
        });
        (n.coups || []).forEach(function (c) { h += '<div class="rf-link"><span class="rf-ch" data-sel="' + c.id + '">⊕ ' + T(L.coupW) + '</span><small class="ltr">1:1</small></div><div class="rf-sub">' + node(c.to) + '</div>'; });
        return h;
      }
      if (!dr.trains.length) html += '<p class="callout">' + T(L.noMotor) + '</p>';
      dr.trains.forEach(function (t) { html += '<div class="card rf-train">' + node(t) + '</div>'; });
      var idle = Object.keys(dr.bodies).filter(function (id) { return dr.bodies[id].type === 'shaft' && dr.bodies[id].rpm === null; });
      if (idle.length) html += '<p class="muted">' + T(L.undriven) + ': <b>' + idle.length + '</b></p>';
      var ms = Object.keys(dr.motors);
      if (ms.length) {
        html += '<h3>' + T(L.resH) + '</h3><div class="card tbl-wrap" style="padding:8px 12px"><table class="tbl"><thead><tr><th>' + T(L.perMotor) + '</th><th>' + T(L.speed) + '</th><th>' + T(L.wheelTq) + '</th><th>' + T(L.push) + '</th></tr></thead><tbody>' +
          ms.map(function (id, i) { var m = dr.motors[id]; return '<tr data-sel="' + id + '"><td>' + T(L.motor) + ' ' + (i + 1) + '</td><td class="ltr"><b>' + f1(m.kmh) + '</b> km/h</td><td class="ltr">' + f1(m.torque) + ' N·m</td><td class="ltr">' + Math.round(m.newton) + ' N ≈ ' + Math.round(m.kgf) + ' kg</td></tr>'; }).join('') +
          '</tbody></table></div><p class="muted" style="font-size:.85rem">' + T(L.pushNote) + '</p>';
      }
      panel.innerHTML = html;
    }

    /* ---------- lists ---------- */
    function listsHtml() {
      var A = store.A, bm = A.bom, chains = store.d.parts.filter(function (p) { return p.type === 'chain' && !A.G[p.id].bad; });
      var html = '<h3>' + T(L.bomH) + '</h3><div class="card tbl-wrap" style="padding:8px 12px"><table class="tbl rf-bom"><thead><tr><th>' + T(L.part) + '</th><th>' + T(L.usedC) + '</th></tr></thead><tbody>' +
        bm.rows.filter(function (r) { return r.used > 0; }).map(function (r) {
          var u = r.unit ? ' ' + r.unit : '', q = function (v) { return r.unit ? f2(v) : String(v); };
          return '<tr><td>' + esc(T(r.name)) + (r.note ? '<br><small class="muted">' + esc(T(r.note)) + '</small>' : '') + '</td><td class="ltr">' + q(r.used) + u + '</td></tr>';
        }).join('') + '</tbody></table></div>';
      html += '<h3>' + T(L.cutsH) + '</h3><div class="card tbl-wrap" style="padding:8px 12px"><table class="tbl"><tbody>' + bm.cuts.map(function (c) { return '<tr><td class="ltr"><b>' + c.n + ' × ' + f1(c.len) + '</b> ' + T(L.cm) + ' <span class="muted">(' + c.sec + ')</span></td></tr>'; }).join('') +
        '<tr><td><b>' + T(L.total) + ': <span class="ltr">' + f2(bm.profile / 100) + ' m</span></b></td></tr></tbody></table></div>';
      if (chains.length) html += '<h3>' + T(L.chainsH) + '</h3><div class="card tbl-wrap" style="padding:8px 12px"><table class="tbl"><tbody>' + chains.map(function (p) {
        var g = A.G[p.id];
        return '<tr><td class="ltr">⚙ ' + g.A.n + ' → ⚙ ' + g.B.n + '</td><td><b class="ltr">' + g.n + '</b> ' + T(L.links) + '</td><td class="ltr">' + f1(g.n * RB.PITCH) + ' cm</td></tr>';
      }).join('') + '</tbody></table></div>';
      html += '<h3>' + T(L.weightH) + '</h3><p><b class="ltr">' + f1(A.stand.kg) + '</b> ' + T(L.kg) + ' · ' + T(L.comH) + ': <b class="ltr">' + f1(A.stand.com[1]) + '</b> ' + T(L.cm) + '</p><p class="muted" style="font-size:.85rem">' + T(L.weightNote) + '</p>';
      return html;
    }
    function listsPanel() { panel.innerHTML = '<button type="button" class="btn" id="rf-sheet-open">' + T(L.sheet) + '</button>' + listsHtml() + wirePanel.buy(); }
    function driveTableHtml() {
      var dr = store.A.drive, ms = Object.keys(dr.motors);
      return ms.length ? '<h3>' + T(L.tabs.drive) + '</h3><table class="tbl"><tbody>' + ms.map(function (id, i) { var m = dr.motors[id]; return '<tr><td>' + T(L.motor) + ' ' + (i + 1) + '</td><td class="ltr">' + f1(m.kmh) + ' km/h</td><td class="ltr">×' + f2(1 / m.ratio) + ' ' + T(L.torque) + '</td><td>' + m.wheels + ' ' + T(L.wheelsN) + '</td></tr>'; }).join('') + '</tbody></table>' : '';
    }
    /* the names and notes the students wrote on their parts, for the build sheet */
    function notesHtml() {
      var rows = store.d.parts.filter(function (p) { return (p.name || p.note) && !store.A.G[p.id].bad; });
      if (!rows.length) return '';
      return '<h3>' + T(L.partNotesH) + '</h3><ul>' + rows.map(function (p) {
        var base = PALETTE.filter(function (q) { return q[1] === kindOf(p); })[0][2];
        return '<li><b>' + esc(p.name || T(base)) + '</b>' + (p.name ? ' (' + esc(T(base)) + ')' : '') + (p.note ? ': ' + esc(p.note) : '') + '</li>';
      }).join('') + '</ul>';
    }
    function openSheet() {
      store.note('sheet');
      var old = document.getElementById('rf-sheet'), img = view ? view.snapshot() : '', meta = store.d.meta || {};
      if (old) old.remove();
      var sh = document.createElement('div');
      sh.id = 'rf-sheet'; sh.className = 'rf-sheet';
      sh.innerHTML = '<div class="rf-sheet-in"><div class="rf-sheet-bar"><button type="button" class="btn" id="rf-print">' + T(L.print) + '</button><button type="button" class="btn ghost" id="rf-sheet-close">' + T(L.close) + '</button></div>' +
        '<h1>' + (meta.name ? esc(meta.name) : T(L.sheetH)) + '</h1>' + (meta.by ? '<p><b>' + T(L.byW) + ':</b> ' + esc(meta.by) + '</p>' : '') + (meta.notes ? '<p>' + esc(meta.notes) + '</p>' : '') +
        '<p class="muted">' + new Date().toLocaleDateString() + ' · ' + T(L.sheetNote) + '</p>' + (img ? '<img src="' + img + '" alt="">' : '') + notesHtml() +
        '<h3>' + T(L.missionsH) + '</h3><ul>' + missions().map(function (m) { return '<li>' + (m.ok ? '✔ ' : '✘ ') + esc(T(m.t)) + '</li>'; }).join('') + '</ul>' + driveTableHtml() + listsHtml() + (store.d.parts.length ? buildPanel.sheet() : '') + wirePanel.sheet() + '</div>';
      openPaper(sh);
    }
    function openPaper(sh, page) {
      var css = null;
      document.body.appendChild(sh); document.body.classList.add('rf-print');
      if (page) { css = document.createElement('style'); css.textContent = '@media print { @page { size: ' + page + '; margin: 0; } }'; document.head.appendChild(css); }
      sh.addEventListener('click', function (e) {
        if (e.target.id === 'rf-print') window.print();
        if (e.target.id === 'rf-sheet-close') { sh.remove(); if (css) css.remove(); document.body.classList.remove('rf-print'); }
      });
    }
    /* pages that must come out at full size: the drilling template and the labels of the wires */
    function paper(html, page) {
      var old = document.getElementById('rf-sheet'), sh = document.createElement('div');
      if (old) old.remove();
      sh.id = 'rf-sheet'; sh.className = 'rf-sheet rb-paper';
      sh.innerHTML = '<div class="rf-sheet-bar"><button type="button" class="btn" id="rf-print">' + T(L.print) + '</button><button type="button" class="btn ghost" id="rf-sheet-close">' + T(L.close) + '</button></div>' + html;
      openPaper(sh, page);
    }

    /* ---------- saving ---------- */
    function savePanel() {
      var all = ls('pico.robot.designs') || {}, names = Object.keys(all), meta = store.d.meta || {};
      panel.innerHTML = '<h3>' + T(L.metaH) + '</h3><div class="card">' + text(L.metaName, 'meta.name', meta.name, 60) + text(L.metaBy, 'meta.by', meta.by, 60) + text(L.metaNotes, 'meta.notes', meta.notes, 200) + '<p class="muted" style="font-size:.85rem;margin:6px 0 0">' + T(L.metaLead) + '</p></div>' +
        '<h3>' + T(L.saveH) + '</h3><p>' + T(L.saveLead) + '</p><div class="card"><label class="rf-f"><span>' + T(L.name) + '</span><span class="rf-in"><input type="text" id="rf-name" maxlength="40"></span></label><div class="rf-acts"><button type="button" class="btn small" id="rf-save-as">' + T(L.saveAs) + '</button></div></div>' +
        (names.length ? '<ul class="rf-saved">' + names.map(function (n) { var th = all[n] && all[n].meta && all[n].meta.thumb; return '<li>' + (typeof th === 'string' && th.indexOf('data:image/') === 0 ? '<img class="rf-thumb" src="' + esc(th) + '" alt="">' : '') + '<b>' + esc(n) + '</b><span><button type="button" class="btn ghost small" data-load="' + esc(n) + '">' + T(L.load) + '</button><button type="button" class="btn ghost small" data-forget="' + esc(n) + '">' + T(L.del) + '</button></span></li>'; }).join('') + '</ul>' : '<p class="muted">' + T(L.noSaved) + '</p>') +
        '<div class="rf-acts"><button type="button" class="btn ghost small" id="rf-export">' + T(L.exp) + '</button><button type="button" class="btn ghost small" id="rf-import">' + T(L.imp) + '</button></div>' +
        '<h3>' + T(L.waysH) + '</h3>' + ways() + '<h3>' + T(L.startH) + '</h3>' + startButtons() + '<p class="muted" style="font-size:.85rem">' + T(L.startNote) + '</p>';
    }

    function buildTab() { panel.innerHTML = '<div class="rw rb">' + buildPanel.html() + '</div>'; }
    function wiringPanel() { panel.innerHTML = '<div class="rw">' + wirePanel.html() + '</div>'; }
    function renderPanel() {
      drawer.hidden = !st.tab;
      if (st.tab) {
        document.getElementById('rf-drawer-title').textContent = T(L.tabs[st.tab]);
        ({ checks: checksPanel, drive: drivePanel, lists: listsPanel, save: savePanel, wiring: wiringPanel, build: buildTab })[st.tab]();
      }
      renderInspector();
      if (tour) tour.check();                       // opening a tab can finish a tour task
    }
    function render() { syncWire(); renderBar(); renderHint(); renderParts(); renderPanel(); if (view) view.refresh(); if (tour) tour.check(); }

    /* ---------- events ---------- */
    function setField(path, v) {
      var id = store.sel;
      if (isNaN(v)) return renderPanel();
      if (path.indexOf('opt.') === 0) { var oo = st.opts[store.tool.type], ok = path.slice(4).split('.'); if (ok.length === 2) oo[ok[0]][+ok[1]] = v; else oo[ok[0]] = v; return; }
      if (path.indexOf('ang.') === 0) return store.edit(function (n) { return D.setAngle(n, id, path.slice(4), v); });      // an exact angle of a free part or of a diagonal
      store.edit(function (n) {
        var p = D.find(n, id), ks = path.split('.');
        if (p.type === 'profile' && path === 'len') { if (!(v >= 4 && v <= 300)) return D.MSG.size; return D.stretch(n, id, 1, v - p.len); }
        if (ks[0] === 'p') { var dl = [0, 0, 0]; dl[+ks[1]] = v - p.p[+ks[1]]; return D.moveProfiles(n, D.carried(n, store.A, id), dl); }
        if (ks.length === 2) p[ks[0]][ks[1]] = v; else p[path] = v;
      });
    }
    /* a choice button: "opt|key|value" sets an option of the part about to be placed, "part|key|value" changes the selected part */
    function pick(spec) {
      var q = spec.split('|'), key = q[1], val = key === 'd' || key === 'dia' ? +q[2] : q[2];
      if (q[0] === 'opt') {
        var o = store.tool && st.opts[store.tool.type];
        if (!o) return;
        o[key] = val;
        if (key === 'sec' && !secIsRect(val)) o.wide = null;
        return renderPanel();
      }
      var id = store.sel;
      if (q[0] === 'joint') {                         // the joint of the selected part: its kind, axis and pivot
        delete st.pose[id];
        return store.edit(function (n) {
          var x = D.find(n, id);
          if (key === 't') { if (val === 'none') delete x.joint; else x.joint = { t: val, ax: (x.joint && x.joint.ax) || (val === 'slide' ? 'y' : 'z'), lo: val === 'slide' ? 0 : -45, hi: val === 'slide' ? 20 : 45, piv: val === 'hinge' ? (x.joint && x.joint.piv) || '-y' : undefined }; }
          else if (x.joint) x.joint[key] = val;
        });
      }
      store.edit(function (n) {
        var x = D.find(n, id);
        if (key === 'sec') { if (val === '4040') delete x.sec; else x.sec = val; if (!secIsRect(val)) delete x.wide; if (x.cube) x.len = D.SECS[val].h[0] * 2; }
        else if ((key === 'd' && x.type === 'wheel' && val === 12) || (key === 'model' && val === 'my1016') || (key === 'dia' && val === 20)) delete x[key];
        else x[key] = val;
      });
    }
    /* "place another like it": the part's tool, in hand, with the same options */
    function dupTool(p) {
      if (p.type === 'profile' && p.cube) { st.opts.cube = { sec: D.secOf(p) }; return setTool('cube'); }
      if (p.type === 'profile') st.opts.profile = { ax: p.ax, len: p.len, sec: D.secOf(p), wide: p.wide || null };
      if (p.type === 'wheel') st.opts.wheel = { d: p.d || 12 };
      if (p.type === 'motor') st.opts.motor = { model: p.model || 'my1016' };
      if (p.type === 'caster') st.opts.caster = { d: p.d || 100 };
      if (p.type === 'plate') st.opts.plate = { la: p.la, lt: p.lt };
      if (p.type === 'elec') return setTool(p.kind);
      if (p.type === 'shaft') st.opts.shaft = { len: p.len };
      if (p.type === 'sprocket' && p.pulley) { st.opts.pulley = { n: p.n }; return setTool('pulley'); }
      if (p.type === 'chain' && p.belt) return setTool('belt');
      if (p.type === 'bearing') st.opts.bearing = { dia: p.dia || 20 };
      if (p.type === 'steer') st.opts.steer = { d: p.d || 100, max: p.max || 30 };
      if (p.type === 'sprocket') st.opts.sprocket = { n: p.n };
      if (p.type === 'deck') st.opts.deck = { lx: p.lx, lz: p.lz, crates: p.crates };
      if (!st.opts[p.type] && !D.SLOT[p.type] && ['wheel', 'bracket', 'chain', 'track', 'coupling', 'idler', 'brace'].indexOf(p.type) < 0) return store.hint(L.pasteNo, false);
      return setTool(p.type);
    }

    /* ---------- copy and paste (Ctrl+C, Ctrl+V, and Ctrl+D for both at once) ----------
       A part that stands on its own (a profile, a free part, a deck, a label) is copied together with
       everything mounted on it, and pasted beside where it was. A part that hangs on another part (a bearing,
       a motor, a wheel...) cannot float, so pasting it puts the same part in hand, to place where it should go. */
    function partGroup(d, id) {                      // the part, and every part whose parents are all in the group
      var set = {}, grew = true;
      set[id] = 1;
      while (grew) {
        grew = false;
        d.parts.forEach(function (q) { var pr = D.parents(q); if (!set[q.id] && pr.length && pr.every(function (x) { return set[x]; })) { set[q.id] = 1; grew = true; } });
      }
      return d.parts.filter(function (q) { return set[q.id]; });
    }
    function copyPart(id) {
      var p = D.find(store.d, id), g = p && store.A.G[id];
      if (!p || !g || g.bad) return false;
      if (!p.p) { st.clip = { one: D.clone(p) }; return true; }
      var parts = partGroup(store.d, id), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
      parts.forEach(function (q) { var b = store.A.G[q.id] && store.A.G[q.id].box; if (b) for (var k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], b.min[k]); hi[k] = Math.max(hi[k], b.max[k]); } });
      st.clip = { root: id, parts: D.clone(parts), size: lo[0] === Infinity ? [10, 10, 10] : [hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]], n: 0 };
      return true;
    }
    function pastePart() {
      var c = st.clip;
      if (!c) return store.hint(L.pasteNone, false);
      if (c.one) return dupTool(c.one);
      c.n++;
      var tries = [], got = null, newRoot = null;
      [[2, 1], [0, 1], [2, -1], [0, -1], [1, 1]].forEach(function (q) { for (var k = c.n; k <= c.n + 3; k++) tries.push([q[0], q[1] * k]); });
      tries.some(function (q) {
        var dl = [0, 0, 0];
        dl[q[0]] = q[1] * (D.snap(c.size[q[0]]) + 4);
        var res = D.attempt(store.d, store.A, function (n) {
          var map = {}, made = [];
          c.parts.forEach(function (src) { var x = D.clone(src); delete x.id; map[src.id] = D.push(n, x); made.push(x); });
          made.forEach(function (x) {                // point the copies at the copies, not at the originals
            if (x.on && map[x.on.id]) x.on.id = map[x.on.id];
            if (typeof x.a === 'string' && map[x.a]) x.a = map[x.a];
            if (typeof x.b === 'string' && map[x.b]) x.b = map[x.b];
            if (x.par && map[x.par]) x.par = map[x.par];
            if (x.p) x.p = [x.p[0] + dl[0], x.p[1] + dl[1], x.p[2] + dl[2]];
          });
          newRoot = map[c.root];
        });
        if (res.ok) got = res;
        return res.ok;
      });
      if (got) { store.note('paste'); store.apply(got, newRoot); store.hint(L.pasted, true); }
      else store.hint(L.copyNo, false);
    }
    function act(a) {
      var id = store.sel, p = D.find(store.d, id);
      if (!p) return;
      if (a === 'del') { if (D.dependents(store.d, id).length) { st.confirmDel = true; return renderInspector(); } a = 'delAll'; }
      if (a === 'delNo') { st.confirmDel = false; return renderInspector(); }
      if (a === 'delAll') { remember(store.d); var n = D.clone(store.d); D.remove(n, id); return setDesign(n, null, null); }
      if (a === 'copy') { copyPart(id); return pastePart(); }      // duplicate: the part and what is mounted on it, beside it
      if (a === 'tilt') return store.edit(function (q) { return D.toBrace(q, id); }, id);
      if (a === 'detach') return store.edit(function (q) { return D.attach(q, id, null); });
      if (a === 'attach') { store.picking = id; store.hint(L.mo.pick, true); return; }      // the next click on a part chooses the parent
      if (a === 'uncolor') return store.edit(function (q) { delete D.find(q, id).color; });
      if (a === 'dup') return dupTool(p);
      if (a === 'tension') {
        var n2 = D.clone(store.d);
        if (!D.tension(n2, id)) return store.hint(L.tensionNo, false);
        return store.edit(function (q) { q.parts = n2.parts; });
      }
      store.edit(function (q) {
        var x = D.find(q, id);
        if (a === 'flipOut') x.out = -(x.out || 1);
        if (a === 'turn') x.turn = x.type === 'elec' ? ((x.turn || 0) + 1) % 4 : x.turn ? 0 : 1;
        if (a === 'flipEnd') x.end = -(x.end || 1);
        if (a === 'flipSpan') x.span = x.span === 0 ? 1 : 0;
      });
    }
    function mirror() {
      var pos = 0, neg = 0;
      store.d.parts.forEach(function (p) { var g = store.A.G[p.id]; if (g.box) { if (g.box.min[2] > 0.01) pos++; else if (g.box.max[2] < -0.01) neg++; } });
      if (!pos && !neg) return store.hint(L.mirrorNone, false);
      var res = D.mirror(store.d, store.A, pos >= neg ? 1 : -1);
      if (res.ok) { store.note('mirror'); store.apply(res); } else store.hint(res.t, false);
    }
    function openTab(t) { st.tab = t; panel.scrollTop = 0; render(); if (t === 'wiring') wiringView(); else if (t === 'build') buildPanel.look(); }
    function start(kind) {
      replace(kind === 'empty' ? D.newDesign() : kind === 'wired' ? D.wired(RB.DEFAULTS, T) : kind === 'bench' ? D.bench(T) : D.template(RB.DEFAULTS, kind === 'frame'));
      store.build.cur = null; store.wire.sw = { breaker: false, estop: true, go: 0 };
      if (kind === 'bench') { store.d.meta = store.d.meta || {}; store.d.meta.ready = 'bench'; openTab('build'); }
      if (kind === 'wired') { st.tab = 'wiring'; store.wire.view = 'join'; store.wire.sel = store.wire.cur = null; render(); wiringView(); }
    }
    store.shortName = function (p) { var k = kindOf(p), q = PALETTE.filter(function (x) { return x[1] === k; })[0]; return p.name || (q ? T(q[2]) : ''); };
    /* the current, the multimeter and the faults: on the design that stands here, or on the wired example when nothing does */
    function openLab(v) {
      if (!P.robotElec.hasElec(store.d)) { replace(D.wired(RB.DEFAULTS, T)); store.wire.sw = { breaker: false, estop: true, go: 0 }; }
      if (store.tool) setTool(null); store.sel = null; store.run = false; st.tab = 'wiring'; render(); wirePanel.view(v || 'home');
    }
    /* turn the view to the plate that carries the electronics */
    function wiringView() {
      var n = {}, best = null;
      store.d.parts.forEach(function (p) { if (p.type === 'elec') { n[p.on.id] = (n[p.on.id] || 0) + 1; if (!best || n[p.on.id] > n[best]) best = p.on.id; } });
      if (best && view) view.facePart(best);
    }
    bar.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      if (b.id === 'rf-undo') undo(); else if (b.id === 'rf-redo') redo();
      else if (b.getAttribute('data-tab')) { var tb = b.getAttribute('data-tab'); st.tab = st.tab === tb ? null : tb; panel.scrollTop = 0; if (tb === 'wiring' || tb === 'build' || store.wire.on || store.build.on) { render(); if (st.tab === 'wiring') wiringView(); else if (st.tab === 'build') buildPanel.look(); } else { renderBar(); renderPanel(); } }
      else if (b.id === 'rf-run') { store.run = !store.run; render(); }
      else if (b.id === 'rf-drive') setDrive(!store.drive);
      else if (b.hasAttribute('data-lab')) openLab();
      else if (b.id === 'rf-hands') openHands();
      else if (b.id === 'rf-bed') { store.bed = !store.bed; render(); }
      else if (b.id === 'rf-names') { store.names = !store.names; ui.names = store.names; ls('pico.robot.ui', ui); render(); }
      else if (b.id === 'rf-person') { store.person = !store.person; ui.person = store.person; ls('pico.robot.ui', ui); render(); if (view) view.fit(); }
      else if (b.id === 'rf-measure') setTool(store.tool && store.tool.type === 'measure' ? null : 'measure');
      else if (b.id === 'rf-drop') { store.note('drop'); store.edit(function (n) { D.dropToGround(n, store.A); }); }
      else if (b.id === 'rf-tour-btn') { if (tour) tour.toggle(); }
      else if (b.id === 'rf-mirror') mirror();
    });
    hintEl.addEventListener('click', function (e) { if (e.target.id === 'rf-stop') setTool(null); });
    stage.addEventListener('change', function (e) {
      var f = e.target.getAttribute('data-f'), t = e.target.getAttribute('data-t');
      if (store.build.on && buildPanel.change(e.target)) return;
      if (f) setField(f, parseFloat(e.target.value)); else if (t) setText(t, e.target.value);
    });
    /* the pose slider of a joint: move the model at once, without touching the design */
    stage.addEventListener('input', function (e) {
      var id = e.target.getAttribute && e.target.getAttribute('data-pose');
      if (!id) return;
      st.pose[id] = parseFloat(e.target.value) || 0;
      store.note('pose');
      if (view) view.pose();
    });
    /* a text or colour field: of the part about to be placed ("opt."), of the design ("meta."), or of the selected part */
    function setText(path, val) {
      val = String(val).trim();
      if (path.indexOf('opt.') === 0) { if (store.tool) st.opts[store.tool.type][path.slice(4)] = val; return; }
      if (path.indexOf('meta.') === 0) {
        var mk = path.slice(5);
        remember(store.d);
        var nd = D.clone(store.d);
        nd.meta = nd.meta || {};
        if (val) nd.meta[mk] = val; else delete nd.meta[mk];
        store.d = nd; persist(); renderBar(); if (tour) tour.check();
        return;
      }
      var id = store.sel;
      store.edit(function (n) { var x = D.find(n, id); if (val) x[path] = val; else delete x[path]; });
    }
    stage.addEventListener('click', function (e) {
      var b = e.target.closest('button, [data-sel]'), v;
      if (!b || bar.contains(b) || partsEl.contains(b)) return;
      if ((v = b.getAttribute('data-look'))) { store.note('look'); if (view) view.look(v); }
      else if ((v = b.getAttribute('data-cam'))) { if (v === 'keys') showKeys(keysEl.hidden); else if (view) { if (v === 'home') { store.note('home'); view.setView('iso'); } else view.zoom(v === 'in' ? 0.8 : 1.25); } }
      else if (b.id === 'rf-keys-close') showKeys(false);
      else if (b.id === 'rf-drawer-close') { st.tab = null; if (store.wire.on || store.build.on) render(); else { renderBar(); renderPanel(); } }
      else if (store.wire.on && drawer.contains(b) && wirePanel.click(b)) { /* handled in robot-wire.js */ }
      else if (store.build.on && drawer.contains(b) && buildPanel.click(b)) { /* handled in robot-build-ui.js */ }
      else if ((v = b.getAttribute('data-ax'))) { st.opts.profile.ax = v; renderPanel(); }
      else if ((v = b.getAttribute('data-pick'))) pick(v);
      else if ((v = b.getAttribute('data-rot'))) store.rotate(+v, e.shiftKey ? -1 : 1);
      else if ((v = b.getAttribute('data-face'))) store.edit(function (n) { D.find(n, store.sel).on.f = v; });
      else if ((v = b.getAttribute('data-act'))) act(v);
      else if (b.hasAttribute('data-lab')) openLab();
      else if ((v = b.getAttribute('data-hands'))) openHands(v === 'this' ? null : v);
      else if ((v = b.getAttribute('data-start'))) start(v);
      else if ((v = b.getAttribute('data-goal'))) { setText('meta.goal', v === 'free' ? 'free' : ''); renderPanel(); }
      else if ((v = b.getAttribute('data-issue'))) { if (view) view.focus(panel._list[+v].ids); }
      else if ((v = b.getAttribute('data-sel'))) { if (D.find(store.d, v)) { store.sel = v; if (view) view.focus([v]); renderHint(); } }
      else if (b.id === 'rf-tour-start') { if (tour) tour.open(); }
      else if (b.id === 'rf-sheet-open') openSheet();
      else if (b.id === 'rf-save-as') { var nm = document.getElementById('rf-name').value.trim(); if (nm) { store.note('save'); var all = ls('pico.robot.designs') || {}, keep = D.clone(store.d); if (view) { keep.meta = keep.meta || {}; try { keep.meta.thumb = view.thumb(); } catch (err) { /* saved without a picture */ } } all[nm] = keep; ls('pico.robot.designs', all); savePanel(); store.hint(L.saved, true); } }
      else if ((v = b.getAttribute('data-load'))) { var d = (ls('pico.robot.designs') || {})[v]; if (valid(d)) { d = D.clone(d); if (d.meta) delete d.meta.thumb; replace(d); } }      // the picture belongs to the saved copy, not to the design being edited
      else if ((v = b.getAttribute('data-forget'))) { var a2 = ls('pico.robot.designs') || {}; delete a2[v]; ls('pico.robot.designs', a2); savePanel(); }
      else if (b.id === 'rf-export') { store.note('export'); var link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([JSON.stringify(store.d)], { type: 'application/json' })); link.download = 'robot-design.json'; link.click(); }
      else if (b.id === 'rf-import') document.getElementById('rf-file').click();
    });
    document.getElementById('rf-file').addEventListener('change', function () {
      var file = this.files[0], rd = new FileReader();
      if (!file) return;
      rd.onload = function () { var d = null; try { d = JSON.parse(rd.result); } catch (e) { /* not json */ } if (valid(d)) replace(d); else store.hint(L.badFile, false); };
      rd.readAsText(file); this.value = '';
    });
    /* taking a part out of the box: press it and drag onto the model (a plain click keeps the part "in hand" for several placements) */
    function dragShow(e) {
      var over = view && view.over(e.clientX, e.clientY), img = THUMBS && THUMBS[dragT.type];
      dragImg.hidden = over || !img;
      if (img) { dragImg.src = img; dragImg.style.left = e.clientX + 'px'; dragImg.style.top = e.clientY + 'px'; }
      if (view) { if (over) view.ghostAt(e); else view.clearGhost(); }
    }
    partsEl.addEventListener('pointerdown', function (e) {
      var b = e.target.closest('[data-tool]');
      if (!b || e.button) return;
      dragT = { type: b.getAttribute('data-tool'), x: e.clientX, y: e.clientY, live: false, id: e.pointerId };
      try { partsEl.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    });
    partsEl.addEventListener('pointermove', function (e) {
      if (!dragT || e.pointerId !== dragT.id) return;
      if (!dragT.live) {
        if (Math.hypot(e.clientX - dragT.x, e.clientY - dragT.y) < 7 || dragT.type === 'chain') return;
        dragT.live = true;
        if (!store.tool || store.tool.type !== dragT.type) setTool(dragT.type); else renderHint();
      }
      e.preventDefault(); dragShow(e);
    });
    function dragStop(e, cancel) {
      var t = dragT;
      if (!t || e.pointerId !== t.id) return;
      dragT = null; dragImg.hidden = true;
      try { partsEl.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      if (!t.live) { if (!cancel) setTool(store.tool && store.tool.type === t.type ? null : t.type); return; }
      if (!cancel && view && view.over(e.clientX, e.clientY)) return view.dropAt(e);      // places it, or says why not; either way the hand is empty after
      setTool(null);
    }
    partsEl.addEventListener('pointerup', function (e) { dragStop(e, false); });
    partsEl.addEventListener('pointercancel', function (e) { dragStop(e, true); });

    function onKey(e) {
      if (!root.isConnected) return document.removeEventListener('keydown', onKey);
      var tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      /* the physical key (e.code), not the letter it types: the shortcuts work the same in a Hebrew keyboard layout */
      var c = e.code || '', mod = e.ctrlKey || e.metaKey;
      if (hands && hands.isOpen()) { if (c === 'Escape') { hands.close(); render(); if (view) view.fit(); } return; }      // in the workshop the keys of the editor rest
      if (mod && c === 'KeyZ') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
      else if (mod && c === 'KeyY') { e.preventDefault(); redo(); }
      else if (mod && c === 'KeyD') { if (store.sel && !store.tool) { e.preventDefault(); act('copy'); } }
      else if (mod && c === 'KeyC') {                // text selected in a panel is copied as text, as usual
        if (store.sel && !store.tool && !String(window.getSelection ? window.getSelection() : '')) { e.preventDefault(); if (copyPart(store.sel)) store.hint(L.copied, true); }
      }
      else if (mod && c === 'KeyV') { if (st.clip && !store.tool) { e.preventDefault(); pastePart(); } }
      else if (mod || e.altKey) return;
      else if (c === 'Escape') { if (!keysEl.hidden) showKeys(false); else if (store.wire.from) wirePanel.cancel(); else if (store.picking) { store.picking = null; store.hint(null); } else if (store.drive) setDrive(false); else if (store.tool) setTool(null); else if (store.sel) store.select(null); }
      else if ((c === 'Delete' || c === 'Backspace') && store.sel) { e.preventDefault(); act(st.confirmDel ? 'delAll' : 'del'); }
      else if (c === 'KeyR' && store.tool && store.tool.type === 'profile') { var o = st.opts.profile; o.ax = { x: 'z', z: 'y', y: 'x' }[o.ax]; renderPanel(); }
      else if (c === 'KeyR' && !store.tool && store.sel) { var sg = store.A.G[store.sel]; if (sg && !sg.bad) store.rotate(D.SLOT[sg.type] ? sg.a : 1, e.shiftKey ? -1 : 1); }
      else if (!view) return;
      else if (c === 'KeyF') view.focusSel();
      else if (c === 'Home') { e.preventDefault(); store.note('home'); view.setView('iso'); }
      else if (c === 'Digit1' || c === 'Numpad1') view.setView('front');
      else if (c === 'Digit3' || c === 'Numpad3') view.setView('side');
      else if (c === 'Digit7' || c === 'Numpad7') view.setView('top');
      else if (c === 'Equal' || c === 'NumpadAdd') view.zoom(0.8);
      else if (c === 'Minus' || c === 'NumpadSubtract') view.zoom(1.25);
      else if (/^(Arrow(Left|Right|Up|Down)|PageUp|PageDown)$/.test(c) && store.sel && !store.tool) { e.preventDefault(); nudge(c, e.shiftKey ? 5 : 0.5); }
    }
    /* the arrow keys move the selected part the way the student sees it: "right" is right on the screen */
    function nudge(code, step) {
      var id = store.sel, p = D.find(store.d, id), g = store.A.G[id];
      if (!p || !g || g.bad) return;
      var ax = view.screenAxes(), k, sg;
      if (code === 'PageUp' || code === 'PageDown') { k = 1; sg = code === 'PageUp' ? 1 : -1; }
      else { var q = code === 'ArrowRight' || code === 'ArrowLeft' ? ax.right : ax.away; k = q[0]; sg = q[1] * (code === 'ArrowRight' || code === 'ArrowUp' ? 1 : -1); }
      if (p.p) {
        if (p.type === 'deck' && k === 1) return;
        var dl = [0, 0, 0];
        dl[k] = sg * step;
        store.edit(function (n) { D.moveProfiles(n, D.carried(n, store.A, id), dl); });
      } else if (p.on && typeof p.on.s === 'number') {      // a part that slides along a profile or a shaft moves only along it
        var slide = D.SLOT[p.type] ? g.a : (p.type === 'shaft' && !g.coup) || (p.type === 'sprocket' && store.A.G[p.on.id].type === 'shaft') ? g.axis : -1;
        if (k === slide) store.edit(function (n) { var x = D.find(n, id); x.on.s = Math.round((x.on.s + sg * step) * 1000) / 1000; });
      }
    }
    function showKeys(on) {
      keysEl.hidden = !on;
      if (on) store.note('keys');
      if (on) keysEl.innerHTML = '<h3>' + T(L.keysH) + '<button type="button" class="rf-x" id="rf-keys-close" aria-label="' + T(L.close) + '">✕</button></h3><table><tbody>' + L.keys.map(function (r) {
        var key = typeof r[0] === 'string' ? '<span>' + r[0].split(/\s+/).map(function (s) { return '<kbd>' + esc(s) + '</kbd>'; }).join(' ') + '</span>' : esc(T(r[0]));
        return '<tr><td>' + key + '</td><td>' + esc(T(r[1])) + '</td></tr>';
      }).join('') + '</tbody></table>';
    }
    document.addEventListener('keydown', onKey);

    function barHeight() { stage.style.setProperty('--rf-bar', (bar.offsetHeight || 40) + 'px'); }      // the panels start below the toolbar, however many rows it takes
    if (window.ResizeObserver) new ResizeObserver(barHeight).observe(bar);
    render(); barHeight();
    loadThree(function (ok) {
      if (!host.isConnected) return;
      if (!ok) { host.innerHTML = '<p class="callout rb-msg">' + T(L.noThree) + '</p>'; return; }
      makeThumbs(window.THREE); renderParts();
      view = P._robotFree = P.robotBuilder(window.THREE, host, store);
      P._robotFree.store = store; P._robotFree.hands = openHands;
      if (st.wantHands) openHands();
    });
  };
})(window.PICO);
