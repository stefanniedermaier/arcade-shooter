import { FIGHTS, WORLDS, passFinished, rushRank, tourLapFinished, tourRank, type RushRecord, type TourRecord } from '../game/modes';

type T = (key: string, named: Record<string, unknown>) => string;

/** A record of the world tour or the boss rush in words, the same on the start page and in the choice of clouds. */
export const tourRecordText = (t: T, r: TourRecord): string =>
  tourLapFinished(r) ? (r.lap === 1 ? t('records.tourDone', {}) : t('records.lapDone', { lap: r.lap })) : t('records.tour', { n: r.world, total: WORLDS, lap: r.lap });
export const rushRecordText = (t: T, r: RushRecord): string =>
  passFinished(r) ? t('records.passDone', { pass: r.pass }) : t('records.rush', { n: r.fight, total: FIGHTS, pass: r.pass });

/** The furthest record of all clouds. */
export const bestTour = (list: Partial<Record<string, TourRecord>>): TourRecord | undefined =>
  Object.values(list).filter((r) => r !== undefined).sort((a, b) => tourRank(b) - tourRank(a))[0];
export const bestRush = (list: Partial<Record<string, RushRecord>>): RushRecord | undefined =>
  Object.values(list).filter((r) => r !== undefined).sort((a, b) => rushRank(b) - rushRank(a) || Number(passFinished(b)) - Number(passFinished(a)))[0];

/** Minutes and seconds of the fastest pass. */
export const clock = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
