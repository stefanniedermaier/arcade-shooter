import type { CampaignId } from './campaigns';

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
