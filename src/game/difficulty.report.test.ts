declare const process: { env: Record<string, string | undefined> };
import { it } from 'vitest';
import { pressureRatio, sectionPressure } from './balance';
import { CAMPAIGNS } from './campaigns';
import { sectionTuning } from './difficulty';
import { SECTION_COUNT } from './waves';

/** Every campaign's sections next to the City's (`DIFFICULTY=1 npx vitest run src/game/difficulty.report.test.ts`). */
it.skipIf(!process.env.DIFFICULTY)('difficulty report', () => {
  const rows = [];
  for (let n = 1; n <= SECTION_COUNT; n++) {
    const city = sectionPressure('city', n);
    for (const c of CAMPAIGNS) {
      const p = sectionPressure(c, n);
      const r = pressureRatio(p, city);
      const t = sectionTuning(c, n);
      rows.push({ section: n, campaign: c, hpKnob: t.hp, fireKnob: +t.fire.toFixed(2), enemies: p.enemies, hp: p.hp, threat: p.threat, played: p.played, hpRatio: r.hp.toFixed(2), shotRatio: r.shots.toFixed(2) });
    }
  }
  console.table(rows);
}, 600000);
