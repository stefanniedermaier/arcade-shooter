import type { Levels } from './cards';
import type { MidKind } from './midboss';

/** Options of a playtest run (plan 09 §1.1): any cloud, campaign, section and start cards; never recorded in the high scores. */
export interface PlaytestOptions {
  /** 1 to 5, or 6 for the boss. */
  section: number;
  levels: Levels;
  /** The cloud cannot be hit. */
  god: boolean;
  /** The special is always fully charged. */
  charged: boolean;
  /** The mid-boss to meet; none: drawn as in a real run. */
  mid?: MidKind;
}

export const defaultPlaytest = (): PlaytestOptions => ({ section: 1, levels: {}, god: false, charged: false });
