import { describe, expect, it } from 'vitest';
import { bestRush, bestTour, clock, rushRecordText, tourRecordText } from './runRecord';

const t = (key: string, named: Record<string, unknown>) => [key, ...Object.values(named)].join(' ');

/** Owner, 2026-12-26: the start page said "Durchgang 2 geschafft" for a cloud that had reached fight 6 of pass 2. */
describe('records of the world tour and the boss rush in words', () => {
  it('calls a pass finished only if it was, not when it was only reached', () => {
    const old = { pass: 2, fight: 6, best: 55491, fastest: 854, done: '2026-12-20' };
    expect(rushRecordText(t, bestRush({ thundercell: old, rainCloud: { pass: 1, fight: 14, best: 1, done: '2026-12-19' } })!)).toBe('records.rush 6 14 2');
    expect(rushRecordText(t, { pass: 1, fight: 14, best: 1 })).toBe('records.rush 14 14 1');
    expect(rushRecordText(t, { pass: 1, fight: 14, best: 1, done: '2026-12-19' })).toBe('records.passDone 1');
    expect(rushRecordText(t, { pass: 2, fight: 14, best: 1, done: '2026-12-19' })).toBe('records.rush 14 14 2');
    expect(rushRecordText(t, { pass: 2, fight: 14, best: 1, done: '2026-12-19', passes: 2 })).toBe('records.passDone 2');
  });

  it('prefers the cloud that finished a pass over one that only reached its last fight', () => {
    const won = { pass: 1, fight: 14, best: 1, done: '2026-12-19' };
    expect(bestRush({ rainCloud: { pass: 1, fight: 14, best: 9 }, hailCloud: won })).toBe(won);
    expect(bestRush({})).toBeUndefined();
  });

  it('shows how far the tour got after lap 1', () => {
    expect(tourRecordText(t, { lap: 1, world: 7, wave: 4, best: 1, done: '2026-12-19' })).toBe('records.tourDone');
    expect(tourRecordText(t, bestTour({ rainCloud: { lap: 2, world: 3, wave: 1, best: 1, done: '2026-12-19' }, hailCloud: { lap: 1, world: 7, wave: 4, best: 1, done: '2026-12-19' } })!)).toBe('records.tour 3 7 2');
    expect(tourRecordText(t, { lap: 1, world: 7, wave: 3, best: 1 })).toBe('records.tour 7 7 1');
    expect(tourRecordText(t, { lap: 2, world: 7, wave: 4, best: 1, done: '2026-12-19' })).toBe('records.lapDone 2');
  });

  it('writes the fastest pass as minutes and seconds', () => {
    expect(clock(854)).toBe('14:14');
    expect(clock(605)).toBe('10:05');
  });
});
