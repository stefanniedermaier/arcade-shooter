import type { CampaignId } from './campaigns';
import type { EnemyKind } from './enemies';
import type { MidKind } from './midkit';

/**
 * Sprites that only one campaign shows: its backgrounds, enemies and boss. A run rasterises only its own campaign's
 * sprites plus every sprite not listed here (clouds, shots, coins, effects), which keeps the memory at the start low
 * enough for weaker phones (a Redmi Note 8 did not start the game with all 260 sprites at 3× resolution).
 */
export const CAMPAIGN_SPRITES: Record<CampaignId, string[]> = {
  city: [
    'wreckingBall', 'craneMast', 'ironBall', 'vice', 'viceJaw', 'viceNut', 'viceBolt',
    'jamBus', 'jamCar', 'smogAmpel', 'leafBlower',
    'bgCity', 'bgClean', 'bgSmog',
    'smogPuff', 'sootFlake', 'exhaustDrone', 'plasticBag', 'plasticBottle', 'smokestack', 'oilDrop', 'pipeDrone',
    'stackLid', 'stackPipeL', 'stackPipeR', 'stackTower',
  ],
  forest: [
    'emberFox', 'emberFoxBlind', 'foxStump', 'foxStumpEyes', 'pitchSpider', 'pitchSpiderBack', 'spiderThread',
    'beetleQueen', 'beetleQueenWings', 'beetleEgg', 'bramble', 'tinder',
    'bgMeadow', 'bgHaze', 'bgTrees',
    'bud', 'budOpen', 'bellflower', 'bellflowerOpen', 'dandelion', 'dandelionOpen', 'sunflower', 'sunflowerOpen',
    'barkBeetle', 'emberSprite', 'matchstick', 'grill', 'glassShard', 'emberCone',
    'cutterArmL', 'cutterArmR', 'cutterBlade', 'cutterBody', 'cutterRoof', 'cutterBurner', 'cutterFlame', 'cutterSawL', 'cutterSawR',
  ],
  mountains: [
    'sootBall', 'snowDrift', 'grumbleHorn',
    'groomer', 'iceMirror', 'rime',
    'bgFrost', 'bgFoehn', 'bgRidge', 'bgRidgeClean',
    'blackSnow', 'snowball', 'snowballBig', 'cup', 'gondola', 'cabin', 'cannon', 'yeti',
    'dragonBody', 'dragonHead', 'dragonTail', 'dragonWingF', 'dragonWingN',
  ],
  ocean: [
    'trashKraken', 'krakenArm', 'canCrab', 'crabHouse0', 'crabHouse1', 'crabHouse2', 'crabHouse3',
    'ghostNet', 'netBuoy', 'sponge', 'seaMine',
    'bgSea', 'bgOil', 'bgWaves', 'seaSwell', 'seaRipple',
    'fish', 'fishFree', 'gull', 'gullFree', 'turtle', 'turtleFree', 'dolphin', 'dolphinFree',
    'microplastic', 'oilSlick', 'jellyBag', 'toxicDrum', 'oilRig', 'plasticIslet', 'maelstromSpiral', 'trashKnot',
  ],
  mine: [
    'blastMaster', 'fuseSpark', 'windingTower', 'towerFrame', 'mineCage',
    'megaDrill', 'thumper', 'minecart', 'cart',
    'bgMine', 'bgDust', 'bgTerraces', 'bgTerracesGreen',
    'coalLump', 'beltLump', 'dustPlume', 'briquette', 'dumpTruck', 'blastCharge', 'smoulderingSeam',
    'excBoom', 'excCab', 'excHull', 'excWheel', 'vaneMast', 'vaneSock', 'beltBox', 'beltBoxOpen',
  ],
  night: [
    'ferrisWheel', 'wheelRim', 'wheelStand', 'wheelCar', 'wheelCarDark', 'neonSnake', 'snakeBody', 'snakeLamp',
    'laserRig', 'fireworks', 'rocket', 'motionLamp',
    'bgNight', 'bgDome', 'bgHill', 'conUrsaMinor', 'conCassiopeia', 'conCygnus', 'conOrion', 'conLyra',
    'showDrone', 'skyLantern', 'adDrone', 'flashCamera', 'skyBeamer', 'mirrorBall', 'moth', 'mothFree',
    'lightScreen', 'lightArm', 'lightArmBroken', 'lightStump', 'lightWreck', 'sparkShot',
  ],
  prairie: [
    'scarecrow', 'strawCrow', 'seedDrill', 'seedling', 'thistle', 'coverFlower',
    'balePress', 'locust', 'locusts', 'dustDevil',
    'bgPrairie', 'bgHazePrairie', 'bgFields', 'bgFieldsHealed', 'dustBand',
    'chaffSwirl', 'fertiliserSack', 'pellet', 'sprayCan', 'fieldSprayer', 'cropDuster', 'stubbleFire', 'pivotArm', 'bale',
    'poisonShot', 'grainShot', 'combBody', 'combReelHalf', 'combAuger', 'combFlap', 'combDrum',
  ],
};

/** The sprite's base name without a look number: `plasticBag2` → `plasticBag`, `bud0` → `bud`. */
const base = (name: string) => name.replace(/\d+$/, '');

const owner = new Map<string, CampaignId>();
for (const [c, names] of Object.entries(CAMPAIGN_SPRITES) as [CampaignId, string[]][]) for (const n of names) owner.set(n, c);

/** Whether a run in `campaign` needs the sprite `name` (a texture name, e.g. `plasticBag1`). */
export function neededIn(campaign: CampaignId, name: string): boolean {
  const c = owner.get(name) ?? owner.get(base(name));
  return c === undefined || c === campaign;
}

/** Which sprites a play field draws: `key` tells two sets apart, `rim` names those that get a pale edge. */
export interface SpriteNeed { key: string; has: (name: string) => boolean; rim?: (name: string) => boolean }
export const campaignNeed = (c: CampaignId): SpriteNeed => ({ key: c, has: (n) => neededIn(c, n) });

/** The two pictures of a world's background, and where the lower one begins (the Randomizer's rifts show them, plan 28). */
export const BACKDROP: Record<CampaignId, { sky: string; ground: string; y: number }> = {
  city: { sky: 'bgClean', ground: 'bgCity', y: 410 },
  forest: { sky: 'bgMeadow', ground: 'bgTrees', y: 400 },
  mountains: { sky: 'bgFrost', ground: 'bgRidge', y: 440 },
  ocean: { sky: 'bgSea', ground: 'bgWaves', y: 440 },
  mine: { sky: 'bgMine', ground: 'bgTerraces', y: 0 },
  night: { sky: 'bgNight', ground: 'bgHill', y: 440 },
  prairie: { sky: 'bgPrairie', ground: 'bgFields', y: 400 },
};

/** What each mid-boss is drawn from, with what it sends: in the Randomizer it may come in any wave. */
export const MID_SPRITES: Record<MidKind, string[]> = {
  jamBus: ['jamBus', 'jamCar'],
  wreckingBall: ['wreckingBall', 'craneMast', 'ironBall'],
  vice: ['vice', 'viceJaw', 'viceNut', 'viceBolt'],
  beetleQueen: ['beetleQueen', 'beetleQueenWings', 'beetleEgg', 'barkBeetle'],
  emberFox: ['emberFox', 'emberFoxBlind', 'foxStump', 'foxStumpEyes'],
  pitchSpider: ['pitchSpider', 'pitchSpiderBack', 'spiderThread'],
  groomer: ['groomer', 'snowball', 'snowballBig'],
  sootBall: ['sootBall', 'snowDrift'],
  grumbleHorn: ['grumbleHorn'],
  ghostNet: ['ghostNet', 'netBuoy'],
  trashKraken: ['trashKraken', 'krakenArm'],
  canCrab: ['canCrab', 'crabHouse0', 'crabHouse1', 'crabHouse2', 'crabHouse3'],
  megaDrill: ['megaDrill', 'coalLump', 'blastCharge'],
  blastMaster: ['blastMaster', 'fuseSpark', 'blastCharge'],
  windingTower: ['windingTower', 'towerFrame', 'mineCage'],
  laserRig: ['laserRig'],
  ferrisWheel: ['ferrisWheel', 'wheelRim', 'wheelStand', 'wheelCar', 'wheelCarDark'],
  neonSnake: ['neonSnake', 'snakeBody', 'snakeLamp'],
  balePress: ['balePress', 'bale', 'chaffSwirl'],
  scarecrow: ['scarecrow', 'strawCrow'],
  seedDrill: ['seedDrill', 'seedling', 'thistle', 'coverFlower'],
};
/** What enemies leave, throw or turn into beyond a sprite of their own name. */
const KIND_MORE: Partial<Record<EnemyKind, string[]>> = { minecart: ['cart'], locusts: ['locust'] };
/** Shots of single campaigns: any enemy of a mix may fire them. */
const MIX_SHOTS = ['sparkShot', 'poisonShot', 'grainShot'];
/** Campaigns on light paper: their enemies have dark outlines, which vanish on a mixed wave's dark ground. */
const LIGHT_WORLDS: CampaignId[] = ['forest', 'mountains', 'prairie'];

/** Only what one mixed wave can show: its enemies, its mid-boss and the backgrounds of its worlds (all campaigns together would be 360 MB). */
export function mixNeed(key: string, kinds: readonly EnemyKind[], worlds: readonly CampaignId[], mid?: MidKind): SpriteNeed {
  const names = new Set<string>([...MIX_SHOTS, ...worlds.flatMap((c) => [BACKDROP[c].sky, BACKDROP[c].ground]), ...(mid ? MID_SPRITES[mid] : [])]);
  for (const k of kinds) for (const n of [k, `${k}Free`, `${k}Open`, ...(KIND_MORE[k] ?? [])]) names.add(n);
  const from = (name: string) => owner.get(name) ?? owner.get(base(name));
  const has = (name: string) => from(name) === undefined || names.has(name) || names.has(base(name));
  return {
    key,
    has,
    rim: (name) => {
      const c = from(name);
      return !!c && LIGHT_WORLDS.includes(c) && has(name) && !name.startsWith('bg') && !name.endsWith('Shot');
    },
  };
}
/** A campaign's own sprites and the background of one more world (the Randomizer's boss, with what is left of the last wave at the edges). */
export const edgeNeed = (c: CampaignId, rest: CampaignId): SpriteNeed => ({ key: `${c}+${rest}`, has: (n) => neededIn(c, n) || n === BACKDROP[rest].sky || n === BACKDROP[rest].ground });
