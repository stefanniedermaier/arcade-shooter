# CLAUDE.md

Cumulo: Arcade-Shooter als PWA (Vue 3, PixiJS 8, TypeScript, Vite, vue-i18n, Vitest). Überblick in `README.md`,
Konzepte und Entscheidungen in `plan/`.

## Zusammenarbeit

- Fragen, Hinweise oder Nachrichten ohne klare, explizite Aufgabe bzw. Umsetzung dienen der Konzeption oder
  Ursachenforschung. Es soll nicht einfach irgendeine Lösung umgesetzt werden, sondern immer erst Rücksprache und
  manuelle Freigabe erfolgen.
- Bis zur Freigabe: Ursache suchen, messen, Varianten mit Empfehlung vorschlagen – nichts am Projekt ändern.
- Nur den freigegebenen Umfang umsetzen. Was dabei sonst auffällt, melden statt mitzuändern.
- Antworten auf Deutsch. Code, Kommentare, Commits, Changelog, Pläne und PRs auf Englisch.

## ToDos bei jeder Änderung

Punkte, die nicht zutreffen, entfallen.

1. **Plan lesen:** den passenden Plan in `plan/` vor der Änderung lesen; frühere Entscheidungen nicht unbemerkt umkehren.
2. **Umsetzen**, mit Test für neue Logik und für jeden behobenen Fehler. Geht kein automatischer Test, das sagen.
3. **Texte** in `src/i18n/de.ts` **und** `en.ts`. Ändert sich eine Wirkung, alle Stellen anpassen: Karte (`desc`, `more`,
   `levels`), abweichende Texte für Weltreise und Bosskampf, Synergien, Special, Wetterkunde, Tipps, Erfolge.
4. **Im Browser prüfen**, was man sieht: helles und dunkles Theme, schmales Handy (360 px und 320 px), Handy quer,
   Deutsch und Englisch, reduzierte Bewegung und reduziertes Blitzen.
5. **Doku:**
   - `CHANGELOG.md`: technisch, mit Grund und Datum
   - `src/releaseNotes.ts`: kurz und für Spieler, `en` und `de`
   - Plan in `plan/`, bei neuen Plänen oder neuem Status auch die Tabelle in `plan/README.md`
   - `README.md`, wenn sich Funktionsumfang, Zahlen oder Abläufe ändern
   - `docs/privacy.md` und die Datenschutzseite, wenn sich ändert, was gespeichert wird
   - Wetterkunde und statische Seiten (`index.html`, `scripts/prerender.mjs`, `scripts/check-dist.mjs`) bei neuen oder
     geänderten Wolken, Kampagnen, Gegnern und Karten
6. **Checks**, alle grün vor jedem Commit:
   ```
   npm run lint -- --max-warnings 0
   npm run typecheck
   npm test
   npm run build && npm run check-dist
   ```
7. **Aufräumen:** keine Testdateien, Screenshots oder Messskripte im Repository.
8. **Berichten:** was geändert wurde, was geprüft wurde und was nicht.

## Regeln im Code

- **Farben** nur als Token in `src/theme.css`, nie als Wert in Komponenten (`src/theme.test.ts` prüft das). Neue
  Elemente auf jedem Hintergrund mit mindestens 3:1 Kontrast, unterscheidbar von gegnerischen Schüssen.
- **Spielstand** (`src/game/save.ts`): alte Stände müssen weiter funktionieren. IDs von Karten, Wolken, Synergien und
  Erfolgen nie umbenennen oder neu vergeben.
- **Lauf-Modi:** Weltreise und Bosskampf haben eigene Regeln, Kartentexte und Übergänge (`src/game/modes.ts`). Bei
  Änderungen an Shop, Siegbildschirm oder Status Kampagne und beide Modi prüfen, nach Zwischenboss **und** Boss.
- **Grafiken** sind eigene SVGs aus `scripts/sprites` (`npm run sprites`) und stehen unter MIT, keine fremden Assets.
- **Keine externen Aufrufe** zur Laufzeit: kein Tracking, keine fremden Server, die App läuft offline.

## Balance

- Vorher und nachher messen (`src/game/balance.ts`; `BALANCE=1 npx vitest run src/game/balance.report.test.ts`) und mit
  der Regenwolke vergleichen, in Wellen und gegen Bosse.
- Nur mit Karten messen, die die Wolke wirklich bekommen kann (Feld `avatar` in `src/game/cards.ts`).
- Die Bots weichen nicht aus. Das Spielgefühl des Owners zählt mehr als ihre Zahlen.
- Werte und Begründung im Plan festhalten; ändert sich ein Sollwert bewusst, auch `src/game/balance.test.ts`.

## Git und Release

- Auf einem Branch arbeiten, nie direkt auf `main`, kein Force-Push.
- PR, Merge und Release nur auf ausdrücklichen Wunsch. Merge als Squash und erst, wenn alle Prüfungen grün sind.
- Release:
  1. Version mit `npm version X.Y.Z --no-git-tag-version` setzen; `CHANGELOG.md` und `src/releaseNotes.ts` brauchen einen
     Eintrag dafür.
  2. PR mit dem Titel „Release X.Y.Z: …“.
  3. Nach dem Merge setzt der Owner den Tag `vX.Y.Z` auf `main`. Erst der Tag veröffentlicht die Website.
- Solange der Tag fehlt, kommen weitere Änderungen in dieselbe Version. Danach beginnt eine neue.
