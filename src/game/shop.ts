import { CARDS, cardsFor, canTake, maxLevel, offerCards, starters, usedSlots, type CardDef, type CardId, type Levels, type Rarity } from './cards';
import type { CampaignId } from './campaigns';
import type { AvatarId } from './save';

/**
 * The shop between the sections (plan 02 §9): defeated enemies drop coins, after every section the shop offers 4
 * cards for coins, the rarer the dearer. Any number can be bought; a reroll replaces every offer that is not locked,
 * for a fee that grows by half with every reroll in the same shop. A locked offer stays through rerolls and into the
 * next shop, in the same place. Coins only count within a run. A shop bought empty fills itself again with new offers, for free (2026-12-09).
 */

export const SHOP_SIZE = 4;
/** Prices by rarity only (the player's choice): about 1 to 2 cards per shop when most coins are collected. */
export const PRICES: Record<Rarity, number> = { common: 25, rare: 40, epic: 60 };
/** The first reroll of a shop costs this much, every further one in the same shop 1.5× the one before. */
export const REROLL_BASE = 8;
export const REROLL_GROWTH = 1.5;

export const rerollCost = (rerolls: number) => Math.round(REROLL_BASE * REROLL_GROWTH ** rerolls);
/** Überladung (plan 13): its price rises by a quarter with every level bought. */
export const OVER_PRICE = 50;
export const OVER_GROWTH = 1.25;
/** The run modes (plan 16): level 2 of a card costs 1.5 times its price, level 3 twice. */
export const LEVEL_PRICE = [1, 1.5, 2];
/** A card's next level; `run`: with the run modes' level prices. */
export function priceOf(card: CardDef, levels: Levels = {}, run = false): number {
  const level = levels[card.id] ?? 0;
  if (card.overcharge) return Math.round(OVER_PRICE * OVER_GROWTH ** level);
  return run ? Math.round(PRICES[card.rarity] * LEVEL_PRICE[Math.min(level, LEVEL_PRICE.length - 1)]) : PRICES[card.rarity];
}
/** Selling a card (the run modes, plan 16) pays back this share of what its levels cost. */
export const SELL_SHARE = 0.5;
/** What selling a catalogue card pays back (what takes no place cannot be sold: Überladung, the Schäfchenwolke's first two extras). */
export function sellValue(card: CardDef, levels: Levels, avatar: AvatarId = 'rainCloud'): number {
  if (card.overcharge || starters(levels, avatar).includes(card.id)) return 0;
  let paid = 0;
  for (let l = 0; l < (levels[card.id] ?? 0); l++) paid += priceOf(card, { [card.id]: l }, true);
  return Math.floor(paid * SELL_SHARE);
}
/** Sell a card with all its levels: its place is free again. Null if it is not owned or cannot be sold. */
export function sell(levels: Levels, id: CardId, coins: number, avatar: AvatarId = 'rainCloud'): { levels: Levels; coins: number } | null {
  const card = CARDS.find((c) => c.id === id);
  if (!card || card.overcharge || !(levels[id] ?? 0) || starters(levels, avatar).includes(id)) return null;
  const value = sellValue(card, levels, avatar);
  const after = { ...levels };
  delete after[id];
  return { levels: after, coins: coins + value };
}
/** Free card places of a run's build (plan 16). */
export const freeSlots = (levels: Levels, slots: number, avatar: AvatarId = 'rainCloud') => Math.max(0, slots - usedSlots(levels, avatar));

export interface Shop {
  /** The offers; null where a card was bought (sold out until the next reroll or shop). */
  offers: (CardDef | null)[];
  locked: boolean[];
  /** Places whose card was bought; an empty place without this had nothing left to offer. */
  sold?: boolean[];
  /** Rerolls in this shop so far (the fee grows with them). */
  rerolls: number;
}

export interface ShopContext {
  avatar: AvatarId;
  campaign: CampaignId;
  /** The section that comes next (it sets the rarity weights, like the card picks did). */
  section: number;
  /** Before the boss the shop holds at least one epic card. */
  guarantee?: Rarity;
  random?: () => number;
  /** The world tour: Überladung once nothing else can be offered (plan 13). */
  overcharge?: boolean;
  /** The world tour: every reroll costs this much more (+1 coin per world, plan 13). */
  rerollExtra?: number;
  /** The first rerolls of this shop that cost nothing (the boss rush's opening shop, plan 14). */
  freeRerolls?: number;
  /** The run modes (plan 16): the build's card places, and the level prices. */
  slots?: number;
  run?: boolean;
  /** Cards that would do nothing from here on (Bounty where no wave follows); a locked one stays. */
  barred?: CardId[];
  /** Überladung's cap (the tour: five more levels per lap). */
  overMax?: number;
}

/**
 * Fill the free (not locked) places with new cards, never one that is already on offer or can no longer be taken. A
 * locked card at its maximum loses its place and its lock. A locked new projectile type stays while the slots are full
 * (owner, 2026-12-15; until then it was dropped): it cannot be bought then, but Weather Front may still open a slot.
 */
const atMax = (c: CardDef, levels: Levels, overMax?: number) => (levels[c.id] ?? 0) >= maxLevel(c, overMax);

/**
 * Cards of the build that may go for `card` (the run modes; owner, 2026-12-27): a new card that has no place can be swapped in. The
 * old one is sold as usual (half of what it cost), and the coins must reach then. Empty when the card can simply be
 * bought, is owned already, or no swap would make room for it.
 */
export function swappable(card: CardDef, levels: Levels, coins: number, ctx: Pick<ShopContext, 'slots' | 'run' | 'avatar'>): CardDef[] {
  if (!ctx.run || card.overcharge || (levels[card.id] ?? 0) > 0 || canTake(card, levels, ctx.slots, undefined, ctx.avatar)) return [];
  return CARDS.filter((old) => {
    const sold = sell(levels, old.id, coins, ctx.avatar);
    return !!sold && sold.coins >= priceOf(card, sold.levels, true) && canTake(card, sold.levels, ctx.slots, undefined, ctx.avatar) && (!card.requires || card.requires(sold.levels, ctx.avatar));
  });
}
/** Random cards for the places of the shop nothing else fills: new ones of this cloud that a swap would make room for. */
function swapOffers(levels: Levels, count: number, ctx: ShopContext, taken: (CardDef | null)[]): CardDef[] {
  if (count <= 0) return [];
  const random = ctx.random ?? Math.random;
  const pool = cardsFor(ctx.avatar).filter((c) => !taken.includes(c) && !ctx.barred?.includes(c.id) && swappable(c, levels, Infinity, ctx).length > 0);
  const out: CardDef[] = [];
  while (out.length < count && pool.length > 0) out.push(pool.splice(Math.floor(random() * pool.length), 1)[0]);
  return out;
}
/** Swap offer `i` in for the card `out`: that one is sold, the new one bought. Null when it cannot be. */
export function swap(shop: Shop, i: number, out: CardId, levels: Levels, coins: number, ctx: ShopContext): ReturnType<typeof buy> {
  const card = shop.offers[i];
  if (!card || !swappable(card, levels, coins, ctx).some((c) => c.id === out)) return null;
  const sold = sell(levels, out, coins, ctx.avatar)!;
  return buy(shop, i, sold.levels, sold.coins, ctx);
}

function fill(shop: Shop, levels: Levels, ctx: ShopContext): Shop {
  const keep = shop.offers.map((c, i) => (shop.locked[i] && c && !atMax(c, levels, ctx.overMax) ? c : null));
  const free = keep.filter((c) => !c).length;
  const fresh = offerCards(levels, ctx.random ?? Math.random, free, ctx.guarantee, ctx.avatar, ctx.section, [...keep.filter((c): c is CardDef => !!c).map((c) => c.id), ...(ctx.barred ?? [])], ctx.overcharge, ctx.slots, ctx.overMax);
  // the run modes: places that would stay empty hold random swap cards (owner, 2026-12-27)
  if (ctx.run) fresh.push(...swapOffers(levels, free - fresh.length, ctx, [...keep, ...fresh]));
  const offers = keep.map((c) => c ?? fresh.shift() ?? null);
  return { offers, locked: offers.map((c, i) => !!c && keep[i] === c), rerolls: shop.rerolls };
}

/** A new shop; `kept` are the cards locked in the last shop, each in its old place (null where none was locked). */
export function openShop(levels: Levels, kept: (CardId | null)[], ctx: ShopContext): Shop {
  const offers = Array.from({ length: SHOP_SIZE }, (_, i) => CARDS.find((c) => c.id === kept[i]) ?? null);
  return fill({ offers, locked: offers.map((c) => !!c), rerolls: 0 }, levels, ctx);
}

/** What the next reroll costs: free while the shop has free rerolls left, then the usual fee from the start. */
export function rerollPrice(rerolls: number, ctx: Pick<ShopContext, 'freeRerolls' | 'rerollExtra'>): number {
  const free = ctx.freeRerolls ?? 0;
  return rerolls < free ? 0 : rerollCost(rerolls - free) + (ctx.rerollExtra ?? 0);
}

/** Reroll every offer that is not locked; returns null when the coins do not reach. */
export function reroll(shop: Shop, levels: Levels, coins: number, ctx: ShopContext): { shop: Shop; coins: number } | null {
  const cost = rerollPrice(shop.rerolls, ctx);
  if (coins < cost) return null;
  const next = fill({ ...shop, rerolls: shop.rerolls + 1 }, levels, ctx);
  return { shop: next, coins: coins - cost };
}

/** Every offer is bought (or there was none left to offer). */
export const soldOut = (shop: Shop) => shop.offers.every((c) => !c);

/**
 * Buy offer `i`: the card goes up a level, its place is sold out. Null when it is gone, too dear or can no longer be
 * taken (a new projectile type once the slots are full). With `ctx`, a shop
 * that is bought empty refills all its places with new cards at once, without a fee and without counting as a reroll
 * (`refilled`).
 */
export function buy(shop: Shop, i: number, levels: Levels, coins: number, ctx?: ShopContext): { shop: Shop; levels: Levels; coins: number; refilled: boolean } | null {
  const card = shop.offers[i];
  const price = card ? priceOf(card, levels, ctx?.run) : 0;
  if (!card || coins < price || !canTake(card, levels, ctx?.slots, ctx?.overMax, ctx?.avatar)) return null;
  const offers = shop.offers.slice();
  offers[i] = null;
  const locked = shop.locked.slice();
  locked[i] = false;
  const after = { ...levels, [card.id]: (levels[card.id] ?? 0) + 1 };
  const sold = offers.map((c, k) => !c && (k === i || !!shop.sold?.[k]));
  let next: Shop = { ...shop, offers, locked, sold };
  const refilled = !!ctx && soldOut(next);
  if (refilled) next = fill(next, after, ctx);
  return { shop: next, levels: after, coins: coins - price, refilled };
}

export function toggleLock(shop: Shop, i: number): Shop {
  if (!shop.offers[i]) return shop;
  const locked = shop.locked.slice();
  locked[i] = !locked[i];
  return { ...shop, locked };
}

/** The cards locked when the shop closes, by place: they open the next shop in the same places (2026-12-12). */
export const keptCards = (shop: Shop): (CardId | null)[] => shop.offers.map((c, i) => (c && shop.locked[i] ? c.id : null));
