import { applyRun, createBossWorld, createMidWorld, createWorld, makeExtreme, type World } from './sim';
import { runCampaign, randomFactors, randomWave, type RunState } from './modes';
import { RANDOM_WAVES, randomScript } from './randomizer';

/** The world of the Randomizer's step (plan 28): a mixed wave, with `mid` the mid-boss at its end, or the boss; all of them on "Extrem". */
export function randomWorld(r: RunState, mid = false): World {
  const boss = r.at >= RANDOM_WAVES;
  const campaign = runCampaign(r);
  const { section, mid: kind } = randomWave(r);
  const w = makeExtreme(boss ? createBossWorld(r.levels, r.kills, r.charge, r.avatar, campaign, r.score, true)
    : mid ? createMidWorld(r.levels, r.kills, r.charge, r.avatar, campaign, r.score, true, false, kind, section)
      : createWorld(randomScript(r.seed, r.at), r.levels, r.kills, section, r.charge, r.avatar, campaign, r.score, true));
  applyRun(w, randomFactors(r, mid));
  w.coins = r.coins;
  return w;
}
