declare const process: { env: Record<string, string | undefined> };
import { it } from 'vitest';
import { balanceIndex, cloudDps } from './balance';
import type { AvatarId } from './save';

const AV: AvatarId[] = ['rainCloud', 'thundercell', 'rainbowCloud', 'hailCloud', 'swirlCloud', 'gustCloud', 'auroraCloud'];
/** The full table of plan 02 §8 (`BALANCE=1 npx vitest run src/game/balance.report.test.ts`). */
it.skipIf(!process.env.BALANCE)('balance report', () => {
  const all = AV.map((a) => ({ a, ...cloudDps(a) }));
  const rain = all[0];
  console.table(all.map((c) => ({ a: c.a, near: c.near.toFixed(0), mid: c.mid.toFixed(0), far: c.far.toFixed(0), single: c.single.toFixed(1), wave: c.wave.toFixed(1), share: (c.share * 100).toFixed(0) + '%', index: balanceIndex(c, rain).toFixed(2) })));
}, 600000);
