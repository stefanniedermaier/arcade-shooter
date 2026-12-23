/**
 * Player-facing release notes, shown in the *What's new* dialog after an update (`whatsNew.ts`), as in Riddles.
 * Newest version first. Short, plain sentences about what players notice; the full, technical list stays in
 * CHANGELOG.md. Every release needs an entry for its version (checked by a test); a release without anything worth
 * telling may have empty lists, then no dialog is shown for it.
 */
export interface ReleaseNote {
  /** `MAJOR.MINOR.PATCH`, as in package.json. */
  version: string;
  /** Release date (`YYYY-MM-DD`). */
  date: string;
  en: readonly string[];
  de: readonly string[];
}

export const releaseNotes: readonly ReleaseNote[] = [
  {
    version: '0.11.1',
    date: '2026-12-23',
    en: [
      'Fixed: the Laser Show mid-boss no longer freezes the World Tour.',
      'The new clouds need fewer achievements: 12, 18 and 24 instead of 14, 20 and 26. The Weather Guide achievement is gone.',
    ],
    de: [
      'Behoben: Der Zwischenboss Lasershow friert die Weltreise nicht mehr ein.',
      'Die neuen Wolken brauchen weniger Erfolge: 12, 18 und 24 statt 14, 20 und 26. Der Wetterkunde-Erfolg ist entfallen.',
    ],
  },
  {
    version: '0.11.0',
    date: '2026-12-22',
    en: [
      'Achievements: 35 goals to reach, from campaign wins and cloud masteries to small feats. A new page on the start screen shows all of them with your progress, and what you managed before counts too.',
      'Three new clouds, unlocked by achievements: the Blood Snow Cloud, the Virga Cloud and the Acid Cloud. Each has its own key achievement, or unlocks once you have enough achievements in all.',
      'Blood Snow Cloud: blood flakes that lay scour on enemies. Kills fill your rage, which makes it fire faster and pierce – keep the kills coming.',
      'Virga Cloud: very dense rain that only reaches half the field and leaves a cold layer behind that slows enemies.',
      'Acid Cloud: acid drops slow the enemy shots they pass through and grow stronger with every one.',
      'Twelve new cards and twelve new synergies for the new clouds.',
    ],
    de: [
      'Erfolge: 35 Ziele, von Kampagnensiegen und Wolken-Meisterschaften bis zu kleinen Kunststücken. Eine neue Seite auf dem Startbildschirm zeigt alle mit deinem Fortschritt, und was du schon geschafft hast, zählt mit.',
      'Drei neue Wolken, freigeschaltet durch Erfolge: die Blutschneewolke, die Virgawolke und die Säurewolke. Jede hat ihren Schlüssel-Erfolg oder kommt, sobald du genug Erfolge gesammelt hast.',
      'Blutschneewolke: Blutflocken, die Schliff auf die Gegner legen. Abschüsse füllen deine Wut, die schneller schießen und durchschlagen lässt – bleib dran.',
      'Virgawolke: sehr dichter Regen, der nur bis zur Hälfte des Felds reicht und eine kalte Schicht hinterlässt, die Gegner bremst.',
      'Säurewolke: Ätztropfen bremsen gegnerische Schüsse, durch die sie fliegen, und werden mit jedem stärker.',
      'Zwölf neue Karten und zwölf neue Synergien für die neuen Wolken.',
    ],
  },
  {
    version: '0.10.0',
    date: '2026-12-21',
    en: [
      'World Tour and Boss Rush have rules of their own now, so builds no longer melt everything: a limited number of card places (more after every boss or fight), and you can sell cards in "My upgrades" for half their price.',
      'In these modes damage, fire rate and charge cards add up instead of multiplying, upgrade levels cost more, sparks are weaker and Overcharge stops at 5 levels. Waves pay a bit less, and leftover coins count as points at the end.',
      'In return the enemies of the World Tour grow much more gently over the first lap, and Boss Rush bosses gain 50 % per pass again.',
      'High Voltage: sparks jump on once more instead of as often as the chain lightning.',
      'Plate Compactor (Hard, mine): the gap in its quake ring is wider and opens inside the field instead of at the edge.',
    ],
    de: [
      'Weltreise und Bosskampf haben jetzt eigene Regeln, damit ein fertiger Aufbau nicht mehr alles wegschmilzt: begrenzte Kartenplätze (mehr nach jedem Boss bzw. Kampf), und in „Meine Upgrades“ kannst du Karten für die Hälfte verkaufen.',
      'In diesen Modi addieren sich Schadens-, Feuerraten- und Ladekarten statt sich zu multiplizieren, Stufen kosten mehr, Funken sind schwächer und Überladung endet bei 5 Stufen. Wellen bringen etwas weniger Münzen, übrige Münzen zählen am Ende als Punkte.',
      'Dafür werden die Gegner der Weltreise in der ersten Runde viel sanfter stärker, und die Bosse im Bosskampf gewinnen wieder 50 % pro Durchgang.',
      'Hochspannung: Funken springen einmal weiter statt so oft wie der Kettenblitz.',
      'Rüttelplatte (Schwer, Tagebau): Die Lücke im Bebenring ist breiter und öffnet sich im Feld statt am Rand.',
    ],
  },
  {
    version: '0.9.0',
    date: '2026-12-20',
    en: [
      'New on Hard: every world has two enemies of its own with new attacks – a smog light that freezes shots, vines that grow towards you, an ice mirror that reflects your drops, a sea mine, a plate compactor, rails with mine carts, fireworks, a motion lamp, a locust swarm and more.',
      'They also come in the World Tour from lap 2. They drop no coins, and every attack is announced first.',
      'The loading screen and the Weather Guide explain each of them.',
    ],
    de: [
      'Neu auf „Schwer“: Jede Welt hat zwei eigene Gegner mit neuen Angriffen – eine Smog-Ampel, die Schüsse einfriert, Dornenranken, die auf dich zuwachsen, ein Eisspiegel, der deine Tropfen zurückwirft, eine Treibmine, eine Rüttelplatte, Schienen mit Grubenloren, Feuerwerk, ein Bewegungsmelder, ein Heuschreckenschwarm und mehr.',
      'Sie kommen auch in der Weltreise ab Runde 2. Sie lassen keine Münzen fallen, und jeder Angriff wird vorher angezeigt.',
      'Ladebildschirm und Wetterkunde erklären jeden von ihnen.',
    ],
  },
  {
    version: '0.8.1',
    date: '2026-12-20',
    en: [
      'Every upgrade can now be found in every world – lightning cards in the forest and on the sea too.',
      'Boss Rush: start in the shop with 120 coins and two free rerolls instead of a draft, and no loading screen between the fights.',
      'Boss Rush, later passes: bosses have twice the hit points per pass, fights pay less, weather joins from pass 2, and Overcharge cards keep the shop full. The tornado\'s funnel deals 20 % less to bosses there.',
      'World Tour: every boss pays 100 coins.',
      'Mid-bosses can no longer be hit before they are in place; the Snow Groomer, Giant Drill and Laser Show attack more often and wider.',
      'The loading screen has more tips: on mid-bosses, what bosses send, each world\'s special features and the run\'s weather.',
      'Fixed: beating the Clear-Cutter could still end the run because of its flame.',
      'Fixed: on some phones dark streaks ran across the field in the fights against the Smoke Dragon and the Garbage Maelstrom.',
    ],
    de: [
      'Jedes Upgrade gibt es jetzt in jeder Welt – auch Blitzkarten im Wald und auf dem Meer.',
      'Bosskampf: Start im Laden mit 120 Münzen und zwei Gratis-Würfen statt Kartenwahl, und kein Ladebildschirm mehr zwischen den Kämpfen.',
      'Bosskampf, spätere Durchgänge: Bosse haben pro Durchgang doppelte Lebenspunkte, Kämpfe bringen weniger Münzen, ab Durchgang 2 kommen Wetterlagen dazu, und Überladungskarten halten den Laden voll. Der Rüssel der Tornadowolke macht dort an Bossen 20 % weniger Schaden.',
      'Weltreise: Jeder Boss bringt 100 Münzen.',
      'Zwischenbosse sind erst verwundbar, wenn sie in Position sind; Pistenwalze, Riesenbohrer und Lasershow greifen öfter und weiter an.',
      'Der Ladebildschirm hat mehr Tipps: zu Zwischenbossen, zu dem, was Bosse schicken, zu den Besonderheiten jeder Welt und zur Wetterlage des Laufs.',
      'Behoben: Ein Sieg gegen den Kahlschläger konnte durch seine Flamme trotzdem den Lauf beenden.',
      'Behoben: Auf manchen Handys liefen in den Kämpfen gegen den Rauchdrachen und den Müll-Mahlstrom dunkle Streifen über das Feld.',
    ],
  },
  {
    version: '0.8.0',
    date: '2026-12-19',
    en: [
      'New mode "World Tour": all seven worlds in a row – three waves, the mid-boss and the boss each – with one build. Finish the first lap, then go on with harder laps and weather such as fog, smog or a thunderstorm front. Opens once every boss has fallen.',
      'New mode "Boss Rush": draft three cards, then beat all mid-bosses and all bosses against the clock. Beat them all and the next pass is harder – with the same build.',
      'Both modes save after every shop, so you can continue later.',
      'Mid-bosses: on "Hard" every campaign has a wave of its own between waves 3 and 4 with a mid-boss – the Traffic Jam Worm, Bark Beetle Queen, Snow Groomer, Ghost Net, Giant Drill, Laser Show and Baler, each with its own attacks and one or two phases. Every line is announced before it hurts; beaten, it leaves coins and a sure rare card in the shop.',
      'Tornado cloud: the funnel is stronger – its lowest stage is as strong as the second was, the others scaled with it – and moving costs a stage only every 0.7 s.',
      '"Hard": regular enemies have 15 % fewer hit points again.',
    ],
    de: [
      'Neuer Modus „Weltreise“: Alle sieben Welten nacheinander – je drei Wellen, Zwischenboss und Boss – mit einem einzigen Aufbau. Schaff die erste Runde und mach dann mit härteren Runden und Wetterlagen wie Nebel, Smog oder Gewitterfront weiter. Öffnet sich, sobald alle Bosse besiegt sind.',
      'Neuer Modus „Bosskampf“: Drei Karten wählen, dann alle Zwischenbosse und alle Bosse gegen die Uhr. Wer alle schafft, bekommt einen härteren Durchgang – mit demselben Aufbau.',
      'Beide Modi speichern nach jedem Shop, du kannst später weitermachen.',
      'Zwischenbosse: Auf „Schwer“ hat jede Kampagne zwischen Welle 3 und 4 eine eigene Welle mit einem Zwischenboss – Stauwurm, Borkenkäfer-Königin, Pistenwalze, Geisternetz, Riesenbohrer, Lasershow und Ballenpresse, jeder mit eigenen Angriffen und ein oder zwei Phasen. Jede Linie wird angekündigt, bevor sie trifft; besiegt, gibt es Münzen und eine sichere seltene Karte im Shop.',
      'Tornadowolke: Der Rüssel ist stärker – die niedrigste Stufe so stark wie bisher die zweite, die übrigen entsprechend – und Bewegung kostet nur alle 0,7 s eine Stufe.',
      '„Schwer“: Normale Gegner haben wieder 15 % weniger Lebenspunkte.',
    ],
  },
  {
    version: '0.7.7',
    date: '2026-12-17',
    en: [
      'Tornado cloud: the HUD shows the funnel\'s stages. Standing still fills the next one, moving drains the top one in yellow; when it is empty the funnel shrinks a stage.',
      '"Hard" brings 15 % more regular enemies.',
    ],
    de: [
      'Tornadowolke: Das HUD zeigt die Stufen des Rüssels. Im Stillstand füllt sich die nächste, beim Bewegen leert sich die oberste gelb; ist sie leer, schrumpft der Rüssel eine Stufe.',
      '„Schwer“ bringt 15 % mehr normale Gegner.',
    ],
  },
  {
    version: '0.7.6',
    date: '2026-12-16',
    en: [
      'Tornado cloud: the funnel grows back about a third sooner, and after Supercell it stays at full size until you move.',
      'Phones with a camera cutout: the shop, the menus and the buttons no longer hide behind it.',
      'You can change the difficulty on the cloud choice too.',
      'Shop: a locked projectile type stays when your projectile slots are full; it can be bought once a slot opens.',
      'The difficulty signs and the slider are drawn in the coloured-pencil style of the game and are easier to read.',
      'The "More often" and "Faster" signs on the cards are drawn more clearly.',
      'Weather guide: the section bar sits flush at the top, and a button takes you back to the top.',
      'The aurora cloud carries a soft light veil instead of wavy lines.',
    ],
    de: [
      'Tornadowolke: Der Rüssel wächst etwa ein Drittel schneller nach, und nach der Superzelle bleibt er voll ausgefahren, bis du dich bewegst.',
      'Handys mit Kameraaussparung: Shop, Menüs und Buttons verschwinden nicht mehr dahinter.',
      'Den Schwierigkeitsgrad kannst du jetzt auch bei der Wolkenwahl ändern.',
      'Shop: Ein gesperrter Zusatzangriff bleibt erhalten, wenn alle Geschoss-Plätze voll sind, und ist kaufbar, sobald ein Platz frei wird.',
      'Die Schwierigkeitszeichen und der Regler sind im Buntstift-Stil des Spiels gezeichnet und besser lesbar.',
      'Die Zeichen für „Öfter“ und „Schneller“ auf den Karten sind klarer gezeichnet.',
      'Wetterkunde: Die Abschnittsleiste schließt oben bündig ab, und ein Button bringt dich zurück nach oben.',
      'Die Polarlichtwolke trägt einen weichen Lichtschleier statt Wellenlinien.',
    ],
  },
  {
    version: '0.7.5',
    date: '2026-12-15',
    en: [
      'Tidier start page: sharing sits in the top right corner, “About” moved to the footer.',
      'The buttons in the pause, hit, win and shop menus have icons.',
      'Fixed: on "Easy" the coin counter could show decimals.',
      'Sharing a win now names the difficulty instead of the points, and the share buttons show the usual share sign.',
      '"Hard" is clearly harder: enemies have more hit points and fire more often, bosses attack faster.',
      'Factory Stack: in its last phase it also fires aimed embers at you and a burst in every pause between the spirals.',
      'While your special runs, its button is filled and empties from the top down as the time runs out.',
      'The licence page lists every library and the font that ship with the game, the privacy notice explains sharing.',
    ],
    de: [
      'Aufgeräumte Startseite: Teilen sitzt oben rechts, „Über“ steht im Footer.',
      'Die Buttons im Pause-, Treffer-, Sieg- und Shop-Menü haben Icons.',
      'Behoben: Auf „Einfach“ konnte der Münzzähler Nachkommastellen zeigen.',
      'Beim Teilen eines Siegs steht jetzt der Schwierigkeitsgrad statt der Punkte, und die Teilen-Buttons zeigen das gewohnte Teilen-Symbol.',
      '„Schwer“ ist deutlich schwerer: Gegner haben mehr Lebenspunkte und schießen öfter, Bosse greifen schneller an.',
      'Fabrikschlot: In der letzten Phase schießt er zusätzlich gezielte Glutbrocken auf dich und in jeder Pause zwischen den Spiralen eine Salve.',
      'Während dein Spezialangriff läuft, ist sein Button gefüllt und leert sich von oben nach unten, bis die Zeit abgelaufen ist.',
      'Die Lizenzseite nennt alle mitgelieferten Bibliotheken und die Schrift, die Datenschutzerklärung erklärt das Teilen.',
    ],
  },
  {
    version: '0.7.4',
    date: '2026-12-15',
    en: [
      'Tornado cloud: the funnel reaches much further down, is much wider and hits harder. Supercell is wider, too.',
      'The loading bar now fills steadily on phones instead of jumping from 0 to 100.',
      'Trying to pick the locked "Hard" now shows why: the slider shakes and the hint says what opens it.',
      'Giant Combine: the reel can be hit along its whole length and the auger along its tube; the folded auger no longer stops your shots.',
      'Bucket-Wheel Excavator: the discharge boom can be hit along its whole length.',
    ],
    de: [
      'Tornadowolke: Der Rüssel reicht viel weiter nach unten, ist deutlich breiter und trifft härter. Auch die Superzelle ist breiter.',
      'Der Ladebalken füllt sich auf dem Handy jetzt gleichmäßig, statt von 0 auf 100 zu springen.',
      'Wer das gesperrte „Schwer“ wählen will, sieht jetzt warum: Der Regler wackelt und der Hinweis sagt, was es freischaltet.',
      'Riesenmähdrescher: Die Haspel ist auf ganzer Länge treffbar, das Abtankrohr entlang des Rohrs; das eingeklappte Rohr hält deine Schüsse nicht mehr auf.',
      'Schaufelradbagger: Der Ausleger ist auf ganzer Länge treffbar.',
    ],
  },
  {
    version: '0.7.3',
    date: '2026-12-14',
    en: [
      'New difficulty "Easy": enemies fire a little less often, bosses fall a little sooner and you get more coins. After a hit you can retry the wave with everything you had when it began.',
      'The difficulty is now chosen with a slider in the campaign choice.',
      'After a pause the field stays frozen for a moment and counts down 3 · 2 · 1, so you can find your bearings.',
      'The swirl cloud\'s rings now hit enemies right below the cloud, too.',
      'Rainbow cloud: Prisma, Spray Bow and Drizzle Veil start at the feet of the rainbow.',
      'Factory Stack: the two drones fire by turns instead of together.',
      'Cloud choice: the badge for the difficulty beaten sits in the card\'s top left corner.',
      'Ocean: the waves no longer fall apart into blocks on phones.',
      'Garbage Maelstrom: no more dark streak across the field in phase 2, and its knots never surface on top of each other.',
      'Light Eater: the sparks of a broken floodlight arm fly much farther.',
    ],
    de: [
      'Neuer Schwierigkeitsgrad „Einfach“: Gegner schießen etwas seltener, Bosse fallen etwas früher und es gibt mehr Münzen. Nach einem Treffer kannst du die Welle mit allem wiederholen, was du zu ihrem Beginn hattest.',
      'Den Schwierigkeitsgrad wählst du jetzt mit einem Schieberegler in der Kampagnenwahl.',
      'Nach einer Pause bleibt das Spielfeld kurz eingefroren und zählt 3 · 2 · 1 herunter, damit du dich orientieren kannst.',
      'Die Ringe der Wirbelwolke treffen jetzt auch Gegner direkt unter der Wolke.',
      'Regenbogenwolke: Prisma, Sprühbogen und Nieselschleier starten an den Füßen des Regenbogens.',
      'Fabrikschlot: Die beiden Drohnen schießen abwechselnd statt gleichzeitig.',
      'Wolkenwahl: Das Abzeichen für den geschafften Schwierigkeitsgrad sitzt oben links in der Kachel.',
      'Meer: Die Wellen zerfallen auf dem Handy nicht mehr in Blöcke.',
      'Müll-Mahlstrom: Kein dunkler Streifen mehr quer übers Feld in Phase 2, und seine Knoten tauchen nie mehr übereinander auf.',
      'Lichtfresser: Die Funken eines kaputten Scheinwerferarms fliegen deutlich weiter.',
    ],
  },
  {
    version: '0.7.2',
    date: '2026-12-14',
    en: [
      'The hail cloud starts with two hailstones per volley.',
      'The rainbow cloud has two beams: its rainbow arcs over the cloud and shines straight down from both feet.',
      'The tornado cloud\'s funnel is wider and shorter, and it now shrinks properly when you move on the touchscreen.',
      'The Lightning Rod destroys at most one enemy shot every 0.8 s.',
      'Open-pit mine: enemies no longer vanish out at the sides, gusts swell and die down, and the terraces are drawn cleanly.',
    ],
    de: [
      'Die Hagelwolke startet mit zwei Hagelkörnern pro Salve.',
      'Die Regenbogenwolke hat zwei Strahlen: Ihr Regenbogen spannt sich über die Wolke und leuchtet von beiden Füßen senkrecht nach unten.',
      'Der Rüssel der Tornadowolke ist breiter und kürzer und schrumpft jetzt auch auf dem Touchscreen richtig, wenn du dich bewegst.',
      'Der Blitzableiter zerstört höchstens alle 0,8 s einen gegnerischen Schuss.',
      'Tagebau: Gegner verschwinden nicht mehr seitlich aus dem Bild, Böen frischen langsam auf und flauen wieder ab, und die Terrassen sind sauber gezeichnet.',
    ],
  },
  {
    version: '0.7.1',
    date: '2026-12-13',
    en: [
      'The Prairie got a new look: hills, poplars and a farm on the horizon, hand-drawn rows in the field, a clearer sky – and readable wave and score.',
      'Shots wash gaps through the dust fronts from top to bottom; the game runs smoothly even with many of them.',
      'The Prairie is a little easier and pays as many coins in its first section as every other campaign.',
      'Fertiliser pellets and the Giant Combine\'s grain no longer look like coins.',
    ],
    de: [
      'Die Prärie hat einen neuen Look: Hügel, Pappeln und ein Hof am Horizont, handgezeichnete Reihen im Feld, ein klarerer Himmel – und lesbare Welle und Punkte.',
      'Schüsse waschen Lücken von oben bis unten durch die Staubfronten; das Spiel läuft auch mit vielen davon flüssig.',
      'Die Prärie ist ein wenig leichter und zahlt im ersten Abschnitt so viele Münzen wie jede andere Kampagne.',
      'Düngerkörner und das Korn des Riesenmähdreschers sehen nicht mehr aus wie Münzen.',
    ],
  },
  {
    version: '0.7.0',
    date: '2026-12-13',
    en: [
      'New campaign: the Prairie. Dust fronts rise through the field and swallow your shots – wash holes into them to hit what hides behind. Seven new enemies and the Giant Combine as the boss.',
      'New cloud: the tornado cloud, for beating the Giant Combine. Its funnel grows the longer you stand still and shrinks when you move.',
      'A section ends as soon as its last enemy is down; the shop opens at once.',
      'My upgrades: every card of the run and its synergies, from the shop and the pause menu.',
      'What\'s new: after an update the game tells you what changed.',
      'Cloud choice: an info button shows each cloud\'s weapon and special.',
      'Clear-Cutter: hitting only one saw arm no longer gets stuck in phase 1.',
      'New difficulty "Hard", once every boss has fallen: enemies fire more often, more small enemies, bosses hold out longer and attack faster. Choose it in the campaign choice.',
      'The high-score lists are gone; instead a badge shows the highest difficulty each cloud has beaten a campaign on.',
    ],
    de: [
      'Neue Kampagne: die Prärie. Staubfronten steigen durchs Feld und verschlucken deine Schüsse – wasch Löcher hinein, um zu treffen, was dahinter steckt. Sieben neue Gegner und der Riesenmähdrescher als Boss.',
      'Neue Wolke: die Tornadowolke, für den Sieg über den Riesenmähdrescher. Ihr Rüssel wächst, je länger du stillstehst, und schrumpft, wenn du dich bewegst.',
      'Ein Abschnitt endet, sobald sein letzter Gegner besiegt ist; der Shop öffnet sofort.',
      'Meine Upgrades: alle Karten des Laufs und ihre Synergien, im Shop und im Pausenmenü.',
      'Was ist neu: Nach einem Update zeigt das Spiel, was sich geändert hat.',
      'Wolkenwahl: Ein Info-Knopf zeigt Waffe und Spezial jeder Wolke.',
      'Kahlschläger: Wer nur auf einen Sägearm schießt, bleibt in Phase 1 nicht mehr hängen.',
      'Neuer Schwierigkeitsgrad „Schwer“, sobald jeder Boss besiegt ist: Gegner schießen öfter, mehr kleine Gegner, Bosse halten länger durch und greifen schneller an. Wählbar in der Kampagnenwahl.',
      'Die Bestenlisten sind weg; stattdessen zeigt ein Abzeichen den höchsten Schwierigkeitsgrad, auf dem eine Wolke eine Kampagne geschafft hat.',
    ],
  },
  {
    version: '0.6.0',
    date: '2026-12-12',
    en: [
      'The Smoke Dragon, the Garbage Maelstrom and the Light Eater fight in three phases of their own.',
      'New look for the open-pit mine and the starry night with real constellations; the sea moves.',
      'New card Cloud Cover: a shell that takes one hit and grows back.',
    ],
    de: [
      'Rauchdrache, Müll-Mahlstrom und Lichtfresser kämpfen in drei eigenen Phasen.',
      'Tagebau und Sternennacht im neuen Look, mit echten Sternbildern; das Meer bewegt sich.',
      'Neue Karte Wolkendecke: eine Hülle, die einen Treffer abfängt und nachwächst.',
    ],
  },
  {
    version: '0.5.0',
    date: '2026-12-10',
    en: [
      'Every synergy is a cloud\'s base weapon plus one card; every card has a hand-drawn pictogram.',
      'New: the Weather Guide explains the cards, categories and synergies of every cloud.',
      'New design for all menus, in light and dark.',
      'Every cloud may play every campaign; the campaign choice shows which clouds have beaten each boss.',
      'The Clear-Cutter fights in three phases. A two-finger tap fires the special; a left-handed option mirrors the controls.',
    ],
    de: [
      'Jede Synergie ist die Grundwaffe einer Wolke plus eine Karte; jede Karte hat ein handgezeichnetes Piktogramm.',
      'Neu: Die Wetterkunde erklärt Karten, Kategorien und Synergien jeder Wolke.',
      'Neues Design für alle Menüs, hell und dunkel.',
      'Jede Wolke darf jede Kampagne spielen; die Kampagnenwahl zeigt, mit welchen Wolken du welchen Boss besiegt hast.',
      'Der Kahlschläger kämpft in drei Phasen. Ein Tipp mit zwei Fingern löst den Spezialangriff aus; eine Linkshänder-Option spiegelt die Steuerung.',
    ],
  },
  {
    version: '0.4.4',
    date: '2026-12-09',
    en: [
      'New app icon.',
      'A sold-out shop fills itself again with four new cards.',
      'Enemy shots are drawn in front of everything else, and the cloud stands out better on every background.',
      'No more enemies popping up out of nowhere.',
    ],
    de: [
      'Neues App-Symbol.',
      'Ein leer gekaufter Shop füllt sich mit vier neuen Karten.',
      'Gegnerische Schüsse liegen vor allem anderen, und die Wolke hebt sich auf jedem Hintergrund besser ab.',
      'Keine Gegner mehr, die aus dem Nichts auftauchen.',
    ],
  },
  {
    version: '0.4.3',
    date: '2026-12-09',
    en: ['Balance from the playtest: more coins in section 1, stronger swirl rings and Charged.', 'Short-range shots fade out at the end of their range.'],
    de: ['Balance aus dem Playtest: mehr Münzen in Abschnitt 1, stärkere Wirbelringe und Elektrisiert.', 'Geschosse mit kurzer Reichweite verblassen am Ende ihrer Reichweite.'],
  },
  {
    version: '0.4.2',
    date: '2026-12-07',
    en: ['The cloud can fly over the whole field.', 'Runs on weaker phones; sprites no longer vanish after a long pause.'],
    de: ['Die Wolke kann über das ganze Feld fliegen.', 'Läuft auf schwächeren Handys; die Bilder verschwinden nach einer langen Pause nicht mehr.'],
  },
  {
    version: '0.4.1',
    date: '2026-12-07',
    en: ['The game starts on weaker phones, and says so if it cannot.'],
    de: ['Das Spiel startet auf schwächeren Handys und sagt Bescheid, wenn es nicht geht.'],
  },
  {
    version: '0.4.0',
    date: '2026-12-07',
    en: ['A big special button at the bottom left.', 'Hits flash and burst; enemy shots are smaller and enemies fire less often.'],
    de: ['Ein großer Knopf für den Spezialangriff unten links.', 'Treffer blitzen auf; gegnerische Schüsse sind kleiner, und Gegner schießen seltener.'],
  },
  {
    version: '0.3.0',
    date: '2026-12-06',
    en: ['Coins and a shop between the sections.', 'A new in-game display, and the app can be installed.'],
    de: ['Münzen und ein Shop zwischen den Abschnitten.', 'Eine neue Anzeige im Spiel, und die App lässt sich installieren.'],
  },
];
