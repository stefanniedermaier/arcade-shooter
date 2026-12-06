declare const process: { env: Record<string, string | undefined> };
import { it } from 'vitest';
import { singleTargetDps, waveDps } from './balance';
import { CARDS as DEFS, type CardId, type Levels } from './cards';
import type { AvatarId } from './save';

const AV: AvatarId[] = ['rainCloud', 'thundercell', 'rainbowCloud', 'hailCloud', 'swirlCloud', 'gustCloud', 'auroraCloud'];
const score = (a: AvatarId, l: Levels) => {
  const s = [150, 250, 400].map((d) => singleTargetDps(a, l, d, 12));
  const w = (waveDps(a, 'city', l, 3).dps + waveDps(a, 'mountains', l, 3).dps) / 2;
  return { s: (s[0] + s[1] + s[2]) / 3, w };
};
const CARDS = (process.env.CARDS ?? 'heavyRain,fatDrops,downdraft,stormFront,weatherFront').split(',') as CardId[];
it.skipIf(!process.env.BALANCE)('card gains', () => {
  const rows: Record<string, string>[] = [];
  for (const a of AV) {
    const base = score(a, {});
    const row: Record<string, string> = { a };
    for (const c of CARDS) {
      const own = DEFS.find((d) => d.id === c)?.avatar;
      if (own && !(Array.isArray(own) ? own : [own]).includes(a)) continue;
      const lv = Number(process.env.LEVEL ?? 1);
      const x = score(a, { [c]: lv });
      row[c] = `${Math.round((x.s / base.s - 1) * 100)}/${Math.round((x.w / base.w - 1) * 100)}`;
    }
    rows.push(row);
  }
  console.table(rows);
}, 900000);
