import type { CardId } from './cards';
import type { AvatarId } from './save';

export type CardField = 'desc' | 'more' | 'levels';

/**
 * The i18n key of a card's text: a cloud's own wording where the card works differently with it (`cloudCards`), and the run
 * modes' values where they differ (plan 16), the most exact text first. `has` says whether a key exists.
 */
export function cardTextKey(has: (key: string) => boolean, avatar: AvatarId, id: CardId, field: CardField, run = false): string {
  const own = `cloudCards.${avatar}`;
  const keys = [...(run ? [`${own}.run.${id}`, `runCards.${id}`] : []), `${own}.${id}`];
  return `${keys.find((k) => has(`${k}.${field}`)) ?? `cards.${id}`}.${field}`;
}
