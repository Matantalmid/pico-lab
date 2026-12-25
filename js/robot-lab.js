/* The robot workshop: understanding the electricity. The exercises of the "Wiring" tab, and the list that opens them:
   - home    the list, with what was done in each
   - power   the current that runs in the wires, step by step or freely
   - what    "What if": mistakes made on purpose (robot-what.js)
   - meter   a multimeter: a red and a black probe on any two terminals, and measurements to practise
   - fault   "Find the fault": something is wrong, and the multimeter finds it
   - run     the program, running line by line with a remote on the screen (robot-run.js)
   - ends    making a good end on a wire (robot-ends.js)
   - solo    "Wire it alone": the test before the real robot (robot-solo.js)
   The electricity is worked out in robot-volt.js, and robot-wire.js draws the wires, the arrows, the probes and the smoke.
   Progress: the field `lab` of pico.robot = { p: the story was seen, t: { task: 1 }, f: { fault: 1 }, n: faults found, and s, o, w, r, e of the files above } */
(function (P) {
  'use strict';
  var E = P.robotElec, V = P.robotVolt, B = function (he, en) { return { he: he, en: en }; };
  var ALL = /^(home|power|meter|fault|solo|what|run|ends)$/;
  var L = {
    live: { volt: 1, beep: 1, ohm: 1 },              // the places of the dial that measure something here
    listT: B('לא רואים את הרכיב? בחרו מהרשימה', 'Cannot see the part? Choose it from the list'),
    /* the list */
    homeH: B('מבינים את החשמל', 'Understand the electricity'), homeT: B('שבעה תרגולים, מהקל לקשה. האחרון הוא המבחן: חיווט של הרובוט בלי עזרה. בכל תרגול אפשר לעמוד עם הסמן על כבל, או לגעת בו בטלפון, ולראות מאיפה הוא יוצא ולאן הוא נכנס.', 'Seven exercises, from easy to hard. The last one is the test: wiring the robot with no help. In every exercise put the pointer on a wire, or tap it on a phone, to see where it comes from and where it goes.'), nextH: B('הבא בתור', 'Next'),
    names: { power: B('רואים את הזרם', 'See the current'), meter: B('מולטימטר', 'Multimeter'), fault: B('מצאו את התקלה', 'Find the fault') },
    about: { power: B('מה קורה בכבלים כשמדליקים', 'What happens in the wires at switch-on'), what: B('עושים טעות בכוונה, ורואים מה נשרף', 'Make a mistake on purpose, and see what burns'), meter: B('מודדים מתח וחיבורים, כמו על הרובוט', 'Measure voltage and joints, as on the robot'), fault: B('משהו מקולקל. מצאו מה', 'Something is broken. Find what'), run: B('מזיזים סטיק, ורואים איזו שורת קוד רצה', 'Move the stick, and see which line of code runs'), ends: B('מפשיטים, לוחצים ומושכים', 'Strip, crimp and pull'), solo: B('מחברים את הרובוט בלי עזרה', 'Join the robot with no help') },
    /* power */
    storyH: B('מה קורה כשמדליקים?', 'What happens at switch-on?'), storyT: B('שמונה צעדים קצרים. בכל צעד המתח מתקדם עוד קצת, ורואים אותו רץ בכבלים.', 'Short steps. In each one the voltage gets a little further, and you see it run in the wires.'), begin: B('התחילו', 'Begin'), next: B('הבא', 'Next'), prev: B('הקודם', 'Back'), endS: B('סיימתי, אני אנסה לבד', 'Done, let me try alone'), again: B('שוב מההתחלה', 'From the start again'), step: B('צעד', 'Step'), of: B('מתוך', 'of'),
    free: B('נסו לבד', 'Try it yourself'), layH: B('איזה מעגל להראות?', 'Which circuit to show?'), sees: B('מה פועל עכשיו', 'What works now'),
    layT: { all: B('שלושת המעגלים יחד.', 'The three circuits together.'), power: B('הכבלים העבים: מהמצבר, דרך המפסק והממסר, לבקר ולמנועים.', 'The thick cables: from the battery, through the breaker and the contactor, to the driver and the motors.'), safe: B('זרם קטן שמחליט אם מותר למנועים לקבל כוח. לחצן החירום קוטע אותו.', 'A small current that decides whether the motors may have power. The emergency stop cuts it.'), brain: B('הממיר נותן 5V ל-Pico ולמקלט, והם שולחים פקודות חלשות לבקר.', 'The converter gives 5 V to the Pico and the receiver, and they send weak commands to the driver.') },
    legend: [['#ff3b30', B('מתח המצבר', 'Battery voltage')], ['#ff8000', B('5V', '5 V')], ['#2b5fb8', B('מינוס, הדרך חזרה', 'Minus, the way back')], ['#ffd400', B('חץ גדול: זרם חזק', 'Big arrow: strong current')], ['#7fe7ff', B('חץ קטן: זרם חלש', 'Small arrow: weak current')], ['#ffffff', B('חץ לבן: פקודה', 'White arrow: a command')]],
    wireT: B('לחצו על כבל במודל, ותראו כמה מתח וכמה זרם יש בו.', 'Tap a wire on the model to see its voltage and its current.'), inWire: B('בכבל הזה', 'In this wire'), none: B('אין זרם', 'no current'), flows: B('הזרם זורם אל', 'The current flows to'), cmd: B('פקודה', 'a command'), minusW: B('זו הדרך חזרה למצבר. בלעדיה אין מעגל ואין זרם.', 'This is the way back to the battery. Without it there is no circuit and no current.'),
    todo: B('כדי לראות את הזרם, החיווט צריך להיות שלם. סיימו אותו ב"חיבורים", או טענו את הרובוט המחווט לדוגמה.', 'To see the current the wiring must be complete. Finish it in "Connect", or load the wired example.'),
    /* switches */
    sw: { off: B('מחבר XT90', 'XT90 plug'), breaker: B('מפסק ראשי', 'Main breaker'), psu: B('ספק', 'Supply'), estop: B('לחצן חירום', 'Emergency stop'), start: B('לחצן התנעה', 'Start button'), go: B('שלט', 'Remote') },
    sv: { off: [B('מחובר', 'Joined'), B('מנותק', 'Open')], breaker: [B('כבוי', 'Off'), B('מופעל', 'On')], estop: [B('משוחרר', 'Released'), B('לחוץ', 'Pressed')], start: [B('משוחרר', 'Released'), B('לחוץ', 'Held')] }, press: B('לחצו', 'Press'),
    /* meter */
    meterH: B('מולטימטר', 'Multimeter'), modes: { volt: B('מתח', 'Volts'), beep: B('צפצוף', 'Beep'), ohm: B('התנגדות', 'Resistance'), ac: B('מתח חילופין', 'AC volts'), amp: B('זרם', 'Current'), off: B('כבוי', 'Off') },
    dialT: B('סובבו את החוגה על המולטימטר, או בחרו כאן. לחיצה על המסך שלו מגדילה אותו.', 'Turn the dial on the multimeter, or choose here. A tap on its screen makes it bigger.'), modeT: { off: B('המולטימטר כבוי. סובבו את החוגה אל V⎓ כדי למדוד מתח.', 'The multimeter is off. Turn the dial to V⎓ to measure voltage.'), ac: B('זה מצב למתח חילופין, כמו בשקע בקיר, ולכן הוא מראה כאן 0. ברובוט יש מצבר, והמתח ישר: עברו אל V⎓.', 'This place is for AC, as in a wall socket, so it shows 0 here. The robot has a battery, and its voltage is DC: move to V⎓.'), amp: B('זרם לא מודדים בין שתי נקודות. במצב הזה, עם החוט בשקע 10A, המולטימטר הוא כמו חוט: חוד על פלוס וחוד על מינוס זה קצר. כאן אנחנו מודדים רק מתח, צפצוף והתנגדות.', 'Current is not measured between two points. In this place, with the lead in the 10A socket, the meter is like a wire: one probe on plus and one on minus is a short. Here we measure only volts, the beep and resistance.'), volt: B('כמה מתח יש בין שתי הנקודות. מודדים כשהרובוט דלוק.', 'How much voltage there is between the two points. Measured with the robot on.'), beep: B('האם שתי הנקודות מחוברות. מודדים רק כשה-XT90 מנותק.', 'Whether the two points are joined. Measured only with the XT90 open.'), ohm: B('כמה קשה לזרם לעבור. מודדים רק כשה-XT90 מנותק.', 'How hard it is for current to pass. Measured only with the XT90 open.') },
    red: B('חוד אדום', 'Red probe'), black: B('חוד שחור', 'Black probe'), put: B('לחצו על רכיב, ואז על הדק', 'Tap a part, then a terminal'), pickT: B('לחצו על רכיב במודל כדי להתקרב אליו, ואז על הדק. אפשר גם לבחור הדק מהרשימה.', 'Tap a part on the model to come near, and then a terminal. A terminal can also be chosen from the list.'), far: B('↩ לכל הלוח', '↩ The whole board'), pinT: B('לחיצה על חוד קובעת שרק הוא זז, והשני נשאר במקום.', 'A tap on a probe makes only that one move, and the other one stays.'), clear: B('הרימו את החודים', 'Lift the probes'),
    safe: B('במציאות מודדים עם מתח רק יחד עם איש סגל. האצבעות נשארות מאחורי הטבעת של החוד, והחוד נוגע רק בהדק אחד.', 'In reality measure with power on only together with staff. Keep your fingers behind the ring of the probe, and touch one terminal only.'),
    m: {
      live: B('יש מתח במעגל. צפצוף והתנגדות מודדים רק אחרי שמנתקים את ה-XT90. במציאות מדידה כזו עלולה לקלקל את המולטימטר.', 'There is voltage in the circuit. Beep and resistance are measured only after the XT90 is opened. In reality this could damage the meter.'), liveB: B('ההדקים האלה בצד של המצבר, ויש עליהם מתח גם כשה-XT90 מנותק. כאן מודדים רק מתח.', 'These terminals are on the battery side, and have voltage even with the XT90 open. Measure only volts here.'),
      zero: B('אין הפרש מתח בין שתי הנקודות: או שאין שם מתח, או ששתיהן על אותו קו.', 'No voltage between the two points: either there is none, or both are on the same line.'), full: B('המתח המלא של מקור הכוח. החוד האדום על הפלוס והשחור על המינוס.', 'The full voltage of the source. Red is on the plus and black on the minus.'), five: B('5V: המתח של ה-Pico והמקלט.', '5 V: the voltage of the Pico and the receiver.'), three: B('בערך 3.3V: כך נראית פקודה דולקת של ה-Pico, או החיבור 3V3 שלו.', 'About 3.3 V: this is what a command of the Pico looks like when it is on, or its 3V3 pin.'), pwm: B('פקודת מהירות. ה-Pico מדליק ומכבה מהר, והמולטימטר מראה את הממוצע.', 'A speed command. The Pico switches on and off quickly, and the meter shows the average.'), mot: B('הבקר נותן למנוע רק חלק מהמתח, וכך הוא קובע את המהירות.', 'The driver gives the motor only part of the voltage, and that is how it sets the speed.'), neg: B('סימן מינוס: האדום על הצד השלילי והשחור על החיובי. במנוע זה אומר שהוא מסתובב הפוך.', 'A minus sign: red is on the negative side and black on the positive. On a motor it means it turns the other way.'), odd: B('ערך נמוך ולא יציב: אחת הנקודות לא מחוברת לכלום.', 'A low, unsteady value: one of the points is joined to nothing.'),
      beep: B('צפצוף: יש דרך רציפה בין שתי הנקודות.', 'A beep: there is an unbroken path between the two points.'), quiet: B('אין צפצוף: אין חיבור ישיר בין שתי הנקודות.', 'No beep: the two points are not directly joined.'), quietR: B('אין צפצוף: יש דרך, אבל דרך רכיב עם התנגדות ולא דרך חוט.', 'No beep: there is a path, but through a part with resistance and not through a wire.'), beepR: B('צפצוף, אבל דרך רכיב עם התנגדות נמוכה מאוד, כמו מנוע.', 'A beep, but through a part with a very low resistance, such as a motor.'),
      wire: B('כמעט אפס: שתי הנקודות מחוברות בחוט או במגע סגור.', 'Almost zero: the points are joined by a wire or a closed contact.'), low: B('התנגדות נמוכה מאוד. כך נראה מנוע.', 'A very low resistance. This is what a motor looks like.'), coil: B('עשרות או מאות Ω. כך נראה סליל של ממסר.', 'Tens or hundreds of Ω. This is what the coil of a relay looks like.'), high: B('התנגדות גבוהה. בין הנקודות יש רכיב אלקטרוני, ולא חוט.', 'A high resistance. There is an electronic part between the points, not a wire.'), ol: B('OL: אין שום דרך בין הנקודות. המעגל פתוח.', 'OL: no path at all between the points. The circuit is open.')
    },
    tasksH: B('מדידות לתרגול', 'Measurements to practise'), tasksT: B('אלה הבדיקות שתעשו אחר כך על הרובוט האמיתי.', 'These are the tests that you will do later on the real robot.'), task: B('מדידה', 'Measurement'), showT: B('הראו לי', 'Show me'), okT: B('נכון!', 'Right!'), setT: B('החודים במקום הנכון. עכשיו סדרו את המתגים:', 'The probes are in the right place. Now set the switches:'), startT: B('לחצו על ההתנעה', 'press start'), backT: B('המקום נכון, אבל החודים הפוכים. החליפו בין האדום לשחור.', 'The right place, but the probes are swapped. Exchange red and black.'), modeW: B('המקום נכון. בחרו עכשיו את המצב', 'The right place. Now choose'), nextT: B('למדידה הבאה', 'Next measurement'), allT: B('כל המדידות נעשו. עכשיו אתם מוכנים לחפש תקלות.', 'All the measurements are done. Now you are ready to look for faults.'), toF: B('מצאו את התקלה', 'Find the fault'), place: B('מניחים את החוד האדום על', 'Red probe on'), placeB: B('ואת השחור על', 'and black on'), realH: B('הבדיקה ברובוט האמיתי', 'The test on the real robot'), back: B('חזרה לשלבים', 'Back to the steps'), exp: B('מה צריך לצאת', 'What should come out'),
    /* faults */
    fH: B('מצאו את התקלה', 'Find the fault'), fT: B('משהו ברובוט מקולקל, ומבחוץ הכול נראה תקין. נסו את המתגים, הקשיבו אם הממסרים נוקשים, מדדו עם המולטימטר, וגלו מה זה.', 'Something in the robot is broken, and from outside all looks fine. Try the switches, listen for the click of the relays, measure with the multimeter, and find out what it is.'), lv: { 1: B('קל', 'Easy'), 2: B('בינוני', 'Medium'), 3: B('קשה', 'Hard') }, go: B('תנו לי תקלה', 'Give me a fault'), found: B('נמצאו', 'Found'), firstT: B('עוד לא השתמשתם במולטימטר? התחילו במדידות לתרגול.', 'Not used the multimeter yet? Start with the measurements to practise.'), toM: B('למולטימטר', 'To the multimeter'),
    says: B('מה מספרים לכם', 'What you are told'), count: B('מדידות', 'measurements'), know: B('אני יודע מה מקולקל', 'I know what is broken'), hint: B('רמז', 'A hint'), quit: B('ותרו והראו לי', 'Give up and show me'), what: B('מה מקולקל?', 'What is broken?'), more: B('רגע, עוד מדידה', 'Wait, one more measurement'),
    no: B('זו לא התקלה.', 'That is not the fault.'), noGood: B('בדקנו אותו במולטימטר וקיבלנו', 'We tested it with the meter and got'), noGoodB: B('כך נראה חלק תקין.', 'That is what a working part looks like.'), noLate: B('גם כאן המדידה לא תקינה, אבל זו תוצאה ולא הסיבה. חפשו מוקדם יותר בדרך מהמצבר.', 'The reading here is wrong too, but it is a result and not the cause. Look earlier on the way from the battery.'),
    yes: B('מצאתם!', 'You found it!'), gave: B('זו הייתה התקלה', 'This was the fault'), proof: B('המדידה שמוכיחה', 'The measurement that proves it'), got: B('יצא', 'It shows'), should: B('במקום', 'instead of'), fix: B('איך מתקנים במציאות', 'How it is repaired in reality'), another: B('תקלה נוספת', 'Another fault'), allF: B('מצאתם את כל התקלות!', 'You found every fault!'),
    say: { dead: B('"הרמתי את המפסק ושום דבר לא נדלק."', '"I raised the breaker and nothing came on."'), deadB: B('"הדלקתי את הספק ושום דבר לא נדלק."', '"I switched the supply on and nothing came on."'), nostart: B('"האורות דולקים, אבל כשאני לוחץ על ההתנעה לא קורה כלום."', '"The lights are on, but when I press start nothing happens."'), hold: B('"הרובוט מתניע, אבל ברגע שאני עוזב את לחצן ההתנעה הוא נכבה."', '"The robot starts, but the moment I let go of the start button it goes off."'), one: B('"אני לוחץ על ההתנעה ושומע נקישה אחת קטנה. המנועים לא מקבלים מתח."', '"I press start and hear one small click. The motors get no power."'), stick: B('"הרובוט מתניע ושומעים את הנקישות, אבל הסטיק לא מזיז אותו."', '"The robot starts and the clicks are heard, but the stick does not move it."'), stickB: B('"הספק דלוק, אבל הסטיק לא מזיז את המנוע."', '"The supply is on, but the stick does not move the motor."'), side: B('"רק צד אחד של הרובוט מסתובב."', '"Only one side of the robot turns."'), spin: B('"אני נוסע קדימה, והרובוט מסתובב במקום."', '"I drive forward, and the robot spins on the spot."') },
    h1: { deadB: B('השאירו את החוד השחור על המינוס, במצב מתח. עברו עם האדום לפי הסדר: מפצל 24V, הכניסה של הממיר, היציאה שלו. איפה המתח נעלם?', 'Keep the black probe on the minus, on volts. Move the red one in order: 24 V splitter, the input of the converter, its output. Where does the voltage disappear?'), stickB: B('בדקו קודם אם ה-Pico והמקלט דולקים. אם כן, מדדו אם אות ה-Enable ופקודת המהירות מגיעים לבקר כשהסטיק קדימה.', 'First check whether the Pico and the receiver are on. If they are, measure whether the enable signal and the speed command reach the driver with the stick forward.'), dead: B('לחצו על "חוד אדום", כדי שרק הוא יזוז. השאירו את השחור על פס המינוס, במצב מתח, ועברו עם האדום לאורך הדרך מהמצבר: XT90, מפסק, ממסר, נתיך. איפה המתח נעלם?', 'Tap "Red probe" so that only it moves. Keep the black one on the minus busbar, on volts, and move the red one along the way from the battery: XT90, breaker, contactor, fuse. Where does the voltage disappear?'), nostart: B('שחור על פס המינוס, במצב מתח. עקבו עם האדום אחרי מעגל הבטיחות: מפצל 24V, ‏C, ‏NC, ‏13. איפה המתח נעצר?', 'Black on the minus busbar, on volts. Follow the safety circuit with red: 24 V splitter, C, NC, 13. Where does the voltage stop?'), hold: B('מי אמור להחזיק את הממסר אחרי שעוזבים את הלחצן? בדקו את הדרך אל 11 של ממסר העזר.', 'Who should hold the relay after the button is let go? Check the way to 11 of the helper relay.'), one: B('הנקישה הקטנה היא ממסר העזר, והוא עובד. בדקו מה קורה בסליל של הממסר הגדול, בין A1 ל-A2.', 'The small click is the helper relay, and it works. Check what happens at the coil of the contactor, between A1 and A2.'), stick: B('הסתכלו קודם מה דולק ומה כבוי: ה-Pico והמקלט. אחר כך בדקו מאיפה הכבוי אמור לקבל 5V, או אם הפקודה מגיעה.', 'First look at what is on and what is off: the Pico and the receiver. Then check where the dark one should get its 5 V, or whether the command arrives.'), side: B('השוו בין שני הצדדים. מדדו את אותו הדבר בצד שעובד ובצד שלא: ביציאת הבקר, אחרי הנתיך, ובחוט המהירות.', 'Compare the two sides. Measure the same thing on the side that works and on the one that does not: at the driver output, after the fuse, and on the speed wire.'), spin: B('סעו קדימה ומדדו מתח על שני החוטים של כל מנוע, אדום על אדום. מה ההבדל בין המנועים?', 'Drive forward and measure volts on the two leads of each motor, red on red. What is different between the motors?') },
    h2: B('התקלה נמצאת במעגל הזה, והוא מסומן עכשיו במודל:', 'The fault is in this circuit, and it is marked on the model now:'), h3: B('הנחתי את החודים במקום שמוכיח. סדרתי גם את המתגים ואת המצב. מה התוצאה אומרת?', 'I put the probes at the place that proves it, and set the switches and the mode too. What does the result say?')
  };
  L.say.stop = L.say.nostart;

  /* ---------- the story of a switch-on: what is pressed, and what it does ---------- */
  var ROBOT = [
    { set: { breaker: false, estop: true, go: 0 }, t: B('המצבר מחובר', 'The battery is joined'), p: B('המתח כבר נמצא בכבל האדום עד המפסק, ומחכה. עדיין אין זרם, כי אין לו לאן להמשיך.', 'The voltage is already in the red cable up to the breaker, and waits. There is no current yet, because it has nowhere to go.') },
    { set: { breaker: true }, t: B('מרימים את המפסק', 'The breaker goes up'), p: B('המתח ממשיך עד הממסר הגדול ונעצר שם. דרך הנתיך הקטן הוא מגיע גם לממיר, שהופך 24V ל-5V. ה-Pico והמקלט מתעוררים.', 'The voltage goes on to the contactor and stops there. Through the small fuse it also reaches the converter, which turns 24 V into 5 V. The Pico and the receiver wake up.') },
    { set: { estop: false }, t: B('משחררים את לחצן החירום', 'The emergency stop is released'), p: B('המגע שבתוך הלחצן נסגר, והמתח מגיע עד לחצן ההתנעה. עדיין שום דבר לא זז: צריך לחיצה מכוונת של אדם.', 'The contact inside the button closes, and the voltage reaches the start button. Still nothing moves: a person has to press on purpose.') },
    { set: { start: true }, t: B('לוחצים על ההתנעה', 'Start is pressed'), p: B('זרם קטן עובר בסליל של ממסר העזר, והוא נסגר. דרכו מקבל זרם גם הסליל של הממסר הגדול. המגע הגדול נסגר בנקישה, והמתח המלא מגיע לבקר המנועים.', 'A small current passes through the coil of the helper relay, and it closes. Through it the coil of the contactor gets current too. The big contact closes with a click, and the full voltage reaches the motor driver.') },
    { set: { start: false }, t: B('עוזבים את לחצן ההתנעה', 'The start button is let go'), p: B('הלחצן נפתח, אבל שום דבר לא נכבה: ממסר העזר מזין את עצמו דרך המגע שלו. כך הרובוט "זוכר" שהתניעו אותו.', 'The button opens, but nothing goes off: the helper relay feeds itself through its own contact. This is how the robot "remembers" that it was started.') },
    { set: { go: 1 }, t: B('דוחפים את הסטיק קדימה', 'The stick is pushed forward'), p: B('המקלט קולט את השלט, וה-Pico שולח לבקר פקודה חלשה מאוד. הבקר פותח את הדרך לזרם החזק, והמנועים מסתובבים. החיצים הלבנים הם הפקודה, והצהובים הם הכוח.', 'The receiver hears the remote, and the Pico sends the driver a very weak command. The driver opens the way for the strong current, and the motors turn. The white arrows are the command, and the yellow ones the power.') },
    { set: { estop: true }, t: B('חירום!', 'Emergency!'), p: B('לחיצה אחת קוטעת את מעגל הבטיחות. שני הממסרים נופלים, והמנועים נשארים בלי כוח. ה-Pico נשאר דולק, כי הוא מוזן לפני הלחצן. העצירה עובדת גם אם התוכנית נתקעה.', 'One press cuts the safety circuit. Both relays drop, and the motors are left without power. The Pico stays on, because it is fed before the button. The stop works even if the program hangs.') },
    { set: { estop: false }, t: B('משחררים, והרובוט לא קופץ', 'Released, and the robot does not jump'), p: B('הסטיק עדיין קדימה, אבל המנועים לא חוזרים לבד. ממסר העזר נפל ו"שכח", וצריך ללחוץ שוב על ההתנעה. ככה אף אחד לא נפגע מרובוט שמתעורר פתאום.', 'The stick is still forward, but the motors do not come back by themselves. The helper relay dropped and "forgot", and start must be pressed again. So nobody is hurt by a robot that wakes up suddenly.') }
  ];
  var BENCH = [
    { set: { breaker: false, estop: true, go: 0 }, t: B('הכול מחובר והספק כבוי', 'All is joined and the supply is off'), p: B('אין מתח באף כבל. כך נראית העמדה לפני כל עבודה עליה.', 'No wire has voltage. This is how the stand looks before any work on it.') },
    { set: { breaker: true }, t: B('מדליקים את הספק', 'The supply goes on'), p: B('המתח מגיע לבקר, וגם לממיר שהופך 24V ל-5V. ה-Pico והמקלט מתעוררים. המנוע עומד.', 'The voltage reaches the driver, and also the converter, which turns 24 V into 5 V. The Pico and the receiver wake up. The motor stands still.') },
    { set: { estop: false }, t: B('משחררים את לחצן החירום', 'The emergency stop is released'), p: B('אות ה-Enable מה-Pico עובר דרך הלחצן ומגיע לבקר. הוא אומר לבקר: מותר לעבוד.', 'The enable signal of the Pico passes through the button and reaches the driver. It tells the driver: you may work.') },
    { set: { go: 1 }, t: B('דוחפים את הסטיק קדימה', 'The stick is pushed forward'), p: B('ה-Pico שולח פקודת מהירות חלשה מאוד. הבקר פותח את הדרך לזרם החזק, והמנוע מסתובב.', 'The Pico sends a very weak speed command. The driver opens the way for the strong current, and the motor turns.') },
    { set: { estop: true }, t: B('חירום!', 'Emergency!'), p: B('הלחצן קוטע את אות ה-Enable, והבקר מפסיק את המנוע. בעמדת הניסוי המתח נשאר על הבקר. ברובוט המלא הלחצן מנתק גם אותו.', 'The button cuts the enable signal, and the driver stops the motor. On the test stand the driver keeps its voltage. On the full robot the button cuts that too.') }
  ];

  P.robotLab = function (store, h) {
    var T = P.t, esc = P.esc, W = store.wire, WL = P.robotWireText, snd = P.robotSound;
    var S = W.lab = { layer: 'all', step: -1, mode: 'volt', r: null, b: null, act: 'r', pin: null, task: null, real: null, hunt: null, lvl: 1, sw: null, wave: null, res: null, fx: null };
    var more = {}, was = null, saved = h.lab() || {}; saved.t = saved.t || {}; saved.f = saved.f || {};
    function keep() { h.saveLab(saved); }
    function btn(attr, label, cls) { return '<button type="button" class="' + (cls || 'btn ghost small') + '" ' + attr + '>' + label + '</button>'; }
    function part(id) { return store.d.parts.filter(function (p) { return p.id === id; })[0]; }
    function short(p) { return store.shortName(p) || T(E.nameOf(store.d, p)); }
    function has(k) { return store.d.parts.some(function (p) { return E.kindOf(p) === k; }); }
    function whole() { return !!(store.d.wires || []).length && !(store.A.elec || []).some(function (c) { return c.lvl === 'err' || c.lvl === 'todo'; }) && !!V.tasks(store.d).length; }
    /* the switches of the view, the circuit that is really there, and the program that was written for the healthy one */
    function sw() { return W.view === 'power' ? W.sw : (S.sw = S.sw || V.stand(store.d, {})); }
    function circuit() { var v = more[W.view]; return W.view === 'fault' && S.hunt ? S.hunt.x.d : v && v.design && v.design() || store.d; }
    function opt() { var v = more[W.view], q = v && v.prog && v.prog(); return W.view === 'fault' && S.hunt ? { prog: S.hunt.x.prog } : q ? { prog: q } : {}; }
    var memo = null;
    function now() {                                   // solved once for every state
      var d = circuit(), s = sw(), k = JSON.stringify([s.off, s.breaker, s.estop, s.start, s.go, s.hold, s.coils, s.by, d.wires.length]);
      if (memo && memo.k === k && memo.d === d && memo.from === store.d) return memo.s;
      var r = V.solve(d, s, opt()); memo = { k: k, d: d, from: store.d, s: r };
      return r;
    }
    var lay = null;
    function layers() { if (!lay || lay.d !== store.d) lay = { d: store.d, l: V.layers(store.d) }; return lay.l; }

    /* which switch was moved: it is shown from near (robot-move.js), and its contact closes a moment after the tap */
    function touched(old, s) {
      var k = ['off', 'breaker', 'estop', 'start'].filter(function (q) { return !!old[q] !== !!s[q]; })[0]; if (!k) return 0;
      if (store.moved) store.moved({ off: 'xt90', breaker: has('breaker') ? 'breaker' : 'psu' }[k] || k, T(k === 'breaker' && !has('breaker') ? L.sw.psu : L.sw[k]) + ': ' + T(L.sv[k][s[k] ? 1 : 0]));
      return P.robotMove ? P.robotMove.late(k, !!s[k]) : 0;
    }
    /* ---------- moving a switch: the new voltage runs through the wires ---------- */
    function change(fn) {
      var s = sw(), was = now(), look = was.look, amps = was.amps, old = { off: s.off, breaker: s.breaker, estop: s.estop, start: s.start }; s.coils = was.coils; fn(s);
      if (!s.go) s.hold = false;
      var late = touched(old, s);
      var is = now(); s.coils = is.coils;
      /* power came back while the stick was pushed: the dual driver waits for a zero command, and with another driver the motors start at once */
      W.jump = false;
      if (s.go && !was.hold && Object.keys(is.motors).some(function (m) { return is.motors[m] && !was.motors[m]; }) && S.lastGo === s.go) { W.jump = true; if (has('duo')) { s.hold = true; is = now(); s.coils = is.coils; } }
      S.lastGo = s.go;
      var dep = V.depth(circuit(), is), fresh = {}, lo = 1e9, any = false;
      Object.keys(is.look).forEach(function (id) { var on = is.look[id] !== 'off' && is.look[id] !== '0', p = look[id] !== 'off' && look[id] !== '0'; if ((on && !p) || (Math.abs(is.amps[id]) > 1e-5 && Math.abs(amps[id]) <= 1e-5)) { if (dep[id] < 1e6) { fresh[id] = dep[id]; lo = Math.min(lo, dep[id]); any = true; } } });
      if (any) Object.keys(fresh).forEach(function (id) { fresh[id] = (fresh[id] - lo) * 210; });
      S.wave = any ? { t: performance.now() + late, at: fresh, look: look } : null;
      return snd.turn(circuit(), { s: old, r: was }, { s: s, r: is }, { wave: any && W.view === 'power' ? fresh : null, at: late / 1000 });        // when the last sound of it is heard
    }
    function settle() { memo = null; var s = sw(), r = now(); s.coils = r.coils; read(false); }

    /* ---------- the multimeter ---------- */
    function read(sound) {
      var was = S.res; S.res = S.r && S.b && L.live[S.mode] ? V.meter(circuit(), sw(), S.mode, S.r, S.b, opt()) : null;
      if (sound && S.res && S.res.t === 'beep' && S.res.on && !(was && was.t === 'beep' && was.on)) snd.play('beep', 0.06);
      if (sound && S.res && S.res.t === 'live' && !(was && was.t === 'live')) snd.play('err', 0.06);
      return S.res;
    }
    function figures(r) {
      if (!r) return ['', ''];
      if (r.t === 'live') return ['Err', ''];
      if (r.t === 'V') return [(Math.abs(r.v) < 0.005 ? 0 : r.v).toFixed(2), 'V'];
      if (!isFinite(r.v)) return ['OL', ''];
      return r.v >= 1e6 ? [(r.v / 1e6).toFixed(1), 'MΩ'] : r.v >= 1000 ? [(r.v / 1000).toFixed(1), 'kΩ'] : [r.v < 10 ? r.v.toFixed(1) : Math.round(r.v) + '', 'Ω'];
    }
    function words(r) { var f = figures(r); return r && r.t === 'beep' ? T(r.on ? B('צפצוף', 'a beep') : B('אין צפצוף', 'no beep')) : '<span class="ltr">' + f[0] + (f[1] ? ' ' + f[1] : '') + '</span>'; }
    function meaning(r) {
      var m = L.m;
      if (r.t === 'live') return sw().off ? m.liveB : m.live;
      if (r.t === 'V') { var a = Math.abs(r.v); return a < 0.005 ? m.zero : r.v < -0.3 ? m.neg : a > 20 ? m.full : a > 7 ? m.mot : a > 4.5 && a < 5.5 ? m.five : a > 2.8 ? m.three : a > 1.1 && a < 1.6 ? m.pwm : m.odd; }
      if (r.t === 'beep') return r.on ? (r.v > 0.4 ? m.beepR : m.beep) : isFinite(r.v) ? m.quietR : m.quiet;
      return !isFinite(r.v) ? m.ol : r.v < 0.4 ? m.wire : r.v < 10 ? m.low : r.v < 1000 ? m.coil : m.high;
    }
    function probe(e) {
      var o = S.act === 'r' ? 'b' : 'r';
      if (S[o] && S[o][0] === e[0] && S[o][1] === e[1]) S[o] = null;                         // both probes on one terminal say nothing: the other one is lifted
      S[S.act] = e; if (!S.pin) S.act = o;                                                    // red, black, red, black. A probe that was chosen by its button keeps moving, and the other one stays
      if (S.r && S.b && S.hunt && !S.hunt.end) S.hunt.n++;
      snd.play('probe'); read(true); check(); h.render();
    }

    /* the screen of the meter. With a probe in the air it shows what a real one does: 0 volts, or no way at all */
    function screen() {
      var r = S.res, f = figures(r), v = S.mode === 'volt';
      return { mode: S.mode, txt: r ? f[0] : v || !L.live[S.mode] ? '0.00' : 'OL', unit: r ? f[1] : v || S.mode === 'ac' ? 'V' : S.mode === 'amp' ? 'A' : 'Ω', v: r && r.t === 'V' ? r.v : 0, err: !!r && r.t === 'live', on: !!r && r.t === 'beep' && r.on, act: S.act, r: S.r, b: S.b };
    }
    function dial(m) { S.mode = m; snd.play('dial'); read(true); check(); h.render(); }

    /* ---------- pieces of the panel ---------- */
    function tile(k, on, text, attr, cls) { return '<button type="button" class="lb-tile' + (on ? ' on' : '') + (cls ? ' ' + cls : '') + '" ' + attr + '><small>' + T(k === 'breaker' && !has('breaker') ? L.sw.psu : L.sw[k]) + '</small><b>' + text + '</b></button>'; }
    function switches() {
      var s = sw(), v = L.sv, free = W.view === 'meter' || W.view === 'fault', html = '';
      if (free && has('xt90')) html += tile('off', !s.off, T(v.off[s.off ? 1 : 0]), 'data-lsw="off"');
      html += tile('breaker', s.breaker, T(v.breaker[s.breaker ? 1 : 0]), 'data-lsw="breaker"');
      if (has('estop')) html += tile('estop', s.estop, T(v.estop[s.estop ? 1 : 0]), 'data-lsw="estop"', 'stop');
      if (has('start')) html += free ? tile('start', s.start, T(v.start[s.start ? 1 : 0]), 'data-lsw="start"', 'go') : tile('start', false, T(L.press), 'data-lsw="press"', 'go');
      return '<div class="lb-sw">' + html + '<div class="lb-tile lb-go"><small>' + T(L.sw.go) + '</small><span>' + [['-1', WL.back], ['0', WL.stop], ['1', WL.fwd]].map(function (q) { return btn('data-lgo="' + q[0] + '"', T(q[1]), String(s.go) === q[0] ? 'lb-g on' : 'lb-g'); }).join('') + '</span></div></div>';
    }
    function lamps(mini) {
      var r = now(), rows = [];
      function row(p, on, text) { rows.push('<li class="' + (on ? 'on' : '') + '"><i></i><b>' + esc(T(p)) + '</b><span>' + T(text) + '</span></li>'); }
      store.d.parts.forEach(function (p) {
        var k = E.kindOf(p);
        if (k === 'pico' || k === 'receiver') row(k === 'pico' ? WL.st.pico : WL.st.rx, r.on[p.id], r.on[p.id] ? WL.st.up : WL.st.down);
        if (k === 'relay') row(WL.st.rel, r.coils[p.id], r.coils[p.id] ? WL.st.held : WL.st.drop);
        if (k === 'contactor') row(WL.st.con, r.coils[p.id], r.coils[p.id] ? WL.st.closed : WL.st.open);
      });
      store.d.parts.forEach(function (p) { if (E.kindOf(p) !== 'motor') return; var g = store.A.G[p.id], w = r.motors[p.id] * ((g && g.out) || 1); row(E.nameOf(store.d, p), !!w, w > 0 ? WL.st.f : w < 0 ? WL.st.b : WL.st.s); });
      return '<ul class="lb-lamps' + (mini ? ' mini' : '') + '">' + rows.join('') + '</ul>' + (W.jump ? '<p class="' + (sw().hold ? 'rw-note' : 'callout') + '">' + T(sw().hold ? WL.held : WL.jump) + '</p>' : '');
    }
    function device() {
      var r = S.res, f = figures(r);
      function slot(k, name) { var e = S[k]; return '<button type="button" class="lb-probe ' + k + (S.act === k ? ' act' : '') + '" data-lact="' + k + '" title="' + T(L.pinT) + '"><i></i><span><small>' + (S.pin === k ? '📌 ' : '') + T(name) + (e ? ' · ' + esc(short(part(e[0]))) : '') + '</small><b>' + (e ? '<bdi>' + esc(T(E.termName(part(e[0]), e[1]))) + '</bdi>' : S.act === k ? T(L.put) : '…') + '</b></span></button>'; }
      /* the meter itself stands at the side of the screen (robot-meter.js). Here: what it says in words, and the same dial and probes as buttons */
      var said = r ? '<b class="lb-val" dir="ltr">' + (r.t === 'live' ? 'Err' : f[0] + (f[1] ? ' ' + f[1] : '')) + (r.t === 'beep' && r.on ? ' 🔊' : '') + '</b> ' : '';
      return '<div class="lb-dmm"><small class="muted lb-dt">' + T(L.dialT) + '</small><div class="lb-modes">' + ['volt', 'beep', 'ohm'].map(function (m) { return btn('data-lmode="' + m + '"', '<i dir="ltr">' + { volt: 'V⎓', beep: '•))', ohm: 'Ω' }[m] + '</i>' + T(L.modes[m]), S.mode === m ? 'lb-m on' : 'lb-m'); }).join('') + '</div>' + slot('r', L.red) + slot('b', L.black) + '</div>' +
        (r ? '<p class="lb-mean' + (r.t === 'live' ? ' bad' : '') + '" aria-live="polite">' + said + T(meaning(r)) + '</p>' : '<p class="' + (L.live[S.mode] ? 'muted lb-small' : 'rw-note') + '">' + T(L.modeT[S.mode]) + '</p>');
    }
    /* a board with dozens of pins: the display stays above its long list */
    function many() { return !!store.sel && /^(pico|receiver)$/.test(E.kindOf(part(store.sel) || {})); }
    function terms() {
      var p = store.sel && part(store.sel);
      return p && E.kindOf(p) ? '<div class="card lb-part"><div class="lb-ph"><b>' + esc(T(E.nameOf(store.d, p))) + '</b>' + btn('data-lact="far"', T(L.far), 'btn ghost small') + '</div>' + h.terms(p) + '</div>' : '';
    }

    /* every part by its name: the buttons and the motors are not on the plate, and are hard to tap */
    function picks(open) {
      return '<details class="lb-pick"' + (open ? ' open' : '') + '><summary>' + T(L.listT) + '</summary><div class="chips">' + store.d.parts.filter(function (p) { return E.kindOf(p) && Object.keys(E.terms(p)).length; }).map(function (p) { return btn('data-lpart="' + p.id + '"', esc(short(p)), 'chip'); }).join('') + '</div></details>';
    }
    /* what a chosen part is for, beside the current that runs through it */
    function about() {
      var p = store.sel && part(store.sel), k = p && E.kindOf(p); if (!k) return '';
      return '<div class="card lb-part"><div class="lb-ph"><b>' + esc(T(E.nameOf(store.d, p))) + '</b>' + btn('data-lact="far"', T(L.far), 'btn ghost small') + '</div>' + (E.KINDS[k].role ? '<p>' + esc(T(E.KINDS[k].role)) + '</p>' : '') + (P.robotFilms ? P.robotFilms.btns(P.robotFilms.of(k), 1) : '') + '</div>';
    }
    /* ---------- power: the current ---------- */
    function story() { return has('contactor') && has('relay') && has('start') && has('estop') && has('breaker') ? ROBOT : has('psu') && has('estop') && has('driver') ? BENCH : null; }
    function goStep(i) {
      var st = story(); if (!st) return;
      if (i < 0 || i >= st.length) { S.step = -1; h.render(); return; }
      if (i !== S.step + 1 || i === 0) { var set = {}; for (var q = 0; q <= i; q++) { Object.keys(st[q].set).forEach(function (k) { set[k] = st[q].set[k]; }); if (q < i || i === 0) { if (q === 0) { W.sw = { breaker: false, estop: true, go: 0, coils: {} }; memo = null; S.lastGo = 0; } Object.keys(st[q].set).forEach(function (k) { W.sw[k] = st[q].set[k]; }); memo = null; W.sw.coils = now().coils; } } }
      if (i === st.length - 1 && !saved.p) { saved.p = 1; keep(); }
      S.step = i; if (i) change(function (s) { Object.keys(st[i].set).forEach(function (k) { s[k] = st[i].set[k]; }); }); else S.wave = null;
      h.render(); h.top();
    }
    function wireInfo() {
      var w = W.sel && (circuit().wires || []).filter(function (x) { return x.id === W.sel; })[0], r = now(); if (!w) return '<p class="muted lb-small">' + T(L.wireTip || L.wireT) + '</p>';
      var no = store.d.wires.indexOf(w) + 1, i = r.amps[w.id], a = Math.abs(i), v = r.look[w.id], u = r.at(w.a[0] + '.' + w.a[1]), to = i > 0 ? w.b : w.a, isSig = v === 'sig' || (v === 'off' && a < 0.002);
      return '<div class="card lb-wire"><b>' + T(L.inWire) + ' (' + no + ')</b><p>' + esc(T(E.endName(store.d, w.a))) + ' ⇄ ' + esc(T(E.endName(store.d, w.b))) + '</p><div class="lb-nums"><span class="ltr">' + (v === '0' || v === 'off' ? '0' : u.toFixed(1)) + ' V</span><span class="ltr">' + (a < 1e-5 ? '0 A' : a < 0.001 ? '&lt; 1 mA' : a < 1 ? Math.round(a * 1000) + ' mA' : a.toFixed(1) + ' A') + '</span></div>' +
        (a >= 1e-5 ? '<p>' + T(L.flows) + ' <b>' + esc(T(E.endName(store.d, to))) + '</b>' + (isSig ? ' (' + T(L.cmd) + ')' : '') + '</p>' : '<p>' + T(L.none) + '</p>') + (v === '0' ? '<p class="muted">' + T(L.minusW) + '</p>' : '') + '</div>';
    }
    function powerHtml() {
      if (!whole()) return '<p class="callout">' + T(L.todo) + '</p>' + h.old();
      var st = story(), html = '';
      if (st) html += S.step < 0 ? '<div class="card lb-story"><h3>⚡ ' + T(L.storyH) + '</h3><p>' + T(B(L.storyT.he.replace('שמונה', { 5: 'חמישה', 8: 'שמונה' }[st.length] || st.length), L.storyT.en)) + '</p>' + btn('data-lstep="0"', T(L.begin), 'btn') + '</div>'
        : '<div class="card lb-story on"><small class="muted">' + T(L.step) + ' ' + (S.step + 1) + ' ' + T(L.of) + ' ' + st.length + '</small><h3>' + T(st[S.step].t) + '</h3><p>' + T(st[S.step].p) + '</p><div class="rf-acts">' + (S.step < st.length - 1 ? btn('data-lstep="' + (S.step + 1) + '"', T(L.next), 'btn') : btn('data-lstep="-1"', T(L.endS), 'btn') + btn('data-wview="home"', T(P.robotWireText.allLabs))) + (S.step ? btn('data-lstep="' + (S.step - 1) + '"', T(L.prev)) : '') + '</div></div>';
      html += '<h3>' + T(L.layH) + '</h3><div class="chips rw-views">' + Object.keys(V.LAYERS).map(function (k) { return btn('data-llay="' + k + '"', T(V.LAYERS[k]), 'chip' + (S.layer === k ? ' on' : '')); }).join('') + '</div><p class="muted lb-small">' + T(L.layT[S.layer]) + '</p>';
      html = about() + html;
      if (S.step < 0) html += '<h3>' + T(L.free) + '</h3>' + switches();
      return html + wireInfo() + '<h3>' + T(L.sees) + '</h3>' + lamps() + '<ul class="lb-leg">' + L.legend.map(function (q) { return '<li><i style="background:' + q[0] + '"></i>' + T(q[1]) + '</li>'; }).join('') + '</ul>';
    }

    /* ---------- meter ---------- */
    function tasks() { return V.tasks(store.d); }
    function curTask() { var ts = tasks(); return S.task && S.task !== '-' ? ts.filter(function (t) { return t.key === S.task; })[0] : null; }
    function state(t) { return V.taskDone(store.d, t, { mode: S.mode, a: S.r, b: S.b, sw: sw(), coils: now().coils }); }
    function check() {
      if (W.view !== 'meter' || S.real) return;
      var t = curTask(); if (t && !S.ok && state(t) === 'ok') { S.ok = t.key; saved.t[t.key] = 1; keep(); snd.play('good', S.res && S.res.t === 'beep' && S.res.on ? 0.6 : 0.3); }
    }
    function showTask(t) { S.mode = t.mode; S.r = t.a; S.b = t.b; S.act = 'r'; S.sw = V.stand(circuit(), t.set, opt()); settle(); snd.play('probe'); snd.play('probe', 0.12); if (S.res && S.res.t === 'beep' && S.res.on) snd.play('beep', 0.2); check(); h.render(); h.focusPart(t.a[0]); }
    /* the switches that still stand the wrong way for this measurement */
    function missing(t) {
      var s = sw(), out = Object.keys(t.set).filter(function (k) { return k !== 'coil' && !!s[k] !== !!t.set[k]; }).map(function (k) { return T(k === 'breaker' && !has('breaker') ? L.sw.psu : L.sw[k]) + ': <b>' + T(L.sv[k][t.set[k] ? 1 : 0]) + '</b>'; });
      if (!out.length && t.set.coil) out.push('<b>' + T(L.startT) + '</b>');
      return out.join(', ');
    }
    function taskCard() {
      var ts = tasks(), t = curTask(), left = ts.filter(function (x) { return !saved.t[x.key]; }), i;
      if (S.real) { var rt = P.robotCode.tests(store.d).filter(function (x) { return x.key === S.real; })[0]; return rt ? '<div class="card lb-task"><small class="muted">' + T(L.realH) + '</small><p>' + T(L.place) + ' <b>' + esc(T(rt.a)) + '</b>, ' + T(L.placeB) + ' <b>' + esc(T(rt.b)) + '</b>.</p><p><small class="muted">' + T(L.exp) + '</small><br><b>' + esc(T(rt.want)) + '</b></p><div class="rf-acts">' + btn('data-lact="steps"', T(L.back), 'btn small') + '</div></div>' : ''; }
      if (!t) return '';
      i = ts.map(function (x) { return x.key; }).indexOf(t.key); var s = S.ok === t.key ? 'ok' : state(t), same = s === 'no' && S.r && S.b && V.taskDone(store.d, t, { mode: t.mode, a: S.r, b: S.b, sw: sw(), coils: now().coils }) !== 'no';
      return '<div class="card lb-task' + (s === 'ok' ? ' ok' : store.sel ? ' slim' : '') + '"><small class="muted">' + T(L.task) + ' ' + (i + 1) + ' ' + T(L.of) + ' ' + ts.length + '</small><p><b>' + T(t.t) + '</b></p>' +
        (s === 'ok' ? '<p class="expect">✔ ' + T(L.okT) + ' ' + T(t.why) + '</p>' : same ? '<p class="rw-note">' + T(L.modeW) + ' "' + T(L.modes[t.mode]) + '".</p>' : s === 'set' ? '<p class="rw-note">' + T(L.setT) + ' ' + missing(t) + '.</p>' : s === 'back' ? '<p class="rw-note">' + T(L.backT) + '</p>' : '') +
        '<div class="rf-acts">' + (s === 'ok' ? (left.length ? btn('data-ltask="next"', T(L.nextT), 'btn small') : btn('data-wview="fault"', T(L.toF), 'btn small')) : btn('data-ltask="show"', '👀 ' + T(L.showT)) + btn('data-ltask="skip"', T(L.nextT))) + '</div></div>';
    }
    function meterHtml() {
      if (!whole()) return '<p class="callout">' + T(L.todo) + '</p>' + h.example();
      var ts = tasks(), n = ts.filter(function (t) { return saved.t[t.key]; }).length;
      if (S.task === null && !S.real) S.task = (ts.filter(function (t) { return !saved.t[t.key]; })[0] || { key: '-' }).key;
      return taskCard() + (many() ? device() + terms() : terms() + device()) + switches() + (store.sel ? '' : picks()) + '<p class="muted lb-small">' + (store.sel ? '' : T(L.pickT) + ' ') + T(L.pinT) + '</p><p class="rw-note">' + T(L.safe) + '</p><h3>' + T(L.tasksH) + ' <small class="muted ltr">' + n + '/' + ts.length + '</small></h3><p class="muted lb-small">' + T(n === ts.length ? L.allT : L.tasksT) + '</p>' + (n === ts.length ? '<div class="rf-acts">' + btn('data-wview="fault"', T(L.toF), 'btn small') + '</div>' : '') +
        '<ul class="rw-list">' + ts.map(function (t) { return '<li><button type="button" data-ltask="' + t.key + '"' + (S.task === t.key ? ' class="on"' : '') + '>' + (saved.t[t.key] ? '<i class="rw-ok">✔</i>' : '<i class="rb-no"></i>') + '<span>' + T(t.t) + '</span></button></li>'; }).join('') + '</ul>';
    }

    /* ---------- faults ---------- */
    var pool = null;
    function faults() { if (!pool || pool.d !== store.d) { var pr = V.roles(store.d); pool = { d: store.d, l: V.spoil(store.d), ok: V.signs(store.d, pr) }; pool.l.forEach(function (x) { x.s = V.signs(x.d, x.prog); }); } return pool.l; }
    /* what somebody says about the robot, from what it does */
    function complaint(x) {
      var s = x.s, o = pool.ok, con = o[1] !== '';
      if (!s[0] && s[1] === '' && s[3].replace(/[0,]/g, '') === '') return con ? 'dead' : has('contactor') ? 'dead' : 'deadB';
      if (con && !s[1]) return 'nostart';
      if (con && s[1] === o[1] && s[2] !== o[2]) return 'hold';
      if (con && s[1] !== o[1]) return 'one';
      if (s[3] === o[3]) return 'stick';
      var a = s[3].split(','), b = o[3].split(','), zero = a.filter(function (q) { return q === '0'; }).length;
      return zero === a.length ? (con ? 'stick' : 'stickB') : zero ? 'side' : 'spin';
    }
    function startHunt(x) {
      if (!x) {
        var l = faults(), of = l.filter(function (q) { return q.f.lvl === S.lvl; }), fresh = of.filter(function (q) { return !saved.f[q.k]; }), rest = l.filter(function (q) { return !saved.f[q.k]; });
        var from = fresh.length ? fresh : rest.length ? rest : of.length ? of : l; x = from[Math.floor(Math.random() * from.length)];
      }
      S.hunt = { x: x, c: complaint(x), n: 0, hint: 0, pick: false, wrong: null, end: null, opts: null }; S.r = S.b = null; S.act = 'r'; S.pin = null; S.mode = 'volt'; S.sw = V.stand(x.d, {}, { prog: x.prog }); S.layer = 'all'; S.wave = null; W.flash = []; store.sel = null; memo = null; S.res = null;
      h.render(); h.top(); h.plate();
    }
    /* the fault among others that look alike from outside */
    function choices() {
      var H = S.hunt; if (H.opts) return H.opts;
      var me = H.x, l = faults().filter(function (q) { return q !== me; });
      function far(q) { return q.s.reduce(function (n, v, i) { return n + (v === me.s[i] ? 0 : i ? 1 : 2.5); }, 0) + Math.random() * 0.8; }
      var near = l.map(function (q) { return { q: q, f: far(q) }; }).sort(function (a, b) { return a.f - b.f; }).slice(0, 3).map(function (z) { return z.q; }).concat([me]);
      for (var i = near.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = near[i]; near[i] = near[j]; near[j] = t; }
      return (H.opts = near);
    }
    function readAt(d, p, prog) { return V.meter(d, V.stand(d, p.sw, { prog: prog }), p.mode, p.a, p.b, { prog: prog }); }
    function alike(a, b) { return a.t === b.t && (a.t === 'beep' ? a.on === b.on : a.t === 'live' || (!isFinite(a.v) && !isFinite(b.v)) || Math.abs(a.v - b.v) <= Math.abs(b.v) * 0.1 + 0.05); }
    function proofText(p) { return '<b>' + esc(T(E.endName(store.d, p.a))) + '</b> ⇄ <b>' + esc(T(E.endName(store.d, p.b))) + '</b>, ' + T(L.modes[p.mode]); }
    function finish(won) {
      var H = S.hunt, x = H.x; snd.play(won ? 'win' : 'so'); H.end = won ? 'won' : 'gave'; H.pick = false; H.wrong = null;
      if (won) { saved.f[x.k] = 1; saved.n = (saved.n || 0) + 1; keep(); }
      W.flash = x.wire ? [x.wire] : []; S.layer = 'all'; S.mode = x.probe.mode; S.r = x.probe.a; S.b = x.probe.b; S.sw = V.stand(x.d, x.probe.sw, { prog: x.prog }); S.wave = null; settle(); h.render(); h.top();
      if (x.wire) h.focusWire(x.wire); else h.focusPart(x.part);
    }
    function layerOf(x) { var l = layers(); if (x.wire) { var o = l[x.wire]; return o.power ? 'power' : o.safe && !o.brain ? 'safe' : 'brain'; } var k = E.kindOf(part(x.part)); return k === 'estop' || k === 'relay' || k === 'start' || (k === 'contactor' && x.k === 'conCoil') ? 'safe' : k === 'buck' || k === 'fuse' ? 'brain' : 'power'; }
    function faultHtml() {
      if (!whole()) return '<p class="callout">' + T(L.todo) + '</p>' + h.example();
      var l = faults(), n = l.filter(function (x) { return saved.f[x.k]; }).length, H = S.hunt;
      if (H && pool.l.indexOf(H.x) < 0) H = S.hunt = null;                                  // the design was changed
      if (!H) return '<div class="card lb-story"><h3>🔍 ' + T(L.fH) + '</h3><p>' + T(L.fT) + '</p><div class="chips">' + [1, 2, 3].filter(function (v) { return l.some(function (x) { return x.f.lvl === v; }); }).map(function (v) { var of = l.filter(function (x) { return x.f.lvl === v; }); return btn('data-llvl="' + v + '"', T(L.lv[v]) + ' <small class="ltr">' + of.filter(function (x) { return saved.f[x.k]; }).length + '/' + of.length + '</small>', 'chip' + (S.lvl === v ? ' on' : '')); }).join('') + '</div><div class="rf-acts">' + btn('data-lhunt="go"', T(L.go), 'btn') + '</div></div>' + (Object.keys(saved.t).length ? '' : '<p class="rw-note">' + T(L.firstT) + ' ' + btn('data-wview="meter"', T(L.toM)) + '</p>') + '<p class="muted">' + T(n === l.length ? L.allF : L.found) + ' <b class="ltr">' + n + '/' + l.length + '</b></p>' + bar(n, l.length);
      var x = H.x, f = x.f;
      if (H.end) {
        var bad = readAt(x.d, x.probe, x.prog), good = readAt(store.d, x.probe, x.prog);
        return '<div class="card lb-story ' + (H.end === 'won' ? 'won' : '') + '"><small class="muted">' + T(H.end === 'won' ? L.yes : L.gave) + (H.end === 'won' ? ' · ' + H.n + ' ' + T(L.count) : '') + '</small><h3>' + (H.end === 'won' ? '🎉 ' : '') + T(f.n) + '</h3><p>' + T(!has('contactor') && f.whyB || f.why) + '</p><p><small class="muted">' + T(L.proof) + '</small><br>' + proofText(x.probe) + '. ' + T(L.got) + ': <b>' + words(bad) + '</b>, ' + T(L.should) + ' <b>' + words(good) + '</b>.</p>' + (x.wire ? '<p class="muted">' + T(V.LOOSE) + '</p>' : '') + '<p class="expect"><b>' + T(L.fix) + ':</b> ' + T(f.fix) + '</p><div class="rf-acts">' + btn('data-lhunt="go"', T(L.another), 'btn') + btn('data-lhunt="home"', T(L.fH)) + '</div></div>' + device();
      }
      return '<div class="card lb-story"><small class="muted">' + T(L.says) + ' · ' + T(L.lv[f.lvl]) + '</small><p class="lb-say">' + T(L.say[H.c]) + '</p>' + (H.hint ? '<p class="rw-note">💡 ' + T(H.hint === 1 ? L.h1[H.c] : H.hint === 2 ? L.h2 : L.h3) + (H.hint === 2 ? ' <b>' + T(V.LAYERS[layerOf(x)]) + '</b>' : '') + '</p>' : '') +
        (H.pick ? '<h3>' + T(L.what) + '</h3>' + (H.wrong ? '<p class="callout">' + T(L.no) + ' ' + H.wrong + '</p>' : '') + '<div class="lb-opts">' + choices().map(function (q, i) { return '<button type="button" data-lpick="' + i + '"' + (H.tried && H.tried[q.k] ? ' disabled' : '') + '>' + T(q.f.n) + '</button>'; }).join('') + '</div><div class="rf-acts">' + btn('data-lhunt="more"', T(L.more)) + '</div>'
          : '<div class="rf-acts">' + btn('data-lhunt="know"', '✋ ' + T(L.know), 'btn small') + (H.hint < 3 ? btn('data-lhunt="hint"', '💡 ' + T(L.hint)) : btn('data-lhunt="quit"', T(L.quit))) + '</div>') + '</div>' +
        (H.pick ? '' : (many() ? device() + terms() + switches() + lamps(true) : terms() + switches() + lamps(true) + device()) + (store.sel ? '' : picks()) + '<p class="muted lb-small">' + (store.sel ? '' : T(L.pickT) + ' ') + T(L.pinT) + '</p>');
    }
    function bar(n, of) { return '<div class="rf-tour-bar"><i style="width:' + Math.round(n / of * 100) + '%"></i></div>'; }

    /* ---------- the clicks ---------- */
    function click(b) {
      var v, H = S.hunt;
      if (b.hasAttribute('data-snd')) { snd.set(!snd.on()); b.textContent = snd.on() ? '🔊' : '🔇'; b.title = T(snd.on() ? snd.text.on : snd.text.off); b.setAttribute('aria-label', b.title); return true; }
      if ((v = b.getAttribute('data-lpart'))) { if (store.sel !== v) store.select(v); return true; }
      if (more[W.view] && more[W.view].click(b)) return true;
      function a(n) { return (v = b.getAttribute('data-' + n)) !== null; }
      if (a('lsw')) {
        if (v === 'press') { if (store.pressed) store.pressed(); var end = change(function (s) { s.start = true; }), s0 = sw(), r0 = now(), w = S.wave; s0.start = false; memo = null; s0.coils = now().coils; S.wave = w; snd.turn(circuit(), { s: { off: s0.off, breaker: s0.breaker, estop: s0.estop, start: true }, r: r0 }, { s: s0, r: now() }, { at: Math.max(0.22, end + 0.16) }); }
        else change(function (s) { s[v] = !s[v]; });
        S.step = W.view === 'power' ? -1 : S.step; read(true); check(); h.render(); return true;
      }
      if (a('lgo')) { change(function (s) { s.go = +v; }); read(true); check(); h.render(); return true; }
      if (a('lstep')) { goStep(+v); return true; }
      if (a('llay')) { S.layer = v; h.render(); return true; }
      if (a('lmode')) { dial(v); return true; }
      if (a('lact')) { if (v === 'far') { store.sel = null; h.render(); h.plate(); } else if (v === 'steps') { S.real = null; h.view('build'); } else { S.pin = S.pin === v ? null : v; S.act = v; h.render(); } return true; }
      if (a('ltask')) {
        var ts = tasks(), t = curTask(), i = ts.map(function (x) { return x.key; }).indexOf(t && t.key);
        if (v === 'show') { if (t) showTask(t); return true; }
        if (v === 'next' || v === 'skip') { var nx = ts.slice(i + 1).concat(ts.slice(0, i)).filter(function (q) { return !saved.t[q.key]; })[0]; v = nx ? nx.key : '-'; }
        S.task = v; S.ok = null; S.real = null; S.r = S.b = null; S.act = 'r'; S.pin = null; S.res = null; S.sw = V.stand(store.d, {}); memo = null; store.sel = null; h.render(); h.top(); h.plate(); return true;
      }
      if (a('llvl')) { S.lvl = +v; h.render(); return true; }
      if (a('lhunt')) {
        if (v === 'go') startHunt(); else if (v === 'home') { S.hunt = null; S.r = S.b = null; S.res = null; W.flash = []; memo = null; h.render(); h.top(); h.plate(); }
        else if (v === 'know') { H.pick = true; H.wrong = null; h.render(); h.top(); } else if (v === 'more') { H.pick = false; h.render(); h.top(); }
        else if (v === 'quit') finish(false);
        else if (v === 'hint') { H.hint++; if (H.hint === 2) S.layer = layerOf(H.x); if (H.hint === 3) { S.layer = 'all'; var p = H.x.probe; S.mode = p.mode; S.r = p.a; S.b = p.b; S.act = 'r'; S.sw = V.stand(H.x.d, p.sw, { prog: H.x.prog }); settle(); h.focusPart(p.a[0]); } h.render(); h.top(); }
        return true;
      }
      if (a('lpick')) {
        var q = choices()[+v]; if (q === H.x) { finish(true); return true; } snd.play('no');
        var bad = readAt(H.x.d, q.probe, H.x.prog), good = readAt(store.d, q.probe, H.x.prog); H.tried = H.tried || {}; H.tried[q.k] = 1;
        H.wrong = alike(bad, good) ? T(L.noGood) + ' ' + words(bad) + ' (' + proofText(q.probe) + '). ' + T(L.noGoodB) : T(L.noLate); h.render(); h.top(); return true;
      }
      return false;
    }

    /* ---------- the other exercises, each in a file of its own ---------- */
    var cx = {
      S: S, W: W, T: T, esc: esc, btn: btn, store: store, h: h, saved: saved, keep: keep, part: part, has: has, now: now, forget: function () { memo = null; }, switches: switches, lamps: lamps, picks: picks, touched: touched
    };
    more = { solo: P.robotSolo(cx), what: P.robotWhat(cx), run: P.robotRun(cx), ends: P.robotEnds(cx) };
    var ORDER = ['power', 'what', 'meter', 'fault', 'run', 'ends', 'solo'], ICON = { power: '⚡', what: '💥', meter: '📟', fault: '🔍', run: '💻', ends: '🔧', solo: '✍️' };
    function title(v) { return T(more[v] ? more[v].title : L.names[v]); }
    function progress(v) {
      if (v === 'power') return [saved.p ? 1 : 0, 1]; if (more[v]) return [more[v].done(), more[v].of()];
      var l = v === 'meter' ? tasks().map(function (t) { return saved.t[t.key]; }) : faults().map(function (x) { return saved.f[x.k]; }); return [l.filter(Boolean).length, l.length];
    }
    function homeHtml() {
      var ok = whole(), next = null, rows = ORDER.map(function (v) {
        var can = ok || v === 'ends', p = can ? progress(v) : [0, 0], full = p[1] && p[0] >= p[1]; if (can && !full && !next) next = v;
        return '<button type="button" class="lh-row' + (next === v ? ' next' : '') + '" data-wview="' + v + '"' + (can ? '' : ' disabled') + '><i>' + ICON[v] + '</i><span><b>' + title(v) + '</b><small>' + T(L.about[v]) + '</small>' + (p[1] > 1 ? '<u class="lh-bar"><s style="width:' + Math.round(p[0] / p[1] * 100) + '%"></s></u>' : '') + '</span><em class="ltr">' + (full ? '✔' : p[1] > 1 ? p[0] + '/' + p[1] : '') + '</em></button>';
      });
      return '<div class="lh"><p class="muted lb-small">' + T(L.homeT) + '</p>' + (ok ? '' : '<p class="callout">' + T(L.todo) + '</p>' + h.example()) + '<div class="lh-list">' + rows.join('') + '</div></div>';
    }

    return {
      html: function (v) { if (v === 'home') return homeHtml(); if (more[v]) return whole() || v === 'ends' ? more[v].html() : '<p class="callout">' + T(L.todo) + '</p>' + h.example(); if (v !== 'power') read(false); return v === 'power' ? powerHtml() : v === 'meter' ? meterHtml() : faultHtml(); },
      has: function (v) { return ALL.test(v); }, name: function (v) { return v === 'home' ? '⚡ ' + T(L.homeH) : ICON[v] + ' ' + title(v); },
      join: function (e) { more.solo.join(e); }, wires: function () { return W.view === 'solo' ? more.solo.wires() : null; }, more: more,
      click: click, probe: probe, dial: dial, grab: function (k) { S.pin = S.pin === k ? null : k; S.act = k; h.render(); },
      open: function (v) {
        snd.quiet(); snd.wake(); W.hi = null; Object.keys(more).forEach(function (k) { if (k !== v && k === was && more[k].leave) more[k].leave(); }); was = v; memo = null; S.wave = null; S.fx = null;
        if (v === 'home' || more[v]) { W.flash = []; W.sel = null; S.layer = 'all'; if (more[v] && whole()) more[v].open(); else if (v === 'ends') more.ends.open(); return; }
        if (v !== 'fault' || !S.hunt) W.flash = []; if (v === 'power') { W.sw.start = false; W.sw.coils = now().coils; S.lastGo = W.sw.go; } else { S.lastGo = 0; if (v === 'meter') { S.sw = V.stand(store.d, {}); S.layer = 'all'; if (!S.keep) { S.r = S.b = null; S.act = 'r'; } } else if (S.hunt) S.sw = V.stand(S.hunt.x.d, {}, { prog: S.hunt.x.prog }); S.res = null; } S.keep = false; if (v !== 'meter') S.real = null; },
      /* one test of the real robot, first here: from the step by step view */
      real: function (key) { var t = V.preset(store.d, key); if (!t) return; h.view('meter'); S.real = key; S.mode = t.mode; S.r = t.a; S.b = t.b; S.act = 'r'; S.sw = V.stand(store.d, t.set); settle(); h.render(); h.focusPart(t.a[0]); },
      hunt: function (k) { startHunt(faults().filter(function (x) { return x.k === k; })[0]); }, faults: function () { return faults().map(function (x) { return x.k; }); },
      /* where the switches stand now, for the model: null outside the exercises */
      stand: function () { if (!W.on || !ALL.test(W.view) || W.view === 'home' || W.view === 'ends' || !whole()) return null; var s = sw(); return { view: W.view, off: s.off, breaker: s.breaker, estop: s.estop, start: s.start, coils: now().coils }; },
      stall: function () { var v = W.on && more[W.view]; return v && v.stuck && v.stuck() || null; },       // a motor that gets current and cannot turn: it is heard
      sound: function () { var t = T(snd.on() ? snd.text.on : snd.text.off); return btn('data-snd title="' + t + '" aria-label="' + t + '"', snd.on() ? '🔊' : '🔇', 'lb-tab lb-snd'); },
      full: function () { return W.on && ALL.test(W.view) && (whole() || W.view === 'home' || W.view === 'ends'); },       // the whole screen, without the tools of the workshop
      can: function (key) { return whole() && !!V.preset(store.d, key); },
      motors: function () {
        var v = more[W.view]; if (W.view === 'home' || !whole() || (v && !v.runs()) || W.view === 'run') return W.view === 'run' ? store.motorDir : null;
        var m = now().motors, stuck = v && v.stuck && v.stuck(); if (stuck) { m = Object.assign({}, m); m[stuck] = 0; }
        return Object.keys(m).some(function (k) { return m[k]; }) ? m : null; },
      /* for the drawing: null while the wiring is not whole. The hunt shows no voltages: finding them is the exercise */
      scene: function () {
        if (!whole()) return null;
        if (more[W.view]) return more[W.view].scene(now());
        var r = now(), hunt = W.view === 'fault' && S.hunt, m = W.view !== 'power';
        return { spots: m, look: m ? null : r.look, amps: m ? null : r.amps, layer: S.layer === 'all' ? null : S.layer, layers: layers(), wave: m ? null : S.wave, r: m ? S.r : null, b: m ? S.b : null, act: S.act, lost: hunt && hunt.end && hunt.x.wire, dmm: W.view === 'meter' || hunt ? screen() : null };
      }
    };
  };
  P.robotLabText = L;
})(window.PICO);
