<script setup lang="ts">
import { CONSTELLATION_ART, CONSTELLATION_NAMES } from './night';
import { Application, Container, Graphics, Sprite, Text, Texture, TilingSprite } from 'pixi.js';
import { BOIL_MS, boltPath, loadSprites, maxSpriteRes, preloadSprites, spriteUrl } from './sprites';
import { cloudSprite } from './spriteUrls';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { FIELD_H, FIELD_W, GROUND_Y, fitField } from './field';
import { CLOSE_CALL, LOW_PASS, OVERVOLTAGE, SYNERGIES, SYNERGY_IDS, BASE_DROP_RADIUS, CARDS, CLOUD_WIDTH, COVER_TIME, HIT_ASPECT, SHELF_OFFSET, canTake, cloudScale, startCharge, needsStart, startOffer, newSynergies, usedSlots, offerCards, partnersOf, recipesWith, takeCard, type CardDef, type CardId, type Levels } from './cards';
import { baseIcon, cardIcon } from './cardIcons';
import CardIcon from './CardIcon.vue';
import DifficultyBadge from '../screens/DifficultyBadge.vue';
import LockIcon from './LockIcon.vue';
import ShareIcon from './ShareIcon.vue';
import MenuIcon from './MenuIcon.vue';
import UpgradesPanel from './UpgradesPanel.vue';
import SwapPanel from './SwapPanel.vue';
import HerdPick from './HerdPick.vue';
import { isFlock } from './flock';
import { canMark, findMark, markNext, markSpot, type Mark } from './mark';
import { createFlockView } from './flockView';
import DieIcon from './DieIcon.vue';
import ModIcon from './ModIcon.vue';
import EntryDialog from '../screens/EntryDialog.vue';
import { isGlitch, ENTRY, RANDOM_WAVES, TOKENS, kindsOf, randomPlan } from './randomizer';
import { randomWorld } from './randomWorld';
import { BACKDROP, campaignNeed, edgeNeed, mixNeed, type SpriteNeed } from './campaignSprites';
import { createRiftView, type RiftView } from './riftView';
import { DRILL_UP, drawMids, midsOf, MID_PHASE_AT, MID_SECTION, midDue, midHealth, type MidKind } from './midboss';
import { drawSecondMid, midProps, type MidProp } from './midDraw';
import { bossHealth, bossLid, bossZones, COLLAPSE_TIME, CUTTER_MARKS, PHASE_AT, setBossHealth } from './boss';
import { CAMPAIGN_DEFS, playableAvatar, type CampaignId } from './campaigns';
import { CAB, SWEEP_ARC, SWEEP_REACH, SWEEP_TIME, armAt, flameAt } from './cutter';
import { EXCAVATOR_MARKS, EXC_Y, cabLocked, excPart } from './excavator';
import { COMBINE_MARKS, COMB_Y, augerTip, combPart, combPhase, AUGER_FOOT, BALE_SLOTS } from './combine';
import { HANG, LIGHT_EATER_MARKS, SPARK_WARN, WING_DX, WING_Y, armBroken, cableEnd, lightPart, screenLocked } from './lighteater';
import { CENTRE, EYE_R, KNOT_R, MAELSTROM_MARKS, OIL_PIECES, OIL_W, SURFACE_WARN, eyeOpen, pullState } from './maelstrom';
import { DRAGON_MARKS, DRAGON_SCALE, DRAGON_Y, HOP_TIME, TELEGRAPH, coated, dragonPart, dragonPhase, headLocked, mawAt, sweepAnnounced, SWEEP_ARC as DRAGON_SWEEP, type ZoneId } from './dragon';
import { JOY_RADIUS, joystickMove, loadInputMode } from './settings';
import type { PlaytestOptions } from './playtest';
import { clearResume, dropBackup, extremeUnlocked, hardUnlocked, load, loadA11y, loadControls, loadDifficulty, recordRandom, recordRun, recordRush, recordTour, saveResume, unlock, type AvatarId } from './save';
import { COIN_POINTS, FIGHTS, FOG_RANGE, SMOG_H, THUNDER_W, RUSH_FREE_REROLLS, rushReward, TOUR_BOSS_COINS, TOUR_STAGE, TOUR_WAVES, WORLDS, advance, cardSlots, gather, newRun, openingGuarantee, overMax, runCampaign, runFactors, runMid, runStep, timeBonus, tourWave, worldsPlayed, randomMods, type ModId, type RunState } from './modes';
import { DUST_H, type DustFront } from './dust';
import { isMammatus, maxCharge, pourReady, POUCHES, ACID_STORE, acidStore, isAcid, isVirga, VIRGA_BURST_LIFE, isRust, BEAM_WIDTH, COVER_FX, HIT_FLASH, HIT_FX_LIFE, RING_LIFE, beams, curtainRect, curtainZones, SHINE_TIME, WIND_TELE, WIND_LEN, windStrength, BEAM_TWIN_DROP, BEAM_TWIN_OFFSET, FUNNEL_HALF, PICK_GRACE, ringRadius, swirlStorm, activateSpecial, whirlPositions, isTornado, isBlood, rageStage, rotMax, SPLASH_LIFE, RAGE_STAGES, RAGE_WAIT, BOILING_WAIT, twisterLevel, twisterRect, twisterStage, twisterStageTime, TWISTER_LEN, beltLanes, beltLampGreen, BELT_BOX, type BeltLane, applyRun, hasMod, createBossWorld, createMidWorld, createWorld, makeExtreme, step, type Enemy, type Input, type Shot, type Status, type World } from './sim';
import { BLOOM_TIME, meadowSpot } from './spawn';
import { ANIMALS, ENEMY_DEFS, ENEMY_SHOT_SCALE, THREE_LOOKS, lookOf, type EnemyKind } from './enemies';
import { SECTION_COUNT, buildSection } from './waves';
import { buy, keptCards, openShop, priceOf, reroll, rerollPrice, sell, swap, swappable, toggleLock, type Shop, type ShopContext } from './shop';
import { coinLife } from './coins';
import { createAuroraCurtain } from './auroraCurtain';
import { createMammatusView } from './mammatusView';
import { createExtrasView } from './extrasView';
import { segments } from './pouchRing';
import { cardTextKey, type CardField } from './cardText';
import { createLog, logBuy, logRefill, logReroll, logShopLeave, logShopOpen, saveLog, type RunLog } from './runStats';
import RunStatsPanel from './RunStatsPanel.vue';
import AchievementStrip from './AchievementStrip.vue';
import { isHard } from './difficulty';
import { achName, checkAchievements, collected, noteSeen, type AchResult, type RunEnd } from './achievements';
import { bossPortrait, share } from '../share';
import { arcPath } from './arcPath';
import { BLOWER, BRAMBLE, DEVIL, MOTION, RIME, SEA_MINE, SPONGE, THUMPER, blowerCone, bugsLeft, ghost, lampCone, mirrorAngle, vineGrown } from './hardfoes';

/** `hold`: the loading screen is still up – nothing moves and no input counts until the player starts the run. */
const props = defineProps<{ avatar: AvatarId; campaign: CampaignId; bossTest?: boolean; playtest?: PlaytestOptions; hold?: boolean; run?: RunState }>();
/**
 * A world of the world tour or a fight of the boss rush (plans 13, 14): the run's state, handed over by App.vue from
 * the world before. This PlayField plays the run's steps in its world and hands the run on with `advance`.
 */
const run: RunState | null = props.run ? (JSON.parse(JSON.stringify(props.run)) as RunState) : null;
const campaign = run ? runStep(run).campaign : props.campaign;
/** The Randomizer (plan 28), and one of its mixed waves: the City's rules, a background of its own. */
const random = run?.mode === 'random';
const mixed = random && run!.at < RANDOM_WAVES;
/** The sprites a run's step shows: a campaign's; in the Randomizer only what the wave drew. */
function needOf(r: RunState | null): SpriteNeed {
  if (!r) return campaignNeed(campaign);
  if (r.mode !== 'random') return campaignNeed(runCampaign(r));
  const plan = randomPlan(r.seed);
  const wave = plan.waves[r.at];
  return wave ? mixNeed(`random:${r.seed}:${r.at}`, kindsOf(wave), [wave.home, ...wave.rifts], wave.mid) : edgeNeed(plan.boss, plan.rifts[0]);
}
/** The difficulty as chosen in the campaign choice ("Schwer" only once it is open): difficulty.ts `HARD` and `EASY`.
 * The tour and the rush have one difficulty of their own, from "Normal" (plans 13, 14). */
const difficulty = run ? 'normal' : loadDifficulty();
const hard = isHard(difficulty);
const extreme = difficulty === 'extreme';
/** "Extrem" (plan 23): the crowd at bosses and in the waves. */
const onLevel = (w: World): World => (extreme ? makeExtreme(w) : w);
const easy = difficulty === 'easy';
/** The prairie: straw-coloured paper, wheat fields, dust fronts, the Giant Combine (plan 11). */
const prairie = campaign === 'prairie';
/** The forest: cream paper, flowers, sparks, the Clear-Cutter (plan 04). */
const forest = campaign === 'forest';
/** The mountains: cool pale paper, snow and ice, the Smoke Dragon (plan 05). */
const mountains = campaign === 'mountains';
/** Light paper (forest and mountains): dark outlines, a pale veil over the margins. */
const light = forest || mountains || prairie;
/** The ocean: seen from above, dark sea-green paper, light outlines, the Garbage Maelstrom (plan 06). */
const ocean = campaign === 'ocean';
/** Campaigns with a flat ground strip at the bottom and the forest's three picks of elites (forest, mountains, ocean). */
/** The open-pit mine: brown-grey paper, terraces, gusts, the Bucket-Wheel Excavator (plan 07). */
const mine = campaign === 'mine';
/** The starry night: night-blue paper, light pollution, searchlights, the Light Eater (plan 08). */
const night = campaign === 'night';
const flat = light || ocean || mine || night || prairie;
/** Only the rain cloud plays the forest (plan 04 §1). */
const avatar: AvatarId = playableAvatar(campaign, props.avatar);
/** Where the boss bar shows its marks: the stack's phases, or the Clear-Cutter's parts. */
const marks = prairie ? COMBINE_MARKS : night ? LIGHT_EATER_MARKS : mountains ? DRAGON_MARKS : ocean ? MAELSTROM_MARKS : mine ? EXCAVATOR_MARKS : forest ? CUTTER_MARKS : PHASE_AT;
const emit = defineEmits<{ (e: 'exit'): void; (e: 'progress', share: number): void; (e: 'ready'): void; (e: 'failed', reason: string): void; (e: 'advance', run: RunState, quick?: boolean): void }>();
const { t, te } = useI18n();

const host = ref<HTMLDivElement>();
/** A run's world that opens with the shop (a world change, the rush's start): an empty world shows behind it. */
let prelude = !!run && run.opening !== 'none';
const status = ref<Status>(props.bossTest || prelude ? 'cleared' : 'playing');
const kills = ref(0);
/** `?section=N` starts at section N: a test aid for playing later sections directly. */
const startSection = run ? runStep(run).section : Math.min(Math.max(props.playtest?.section ?? (Number(new URLSearchParams(location.search).get('section')) || 1), 1), SECTION_COUNT + 1);
const section = ref(startSection);
/** `?cards=sunBehind,whirlwind:3` starts with these cards (level after the colon): a test aid. */
const startLevels: Levels = { ...props.playtest?.levels };
for (const part of (new URLSearchParams(location.search).get('cards') ?? '').split(',')) {
  const [id, lvl] = part.split(':');
  const def = CARDS.find((c) => c.id === id);
  if (def) startLevels[def.id] = Math.min(def.max, Number(lvl) || 1);
}
const offer = ref<CardDef[]>([]);
/** The shop between the sections (plan 02 §9), the run's coins, and the cards locked in the last shop. */
const shop = ref<Shop | null>(null);
/** The open shop was bought empty and filled itself again (a short note above the offers). */
const refilled = ref(false);
/** The shop card whose whole text is shown in an overlay over the shop. */
const detail = ref<CardDef | null>(null);
/** The save as it stands when the detail card opens: it says what still counts for *Kartenkenner* and *Synergetiker*. */
const detailSave = computed(() => (detail.value && !testRun ? load() : null));
/** The detail card's line on a collection achievement; null in test runs (they do not count) and once it is earned. */
function collectLine(kind: 'card' | 'synergy', id: string) {
  const c = detailSave.value && collected(kind, id, detailSave.value);
  return c && { has: c.has, text: t(`shop.${c.has ? 'counted' : kind === 'card' ? 'missingCard' : 'missingSynergy'}`, { name: achName(t, c.ach), n: c.done, total: c.total }) };
}
/** The list of the run's upgrades and synergies, opened from the shop or the pause menu. */
const showUpgrades = ref(false);
/** The shop's place whose swap card was tapped: the list of the cards that may go for it is open (plan 16). */
const swapping = ref<number | null>(null);
const coins = ref(0);
let kept: (CardId | null)[] = [];
/** A run keeps its locked cards itself: a fight without a shop must not lose them (owner, 2026-12-21 and 2026-12-25). */
const lockedCards = () => (run ? run.kept : kept);
/**
 * Boss test level: first pick cards as in a normal run (5 section picks, the last with an epic, plus 7 elite
 * picks: 2 in section 2, 2 in section 4, 3 in section 5), then fight the boss only, again and again with the same cards.
 */
const TEST_PICKS: { guarantee?: 'rare' | 'epic'; section: number }[] = flat
  ? [
    // forest: 5 section picks (the last with an epic) plus 3 elite picks (1 in section 2, 2 in section 4)
    { section: 2 }, { guarantee: 'rare', section: 2 }, { section: 3 },
    { section: 4 }, { guarantee: 'rare', section: 4 }, { guarantee: 'rare', section: 4 }, { section: 5 }, { guarantee: 'epic', section: 5 },
  ]
  : [
    { section: 2 },
    { guarantee: 'rare', section: 2 }, { guarantee: 'rare', section: 2 }, { section: 3 },
    { section: 4 },
    { guarantee: 'rare', section: 4 }, { guarantee: 'rare', section: 4 }, { section: 5 },
    { guarantee: 'rare', section: 5 }, { guarantee: 'rare', section: 5 }, { guarantee: 'rare', section: 5 }, { guarantee: 'epic', section: 5 },
  ];
const testStep = ref(0);
let testLevels: Levels = { ...startLevels };
function testOffer() {
  const p = TEST_PICKS[testStep.value];
  offer.value = offerCards(testLevels, Math.random, 3, p.guarantee, avatar, p.section);
}
/** A paused world that only shows the card pick of the boss test level. */
function testPickWorld() {
  const w = createWorld([], testLevels, 0, 1, 0, avatar, campaign);
  w.status = 'cleared';
  return w;
}
if (props.bossTest) testOffer();
/** Boss health as a fraction, null outside the boss fight. */
const bossHp = ref<number | null>(null);
/** The mid-boss between waves 3 and 4 (plan 12): its health as a fraction (null when none runs), its kind, and whether its name is shown. */
const midHp = ref<number | null>(null);
const midKind = ref<MidKind | null>(null);
const midIntro = ref(false);
/** The running world is the mid-boss wave (on "Schwer" after wave 3, on "Extrem" after waves 2 and 4). */
const midWave = ref(false);
/** Phase of the running mid-boss, for its sprite (the queen spreads her wings). */
let midPhase = 1;
/** The avatar this run's boss unlocked for the first time, for the message after the win. */
const newUnlock = ref<AvatarId | null>(null);
/** Sharing a won run: a picture card with the boss, the cloud and the difficulty (src/share.ts; owner, 2026-12-15: the
 * difficulty instead of the points). */
const sharing = ref(false);
const shareNote = ref('');
async function shareWin() {
  sharing.value = true;
  const boss = t(`campaignBosses.${campaign}`);
  const cloud = t(`avatars.${world.avatar}`);
  const level = t(`difficulty.levels.${difficulty}`);
  const result = await share(t('share.boss', { boss: t(`share.bossIn.${campaign}`), cloud, level }), {
    headline: t('share.headline', { boss }),
    lines: [t('share.line', { cloud, level })],
    picture: bossPortrait(campaign),
    badge: spriteUrl(cloudSprite(world.avatar, campaign)),
  }, `cumulo-${campaign}.png`);
  shareNote.value = result === 'copied' ? t('share.copied') : '';
  sharing.value = false;
}
/** Points of the run. */
const score = ref(0);
/** Set when this run's win was the last campaign still missing: "Schwer" or "Extrem" is open now. */
const opened = ref<'hard' | 'extreme' | null>(null);
/** Test aids (`?section`, `?cards`, the boss test level) mark a test run: it never counts as a win (plan 09 §2.1). */
const testRun = !!props.bossTest || !!props.playtest || (!run && (new URLSearchParams(location.search).has('section') || new URLSearchParams(location.search).has('cards')));
dropBackup();
/** Balancing statistics of a test run (plan 09 §13): the finished run's log, and whether its panel is open. */
const runLog = shallowRef<RunLog | null>(null);
const showStats = ref(false);
/** A test run's world collects statistics from its first frame; the next sections carry the log on (see carry). */
function withLog(w: World): World {
  if (testRun) w.log = createLog({ version: __APP_VERSION__, campaign, avatar, startSection: w.boss ? SECTION_COUNT + 1 : w.section, bossTest: !!props.bossTest, god: !!props.playtest?.god, charged: !!props.playtest?.charged, levels: w.levels });
  runLog.value = null;
  showStats.value = false;
  return w;
}
/** Wolkenbruch charge 0 to 1 and whether it is running, for the special button. */
const charge = ref(0);
/** The Mammatuswolke's button: one segment per pouch, blue while it fills, gold once full. */
const pouchCount = ref(POUCHES);
const pouchRing = computed(() => (avatar === 'mammatusCloud' ? segments(charge.value, pouchCount.value) : null));
/** False with Endless Rain: the special button is hidden. */
const hasSpecial = ref(true);
/** Synergies a card of the offer would complete, for its badge (plan 02 §1). */
const synergiesFor = (card: CardDef) => newSynergies(world.levels, card.id, world.avatar);
/** Every card shows its pictogram (cardIcons.ts): a base sign for what it affects, small discs for how. */
const iconOf = (card: CardDef) => cardIcon(card.id, card.category, world.avatar);
/** The detail card explains the synergies the card takes part in on this cloud, as a recipe: base weapon or another extra + card. */
const partnerIcon = (id: CardId) => cardIcon(id, CARDS.find((c) => c.id === id)!.category, world.avatar);
/** "Goes with X and Y": the extras that make a synergy with this one. */
const goesWith = (card: CardDef) => (card.projectile ? partnersOf(card.id, world.avatar).map((p) => t(`cards.${p.card}.name`)) : []);
const recipesOf = (card: CardDef) => recipesWith(card.id, world.avatar).map((s) => ({ id: s.id, left: s.left ? partnerIcon(s.left) : weaponIcon.value, fresh: newSynergies(world.levels, card.id, world.avatar).includes(s.id) }));
const weaponIcon = computed(() => baseIcon(world.avatar));
/** The level lines of a card ("a · b · c"), with the level it would reach. */
const levelLines = (card: CardDef) => cardText(card, 'levels').split(' · ');
/** A card's short text or level lines: in the run modes their own values where they differ (plan 16). */
const cardText = (card: CardDef, key: CardField) => t(cardTextKey(te, avatar, card.id, key, !!run));
/** The run modes' card places (plan 16): what the build has and uses; undefined outside a run. */
const placesMax = () => (run ? cardSlots(run) : undefined);
const places = computed(() => {
  void shop.value;
  void coins.value;
  void runRev.value;
  return run ? { used: usedSlots(world.levels, avatar), max: cardSlots(run) } : null;
});
/** The build as the upgrades panel shows it (a copy: selling changes it while the panel is open). */
const ownedLevels = computed(() => {
  void shop.value;
  void coins.value;
  return { ...world.levels };
});
const takeable = (card: CardDef) => canTake(card, world.levels, placesMax(), run ? overMax(run) : undefined, avatar);
/** The cards that may go for an offer without a place (the run modes, plan 16); with `purse` left out: whatever it costs. */
const swapsFor = (card: CardDef, purse = Infinity) => (run ? swappable(card, world.levels, purse, { slots: placesMax(), run: true, avatar: world.avatar }) : []);
const buyable = (card: CardDef) => (takeable(card) ? price(card) <= coins.value : swapsFor(card, coins.value).length > 0);
const price = (card: CardDef) => priceOf(card, world.levels, !!run);
/** Why an offer cannot be bought though it is there: the card places or the projectile slots are full. */
const blocked = (card: CardDef) => (canTake(card, world.levels, undefined, undefined, avatar) ? t('shop.noPlace') : t('shop.noSlot'));
/** Level pips of a card after taking it: filled up to the new level, empty up to its maximum (plan 02 §6). */
const pips = (card: CardDef) => {
  const next = (world.levels[card.id] ?? 0) + 1;
  // Überladung has no cap: no pips (its level stands in the text)
  return card.overcharge ? [] : Array.from({ length: Math.max(card.max, next) }, (_, i) => i < next);
};
const knob = computed(() => {
  if (!joy.value) return { x: 0, y: 0 };
  const dx = joy.value.x - joy.value.ox;
  const dy = joy.value.y - joy.value.oy;
  const k = Math.min(1, JOY_RADIUS / (Math.hypot(dx, dy) || 1));
  return { x: dx * k, y: dy * k };
});
const stormActive = ref(false);
/** While the special runs: the share of its time left, 1 to 0 (owner, 2026-12-15: the button is filled and empties from
 * the top down). Measured against the longest time left seen in this special, so a special that is extended refills. */
const specialLeft = ref(0);
let specialFrom = 0;
/** Tornado cloud: the funnel's size, 0 to 3 (`twisterLevel`), for the gauge in the HUD; null for the other clouds.
 * `funnelDrain`: the cloud moves and the top stage is running out. */
const funnelLevel = ref<number | null>(null);
const funnelDrain = ref(false);
/** How full stage segment `i` (0 to 2) of the funnel gauge is. */
const funnelSeg = (i: number) => Math.min(1, Math.max(0, (funnelLevel.value ?? 0) - i));
/** Blutschnee (plan 18): the rage, 0 to 3 stage segments (25 points each), and whether it is decaying; null for the other clouds. */
const rageLevel = ref<number | null>(null);
const rageDrain = ref(false);
/** Tuchfühlung (plan 25): the damage it adds in percent; null without the card. */
const closeBonus = ref<number | null>(null);
/** Überspannung (plan 25): the share of the time left before a full special blows, 0 to 1; null while the clock does not run. */
const overLeft = ref<number | null>(null);
const rageSeg = (i: number) => Math.min(1, Math.max(0, (rageLevel.value ?? 0) - i));

/** Progress through the current wave, 0 to 1, for the bar at the top left. */
const wave = ref(0);
/** The avatar's cloud as the special icon (the rain cloud in its campaign's look). */
const specialIcon = spriteUrl(cloudSprite(avatar, campaign));
/** Paused by the player (Escape / P / pause button) or because the window lost focus. */
const paused = ref(false);
function togglePause() {
  if (status.value === 'playing') paused.value = !paused.value;
}
/**
 * After a pause the field stays frozen this long (2026-12-14, owner: time to find the cloud and the enemies again),
 * counting 3 · 2 · 1 in the middle of the field; a finger may already rest on the touchpad, its moves are dropped.
 */
const RESUME_FREEZE = 1.5;
const resumeLeft = ref(0);
watch(paused, (now, was) => {
  resumeLeft.value = was && !now && status.value === 'playing' ? RESUME_FREEZE : 0;
});
/** The number the countdown shows (3, 2, 1) and how full its ring is (1 to 0). */
const resumeCount = computed(() => Math.max(1, Math.ceil((resumeLeft.value / RESUME_FREEZE) * 3)));
const resumeRing = computed(() => resumeLeft.value / RESUME_FREEZE);
/** The drawn rain drop is a bit smaller than its hit circle suggests (playtest 7: drops looked too big). */
const DROP_DRAW_SCALE = 0.6;
/** Rostwolke: the drop's colour by stage (copper, orange, rust red, red, dark red; green belongs to the Säurewolke). */
const RUST_TINT = light ? [0xa06448, 0xa85a28, 0x9a4020, 0x862c20, 0x6a2028] : [0xf4cca8, 0xf0a468, 0xd8683c, 0xc04434, 0xa83440];
/** Rostwolke: the rim of a slowed shot, bright copper on dark paper, deep copper on light paper; in Säurenebel every
 * enemy shot gets a rim too, since the fog takes some of its contrast. */
const RUST_RIM = light ? 0x5a2008 : 0xffe4c8;
const ACID_RIM = light ? 0x3a1c08 : 0xffe8c8;
/** The mine: the rim of the plain enemy shots. */
const MINE_RIM = 0xffe4c0;
/** What sets the own shots off from the paper (and from enemy shots of a like colour): a rim under pearls and clots. */
const BEAD_EDGE = light ? 0x24400a : 0xecffc0;
const CLOT_EDGE = light ? 0x3a1408 : 0xf8dcc0;
/** Säurevorrat: the dots over the cloud, their ground and their fill (the rim is `BEAD_EDGE`). */
const STORE_GROUND = light ? 0xffffff : 0x10140a;
const STORE_FILL = light ? 0x5c8a1e : 0xb4e04a;
/** Virga's cold air: the puffs, the frost stars in them and the strokes of the burst. */
const COLD_MIST = light ? 0x86a9c8 : 0xb4d4ee;
const COLD_FROST = light ? 0x3d6f9e : 0xffffff;
const COLD_BURST = light ? 0x2f6ca3 : 0xd4ecff;
/** Polarlichtwolke: the rays the curtain gathers on a target, green and violet like the curtain, dark on light paper. */
const SHINE_RAYS = light ? [0x1b7a4e, 0x5f45b8] : [0x8cffc4, 0xc8b4ff];
/** Säurewolke on light paper: darker pearls (bright green vanished there and looked like the prairie's spray). */
const BEAD_TINT = light ? 0x8ea468 : 0xffffff;
/** Zersetzt: the ring's green on this paper, with a contrasting line under it. */
const ROT_RING = light ? 0x3f6a08 : mine ? 0xccf47c : 0xa8dc48;
const ROT_UNDER = light ? 0xf4ffdc : 0x1c2410;
/** The outline of a Rosttropfen (scripts/sprites/lib.js, `clot`). */
const CLOT = [-2.4, -8.4, 2.2, -9, 3.4, -5.4, 6.4, -3.8, 5, 0.2, 7.6, 3.2, 5.4, 5.6, 5, 8.6, 1.4, 8.2, -1, 10, -3.4, 7.6, -6.6, 7.4, -6.2, 3.6, -7.8, 1, -4.8, -1.6, -5.4, -5, -3, -5.6];
/** Säurenebel and Rostnebel: puffs in the field, bubbles or flakes between them. */
const FOG_PUFFS = 14;
const FOG_BITS = 26;
/** Whirlwind: drawn at this scale and opacity, so it stays in the background of the cloud. */
const WHIRL_DRAW_SCALE = 0.65;
const WHIRL_ALPHA = 0.5;
/** Shots with a limited range fade out over their last this many seconds instead of vanishing; a gust a little longer (about 75 units at its speed). */
const SHOT_FADE = 0.15;
const GUST_FADE = 0.18;
/** How visible a shot with a limited range still is: 1, falling to 0 at the end of its range. */
const shotFade = (sh: Shot) => (sh.life === undefined ? 1 : Math.min(1, Math.max(0, sh.life) / (sh.kind === 'gust' ? GUST_FADE : SHOT_FADE)));
/** A repeatable pseudo-random number in [0, 1) for fixed scenery. */
const hash01 = (n: number) => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};
/**
 * Night: fixed places of the decorative stars (x, y, radius), they appear one by one as the lights go out. One star in
 * each cell of a 36-unit grid over the sky, somewhere in the cell (2026-12-12; before, a formula that lined them up in
 * diagonals); a few cells stay empty, few stars are bright; the order they appear in is shuffled, so the sky fills evenly.
 */
const DECOR_STARS: [number, number, number][] = (() => {
  const out: { s: [number, number, number]; k: number }[] = [];
  const cell = 36;
  let i = 0;
  for (let y = 12; y < 430; y += cell) {
    for (let x = 0; x < FIELD_W; x += cell, i++) {
      if (hash01(i * 7 + 1) < 0.18) continue;
      const u = hash01(i * 7 + 4);
      out.push({ s: [x + 3 + hash01(i * 7 + 2) * (cell - 6), y + 3 + hash01(i * 7 + 3) * (cell - 6), 0.6 + 1.7 * u * u * u], k: hash01(i * 7 + 5) });
    }
  }
  return out.sort((a, b) => a.k - b.k).map((o) => o.s);
})();
/** Reduced motion: the red blinking becomes a steady red. */
const a11y = loadA11y();
const still = a11y.reduceMotion || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
const calm = still || a11y.reduceFlashing;
/** Height of the skyline sprite: from 120 above the ground line down to the bottom edge. */
const CITY_H = 230;
/** Where the ground sprite starts (field y) and how tall it is: the skyline, or the trees and the forest floor. */
const GROUND_TOP = forest || prairie ? 400 : flat ? 440 : GROUND_Y - 120;
const GROUND_H = forest ? 240 : flat ? 200 : CITY_H;
/** The rainbow beam's colours (also those of Sun Behind). */
const RAINBOW = [0xe0524a, 0xe8963a, 0xe8cf48, 0x5fb46a, 0x4a8fd8, 0x7a62d0];
/** Looks of the sprite that shows a flower when it blooms. */
const bloomTexture = (kind: EnemyKind, look: number) => (ANIMALS.includes(kind) ? `${kind}Free` : kind === 'bud' ? `budOpen${look}` : `${kind}Open`);
/** Draw size of a meadow flower (its sprite is 110 × 132). */
const MEADOW_SCALE = 0.3;

/**
 * The Smoke Dragon's ember nests (its hit zones): a sooty hollow with irregular coals that glow and flicker on their own,
 * a soft warm haze and a few sparks drifting up – instead of flat orange discs. Fixed layout per nest, in units of its radius.
 */
const NEST_COALS = Array.from({ length: 4 }, (_, n) => {
  let seed = 7 + n * 31;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const coals = Array.from({ length: 11 }, (_, i) => {
    const a = i * 2.4 + rnd() * 0.8;
    const d = i === 0 ? 0 : 0.16 + 0.5 * Math.sqrt(i / 11);
    const size = 0.2 + 0.14 * rnd() - d * 0.12;
    const corners = 5 + Math.floor(rnd() * 3);
    const shape = Array.from({ length: corners }, (_, k) => [(k / corners) * Math.PI * 2 + rnd() * 0.5, 0.7 + 0.45 * rnd()]);
    return { x: Math.cos(a) * d, y: Math.sin(a) * d * 0.7, size, shape, rate: 2 + rnd() * 5, off: rnd() * 10 };
  });
  // the soot around them: a ragged patch, no clean edge
  const soot = Array.from({ length: 14 }, (_, k) => [(k / 14) * Math.PI * 2, 0.75 + 0.35 * rnd()]);
  return { coals, soot };
});
const lerpColor = (a: number, b: number, k: number) => {
  const c = (sh: number) => Math.round(((a >> sh) & 255) + (((b >> sh) & 255) - ((a >> sh) & 255)) * k) << sh;
  return c(16) | c(8) | c(0);
};
function emberNest(g: Graphics, x: number, y: number, r: number, n: number, time: number, flare: number, out: boolean): void {
  const { coals, soot } = NEST_COALS[n % NEST_COALS.length];
  // soft warm haze (none once it is out)
  if (!out) for (const [k, al] of [[1.9, 0.05], [1.45, 0.08], [1.05, 0.12]] as const) g.ellipse(x, y, r * k * (1 + 0.5 * flare), r * k * 0.8 * (1 + 0.5 * flare)).fill({ color: 0xff6a1a, alpha: al * (1 + flare) });
  // a ragged patch of soot under the coals, in two soft layers so it has no hard edge
  for (const [k, al] of [[1, 0.22], [0.72, 0.4]] as const) g.poly(soot.flatMap(([a, d]) => [x + Math.cos(a) * d * r * 0.85 * k, y + Math.sin(a) * d * r * 0.62 * k])).fill({ color: 0x2a221e, alpha: out ? al * 0.8 : al });
  for (const c of coals) {
    const glow = out ? 0.15 * Math.max(0, Math.sin(time * c.rate * 0.4 + c.off)) : 0.55 + 0.45 * Math.sin(time * c.rate + c.off) * Math.sin(time * c.rate * 0.37 + c.off * 2);
    const heat = Math.min(1, glow * (0.75 + 0.5 * flare) + flare * 0.3);
    const cx = x + c.x * r;
    const cy = y + c.y * r;
    const pts = c.shape.flatMap(([a, k]) => [cx + Math.cos(a) * k * c.size * r, cy + Math.sin(a) * k * c.size * r * 0.8]);
    // dark coal, then its glowing core: deep red to orange to pale yellow as it gets hotter
    g.poly(pts).fill({ color: out ? 0x5a524a : 0x3a1a10 });
    const core = out ? lerpColor(0x5a524a, 0x9a3a1a, heat) : heat < 0.5 ? lerpColor(0x8a1e0a, 0xff6a1a, heat * 2) : lerpColor(0xff6a1a, 0xffd27a, (heat - 0.5) * 2);
    g.poly(pts.map((v, i) => (i % 2 ? cy + (v - cy) * 0.62 : cx + (v - cx) * 0.62))).fill({ color: core, alpha: out ? 0.6 : 0.85 });
  }
  if (out) return;
  // a few sparks drift up from the nest and fade
  for (let i = 0; i < 3 + Math.round(flare * 3); i++) {
    const t = (time * 0.6 + i * 0.37 + n * 0.21) % 1;
    const sx = x + Math.sin(i * 2.1 + time * 1.3) * r * 0.5;
    g.circle(sx, y - r * 0.3 - t * r * 1.6, 1.1 * (1 - t) + 0.4).fill({ color: 0xffb04a, alpha: (1 - t) * 0.8 });
  }
}

const KEY_SPEED = 260;
let app: Application | undefined;
let destroyed = false;
// `?mid` (with `?section=3`): the run starts with the mid-boss wave, on any difficulty (test aid, plan 12)
const MID_NOW = new URLSearchParams(location.search).has('mid');
// `?midHp=0.4`: the mid-boss arrives with that share of its hit points (its second phase)
const START_MID_HP = Number(new URLSearchParams(location.search).get('midHp'));
let midHpSet = false;
// `?foe=sponge`: test aid for the hard-only enemies (plan 15)
const FOE_TEST = new URLSearchParams(location.search).get('foe') as EnemyKind | null;
/** `?mid=ferrisWheel`: that one of the campaign's mid-bosses (test aid). */
const MID_FORCED = midsOf(props.campaign).find((k) => k === new URLSearchParams(location.search).get('mid'));
/** Which of the campaign's three mid-bosses this run has, on "Extrem" two of them: drawn as the run starts, those never beaten first (owner, 2026-12-26). */
let drawnMids = drawMids(props.campaign, difficulty, load().seen.mids);
/** A section's world (after section 5 the boss's, with `mid` the mid-boss wave after section `n`) on this run's difficulty. */
function freshWorld(n: number, levels: Levels, kills: number, charge: number, points: number, mid = false): World {
  if (n > SECTION_COUNT) return onLevel(createBossWorld(levels, kills, charge, avatar, campaign, points, hard, easy));
  if (mid) return onLevel(createMidWorld(levels, kills, charge, avatar, campaign, points, hard, easy, MID_FORCED ?? props.playtest?.mid ?? drawnMids[n], n));
  const script = buildSection(n, campaign, hard, false, extreme);
  // `?foe=sponge` (test aid, plan 15): that hard-only enemy comes early and twice more in every wave
  if (FOE_TEST && ENEMY_DEFS[FOE_TEST]?.hard) {
    script.push(...[1, 19, 37].map((t, i) => ({ t, kind: FOE_TEST, x: ENEMY_DEFS[FOE_TEST].ground ? (i % 2 ? 264 : 96) : i % 2 ? 230 : 130, y: FOE_TEST === 'seaMine' ? 330 : FOE_TEST === 'minecart' ? 440 : undefined })));
    script.sort((p, q) => p.t - q.t);
  }
  return onLevel(createWorld(script, levels, kills, n, charge, avatar, campaign, points, hard, easy));
}
const startMid = MID_NOW && (startSection === MID_SECTION || midDue(difficulty, startSection));

// ---- the world tour and the boss rush (plans 13, 14)
/** The world of the run's current step, with the run's factors and weather. */
function runWorld(r: RunState): World {
  if (r.mode === 'random') return randomWorld(r);
  const st = runStep(r);
  const f = runFactors(r);
  const w = st.kind === 'boss' ? createBossWorld(r.levels, r.kills, r.charge, avatar, campaign, r.score)
    : st.kind === 'mid' ? createMidWorld(r.levels, r.kills, r.charge, avatar, campaign, r.score, false, false, runMid(r, campaign))
      : createWorld(buildSection(st.section, campaign, f.extras, true), r.levels, r.kills, st.section, r.charge, avatar, campaign, r.score);
  applyRun(w, f);
  w.coins = r.coins;
  return w;
}
/** The empty world behind a run's opening shop. */
function preludeWorld(r: RunState): World {
  const w = createWorld([], r.levels, r.kills, startSection, r.charge, avatar, campaign, r.score);
  applyRun(w, runFactors(r));
  w.coins = r.coins;
  w.status = 'cleared';
  return w;
}
/** How a run's world ended, for its overlay: a fight or world won, a pass or lap finished; the next state waits in `nextRun`. */
const runEnd = ref<{ kind: 'fight' | 'world' | 'rushDone' | 'tourDone' | 'randomDone'; bonus: number; time: number; next: RunState } | null>(null);

let world = props.bossTest ? testPickWorld() : run ? withLog(prelude ? preludeWorld(run) : runWorld(run)) : withLog(freshWorld(startSection, startLevels, 0, startCharge(avatar), 0, startMid));
midWave.value = world.midWave;
// `?bossHp=0.5` starts the boss with that share of its hit points (test aid, to reach phases 2 and 3)
const startBossHp = Number(new URLSearchParams(location.search).get('bossHp'));
if (world.boss && startBossHp > 0 && startBossHp < 1) setBossHealth(world.boss, startBossHp);
let scale = 1;
/** Where the field starts inside the play area (client pixels), to find what a tap hit. */
let fitX = 0;
let fitY = 0;

// ---- input: relative touchpad drag; arrows / WASD on desktop. The cloud fires all the time.
const inputMode = loadInputMode();
/** Joystick: where the finger went down and where it is now (client pixels), for drawing and movement. */
const joy = ref<{ ox: number; oy: number; x: number; y: number } | null>(null);
let pointerId: number | null = null;
let lastX = 0;
let lastY = 0;
let pendingDx = 0;
let pendingDy = 0;
/** The gamepad's stick this frame, -1 to 1 per axis. */
let padMove: Input = { dx: 0, dy: 0 };
const keys = new Set<string>();

const MOVE_KEYS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0],
  ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1],
};

/** A tap (short, hardly moved) on the cloud triggers the special, like the icon at the top right. */
const TAP_TIME = 300;
const TAP_SLOP = 12;
let down: { x: number; y: number; t: number; moved: number; aim: Mark | null } = { x: 0, y: 0, t: 0, moved: 0, aim: null };

/** Controls (2026-12-09): a second finger's short tap fires the special; no drag starts in the safe zone at the bottom edge. */
const SAFE_ZONE = 24;
let second: { id: number; x: number; y: number; t: number; aim: Mark | null } | null = null;
const controls = loadControls();
function onPointerDown(e: PointerEvent) {
  if (paused.value) return;
  if (pointerId !== null) {
    if (e.pointerType === 'touch' && second === null) second = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), aim: aimAt(e) };
    return;
  }
  const rect = host.value?.getBoundingClientRect();
  if (rect && e.pointerType === 'touch' && e.clientY > rect.bottom - SAFE_ZONE) return;
  pointerId = e.pointerId;
  lastX = e.clientX;
  lastY = e.clientY;
  down = { x: e.clientX, y: e.clientY, t: performance.now(), moved: 0, aim: aimAt(e) };
  if (inputMode === 'joystick') joy.value = { ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY };
  host.value?.setPointerCapture(e.pointerId);
}
function onPointerMove(e: PointerEvent) {
  if (e.pointerId !== pointerId) return;
  down.moved = Math.max(down.moved, Math.hypot(e.clientX - down.x, e.clientY - down.y));
  if (joy.value) {
    joy.value = { ...joy.value, x: e.clientX, y: e.clientY };
    return;
  }
  pendingDx += (e.clientX - lastX) / scale;
  pendingDy += (e.clientY - lastY) / scale;
  lastX = e.clientX;
  lastY = e.clientY;
}
function onPointerEnd(e: PointerEvent) {
  if (second && e.pointerId === second.id) {
    const tap = e.type === 'pointerup' && performance.now() - second.t < TAP_TIME && Math.hypot(e.clientX - second.x, e.clientY - second.y) < TAP_SLOP * 2;
    const aim = second.aim;
    second = null;
    // Gewitterzelle: a tap on an enemy marks it instead
    if (tap && (tapsCloud(e) || !marksTarget(aim))) triggerSpecial();
    return;
  }
  if (e.pointerId === pointerId) {
    pointerId = null;
    joy.value = null;
    if (e.type === 'pointerup' && down.moved < TAP_SLOP && performance.now() - down.t < TAP_TIME) {
      if (tapsCloud(e)) triggerSpecial();
      else marksTarget(down.aim);
    }
  }
}
/** Where a tap landed on the play field. */
function fieldSpot(e: PointerEvent): { x: number; y: number } | null {
  const rect = host.value?.getBoundingClientRect();
  return rect ? { x: (e.clientX - rect.left - fitX) / scale, y: (e.clientY - rect.top - fitY) / scale } : null;
}
const running = () => status.value === 'playing' && !paused.value && resumeLeft.value <= 0 && !props.hold;
/** Gewitterzelle: what a finger comes down on. Taken then and not when it lifts, a fast enemy is gone from there by that time (plan 27). */
function aimAt(e: PointerEvent): Mark | null {
  const at = running() && canMark(world) ? fieldSpot(e) : null;
  return at && findMark(world, at.x, at.y);
}
/** Marks it once the finger turned out to tap; false if there was nothing. */
function marksTarget(aim: Mark | null): boolean {
  if (aim && running()) world.mark = aim;
  return !!aim;
}
/** Whether a tap landed on the cloud (its drawn width, at least a finger's size). */
function tapsCloud(e: PointerEvent): boolean {
  const at = fieldSpot(e);
  if (!at || status.value !== 'playing') return false;
  const { x, y } = at;
  const half = Math.max(28, (CLOUD_WIDTH * cloudScale(world.player.r)) / 2);
  return Math.abs(x - world.player.x) <= half && Math.abs(y - world.player.y) <= Math.max(24, half * 0.7);
}
function triggerSpecial() {
  if (running()) activateSpecial(world);
}
function onKeyDown(e: KeyboardEvent) {
  if (props.hold) return;
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (swapping.value !== null && k === 'Escape') {
    swapping.value = null;
    e.preventDefault();
  } else if (showUpgrades.value && k === 'Escape') {
    showUpgrades.value = false;
    e.preventDefault();
  } else if (k === 'Escape' || k === 'p') {
    togglePause();
    e.preventDefault();
  } else if (k === 'Enter' && confirmOverlay(e)) {
    e.preventDefault();
  } else if (paused.value) {
    return;
  } else if (k === ' ') {
    triggerSpecial();
    e.preventDefault();
  } else if (k === 'e' && canMark(world)) {
    if (!e.repeat && running()) markNext(world);
    e.preventDefault();
  } else if (k in MOVE_KEYS) {
    keys.add(k);
    e.preventDefault();
  }
}
function onKeyUp(e: KeyboardEvent) {
  keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
}

/** Enter (or the gamepad's A) confirms an overlay: its main action, unless a focused button takes the key itself. */
function confirmOverlay(e?: KeyboardEvent): boolean {
  if (e && (document.activeElement as HTMLElement | null)?.closest('button, a, input, select, textarea')) return false;
  const main = host.value?.querySelector<HTMLButtonElement>('.overlay:not(.shop) button.primary:not(:disabled), .overlay.shop .shop-actions button:last-child');
  if (!main || status.value === 'playing' && !paused.value) return false;
  main.click();
  return true;
}

/** Short vibrations where the device has them (settings: controls.haptics). */
function buzz(pattern: number | number[]) {
  if (controls.haptics && !loadA11y().reduceMotion) navigator.vibrate?.(pattern);
}

/** Gamepad (standard mapping): left stick or d-pad moves, A fires the special or confirms, X marks a target (Gewitterzelle), Start pauses. */
const PAD_DEAD = 0.2;
let padPressed: boolean[] = [];
function pollGamepad(): Input {
  const pad = Array.from(navigator.getGamepads?.() ?? []).find((g) => g?.connected);
  if (!pad) return { dx: 0, dy: 0 };
  const pressed = pad.buttons.map((b) => b.pressed);
  const edge = (i: number) => pressed[i] && !padPressed[i];
  if (edge(9)) togglePause();
  else if (edge(0)) {
    if (status.value === 'playing' && !paused.value) triggerSpecial();
    else confirmOverlay();
  } else if (edge(2) && running()) markNext(world);
  padPressed = pressed;
  let x = Math.abs(pad.axes[0] ?? 0) > PAD_DEAD ? pad.axes[0] : 0;
  let y = Math.abs(pad.axes[1] ?? 0) > PAD_DEAD ? pad.axes[1] : 0;
  if (pressed[14]) x = -1;
  if (pressed[15]) x = 1;
  if (pressed[12]) y = -1;
  if (pressed[13]) y = 1;
  return { dx: x, dy: y };
}

function onBlur() {
  if (status.value === 'playing' && !props.hold) paused.value = true;
  keys.clear();
  pointerId = null;
  joy.value = null;
}

function readInput(dt: number): Input {
  let dx = pendingDx;
  let dy = pendingDy;
  pendingDx = pendingDy = 0;
  if (paused.value) return { dx: 0, dy: 0 };
  if (joy.value) {
    const m = joystickMove(joy.value.x - joy.value.ox, joy.value.y - joy.value.oy, dt);
    dx += m.dx;
    dy += m.dy;
  }
  for (const k of keys) {
    dx += MOVE_KEYS[k][0] * KEY_SPEED * dt;
    dy += MOVE_KEYS[k][1] * KEY_SPEED * dt;
  }
  dx += padMove.dx * KEY_SPEED * dt;
  dy += padMove.dy * KEY_SPEED * dt;
  return { dx, dy };
}

/**
 * "Einfach" (owner, 2026-12-14): a hit may restart the section with what the run had at its start – cards, coins, points,
 * the special's charge, the shop's locked cards. The checkpoint is taken whenever a section (or the boss) starts.
 */
interface Checkpoint { section: number; levels: Levels; kills: number; charge: number; score: number; coins: number; blooms: number; meadow: number[]; lit: number; constellations: number; kept: (CardId | null)[] }
let checkpoint: Checkpoint | null = null;
const canRetryWave = ref(false);
function saveCheckpoint() {
  if (!easy || props.bossTest) return;
  const w = world;
  checkpoint = { section: w.section, levels: { ...w.levels }, kills: w.kills, charge: w.special.charge, score: w.score, coins: w.coins, blooms: w.blooms, meadow: [...w.meadow], lit: w.lit, constellations: w.constellations, kept: [...kept] };
  canRetryWave.value = true;
}
saveCheckpoint();
/** On "Einfach" a hit does not count the run yet: it is counted once the player leaves it or starts a new one, not when they retry the section. */
let unrecorded = false;
function recordPending() {
  if (!unrecorded) return;
  unrecorded = false;
  recordRun(campaign, world.avatar, world.score, false, difficulty);
  reportRun();
}
/**
 * Achievements (plan 17): what this play field's run did – the special fired in a boss fight, cards bought, the most
 * synergies and coins at once, a funnel held at stage 3 – reported when the run (or a world of a run) ends.
 */
const track = { special: false, bought: 0, coins: 0, synergies: 0, rock: false, lostCoins: 0, missed: 0 };
const achNews = ref<AchResult | null>(null);
function trackSynergies() {
  const on = SYNERGY_IDS.filter((s) => SYNERGIES[s](world.levels, world.avatar));
  track.synergies = Math.max(track.synergies, on.length);
  if (!testRun && on.length) noteSeen({ synergies: on });
}
function reportRun(extra: Partial<RunEnd> = {}) {
  if (testRun) return;
  const r = checkAchievements({
    mode: run?.mode ?? 'campaign', avatar: world.avatar, difficulty, specialUsed: track.special, levels: world.levels,
    cardsBought: track.bought, synergies: track.synergies, coins: track.coins, rock: track.rock,
    fullCampaign: !run && startSection === 1 && !startMid, lostCoins: track.lostCoins, missed: track.missed, ...extra,
  });
  if (!r.earned.length && !r.clouds.length) return;
  const before = achNews.value;
  achNews.value = before ? { earned: [...before.earned, ...r.earned], clouds: [...before.clouds, ...r.clouds] } : r;
}
// a run's world meets its weather modifiers (Wetterfest)
if (run && !testRun) {
  const met = random ? randomMods(run).filter((m): m is ModId => !isGlitch(m)) : run.mods;
  if (met.length) noteSeen({ mods: met });
}
trackSynergies();
function retryWave() {
  const c = checkpoint;
  if (!c) return;
  const log = world.log;
  world = freshWorld(c.section, c.levels, c.kills, c.charge, c.score);
  world.log = log;
  world.coins = c.coins;
  world.blooms = c.blooms;
  world.meadow = [...c.meadow];
  world.lit = c.lit;
  world.constellations = c.constellations;
  world.invulnerable = PICK_GRACE;
  kept = [...c.kept];
  unrecorded = false;
  status.value = 'playing';
  paused.value = false;
  kills.value = world.kills;
  score.value = world.score;
  coins.value = world.coins;
  section.value = world.section;
  offer.value = [];
  shop.value = null;
  bossHp.value = null;
  midHp.value = null;
  charge.value = Math.round(world.special.charge * 100) / 100;
}

function restart() {
  recordPending();
  if (props.bossTest) {
    // the boss test level repeats the boss with the chosen cards
    world = withLog(onLevel(createBossWorld(testLevels, 0, startCharge(avatar), avatar, campaign, 0, hard, easy)));
    status.value = 'playing';
    paused.value = false;
    kills.value = 0;
    section.value = world.section;
    bossHp.value = null;
  midHp.value = null;
    charge.value = 0;
    return;
  }
  drawnMids = drawMids(props.campaign, difficulty, load().seen.mids);
  world = withLog(freshWorld(startSection, startLevels, 0, startCharge(avatar), 0, startMid));
  // a new run tracks its achievements from nothing (cards bought, coins lost, …)
  Object.assign(track, { special: false, bought: 0, coins: 0, synergies: 0, rock: false, lostCoins: 0, missed: 0 });
  status.value = 'playing';
  paused.value = false;
  kills.value = 0;
  score.value = 0;
  section.value = startSection;
  midWave.value = world.midWave;
  offer.value = [];
  shop.value = null;
  coins.value = 0;
  kept = [];
  bossHp.value = null;
  midHp.value = null;
  newUnlock.value = null;
  opened.value = null;
  charge.value = 0;
  Object.assign(track, { special: false, bought: 0, coins: 0, synergies: 0, rock: false });
  achNews.value = null;
  trackSynergies();
  saveCheckpoint();
  askHerd(startLevels);
}

/** The next section's world keeps what the run has gathered so far: the score and the blooms that drive the forest's sky. */
function carry(next: World, prev: World): World {
  next.blooms = prev.blooms;
  next.meadow = prev.meadow;
  next.lit = prev.lit;
  next.constellations = prev.constellations;
  next.coins = prev.coins;
  next.log = prev.log;
  return next;
}

/** The shop's context: the coming section sets the rarity weights; before the boss it holds an epic card. */
// after the last wave an epic card is sure; after a beaten mid-boss (plan 12) a rare one
// in a run (plans 13, 14): the world change's shop holds an epic card (the rush: a rare from fight 7 on), the shop before the
// tour's boss an epic, after a mid-boss a rare; the tour offers Überladung and its rerolls cost a coin more per world
const shopContext = (): ShopContext => (run
  ? {
    // a shop handed over after a win weighs rarities as the next world's opening shop does (its first step's section)
    avatar: world.avatar, campaign: runCampaign(run), section: Math.min(SECTION_COUNT, random ? runStep(run).section : (handoff ? runStep(run).section : world.section) + 1),
    guarantee: prelude ? openingGuarantee(run) : run.mode === 'tour' && TOUR_STAGE[run.step + 1]?.kind === 'boss' ? 'epic' : world.midState === 'done' ? 'rare' : undefined,
    barred: run.mode === 'rush' || run.at >= RANDOM_WAVES ? ['bounty'] : [], overcharge: true, rerollExtra: run.mode === 'tour' ? worldsPlayed(run) : 0, slots: cardSlots(run), run: true, overMax: overMax(run),
    freeRerolls: prelude && run.mode === 'rush' && run.at === 0 && run.round === 1 ? RUSH_FREE_REROLLS : 0,
  }
  : { avatar: world.avatar, campaign, section: world.section + 1, barred: world.section >= SECTION_COUNT ? ['bounty'] : [], guarantee: world.section >= SECTION_COUNT ? 'epic' : world.midState === 'done' ? 'rare' : undefined });
function buyOffer(i: number) {
  const card = shop.value?.offers[i];
  if (card && !takeable(card)) {
    if (buyable(card)) swapping.value = i;
    return;
  }
  bought(i, shop.value && buy(shop.value, i, world.levels, world.coins, shopContext()));
}
/** The swap card at the tapped place goes into the build for the card `out` (plan 16). */
function swapOffer(out: CardId) {
  const i = swapping.value;
  swapping.value = null;
  if (i !== null && shop.value) bought(i, swap(shop.value, i, out, world.levels, world.coins, shopContext()));
}
function bought(i: number, r: ReturnType<typeof buy>) {
  if (!r) return;
  const card = shop.value!.offers[i]!;
  if (world.log) logBuy(world.log, card, world.coins - r.coins, r.levels[card.id] ?? 1);
  if (r.refilled && world.log) logRefill(world.log);
  refilled.value = r.refilled || refilled.value;
  shop.value = r.shop;
  world.levels = r.levels;
  world.coins = coins.value = r.coins;
  track.bought++;
  if (!testRun) noteSeen({ cards: [card.id] });
  trackSynergies();
}
function rerollShop() {
  const r = shop.value && reroll(shop.value, world.levels, world.coins, shopContext());
  if (!r) return;
  if (world.log) logReroll(world.log, world.coins - r.coins);
  refilled.value = false;
  shop.value = r.shop;
  world.coins = coins.value = r.coins;
}
/** Sell a card of the build (the run modes, plan 16): half of what it cost back, its place free. */
function sellCard(id: CardId) {
  const r = run && shop.value ? sell(world.levels, id, world.coins, avatar) : null;
  if (!r) return;
  world.levels = r.levels;
  world.coins = coins.value = r.coins;
  shop.value = { ...shop.value! };
}
function lockOffer(i: number) {
  if (shop.value) shop.value = toggleLock(shop.value, i);
}
/** Leaving the shop starts the next section (after section 5 the boss) with the cards bought. */
function leaveShop() {
  if (!shop.value) return;
  kept = keptCards(shop.value);
  if (run) run.kept = [...kept];
  if (world.log) logShopLeave(world.log, kept.filter((id): id is CardId => !!id), world.coins);
  shop.value = null;
  if (run) nextRunStep();
  else next(world.levels);
}
/** After a shop: the run's next step in this world (after the opening shop: its first), saved as the checkpoint. */
function nextRunStep() {
  if (!run) return;
  gather(run, world);
  if (handoff) {
    // the shop after a won fight or world: the next one is a play field of its own, its sprites were drawn meanwhile
    run.opening = 'none';
    if (!testRun) saveResume(run);
    emit('advance', JSON.parse(JSON.stringify(run)) as RunState, true);
    return;
  }
  if (prelude) prelude = false;
  else run.step++;
  runRev.value++;
  run.opening = 'none';
  if (!testRun) saveResume(run);
  world = carry(runWorld(run), world);
  section.value = world.section;
  midWave.value = world.midWave;
  bossHp.value = null;
  midHp.value = null;
  world.invulnerable = PICK_GRACE;
  status.value = world.status;
}
/**
 * The run's boss (tour) or fight (rush) fell: the reward, the record, the next state (saved as the checkpoint, so the
 * next world opens with its shop), and the overlay with the next world or fight.
 */
function runWon() {
  if (!run) return;
  if (random) {
    coinsToPoints();
    gather(run, world);
    if (!testRun) {
      recordRandom(world.avatar, RANDOM_WAVES + 1, world.score, true);
      reportRun();
    }
    runEnd.value = { kind: 'randomDone', bonus: 0, time: world.time, next: run };
    return;
  }
  const st = runStep(run);
  let bonus = 0;
  const time = world.time;
  if (run.mode === 'rush') {
    world.coins += rushReward(st.kind === 'boss' ? 'boss' : 'mid', run.round);
    bonus = timeBonus(st.kind === 'boss' ? 'boss' : 'mid', time, run.round);
    world.score += bonus;
    run.time += time;
  } else world.coins += TOUR_BOSS_COINS;
  gather(run, world);
  const passTime = run.time;
  const { next, finished } = advance(run, load().seen.mids);
  if (!testRun) {
    if (run.mode === 'rush') recordRush(world.avatar, { pass: run.round, fight: run.at + 1 }, world.score, finished && run.round === 1 ? passTime : undefined, finished, false);
    else recordTour(world.avatar, { lap: run.round, world: run.at + 1, wave: TOUR_WAVES + 1 }, world.score, finished && run.round === 1, false);
    saveResume(next);
    reportRun(finished && run.mode === 'tour' ? { lapDone: run.round, places: usedSlots(world.levels, avatar) } : {});
  }
  runRev.value++;
  runEnd.value = { kind: finished ? (run.mode === 'rush' ? 'rushDone' : 'tourDone') : run.mode === 'rush' ? 'fight' : 'world', bonus, time, next };
}
/** A wave of the Randomizer is over: its mid-boss comes at once; otherwise the next step's shop opens, and the run is saved there. */
function randomCleared() {
  if (!run) return;
  gather(run, world);
  if (!world.midWave && randomPlan(run.seed).waves[run.at].mid) {
    world = carry(randomWorld(run, true), world);
    world.invulnerable = PICK_GRACE;
    midWave.value = true;
    midHpSet = false;
    status.value = world.status;
    return;
  }
  const { next } = advance(run);
  if (!testRun) {
    saveResume(next);
    reportRun();
  }
  openNext(next);
}
/** A run ends with a hit: its record and the count of runs; the checkpoint goes (plan 13: a pause, not a second chance). */
/** Coins left when a run ends count as points (plan 16); shown on the end screen. */
const coinBonus = ref(0);
function coinsToPoints() {
  coinBonus.value = world.coins * COIN_POINTS;
  world.score += coinBonus.value;
  score.value = world.score;
}
function runLost() {
  if (!run) return;
  coinsToPoints();
  if (testRun) return;
  gather(run, world);
  clearResume(run.mode);
  if (random) recordRandom(world.avatar, run.at + 1, world.score);
  else if (run.mode === 'rush') recordRush(world.avatar, { pass: run.round, fight: run.at + 1 }, world.score);
  else recordTour(world.avatar, { lap: run.round, world: run.at + 1, wave: Math.max(1, tourWave(run.step) || (runStep(run).kind === 'mid' ? 2 : TOUR_WAVES)) }, world.score);
  reportRun();
}
/** The Randomizer's modifiers at the wave that runs, for the HUD's count, the pause menu and the banner; the wave's own is the last one. */
const modsOn = random ? randomMods(run!) : [];
const MOD_SAY = 3;
const modBanner = computed(() => (mixed && !prelude && status.value === 'playing' && !midWave.value && wave.value * world.length < MOD_SAY ? modsOn[modsOn.length - 1] : null));
/** The run's labels change with its step: computed values read this counter (the run itself is a plain object). */
const runRev = ref(0);
/** "Runde 2 · Welt 3/7 · Welle 2/3" or "Durchgang 1 · Kampf 3/14" (plans 13, 14); null outside a run. */
const runLabel = computed(() => {
  void runRev.value;
  if (!run) return null;
  if (run.mode === 'rush') return `${t('run.pass', { n: run.round })} · ${t('run.fight', { n: run.at + 1, total: FIGHTS })}`;
  if (random) return run.at >= RANDOM_WAVES ? t('boss') : `${t('run.wave', { n: run.at + 1, total: RANDOM_WAVES })}${midWave.value ? ` · ${t('mid.title')}` : ''}`;
  const st = runStep(run);
  const wave = tourWave(run.step);
  const part = wave ? t('run.wave', { n: wave, total: TOUR_WAVES }) : st.kind === 'mid' ? t('mid.title') : t('boss');
  return `${run.round > 1 ? `${t('run.round', { n: run.round })} · ` : ''}${t('run.world', { n: run.at + 1, total: WORLDS })} · ${part}`;
});
/** The name of a run's step: the world (tour) or the mid-boss or boss (rush). */
function stepName(r: RunState): string {
  const st = runStep(r);
  if (r.mode === 'tour') return t(`campaigns.${st.campaign}`);
  return st.kind === 'mid' ? t(`mid.names.${runMid(r, st.campaign)}`) : t(`campaignBosses.${st.campaign}`);
}
const shopTitle = computed(() => {
  void runRev.value;
  if (!run) return midWave.value ? t('mid.cleared') : t('sectionClearedOf', { n: section.value, total: SECTION_COUNT });
  if (random) return t('run.waveCleared', { n: run.at, total: RANDOM_WAVES });
  if (prelude) return run.mode === 'tour' ? t('run.nextWorld', { name: stepName(run) }) : run.at === 0 && run.round === 1 ? t('run.firstShop') : t('run.nextFight', { name: stepName(run) });
  const wave = tourWave(run.step);
  return wave ? t('run.waveCleared', { n: wave, total: TOUR_WAVES }) : t('mid.cleared');
});
/** The shop's next step is the boss (or, in the rush, every fight). */
const toBoss = computed(() => {
  void runRev.value;
  if (!run) return section.value >= SECTION_COUNT;
  return run.mode === 'rush' || (prelude ? runStep(run).kind === 'boss' : TOUR_STAGE[run.step + 1]?.kind === 'boss');
});
const shopAhead = computed(() => {
  void runRev.value;
  if (!run) return section.value >= SECTION_COUNT ? t('bossAhead') : '';
  if (run.mode === 'rush') return prelude && run.at === 0 && run.round === 1 ? t('run.fightAhead', { name: stepName(run) }) : '';
  return toBoss.value ? t('bossAhead') : '';
});
const leaveLabel = computed(() => (run?.mode === 'rush' ? t('run.toFight') : toBoss.value ? t('shop.toBoss') : random ? t('random.nextWave') : t('shop.next')));
/** The reroll fee: the tour adds a coin per world (plan 13). */
const rerollNow = computed(() => rerollPrice(shop.value?.rerolls ?? 0, shopContext()));
/** Free rerolls left in this shop (the rush's start). */
const freeLeft = computed(() => Math.max(0, (shopContext().freeRerolls ?? 0) - (shop.value?.rerolls ?? 0)));
const runEndTitle = computed(() => {
  const e = runEnd.value;
  if (!e || !run) return '';
  if (e.kind === 'randomDone') return t('random.won');
  if (e.kind === 'tourDone') return run.round === 1 ? t('run.tourDone') : t('run.lapDone', { n: run.round });
  if (e.kind === 'rushDone') return run.round === 1 ? t('run.rushDone') : t('run.passDone', { n: run.round });
  return e.kind === 'world' ? t('run.worldDone', { name: stepName(run) }) : t('run.fightDone', { name: stepName(run) });
});
const nextUp = computed(() => {
  const e = runEnd.value;
  if (!e) return '';
  return e.next.mode === 'tour' ? t('run.nextWorld', { name: stepName(e.next) }) : t('run.nextFight', { name: stepName(e.next) });
});
/** The coins a won fight or world paid: the rush's per fight, the tour's per boss. */
const runReward = computed(() => (run?.mode === 'tour' ? TOUR_BOSS_COINS : run ? rushReward(runStep(run).kind === 'boss' ? 'boss' : 'mid', run.round) : 0));
/** Seconds as m:ss. */
const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
/** Sharing a run (plans 13, 14): the cloud and how far it came. */
async function shareRun() {
  if (!run) return;
  sharing.value = true;
  const cloud = t(`avatars.${world.avatar}`);
  const done = runEnd.value?.kind === 'tourDone' || runEnd.value?.kind === 'rushDone';
  const how = random ? (runEnd.value ? t('share.randomDone') : run.at >= RANDOM_WAVES ? t('share.randomBoss') : t('share.randomTo', { n: run.at + 1, total: RANDOM_WAVES })) : done ? (run.mode === 'tour' ? t('share.tourDone', { n: run.round }) : t('share.rushDone', { n: run.round })) : run.mode === 'tour' ? t('share.tourTo', { n: run.at + 1, lap: run.round }) : t('share.rushTo', { n: run.at + 1, pass: run.round });
  const result = await share(t('share.run', { mode: t(`modes.${run.mode}.title`), how, cloud }), {
    headline: `${t(`modes.${run.mode}.title`)}: ${how}`,
    lines: [t('share.runLine', { cloud, n: world.score })],
    picture: bossPortrait(campaign),
    badge: spriteUrl(cloudSprite(world.avatar, campaign)),
  }, `cumulo-${run.mode}.png`);
  shareNote.value = result === 'copied' ? t('share.copied') : '';
  sharing.value = false;
}
/**
 * On to the next world or fight: its shop opens here at once (owner, 2026-12-20; the tour too since 0.12.2), its sprites
 * are drawn while the shop is open, and leaving it hands the run to App.vue, which starts the next play field – with a
 * loading screen only if the sprites are not ready yet.
 */
function goOn() {
  const e = runEnd.value;
  if (!e || !run) return;
  achNews.value = null;
  openNext(e.next);
}
/** The next step's shop, here in the old play field. */
function openNext(next: RunState) {
  if (!run) return;
  Object.assign(run, next);
  runEnd.value = null;
  // a beaten boss leaves the world "won" (a mid-boss "cleared"): without this the campaign's win screen hid the shop
  world.status = status.value = 'cleared';
  prelude = true;
  handoff = true;
  runRev.value++;
  refilled.value = false;
  shop.value = openShop(world.levels, lockedCards(), shopContext());
  preloadSprites(spriteRes, needOf(run));
}
/** The shop after a won fight or world is open in the old play field: leaving it hands the run to the next one. */
let handoff = false;
/** The size the sprites were drawn at (the next fight's are drawn ahead at the same). */
let spriteRes = 1;
/** Stop after a finished lap or pass: the run counts as ended, its checkpoint goes. */
function stopRun() {
  if (run) coinsToPoints();
  if (run && !testRun) {
    clearResume(run.mode);
    if (run.mode === 'rush') recordRush(world.avatar, { pass: run.round, fight: FIGHTS }, world.score, undefined, true);
    else recordTour(world.avatar, { lap: run.round, world: WORLDS, wave: TOUR_WAVES + 1 }, world.score);
  }
  emit('exit');
}
/** The Randomizer's entry dialog is open over the end screen: a new run costs tokens again. */
const entering = ref(false);
/** What the campaign win just paid. */
const earned = !run && !testRun ? TOKENS[difficulty] : 0;
/** A new run of the same mode with the same cloud. */
function newRunOfMode() {
  if (random && !testRun) {
    entering.value = true;
    return;
  }
  if (run) emit('advance', newRun(run.mode, run.avatar, load().seen.mids));
}
function next(levels: Levels) {
  // on "Schwer" the mid-boss wave comes after wave 3 (plan 12), on "Extrem" after waves 2 and 4 (plan 23); after it, the next wave
  const mid = !world.midWave && midDue(difficulty, world.section);
  world = carry(freshWorld(mid ? world.section : world.section + 1, levels, world.kills, world.special.charge, world.score, mid), world);
  section.value = world.section;
  midWave.value = world.midWave;
  // a short grace at the start of every section
  world.invulnerable = PICK_GRACE;
  status.value = world.status;
  saveCheckpoint();
}

/** The boss test level: a free pick of 1 of 3, then the next pick or the boss. */
function pickCard(id: CardId) {
  if (props.bossTest) {
    testLevels = takeCard(testLevels, id);
    if (++testStep.value < TEST_PICKS.length) {
      world = testPickWorld();
      testOffer();
      return;
    }
    offer.value = [];
    restart();
    world.invulnerable = PICK_GRACE;
    return;
  }
  offer.value = [];
  next(takeCard(world.levels, id));
}

/**
 * The Schäfchenwolke has no attack before it chose its first two extras (plan 26 §4): every start – a campaign, its restart, a run, the
 * boss test – waits for the pick behind an empty, paused world.
 */
const herdOffer = ref<CardDef[] | null>(null);
function askHerd(levels: Levels) {
  if (!needsStart(levels, avatar)) return;
  herdOffer.value = startOffer(levels);
  world.status = status.value = 'cleared';
}
function pickHerd(ids: CardId[]) {
  herdOffer.value = null;
  const levels = ids.reduce(takeCard, { ...world.levels });
  if (props.bossTest) {
    testLevels = levels;
    world = testPickWorld();
    testOffer();
    return;
  }
  if (run) {
    run.levels = { ...levels };
    runRev.value++;
    world = withLog(prelude ? preludeWorld(run) : runWorld(run));
    if (prelude) shop.value = openShop(world.levels, lockedCards(), shopContext());
  } else {
    world = withLog(freshWorld(startSection, levels, 0, startCharge(avatar), 0, startMid));
    saveCheckpoint();
  }
  trackSynergies();
  world.invulnerable = Math.max(world.invulnerable, PICK_GRACE);
  status.value = world.status;
}
askHerd(run ? run.levels : props.bossTest ? testLevels : startLevels);

// a run's world that opens with the shop (plans 13, 14)
if (run && prelude && !herdOffer.value) {
  shop.value = openShop(world.levels, lockedCards(), shopContext());
}

/** Thundercell's inner flicker: shown until `until`, next one at `next` (game seconds). */
const flicker = { until: 0, next: 0, seed: 1 };

/** Overlays are dialogs: when one opens, focus moves to its first button; a live region announces what happened (plan 09 §8.2). */
const host2 = host;
watch([status, paused, offer, herdOffer, () => !!shop.value], async () => {
  await nextTick();
  host2.value?.querySelector<HTMLElement>('.overlay button')?.focus();
});
// the upgrades list closes with the pause menu or the shop it was opened from
watch([paused, status], () => {
  showUpgrades.value = false;
  swapping.value = null;
});
const announce = computed(() => {
  if (status.value === 'dead') return canRetryWave.value ? t('hitTaken') : t('runEnded');
  if (status.value === 'won') return `${t('bossDefeated')}${newUnlock.value ? ` – ${t(`${newUnlock.value}Unlocked`)}` : ''}${opened.value ? ` – ${t(`difficulty.opened.${opened.value}`)}` : ''}`;
  if (herdOffer.value) return t('flockPick.title');
  if (runEnd.value) return runEndTitle.value;
  if (status.value === 'cleared') return run ? shopTitle.value : midWave.value ? t('mid.cleared') : t('sectionClearedOf', { n: section.value, total: SECTION_COUNT });
  if (resumeLeft.value > 0) return t('resumeIn', { n: resumeCount.value });
  if (midIntro.value && midKind.value) return t('mid.bar', { name: t(`mid.names.${midKind.value}`) });
  return paused.value ? t('paused') : '';
});

/** Hatching variant (0 or 1) currently shown; swaps every BOIL_MS. */
let boil = 0;
/** How far the excavator's cab lid stands open (0 shut … 1 open), and the world time it was last eased. */
let lidOpen = 0;
let lidAt = 0;
/** When each arm of the Light Eater fell (its box drops onto the hill). */
let armFellAt: (number | undefined)[] = [undefined, undefined];
/** The Light Eater's arm sprites: boxes as in scripts/sprites/specs.js (not centred), anchored at the lit box's centre. */
const ARM_BOX = { lightArm: [-40, -46, 134, 80], lightArmBroken: [-28, -16, 122, 76], lightStump: [52, 0, 42, 48] } as const;
/** Where the fallen boxes come to rest on the hill. */
/** Ocean: the waves fill the bottom third of the field and fade out over their top SEA_FADE units. */
const SEA_TOP = Math.round((FIELD_H * 2) / 3) - 30;
const SEA_FADE = 70;
const WRECK_AT = [{ x: 34, y: 540 }, { x: 326, y: 514 }];
/** The windsock's mast on the left rim, below the HUD. */
const VANE_X = 16;
const VANE_Y = 105;
/** Ruckler: the outline of where an enemy jumps next. */
const HOP_MARK = 0x62e6d0;
/** How fast the cleats of a running belt move (field units per second). */
const BELT_SPEED = 90;

class Pool<T> {
  private sprites: Sprite[] = [];
  /** `pick` chooses the texture list for an item (several looks per kind); each list has one texture per hatching variant. */
  constructor(private readonly layer: Container, private readonly pick: (item: T) => Texture[]) {}

  sync(items: T[], place: (s: Sprite, item: T) => void): void {
    while (this.sprites.length < items.length) {
      const s = new Sprite();
      s.anchor.set(0.5);
      this.layer.addChild(s);
      this.sprites.push(s);
    }
    this.sprites.forEach((s, i) => {
      s.visible = i < items.length;
      if (s.visible) {
        const list = this.pick(items[i]);
        s.texture = list[boil % list.length];
        place(s, items[i]);
      }
    });
  }
}

/**
 * Resolution of the play field (2026-12-10): at most 2× the CSS pixels; when frames stay slow (over 24 ms for about
 * 2 s of play) it drops by a quarter, down to 1×, so weak phones keep a steady frame rate.
 */
const MAX_RESOLUTION = 2;
const SLOW_FRAME_MS = 24;
let slowFor = 0;
function lowerResolutionIfSlow(ms: number) {
  if (!app || ms > 250) return; // a hidden tab or a stall is no measure
  slowFor = ms > SLOW_FRAME_MS ? slowFor + ms / 1000 : Math.max(0, slowFor - ms / 2000);
  if (slowFor < 2 || app.renderer.resolution <= 1) return;
  slowFor = 0;
  app.renderer.resolution = Math.max(1, Math.round(app.renderer.resolution * 0.75 * 100) / 100);
}

/** Height of the rain layer under the cloud, in field units at cloud scale 1. */
const SHELF_H = 20;

/**
 * Outline of the flat rain layer: the union of overlapping circles, so the top is a row of puffs and
 * the underside a flatter, gently bumped line. 120 × 20 units; the sprite is stretched to the drop front.
 */
function cloudOutline(): number[] {
  // [centre x, centre y, radius]: big puffs in the middle, smaller towards the ends
  const puffs: [number, number, number][] = [
    [9, 12, 7], [22, 10, 9], [38, 9, 10], [53, 8, 11], [68, 8, 11], [83, 9, 10], [98, 10, 9], [111, 12, 7],
  ];
  const top: number[] = [];
  const bottom: number[] = [];
  for (let x = 2; x <= 118; x += 1) {
    let t = Infinity;
    let b = -Infinity;
    for (const [cx, cy, r] of puffs) {
      const d = r * r - (x - cx) * (x - cx);
      if (d < 0) continue;
      const h = Math.sqrt(d);
      t = Math.min(t, cy - h);
      // the underside is squashed so the layer stays flat
      b = Math.max(b, cy + h * 0.55);
    }
    if (t === Infinity) continue;
    top.push(x, t);
    bottom.unshift(x, Math.min(b, 19));
  }
  return [...top, ...bottom];
}

function polyline(g: Graphics, pts: [number, number][]): void {
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
}

/** Something kept the play field from starting (WebGL, sprites, the GPU): the loading screen shows it with a reload. */
function fail(err: unknown): void {
  if (destroyed) return;
  console.error(err);
  emit('failed', err instanceof Error ? err.message : String(err));
}

let rifts: RiftView | undefined;
async function startField(): Promise<void> {
  const created = new Application();
  await created.init({
    resizeTo: host.value,
    // at most twice the CSS pixels: phones at 2.75× or 3× paint half again as many pixels for little to see
    resolution: Math.min(MAX_RESOLUTION, window.devicePixelRatio || 1),
    autoDensity: true,
    antialias: false,
    background: prairie ? '#efe6c8' : forest ? '#efe6cf' : mountains ? '#dfe6ec' : ocean ? '#1f5a56' : mine ? '#5a4f45' : night ? '#070a1c' : '#0b0a14',
    preference: 'webgl',
  });
  if (destroyed) {
    created.destroy(true);
    return;
  }
  app = created;
  host.value!.appendChild(app.canvas);
  // the GPU dropped the context (out of memory, driver reset): the field would stay black, so say so
  // (PixiJS restores a context that comes back and uploads the textures again from their canvases; only a context
  // that stays lost for 3 s while the page is visible is an error: in the background Android drops it on purpose and
  // gives it back when the game is shown again)
  let lostTimer = 0;
  const giveUp = () => {
    if (document.hidden) lostTimer = window.setTimeout(giveUp, 3000);
    else fail(new Error('WebGL context lost'));
  };
  app.canvas.addEventListener('webglcontextlost', () => {
    // nothing is drawn until it comes back: pause, so the run does not go on behind a black screen
    onBlur();
    window.clearTimeout(lostTimer);
    lostTimer = window.setTimeout(giveUp, 3000);
  });
  app.canvas.addEventListener('webglcontextrestored', () => window.clearTimeout(lostTimer));

  // rasterise the sprite SVGs at the size they will be shown (screen scale times pixel ratio)
  const fit0 = fitField(created.screen.width, created.screen.height);
  // the loading screen's bar: drawing the sprites is most of the wait
  // (capped by the phone's memory) and only this campaign's: a Redmi Note 8 did not start with all of them at 3×
  spriteRes = Math.min(maxSpriteRes(), Math.max(1, (window.devicePixelRatio || 1) * fit0.scale));
  const textures = await loadSprites(spriteRes, needOf(run), (k) => emit('progress', 0.1 + 0.85 * k));
  if (destroyed) return;
  // upload every texture to the GPU now: once there, nothing the browser does to the canvases later can blank a sprite
  for (const source of new Set(Object.values(textures).flat().map((tx) => tx.source))) created.renderer.texture.initSource(source);
  const world3 = new Container();
  const themed = prairie ? { sky: 'bgPrairie', haze: 'bgHazePrairie', ground: 'bgFields' } : night ? { sky: 'bgNight', haze: 'bgDome', ground: 'bgHill' } : mine ? { sky: 'bgMine', haze: 'bgDust', ground: 'bgTerraces' } : ocean ? { sky: 'bgSea', haze: 'bgOil', ground: 'bgWaves' } : forest ? { sky: 'bgMeadow', haze: 'bgHaze', ground: 'bgTrees' } : mountains ? { sky: 'bgFrost', haze: 'bgFoehn', ground: 'bgRidge' } : { sky: 'bgClean', haze: 'bgSmog', ground: 'bgCity' };
  const sky = new Sprite(textures[themed.sky][0]);
  // the smog on top thins out during a section, so the indigo underneath takes over (visual only); in the forest
  // it is the ochre haze that clears to blue as the flowers bloom
  const smog = new Sprite(textures[themed.haze][0]);
  const city = new Sprite(textures[themed.ground][0]);
  // the mine's terraces reach from the rim to the seam: that sprite is the whole field high
  city.position.set(0, mine ? 0 : GROUND_TOP);
  // ocean (2026-12-12): the sea's surface in the bottom third of the field (owner's wish), a swell of long crests and finer
  // ripples that drift steadily at two speeds and fade out upwards; they take the place of the wave strip at the bottom
  // (still used in the side margins)
  // The fade is a stack of strips with rising alpha, not a mask (2026-12-14): a sprite mask is a filter pass over the
  // whole sea every frame, which on phones slowed the ocean enough to lower the resolution (pixelated) and drew it
  // broken on some GPUs. Each strip's tiles are shifted by its own top, so the pattern runs on seamlessly.
  const seaLayer = new Container();
  const SEA_STRIPS = 10;
  const seaRows: { y: number; swell: TilingSprite; ripple: TilingSprite }[] = [];
  if (ocean) {
    const strip = SEA_FADE / SEA_STRIPS;
    for (let i = 0; i <= SEA_STRIPS; i++) {
      const y = i * strip;
      const h = i < SEA_STRIPS ? strip : FIELD_H - SEA_TOP - SEA_FADE;
      const alpha = i < SEA_STRIPS ? (i + 0.5) / SEA_STRIPS : 1;
      const swell = new TilingSprite({ texture: textures.seaSwell[0], width: FIELD_W, height: h });
      const ripple = new TilingSprite({ texture: textures.seaRipple[0], width: FIELD_W, height: h });
      for (const t of [swell, ripple]) {
        t.position.set(0, y);
        t.alpha = alpha;
        t.tilePosition.set(0, (((-y) % t.texture.height) + t.texture.height) % t.texture.height);
      }
      seaLayer.addChild(swell, ripple);
      seaRows.push({ y, swell, ripple });
    }
    seaLayer.position.set(0, SEA_TOP);
    city.visible = false;
  }
  // mountains: the same ridge with white snow fades in over the dirty one as the run goes on
  const cleanRidge = new Sprite(textures[mine ? 'bgTerracesGreen' : prairie ? 'bgFieldsHealed' : 'bgRidgeClean']?.[0]);
  cleanRidge.position.set(0, mine ? 0 : GROUND_TOP);
  cleanRidge.visible = mountains || mine || prairie;
  cleanRidge.alpha = 0;
  // snowfall in the background and the hail after the dragon, the blizzard of the hail cloud, the cable lines of the gondolas
  // (2026-12-10) drawn as sprites of textures rendered once, not as shapes built anew every frame: on weak phones
  // (Redmi test phone) rebuilding a hundred shapes a frame cost frames, most with the hail cloud's blizzard
  const weather = new Container();
  const blizzard = new Container();
  const dot = (r: number, fill: number, line: number, width: number) => created.renderer.generateTexture({
    target: new Graphics().circle(0, 0, r).fill({ color: fill }).stroke({ width, color: line }), resolution: 3,
  });
  const flakeTex = mountains ? dot(1.9, 0xffffff, 0x9fb2c4, 0.5) : null;
  const hailTex = mountains ? dot(2.4, 0xeef6fb, 0x46637a, 0.8) : null;
  const streakTex = avatar === 'hailCloud'
    ? created.renderer.generateTexture({ target: new Graphics().moveTo(0, 0).lineTo(32, 32 * 0.18).stroke({ width: 2.2, color: 0xffffff, cap: 'round' }), resolution: 2 })
    : null;
  // the Randomizer: the torn world instead of the campaign's layers; at the boss only what is left of it at the edges
  if (random) {
    const plan = randomPlan(run!.seed);
    const wave = plan.waves[run!.at];
    rifts = wave ? createRiftView(textures, run!.seed, run!.at + 1, wave.home, wave.rifts) : createRiftView(textures, run!.seed, RANDOM_WAVES + 1, plan.rifts[0], []);
    if (mixed) sky.visible = smog.visible = city.visible = false;
  }
  /** A fixed set of sprites, shown or hidden each frame (the count only grows). */
  const spriteSet = (layer: Container, tex: Texture | null) => {
    const list: Sprite[] = [];
    return (n: number): Sprite[] => {
      while (tex && list.length < n) {
        const sp = new Sprite(tex);
        sp.anchor.set(0.5);
        layer.addChild(sp);
        list.push(sp);
      }
      list.forEach((sp, i) => { sp.visible = i < n; });
      return list;
    };
  };
  const flakeSprites = spriteSet(weather, flakeTex);
  const hailSprites = spriteSet(weather, hailTex);
  const streakSprites = spriteSet(blizzard, streakTex);
  // the skyline sprite reaches down to the bottom edge of the field
  const bossLayer = new Container();
  const enemyLayer = new Container();
  /** Hard-only enemies (plan 15): frost, oil, rails, vines and cones under the enemies; carts and locusts as sprites. */
  const foeUnder = new Graphics();
  /** Virga's cold layer (under the enemies), Blutschnee's Schliff marks and the rims of etched shots (over them). */
  const coldLayer = new Graphics();
  /** Säurenebel, Rostnebel: a haze over the field with hatched puffs and bubbles or flakes, behind everything that plays. */
  const fogLayer = new Container();
  const fogHaze = new Graphics();
  const fogBits = new Graphics();
  fogLayer.addChild(fogHaze);
  const mistLayer = new Container();
  const mistPuffs = new Pool<{ x: number; y: number; w: number; a: number; flip: boolean }>(mistLayer, () => textures.fogPuff);
  const fogPuffs = new Pool<number>(fogLayer, () => textures.fogPuff);
  let fogK = 0;
  let fogRise = 0;
  const markLayer = new Graphics();
  const foeLayer = new Container();
  const shellLayer = new Container();
  const shotLayer = new Container();
  const edgeLayer = new Container();
  const beadEdge = [created.renderer.generateTexture({ target: new Graphics().circle(0, 0, 10).fill(0xffffff), resolution: 2 })];
  const clotEdge = [created.renderer.generateTexture({ target: new Graphics().poly(CLOT.map((v) => v * 0.9)).fill(0xffffff).stroke({ width: 3.6, color: 0xffffff, join: 'round' }), resolution: 3 })];
  const shotEdges = new Pool<Shot>(edgeLayer, (sh) => (sh.bead || sh.kind === 'acid' ? beadEdge : clotEdge));
  // enemy shots get a layer of their own, the topmost of the play (over the cloud too): what can hit the player is never hidden
  const emberLayer = new Container();
  const sunSprite = new Sprite(textures.sun[0]);
  sunSprite.anchor.set(0.5);
  sunSprite.visible = false;
  const beamLayer = new Graphics();
  /** Mine scenery over the belts: the boxes the belts' lumps come out of and the windsock on the left rim. */
  const mineLayer = new Container();
  const beltBoxes = new Pool<{ lane: BeltLane; open: boolean }>(mineLayer, (b) => textures[b.open ? 'beltBoxOpen' : 'beltBox'] ?? []);
  /** The boxes' signal lamps (red: gate shut, green: opening within 1 s or open). */
  const lampLayer = new Graphics();
  const vaneMast = mine && textures.vaneMast ? new Sprite(textures.vaneMast[0]) : null;
  const vaneSock = mine && textures.vaneSock ? new Sprite(textures.vaneSock[0]) : null;
  if (vaneMast && vaneSock) {
    vaneMast.anchor.set(0.5);
    vaneSock.anchor.set(0.5);
    vaneMast.position.set(VANE_X, VANE_Y);
    vaneSock.position.set(VANE_X, VANE_Y - 5);
    mineLayer.addChild(vaneMast, vaneSock);
  }
  let vaneDir = 1;
  let laneScript: World['script'] | null = null;
  let laneCache: BeltLane[] = [];
  const lanesOf = (script: World['script']) => {
    if (script !== laneScript) {
      laneScript = script;
      laneCache = beltLanes(script);
    }
    return laneCache;
  };
  const arcLayer = new Graphics();
  /**
   * Cloud Cover (2026-12-11): a pencil shell around the cloud while it stands, shimmering softly; after a hit it bursts
   * and a faint dotted arc grows back around the cloud until the shell stands again.
   */
  const coverLayer = new Graphics();
  const COVER_INK = light ? 0x4f7fc0 : 0xd8e6ff;
  function drawCover(w: World): void {
    coverLayer.clear();
    if (!w.stats.cover || w.status === 'dead') return;
    const k = cloudScale(w.player.r);
    const rx = CLOUD_WIDTH * k * 0.68;
    const ry = rx * 0.74;
    const { x, y } = w.player;
    if (w.coverFx > 0) {
      const t = 1 - w.coverFx / COVER_FX;
      const grow = 1 + 0.7 * t;
      coverLayer.ellipse(x, y, rx * grow, ry * grow).stroke({ width: 3 * (1 - t) + 0.5, color: COVER_INK, alpha: 0.9 * (1 - t) });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.3;
        const r0 = 1 + 0.5 * t;
        const r1 = r0 + 0.25;
        coverLayer.moveTo(x + Math.cos(a) * rx * r0, y + Math.sin(a) * ry * r0).lineTo(x + Math.cos(a) * rx * r1, y + Math.sin(a) * ry * r1).stroke({ width: 1.6, color: COVER_INK, alpha: 0.8 * (1 - t), cap: 'round' });
      }
    }
    if (w.coverCd <= 0) {
      const shimmer = calm ? 0.55 : 0.45 + 0.15 * Math.sin(w.time * 3);
      coverLayer.ellipse(x, y, rx, ry).fill({ color: COVER_INK, alpha: 0.07 });
      // two slightly offset pencil lines, like the sprites' doubled outline
      coverLayer.ellipse(x, y, rx, ry).stroke({ width: 1.8, color: COVER_INK, alpha: shimmer });
      coverLayer.ellipse(x + 0.8, y - 0.6, rx * 0.97, ry * 1.02).stroke({ width: 1, color: COVER_INK, alpha: shimmer * 0.6 });
      // short hatching strokes on the upper left, where the light falls
      for (let i = 0; i < 5; i++) {
        const a = Math.PI * (1.08 + i * 0.09);
        coverLayer.moveTo(x + Math.cos(a) * rx * 0.86, y + Math.sin(a) * ry * 0.86).lineTo(x + Math.cos(a + 0.06) * rx * 0.97, y + Math.sin(a + 0.06) * ry * 0.97).stroke({ width: 1.2, color: COVER_INK, alpha: shimmer * 0.8, cap: 'round' });
      }
    } else {
      // building up again: a dotted arc from the top, clockwise, as far as the shell is rebuilt
      const done = 1 - w.coverCd / COVER_TIME;
      const steps = Math.floor(36 * done);
      for (let i = 0; i < steps; i += 2) {
        const a0 = -Math.PI / 2 + (i / 36) * Math.PI * 2;
        const a1 = a0 + Math.PI / 36;
        coverLayer.moveTo(x + Math.cos(a0) * rx, y + Math.sin(a0) * ry).lineTo(x + Math.cos(a1) * rx, y + Math.sin(a1) * ry).stroke({ width: 1.4, color: COVER_INK, alpha: 0.35, cap: 'round' });
      }
    }
  }
  /**
   * The risk cards (plan 25): Tiefflug's reach as a faint dashed pencil circle behind the enemies; around the cloud Tuchfühlung's
   * strokes above (one per near miss, fading as their time runs out) and Überspannung's arc below, which runs down and turns red.
   */
  const reachLayer = new Graphics();
  const MARK_INK = { line: 0xffe14d, edge: 0x2b2440 };
  const RISK_INK = light ? 0x8a5a00 : 0xffcf4a;
  const RISK_WARN = light ? 0xb3361f : 0xff7a66;
  let reachDrawn = false;
  /** Gewitterzelle: the marked target in a sight of four arcs and ticks, yellow with a dark edge so that it shows on any paper. It turns slowly unless motion is reduced. */
  const aimLayer = new Graphics();
  let aimed: Mark | null = null;
  let aimedAt = 0;
  function drawMark(w: World): void {
    aimLayer.clear();
    const at = w.status === 'playing' ? markSpot(w) : null;
    if (w.mark !== aimed) {
      aimed = w.mark;
      aimedAt = w.time;
    }
    if (!at) return;
    // it closes in on a new target
    const zoom = calm ? 1 : 1 + 0.6 * Math.max(0, 1 - (w.time - aimedAt) / 0.2);
    const r = (Math.min(at.r, 46) + 9) * zoom;
    const turn = calm ? 0 : w.time * 0.9;
    for (const [width, color] of [[5, MARK_INK.edge], [2.4, MARK_INK.line]]) {
      for (let i = 0; i < 4; i++) {
        const a = turn + (i * Math.PI) / 2;
        const from = a + 0.3, to = a + Math.PI / 2 - 0.3;
        aimLayer.moveTo(at.x + Math.cos(from) * r, at.y + Math.sin(from) * r).arc(at.x, at.y, r, from, to);
        aimLayer.moveTo(at.x + Math.cos(a) * (r - 4), at.y + Math.sin(a) * (r - 4)).lineTo(at.x + Math.cos(a) * (r + 5), at.y + Math.sin(a) * (r + 5));
      }
      aimLayer.stroke({ width, color, cap: 'round' });
    }
  }
  function drawRisk(w: World): void {
    reachLayer.visible = !!w.levels.lowPass && w.status !== 'dead';
    if (reachLayer.visible) {
      if (!reachDrawn) {
        reachDrawn = true;
        const n = 56;
        for (let i = 0; i < n; i++) {
          const a0 = (i / n) * Math.PI * 2;
          const a1 = a0 + (Math.PI * 2 * 0.55) / n;
          reachLayer.moveTo(Math.cos(a0) * LOW_PASS.reach, Math.sin(a0) * LOW_PASS.reach).arc(0, 0, LOW_PASS.reach, a0, a1);
        }
        reachLayer.stroke({ width: 2, color: RISK_INK, alpha: 0.6, cap: 'round' });
      }
      reachLayer.position.set(w.player.x, w.player.y);
    }
    if (w.status === 'dead') return;
    const rx = CLOUD_WIDTH * cloudScale(w.player.r) * 0.76;
    const ry = rx * 0.78;
    const { x, y } = w.player;
    if (w.levels.closeCall) {
      for (let i = 0; i < CLOSE_CALL.max; i++) {
        const a = -Math.PI / 2 + ((i - (CLOSE_CALL.max - 1) / 2) / CLOSE_CALL.max) * Math.PI * 0.9;
        const on = i < w.close.n;
        const [c, s] = [Math.cos(a), Math.sin(a)];
        coverLayer.moveTo(x + c * rx, y + s * ry).lineTo(x + c * (rx + 6), y + s * (ry + 6)).stroke({ width: on ? 2.8 : 1.4, color: RISK_INK, alpha: on ? 0.45 + 0.55 * (w.close.left / CLOSE_CALL.time) : 0.3, cap: 'round' });
      }
    }
    if (w.over.full > 0) {
      const left = 1 - w.over.full / OVERVOLTAGE.hold;
      const half = Math.PI * 0.42 * left;
      const color = left < 0.4 ? RISK_WARN : RISK_INK;
      const n = 12;
      for (let i = 0; i <= n; i++) {
        const a = Math.PI / 2 - half + (2 * half * i) / n;
        const px = x + Math.cos(a) * rx;
        const py = y + Math.sin(a) * (ry + 4);
        if (i === 0) coverLayer.moveTo(px, py);
        else coverLayer.lineTo(px, py);
      }
      coverLayer.stroke({ width: left < 0.4 ? 4 : 3, color, alpha: 0.95, cap: 'round', join: 'round' });
    }
    if (w.over.short > 0) {
      // blown: short dead sparks around the cloud
      const turn = calm ? 0 : Math.floor(w.time * 6) * 0.7;
      for (let i = 0; i < 4; i++) {
        const a = turn + (i * Math.PI) / 2;
        const [px, py] = [x + Math.cos(a) * rx * 0.85, y + Math.sin(a) * ry * 0.85];
        coverLayer.moveTo(px - 5, py - 6).lineTo(px + 1, py - 1).lineTo(px - 2, py + 1).lineTo(px + 5, py + 7).stroke({ width: 2.2, color: RISK_WARN, alpha: 0.9, cap: 'round', join: 'round' });
      }
    }
  }
  /** Enemy announcements (the magnifying glass's cone, the Clear-Cutter's warnings, the flash camera's glow): drawn with the enemies. */
  const teleLayer = new Graphics();
  // the second mid-bosses (midDraw.ts): what lies under the enemies, scenery that cannot be hit, ink over the shots
  const midBack = new Graphics();
  const midPropLayer = new Container();
  const midPropPool = new Pool<MidProp>(midPropLayer, (q) => textures[q.tex] ?? []);
  const midInk = new Graphics();
  /** The Clear-Cutter's flame stream in phase 3: a coloured-pencil sprite like the other flames, pointing up from the nozzle. */
  const cutFlame = new Sprite(textures.cutterFlame?.[0]);
  cutFlame.anchor.set(150 / 300, 590 / 600);
  cutFlame.visible = false;
  /** Accessibility outlines and status symbols: over everything. */
  const a11yLayer = new Graphics();
  /**
   * The world tour's weather (plan 13): Nebelbank veils the field beyond 220 units from the cloud (soft edge, three
   * layers), the Smogdecke's band drifts down, the Gewitterfront marks its strike with a dashed line and then strikes.
   */
  const runLayer = new Graphics();
  function drawRun(w: World): void {
    runLayer.clear();
    if (!w.run) return;
    if (w.smog?.y != null) {
      runLayer.rect(0, w.smog.y, FIELD_W, SMOG_H).fill({ color: 0x6a6458, alpha: 0.32 });
      for (const y of [w.smog.y, w.smog.y + SMOG_H]) dashed(runLayer, 0, y, FIELD_W, y, 2, 0x4a443a, 0.55);
    }
    const s = w.strike;
    if (s) {
      if (s.tele > 0) {
        const pulse = calm ? 0.7 : 0.45 + 0.35 * Math.sin(w.time * 16);
        runLayer.rect(s.x - THUNDER_W, 0, THUNDER_W * 2, FIELD_H).fill({ color: 0xffd84a, alpha: 0.08 + 0.06 * pulse });
        dashed(runLayer, s.x, 0, s.x, FIELD_H, 2.5, 0xffd84a, pulse);
      } else {
        const pts: [number, number][] = [];
        for (let y = 0, i = 0; y <= FIELD_H; y += 40, i++) pts.push([s.x + (i % 2 ? 1 : -1) * (6 + hash01(i + Math.floor(w.time)) * 10), y]);
        for (const [width, color, alpha] of [[9, 0xffcf3a, 0.3], [3, 0xfff2b0, 1]] as const) {
          polyline(runLayer, pts);
          runLayer.stroke({ width, color, alpha: alpha * (a11y.reduceFlashing ? 0.5 : 1), cap: 'round', join: 'round' });
        }
      }
    }
    if (hasMod(w, 'fog')) {
      const paper = light ? 0xf2ede0 : 0x14161e;
      // each layer is a ring so wide that it covers the field outside its radius
      const wide = 2 * (FIELD_W + FIELD_H);
      for (const [r, a] of [[FOG_RANGE + 60, 0.3], [FOG_RANGE + 20, 0.22], [FOG_RANGE - 20, 0.18]] as const) runLayer.circle(w.player.x, w.player.y, r + wide / 2).stroke({ width: wide, color: paper, alpha: a });
    }
  }
  /** Hit feedback: a bright burst where damage was done, ice chips off a shell, a grey ping where a shot was stopped. */
  const hitLayer = new Graphics();
  function drawHits(w: World): void {
    hitLayer.clear();
    const soft = a11y.reduceFlashing ? 0.5 : 1;
    for (const f of w.hitFx) {
      const k = 1 - f.life / HIT_FX_LIFE;
      const a = (1 - k) * soft;
      if (f.kind === 'hit' || f.kind === 'zone') {
        // a star of short rays that flies apart, a white core that fades
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2 + f.x;
          const r0 = 3 + 6 * k;
          const r1 = r0 + 5 * (1 - k);
          hitLayer.moveTo(f.x + Math.cos(ang) * r0, f.y + Math.sin(ang) * r0).lineTo(f.x + Math.cos(ang) * r1, f.y + Math.sin(ang) * r1);
        }
        hitLayer.stroke({ width: 2, color: 0xfff0a0, alpha: a });
        hitLayer.circle(f.x, f.y, 4 * (1 - k)).fill({ color: 0xffffff, alpha: a });
        // a boss zone that took damage lights up as a whole
        if (f.kind === 'zone') hitLayer.circle(f.x, f.y, f.r).fill({ color: 0xffffff, alpha: 0.3 * a });
      } else if (f.kind === 'graze') {
        // a near miss: a droplet flies from the shot into the cloud's pouches
        const x = f.x + (w.player.x - f.x) * k;
        const y = f.y + (w.player.y + 5 - f.y) * k;
        hitLayer.circle(x, y, 3 - k).fill({ color: light ? 0x2f62a4 : 0xe4f2ff, alpha: 0.9 * soft });
      } else if (f.kind === 'close') {
        // Tuchfühlung: a short stroke springs from the shot that just missed
        const [dx, dy] = [f.x - w.player.x, f.y - w.player.y];
        const d = Math.max(1, Math.hypot(dx, dy));
        const [r0, r1] = [f.r + 2 + 5 * k, f.r + 7 + 8 * k];
        hitLayer.moveTo(f.x - (dx / d) * r0, f.y - (dy / d) * r0).lineTo(f.x - (dx / d) * r1, f.y - (dy / d) * r1).stroke({ width: 2.4, color: RISK_INK, alpha: 0.9 * soft, cap: 'round' });
      } else if (f.kind === 'ice') {
        // pale chips spring off the shell
        for (let i = 0; i < 4; i++) {
          const ang = -Math.PI / 2 + (i - 1.5) * 0.7;
          const d = 4 + 12 * k;
          const x = f.x + Math.cos(ang) * d;
          const y = f.y + Math.sin(ang) * d;
          hitLayer.poly([x, y - 2.5, x + 2, y, x, y + 2.5, x - 2, y]).fill({ color: 0xe4f6ff, alpha: a });
        }
      } else {
        // stopped without damage: a dull grey ring, no sparks
        hitLayer.circle(f.x, f.y, 3 + 7 * k).stroke({ width: 2, color: 0xa8b0c0, alpha: 0.9 * a });
      }
    }
  }
  /** Lightning flickering inside the thundercell, drawn over the cloud. */
  const flickerLayer = new Graphics();
  // flat, translucent rain layer under the cloud (drawn once, stretched to the drop front's width)
  const shelfOutline = cloudOutline();
  const shelfShape = new Graphics().poly(shelfOutline).fill(light ? { color: '#6f9cd4', alpha: 0.3 } : { color: '#c9d2f0', alpha: 0.3 });
  shelfShape.poly(shelfOutline).stroke(light ? { color: '#3a5f8f', width: 1, alpha: 0.35, join: 'round' } : { color: '#e6ebff', width: 1, alpha: 0.25, join: 'round' });
  const shelfSprite = new Sprite(created.renderer.generateTexture({ target: shelfShape, resolution: 3 }));
  shelfSprite.anchor.set(0.5);
  /** Rain cloud, thundercell or rainbow cloud; in the forest the rain cloud has the darker outline. */
  const cloudTextures = textures[avatar === 'rainbowCloud' ? 'rainbowCloudBare' : avatar === 'mammatusCloud' ? 'mammatusBody' : avatar === 'flockCloud' ? (light ? 'flockCloud' : 'flockPale') : avatar !== 'rainCloud' ? avatar : mountains ? 'cloudI' : forest || prairie ? 'cloudF' : 'cloud'];
  /** Blutschnee: one look per rage stage, redder and darker with steam curls. */
  const rageTextures = avatar === 'bloodSnowCloud' ? [textures.bloodSnowCloud, textures.bloodSnowCloud1, textures.bloodSnowCloud2, textures.bloodSnowCloud3] : null;
  const extrasView = createExtrasView(textures, light, calm);
  const flock = avatar === 'flockCloud' ? createFlockView(textures, light, calm) : null;
  const mammatus = avatar === 'mammatusCloud' ? createMammatusView(textures, light, calm) : null;
  const cloudSprite = new Sprite(cloudTextures[0]);
  cloudSprite.anchor.set(0.5);
  // contrast for the player cloud on every paper: a soft halo behind it (light on dark paper, a shadow on light paper)
  // and a thin dark rim (the cloud's own silhouette, tinted dark and a little bigger)
  const haloShape = new Graphics();
  for (let i = 0; i < 12; i++) {
    const k = 1 - i / 12;
    haloShape.ellipse(0, 0, 60 * k, 38 * k).fill({ color: 0xffffff, alpha: 0.09 });
  }
  const cloudHalo = new Sprite(created.renderer.generateTexture({ target: haloShape, resolution: 1 }));
  cloudHalo.anchor.set(0.5);
  cloudHalo.tint = light ? 0x1c2a44 : 0xdfe8ff;
  const cloudRim = new Sprite(cloudTextures[0]);
  cloudRim.anchor.set(0.5);
  cloudRim.tint = 0x0c1220;
  // on dark paper the cloud's grey pencil is brightened by drawing it once more, added on top (not the woolly one, it is bright enough)
  const cloudLift = light || flock ? null : new Sprite(cloudTextures[0]);
  if (cloudLift) {
    cloudLift.anchor.set(0.5);
    cloudLift.blendMode = 'add';
  }
  // prairie: the dust fronts (a band sprite each, masked so the washed holes are open) over the enemies, the warning
  // strip at the bottom while one is announced, and the rims of the holes
  const dustLayer = new Container();
  /** One per front: its sprite, the mask that leaves the gaps open and the gaps' damp edges, both drawn at the band's
   * top edge and only rebuilt when its gaps change (`front`, `rev`); each frame they only move up with it. */
  const dustBands: { sp: Sprite; mask: Graphics; rim: Graphics; front: DustFront | null; rev: number }[] = [];
  const dustFx = new Graphics();
  dustLayer.addChild(dustFx);
  // the tornado cloud's funnel below it, and its foot on the ground at full length
  const funnelSprite = new Sprite(textures.funnel?.[0]);
  funnelSprite.anchor.set(34 / 68, 2 / 206);
  funnelSprite.visible = false;
  const funnelFoot = new Sprite(textures.funnelFoot?.[0]);
  funnelFoot.anchor.set(0.5, 18 / 30);
  funnelFoot.visible = false;
  let funnelLean = 0;
  let funnelX = 0;
  function drawDust(w: World): void {
    dustFx.clear();
    while (dustBands.length < w.dust.length) {
      const sp = new Sprite(textures.dustBand?.[0]);
      const mask = new Graphics();
      const rim = new Graphics();
      sp.mask = mask;
      dustLayer.addChildAt(rim, 0);
      dustLayer.addChildAt(sp, 0);
      dustLayer.addChildAt(mask, 0);
      dustBands.push({ sp, mask, rim, front: null, rev: -1 });
    }
    dustBands.forEach((band, i) => {
      const d = w.dust[i];
      const shown = !!d && d.tele <= 0;
      band.sp.visible = shown;
      band.rim.visible = shown;
      if (!d) {
        band.front = null;
        return;
      }
      if (d.tele > 0) {
        // announced: a brown strip pulses along the bottom edge, stronger as the front comes closer
        const k = 1 - d.tele / 1.5;
        const pulse = 0.5 + 0.5 * Math.sin(w.time * 14);
        dustFx.rect(0, FIELD_H - 16, FIELD_W, 16).fill({ color: 0x9a7a44, alpha: (0.25 + 0.35 * k) * (0.6 + 0.4 * pulse) });
        for (let x = 10; x < FIELD_W; x += 40) dustFx.moveTo(x, FIELD_H - 4).lineTo(x + 8, FIELD_H - 14).lineTo(x + 16, FIELD_H - 4);
        dustFx.stroke({ width: 2, color: 0x6a4e20, alpha: 0.4 + 0.5 * k, cap: 'round', join: 'round' });
        return;
      }
      band.sp.texture = textures.dustBand[0];
      band.sp.position.set(0, d.y - 22);
      band.sp.alpha = 0.92;
      band.mask.position.set(0, d.y);
      band.rim.position.set(0, d.y);
      if (band.front === d && band.rev === d.rev) return;
      band.front = d;
      band.rev = d.rev;
      // the dust between the gaps, from above the band's puffy top edge to below its bottom one
      band.mask.clear();
      band.rim.clear();
      let from = 0;
      for (const [a, b] of d.gaps) {
        if (a > from) band.mask.rect(from, -22, a - from, DUST_H + 44);
        from = Math.max(from, b);
      }
      if (from < FIELD_W) band.mask.rect(from, -22, FIELD_W - from, DUST_H + 44);
      band.mask.fill('#fff');
      // the washed gaps keep damp, darker edges
      for (const [a, b] of d.gaps) {
        if (a > 0) band.rim.moveTo(a, 0).lineTo(a, DUST_H);
        if (b < FIELD_W) band.rim.moveTo(b, 0).lineTo(b, DUST_H);
      }
      band.rim.stroke({ width: 1.4, color: 0x6a5228, alpha: 0.35 });
    });
  }
  /** Tornado cloud: the funnel hangs below the cloud, as long as its stage, bent back against the movement; standing
   * still, a dotted line creeps on to the next stage's length. */
  /**
   * The mid-boss's lines (plan 12): an announced line is dashed and pulses, a live one burns; lanes show where something
   * will race up, walls where black snow will rise, a dust ring where the drill breaks through. The ghost net's lines to
   * its buoys and the jam's tow bars hold the parts together.
   */
  const MID_FX_COLOR = { laser: 0xff3ad0, line: 0xd8ece0, lane: 0xffb070, wall: 0x2a2630, ring: 0x9a7a52, fire: forest || prairie || mountains ? 0xc8461a : 0xffa04a, blast: 0xffb35c, oil: 0xffb35c } as const;
  function dashed(g: Graphics, x0: number, y0: number, x1: number, y1: number, width: number, color: number, alpha: number): void {
    const len = Math.hypot(x1 - x0, y1 - y0);
    const n = Math.min(120, Math.floor(len / 12));
    for (let i = 0; i < n; i++) {
      const a = i / n, b = (i + 0.55) / n;
      g.moveTo(x0 + (x1 - x0) * a, y0 + (y1 - y0) * a).lineTo(x0 + (x1 - x0) * b, y0 + (y1 - y0) * b);
    }
    g.stroke({ width, color, alpha, cap: 'round' });
  }
  function drawMid(w: World): void {
    midBack.clear();
    midInk.clear();
    midPropPool.sync(midProps(w), (sp, q) => {
      sp.position.set(q.x, q.y);
      sp.rotation = q.rot ?? 0;
      sp.alpha = q.alpha ?? 1;
      sp.scale.set((q.flip ? -1 : 1) * (q.scale ?? 1), q.scale ?? 1);
    });
    drawSecondMid(w, midBack, midInk, forest || prairie || mountains ? 0xa8421a : 0xffb35c, calm);
    const m = w.mid;
    if (m?.kind === 'ghostNet') for (const b of m.parts) teleLayer.moveTo(m.e.x, m.e.y).lineTo(b.x, b.y).stroke({ width: 1.2, color: 0xc0d0c4, alpha: 0.6 });
    if (m?.kind === 'jamBus') {
      let prev = m.e;
      for (const c of m.parts) {
        if (c.loose) continue;
        teleLayer.moveTo(prev.x, prev.y).lineTo(c.x, c.y).stroke({ width: 2.4, color: 0x3a3634, alpha: 0.8 });
        prev = c;
      }
    }
    for (const f of w.midFx) {
      const color = MID_FX_COLOR[f.look];
      if (f.tele > 0) {
        const pulse = calm ? 0.6 : 0.45 + 0.3 * Math.sin(w.time * 14);
        if (f.look === 'ring') {
          teleLayer.circle(f.x0, f.y0, f.w * (1.4 - 0.4 * Math.min(1, f.tele))).stroke({ width: 3, color, alpha: pulse });
          teleLayer.circle(f.x0, f.y0, f.w * 0.5).fill({ color, alpha: 0.25 });
        } else if (f.look === 'fire') {
          teleLayer.moveTo(f.x0, f.y0).lineTo(f.x1, f.y1).stroke({ width: f.w * 2, color, alpha: 0.1 + 0.08 * pulse });
          dashed(teleLayer, f.x0, f.y0, f.x1, f.y1, 2.6, color, pulse);
        } else if (f.look === 'lane') {
          teleLayer.rect(f.x0 - f.w, f.y1, f.w * 2, f.y0 - f.y1).fill({ color, alpha: 0.12 + 0.08 * pulse });
          dashed(teleLayer, f.x0, f.y0, f.x1, f.y1, 2, color, pulse);
        } else dashed(teleLayer, f.x0, f.y0, f.x1, f.y1, f.look === 'wall' ? 4 : 2, color, pulse);
      } else if (f.look === 'oil') {
        // an oil film: black with a pale rim, so it stands out from the dark water
        const k = Math.min(1, f.live / 0.3);
        const pts = Array.from({ length: 13 }, (_, i) => ({ x: i * 30, y: f.y0 + (calm ? 0 : Math.sin(i * 0.9 + w.time * 2) * 3) }));
        teleLayer.poly([...pts.map((p) => ({ x: p.x, y: p.y - f.w })), ...pts.reverse().map((p) => ({ x: p.x, y: p.y + f.w }))]).fill({ color: 0x0a0814, alpha: 0.9 * k }).stroke({ width: 2, color: 0xb8a8d8, alpha: k });
      } else if (f.look === 'blast') {
        // a charge went off: a burst that swells and fades
        const k = Math.max(0, f.live / 0.35);
        teleLayer.circle(f.x0, f.y0, f.w * (1.05 - 0.35 * k)).fill({ color: 0xff8a2a, alpha: (calm || a11y.reduceFlashing ? 0.35 : 0.65) * k });
        teleLayer.circle(f.x0, f.y0, f.w).stroke({ width: 3, color: 0xffe0a0, alpha: k });
      } else if (f.live > 0 && !f.harmless) {
        const k = Math.min(1, f.live / 0.15);
        teleLayer.moveTo(f.x0, f.y0).lineTo(f.x1, f.y1).stroke({ width: f.w * 2 + 8, color, alpha: 0.25 * k, cap: 'round' });
        teleLayer.moveTo(f.x0, f.y0).lineTo(f.x1, f.y1).stroke({ width: f.w * 2, color, alpha: 0.9 * k, cap: 'round' });
        teleLayer.moveTo(f.x0, f.y0).lineTo(f.x1, f.y1).stroke({ width: Math.max(1, f.w * 0.6), color: 0xffffff, alpha: 0.8 * k, cap: 'round' });
      }
    }
  }
  /** A hard-only enemy's sprite (plan 15): turned, swollen or glowing by what it is doing. */
  function foeLook(sp: Sprite, e: Enemy): void {
    const f = e.foe;
    const pulse = calm ? 0.5 : 0.5 + 0.5 * Math.sin(world.time * 18);
    if (e.burn) sp.tint = pulse > 0.5 ? 0xffa050 : 0xff7a30;
    if (!f) return;
    if (e.kind === 'leafBlower') {
      const c = blowerCone(e);
      sp.rotation = c ? c.a + Math.PI / 2 : 0;
      if (c?.blowing && !calm) sp.position.x += Math.sin(world.time * 50) * 0.8;
    } else if (e.kind === 'iceMirror') sp.rotation = mirrorAngle(e) + Math.PI / 2;
    else if (e.kind === 'sponge') {
      sp.scale.set(e.r / ENEMY_DEFS.sponge.r);
      const full = f.n / SPONGE.full;
      sp.tint = full >= SPONGE.wobble ? 0xc8d070 : full > 0.4 ? 0xe8e090 : sp.tint;
      if (full >= SPONGE.wobble && !calm) sp.rotation = Math.sin(world.time * 26) * 0.12;
    } else if (e.kind === 'dustDevil') {
      sp.rotation = calm ? 0 : Math.sin(world.time * 9) * 0.12;
      if (f.ph === 'glow') sp.tint = pulse > 0.5 ? 0xffd070 : 0xffb050;
    } else if ((e.kind === 'tinder' || e.kind === 'rime' || e.kind === 'thumper' || e.kind === 'fireworks') && f.tele > 0) {
      sp.tint = e.kind === 'rime' ? 0xc8f0ff : 0xffc080;
      sp.scale.set(1.08 + 0.06 * pulse);
    } else if (e.kind === 'seaMine' && f.ph === 'blink') sp.tint = pulse > 0.5 ? 0xff6050 : 0xffffff;
    else if (e.kind === 'minecart' && world.foes.rails && world.foes.rails.tele > 0) sp.tint = pulse > 0.5 ? 0xffe090 : 0xffffff;
    else if (e.kind === 'rocket') sp.rotation = 0;
  }

  /**
   * The hard-only enemies' marks (plan 15): every attack is shown before it comes (dashed while announced), what stays on
   * the field is drawn under the enemies (frost, oil, rails, vines), lights and cones over them.
   */
  function drawFoes(w: World): void {
    const g = foeUnder;
    g.clear();
    const fw = w.foes;
    const pulse = calm ? 0.6 : 0.45 + 0.3 * Math.sin(w.time * 14);
    const ink = light ? 0x2a2630 : 0xe8e4f0;
    // frost patches and oil slicks
    for (const p of fw.frost) g.circle(p.x, p.y, RIME.r).fill({ color: 0xdff4ff, alpha: 0.28 * Math.min(1, p.left) });
    for (const p of fw.frost) if ((p.x * 7 + p.y * 3) % 5 < 1) g.circle(p.x + 4, p.y - 3, 1.4).fill({ color: 0xffffff, alpha: 0.8 * Math.min(1, p.left) });
    for (const o of fw.oil) {
      const k = Math.min(1, o.left / 0.5);
      g.ellipse(o.x, o.y, SEA_MINE.oilR, SEA_MINE.oilR * 0.7).fill({ color: 0x14100c, alpha: 0.75 * k });
      g.ellipse(o.x - 6, o.y - 4, 9, 4).fill({ color: 0x8a6ac8, alpha: 0.35 * k });
    }
    // rails: two rails with ties; the branch the next cart takes lights up
    const rl = fw.rails;
    if (rl) {
      const fade = 1 - rl.gone / 0.4;
      const legs: [[number, number], [number, number], number][] = [[rl.pts[0], rl.pts[1], -1], [rl.pts[1], rl.pts[2], 0], [rl.pts[1], rl.pts[3], 1]];
      for (const [a, b, br] of legs) {
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const nx = -(b[1] - a[1]) / len * 4, ny = (b[0] - a[0]) / len * 4;
        for (let t = 6; t < len; t += 12) {
          const x = a[0] + ((b[0] - a[0]) * t) / len, y = a[1] + ((b[1] - a[1]) * t) / len;
          g.moveTo(x - nx * 1.6, y - ny * 1.6).lineTo(x + nx * 1.6, y + ny * 1.6);
        }
        g.stroke({ width: 2.4, color: 0x5a4028, alpha: 0.8 * fade });
        const lit = br === rl.lit && (rl.tele > 0 || (rl.cart?.leg === 1));
        if (lit) g.moveTo(a[0], a[1]).lineTo(b[0], b[1]).stroke({ width: 12, color: 0xffd070, alpha: (rl.tele > 0 ? pulse : 0.5) * 0.5 * fade, cap: 'round' });
        for (const s of [-1, 1]) g.moveTo(a[0] + nx * s, a[1] + ny * s).lineTo(b[0] + nx * s, b[1] + ny * s);
        g.stroke({ width: 1.6, color: 0x9aa2ac, alpha: 0.9 * fade });
      }
      // the switch's lamp, the cart (it races nose first)
      g.circle(rl.pts[1][0], rl.pts[1][1], 4).fill({ color: rl.tele > 0 ? 0xffd070 : 0x6a5a3a, alpha: fade });
    }
    const cart = rl?.cart;
    foeCarts.sync(cart ? [{ x: cart.x, y: cart.y, a: 0 }] : [], (sp, c) => {
      sp.position.set(c.x, c.y);
      const [a, b] = cart!.leg === 0 ? [rl!.pts[0], rl!.pts[1]] : [rl!.pts[1], rl!.pts[2 + rl!.lit]];
      sp.rotation = Math.atan2(b[1] - a[1], b[0] - a[0]);
      sp.scale.set(1, Math.abs(sp.rotation) > Math.PI / 2 ? -1 : 1);
    });
    // vines: the path they will take dashed, then the thorny vine; withering, it fades
    for (const v of fw.vines) {
      if (v.tele > 0) {
        for (let i = 1; i < v.pts.length; i += 2) g.moveTo(v.pts[i - 1][0], v.pts[i - 1][1]).lineTo(v.pts[i][0], v.pts[i][1]);
        g.stroke({ width: 3, color: 0x5aa83a, alpha: pulse });
        continue;
      }
      const pts = vineGrown(v);
      const k = Math.min(1, v.wither / BRAMBLE.wither);
      const path = () => { g.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) g.lineTo(p[0], p[1]); };
      path();
      g.stroke({ width: BRAMBLE.w * 2 + 3, color: 0x1a2e10, alpha: 0.9 * k, cap: 'round', join: 'round' });
      path();
      g.stroke({ width: BRAMBLE.w * 2 - 1, color: 0x3e6a2e, alpha: k, cap: 'round', join: 'round' });
      for (let i = 2; i < pts.length; i += 2) {
        const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
        const a = Math.atan2(y1 - y0, x1 - x0) + (i % 4 ? 1 : -1) * 1.9;
        g.moveTo(x1, y1).lineTo(x1 + Math.cos(a) * 8, y1 + Math.sin(a) * 8);
      }
      g.stroke({ width: 1.6, color: 0x1a2e10, alpha: k });
      const tip = pts[pts.length - 1];
      if (v.grown < v.len) g.circle(tip[0], tip[1], 4).fill({ color: 0xe04a3a, alpha: k });
    }
    // quake rings, with their gap; the thumper's ground shakes before it stamps
    for (const q of fw.quakes) {
      const half = q.half;
      arcPath(g, q.x, q.y, q.r, q.gap + half, q.gap - half + Math.PI * 2);
      g.stroke({ width: THUMPER.w * 2 + 4, color: 0x8a6a3a, alpha: 0.35 });
      arcPath(g, q.x, q.y, q.r, q.gap + half, q.gap - half + Math.PI * 2);
      g.stroke({ width: THUMPER.w, color: 0xd8b070, alpha: 0.95 });
    }
    const o = teleLayer;
    for (const e of w.enemies) {
      const f = e.foe;
      if (e.hp <= 0) continue;
      if (e.burn) {
        // a burning bud: flames lick up around it
        o.circle(e.x, e.y - 2, e.r + 5 + 2 * pulse).fill({ color: 0xff7a2a, alpha: 0.28 });
        for (let i = 0; i < e.burn.hits; i++) o.circle(e.x - 6 + i * 6, e.y - e.r - 6, 2).fill({ color: 0xffd070, alpha: 0.9 });
      }
      if (!f || e.riseTo !== undefined) continue;
      switch (e.kind) {
        case 'smogAmpel': {
          const l = fw.light;
          const ly = l === 'red' ? -25 : l === 'amber' ? -16 : -7;
          const c = l === 'red' ? 0xff3a2a : l === 'amber' ? 0xffc030 : 0x4ae06a;
          o.circle(e.x, e.y + ly, 8).fill({ color: c, alpha: 0.35 });
          o.circle(e.x, e.y + ly, 3.6).fill({ color: c, alpha: 1 });
          // amber: every enemy shot gets a yellow rim, they are about to stop
          if (l === 'amber') for (const s of w.enemyShots) o.circle(s.x, s.y, s.r + 3).stroke({ width: 2, color: 0xffc030, alpha: pulse });
          if (l === 'red') for (const s of w.enemyShots) if (s.frozen) o.circle(s.x, s.y, s.r + 2.5).stroke({ width: 1.4, color: 0xff3a2a, alpha: 0.6 });
          break;
        }
        case 'leafBlower': {
          const c = blowerCone(e);
          if (!c) break;
          const a0 = c.a - BLOWER.half, a1 = c.a + BLOWER.half;
          const L = BLOWER.len;
          const pts = [c.x, c.y, c.x + Math.cos(a0) * L, c.y + Math.sin(a0) * L, c.x + Math.cos(a1) * L, c.y + Math.sin(a1) * L];
          if (c.blowing) {
            g.poly(pts).fill({ color: 0xe8e0c8, alpha: 0.13 });
            for (let i = 0; i < 6; i++) {
              const t = ((w.time * 1.6 + i / 6) % 1) * L;
              const a = c.a + (((i * 37) % 10) / 10 - 0.5) * BLOWER.half * 1.6;
              g.moveTo(c.x + Math.cos(a) * t, c.y + Math.sin(a) * t).lineTo(c.x + Math.cos(a) * (t + 18), c.y + Math.sin(a) * (t + 18));
            }
            g.stroke({ width: 1.6, color: 0xf0ead8, alpha: 0.6 });
          } else {
            g.poly(pts).fill({ color: 0xffb070, alpha: 0.06 });
            dashed(o, pts[0], pts[1], pts[2], pts[3], 2, 0xffb070, pulse);
            dashed(o, pts[0], pts[1], pts[4], pts[5], 2, 0xffb070, pulse);
          }
          break;
        }
        case 'tinder':
          if (f.tele > 0 && f.target) {
            // the arc of sparks towards the bud
            const t = f.target;
            const cx = (e.x + t.x) / 2, cy = Math.min(e.y, t.y) - 40;
            for (let i = 0; i < 10; i += 2) {
              const p = (k: number) => [(1 - k) ** 2 * e.x + 2 * (1 - k) * k * cx + k * k * t.x, (1 - k) ** 2 * e.y + 2 * (1 - k) * k * cy + k * k * t.y];
              const [x0, y0] = p(i / 10), [x1, y1] = p((i + 1) / 10);
              o.moveTo(x0, y0).lineTo(x1, y1);
            }
            o.stroke({ width: 2, color: 0xff9a3a, alpha: pulse });
            o.circle(t.x, t.y, t.r + 4).stroke({ width: 2, color: 0xff9a3a, alpha: pulse });
          }
          break;
        case 'rime':
          if (f.tele > 0) for (let i = 0; i < 4; i++) {
            const a = (i * Math.PI) / 2 + ((f.n + 1) % 2 ? Math.PI / 4 : 0);
            dashed(o, e.x, e.y, e.x + Math.cos(a) * 40, e.y + Math.sin(a) * 40, 1.6, 0xc8f0ff, pulse);
          }
          break;
        case 'seaMine': {
          // its chain to the sea floor and the faint ring of its trigger
          g.moveTo(e.x, e.y + e.r).lineTo(e.x, FIELD_H).stroke({ width: 2, color: 0x9a8a72, alpha: 0.6 });
          const blink = f.ph === 'blink';
          o.circle(e.x, e.y, SEA_MINE.reach).stroke({ width: blink ? 2 : 1.2, color: blink ? 0xff5040 : ink, alpha: blink ? pulse : 0.18 });
          o.circle(e.x, e.y - 12, blink ? 4 : 2.4).fill({ color: 0xff3a2a, alpha: blink ? pulse + 0.3 : 0.7 });
          break;
        }
        case 'thumper':
          if (f.tele > 0) {
            o.ellipse(e.x, e.y + e.r * 0.6, 30 + 8 * pulse, 8).fill({ color: 0xd8b070, alpha: 0.35 });
            dashed(o, e.x + Math.cos(f.a) * 30, e.y + Math.sin(f.a) * 30, e.x + Math.cos(f.a) * 160, e.y + Math.sin(f.a) * 160, 3, 0x6ae0a0, pulse);
          }
          break;
        case 'fireworks':
          if (f.tele > 0) dashed(o, 0, f.y, FIELD_W, f.y, 2, 0xffd84a, pulse);
          break;
        case 'rocket':
          o.moveTo(e.x, e.y + 8).lineTo(e.x, Math.min(FIELD_H, e.y + 40)).stroke({ width: 1.6, color: 0xffd84a, alpha: 0.6 });
          g.moveTo(0, f.y).lineTo(FIELD_W, f.y).stroke({ width: 1, color: 0xffd84a, alpha: 0.25 });
          break;
        case 'motionLamp': {
          const c = lampCone(e);
          const L = FIELD_H;
          const pts = [c.x, c.y, c.x + Math.cos(c.a - MOTION.half) * L, c.y + Math.sin(c.a - MOTION.half) * L, c.x + Math.cos(c.a + MOTION.half) * L, c.y + Math.sin(c.a + MOTION.half) * L];
          if (f.ph === 'on') g.poly(pts).fill({ color: 0xfff8e0, alpha: 0.16 });
          else {
            const k = f.ph === 'idle' ? Math.min(1, f.t / MOTION.need) : 0;
            g.poly(pts).fill({ color: 0xffd84a, alpha: 0.03 + 0.08 * k });
            dashed(g, pts[0], pts[1], pts[2], pts[3], 1.2, 0xffd84a, 0.25 + 0.5 * k);
            dashed(g, pts[0], pts[1], pts[4], pts[5], 1.2, 0xffd84a, 0.25 + 0.5 * k);
          }
          o.circle(e.x, e.y - 4, f.ph === 'on' ? 6 : 3).fill({ color: f.ph === 'on' ? 0xffffff : 0xe04a3a, alpha: 0.9 });
          break;
        }
        case 'dustDevil': {
          if (f.ph === 'in' || f.ph === 'leave') break;
          dashed(o, e.x - 30, e.y, e.x + 30, e.y, 1, 0xd8b070, 0.3);
          if (f.ph === 'glow') for (const s of w.enemyShots) if (s.hold === e) o.circle(s.x, s.y, s.r + 4).fill({ color: 0xffc040, alpha: 0.35 + 0.3 * pulse });
          if (f.ph === 'catch') o.circle(e.x, e.y, DEVIL.reach).stroke({ width: 1, color: 0xd8b070, alpha: 0.15 });
          break;
        }
      }
    }
    // the locust swarm: bug by bug, bunched up while gathering; its ghost marks where it heads
    const bugs: { x: number; y: number; a: number }[] = [];
    for (const e of w.enemies) {
      if (e.kind !== 'locusts' || e.hp <= 0) continue;
      const n = bugsLeft(e);
      const tight = e.foe?.ph === 'gather' ? 0.5 : 1;
      for (let i = 0; i < n; i++) {
        const a = i * 2.4 + w.time * (2 + (i % 3));
        const rr = (6 + ((i * 7) % 13)) * tight;
        bugs.push({ x: e.x + Math.cos(a) * rr, y: e.y + Math.sin(a * 1.3) * rr * 0.8, a: e.foe?.ph === 'dash' ? e.foe.a : a + Math.PI / 2 });
      }
      if (e.foe && e.foe.ph !== 'leave') {
        const gp = ghost(w);
        o.circle(gp.x, gp.y, 14).stroke({ width: 1.4, color: 0x8ac04a, alpha: e.foe.ph === 'gather' ? pulse : 0.35 });
        if (e.foe.ph === 'gather') dashed(o, e.x, e.y, gp.x, gp.y, 2, 0x8ac04a, pulse);
      }
    }
    foeBugs.sync(bugs, (sp, b) => {
      sp.position.set(b.x, b.y);
      sp.rotation = b.a;
      sp.scale.set(1.3);
    });
  }
  /**
   * The three clouds of 0.11.0: Virga's cold air (drawCold), Blutschnee's
   * Schliff (red scratch marks, one per stack up to six) the Säurewolke's threads
   * and stack rings, and the copper rim of shots the Rostwolke slowed.
   */
  const SCRATCH = [[-8, -6], [2, -9], [-3, 0], [7, -2], [-9, 6], [3, 7]] as const;
  /**
   * Säurenebel rises from the bottom edge in green puffs with bubbles, Rostnebel sinks from the top in brown ones with
   * flakes. It fades in as it spreads and fades out after the special. Reduced motion: it stands still.
   */
  /** Virga's cold air: hatched puffs that spread and thin out, with frost stars sinking through them; the burst of the
   * evaporating drops as short strokes flying outwards. */
  function drawCold(w: World): void {
    const t = still ? 0 : w.time;
    const mist: { x: number; y: number; w: number; a: number; flip: boolean }[] = [];
    for (const c of w.colds) {
      const k = Math.min(1, c.life / Math.min(c.max, 1.2));
      const age = still ? 0 : 1 - c.life / c.max;
      const n = Math.max(3, Math.round(c.w / 32));
      const step = c.w / n;
      const size = Math.min(c.w, 70) * (0.62 + 0.4 * age);
      for (let i = 0; i < n; i++) {
        mist.push({
          x: c.x + (i - (n - 1) / 2) * step * (0.8 + 0.4 * age) + Math.sin(t * 0.9 + c.x + i * 2) * 4,
          y: c.y + Math.sin(c.x * 3 + i * 2.4) * 7 - 8 * age,
          w: size * (1 + 0.18 * ((i * 7 + Math.floor(c.x)) % 3)),
          a: k * (i % 2 ? 0.62 : 0.46),
          flip: i % 2 === 1,
        });
      }
      for (let i = 0; i < n + 1; i++) {
        const x = c.x + (i / n - 0.5) * c.w * 0.9 + Math.sin(c.x * 5 + i * 2.1) * 8;
        const y = c.y + Math.cos(c.x * 3 + i * 1.7) * 12 + age * 10;
        const r = 2 + (i % 3) * 0.7;
        for (const a of [0, 1.05, 2.1]) coldLayer.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r).lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
      }
      coldLayer.stroke({ width: 0.9, color: COLD_FROST, alpha: 0.75 * k });
    }
    mistPuffs.sync(mist, (sp, m) => {
      sp.position.set(m.x, m.y);
      sp.scale.set((m.w / 180) * (m.flip ? -1.25 : 1.25), (m.w / 180) * 0.95);
      sp.tint = COLD_MIST;
      sp.alpha = m.a;
    });
    for (const b of w.bursts) {
      const q = 1 - b.life / VIRGA_BURST_LIFE;
      const r = b.r * (1 - (1 - q) ** 3);
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8 + b.x;
        const from = r * (0.55 + 0.12 * (i % 3));
        const to = r * (0.88 + 0.12 * (i % 2));
        coldLayer.moveTo(b.x + Math.cos(a) * from, b.y + Math.sin(a) * from).lineTo(b.x + Math.cos(a) * to, b.y + Math.sin(a) * to);
      }
      coldLayer.stroke({ width: 2.4, color: COLD_BURST, alpha: 0.9 * (1 - q), cap: 'round' });
    }
  }
  function drawFog(w: World, dt: number): void {
    const rust = isRust(w);
    const on = (rust || isAcid(w)) && w.special.active > 0;
    fogK = Math.max(0, Math.min(1, fogK + (on ? dt / 0.45 : -dt / 0.7)));
    fogRise = fogK === 0 ? 0 : still ? 1 : Math.min(1, fogRise + dt / 1.1);
    const shown = fogK > 0;
    fogLayer.visible = fogBits.visible = shown;
    if (!shown) return;
    const tint = rust ? (light ? 0xb87c58 : 0x8a5230) : light ? 0x9cc058 : 0x5f8a24;
    const t = still ? 0 : w.time;
    // how far the fog has come across the field, from the bottom (acid) or the top (rust)
    const reach = (1 - (1 - fogRise) ** 2) * (FIELD_H + 60);
    const at = (d: number) => (rust ? d - 40 : FIELD_H + 40 - d);
    // the haze fades in over the whole field: spreading with the puffs it had a hard edge
    fogHaze.clear().rect(0, 0, FIELD_W, FIELD_H).fill({ color: tint, alpha: 0.12 * fogK });
    fogPuffs.sync(Array.from({ length: FOG_PUFFS }, (_, i) => i), (sp, i) => {
      const f = (i / FOG_PUFFS + t * 0.07) % 1;
      sp.position.set(((i * 151) % (FIELD_W + 60)) - 30 + Math.sin(t * 0.7 + i * 1.9) * 22, at(f * reach));
      sp.scale.set(1.35 + ((i * 5) % 4) * 0.2, 1.1 + ((i * 3) % 3) * 0.15);
      sp.tint = tint;
      // thickest where it comes from
      sp.alpha = fogK * Math.min(1, f * 8, (1 - f) * 5) * (0.56 - 0.26 * f);
    });
    fogBits.clear();
    for (let i = 0; i < FOG_BITS; i++) {
      const f = (i / FOG_BITS + t * (0.12 + (i % 4) * 0.03)) % 1;
      const y = at(f * reach);
      const x = ((i * 97) % FIELD_W) + Math.sin(t * 2.2 + i) * 7;
      // faint: they must not read as shots
      const a = fogK * Math.min(1, (1 - f) * 4) * 0.42;
      const r = 2 + (i % 4) * 1.1;
      if (rust) {
        // a flake tumbles: it narrows and widens as it sinks
        const q = r * (0.35 + 0.65 * Math.abs(Math.sin(t * 3 + i)));
        fogBits.poly([x - q, y, x, y - r * 0.8, x + q, y + r * 0.2, x + q * 0.2, y + r]).fill({ color: light ? 0xf4d8bc : 0xe89458, alpha: light ? a : a * 0.75 });
      } else fogBits.circle(x, y, r).stroke({ width: 1.3, color: light ? 0x567a10 : 0xd8f090, alpha: a });
    }
  }
  /** A ring of `n` of `max` pieces, starting at the top. */
  function stackRing(x: number, y: number, rr: number, n: number, max: number): void {
    const seg = (Math.PI * 2) / max;
    // each piece as its own short polyline: moveTo followed by arc() repeats the start point, and that zero-length
    // segment gave NaN vertices that some phone GPUs drew as long lines to the field's corner (owner, 2026-12-24)
    for (let i = 0; i < n; i++) {
      const a0 = -Math.PI / 2 + i * seg + 0.12;
      const span = seg - 0.24;
      markLayer.moveTo(x + Math.cos(a0) * rr, y + Math.sin(a0) * rr);
      for (let k = 1; k <= RING_STEPS; k++) {
        const a = a0 + (span * k) / RING_STEPS;
        markLayer.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
    }
  }
  function drawNewClouds(w: World, dt: number): void {
    drawFog(w, dt);
    coldLayer.clear();
    markLayer.clear();
    // Säurevorrat: one dot over the cloud per shot the acid can still dissolve, filling up as it refills
    if (isAcid(w)) {
      const s = cloudScale(w.player.r);
      for (let i = 0; i < ACID_STORE; i++) {
        const x = w.player.x + (i - (ACID_STORE - 1) / 2) * 11;
        const y = w.player.y - 10 - 26 * s;
        const full = Math.max(0, Math.min(1, acidStore(w) - i));
        markLayer.circle(x, y, 4).fill({ color: STORE_GROUND, alpha: 0.7 }).circle(x, y, 4).stroke({ width: 1.4, color: BEAD_EDGE, alpha: 0.95 });
        if (full > 0) markLayer.circle(x, y, 3.1 * Math.sqrt(full)).fill({ color: STORE_FILL, alpha: full >= 1 ? 1 : 0.55 });
      }
    }
    // Ätzperlen: a fine thread of acid behind each pearl, thinner towards its end
    if (isAcid(w)) {
      for (const [from, to, width, alpha] of [[2, 15, 2.6, 0.6], [15, 30, 1.3, 0.35]]) {
        let any = false;
        for (const sh of w.shots) {
          if (!sh.bead || sh.r <= 0) continue;
          const v = Math.hypot(sh.vx, sh.vy) || 1;
          const ux = sh.vx / v;
          const uy = sh.vy / v;
          const top = w.player.y + 8;
          if (sh.y - uy * to < top) continue;
          any = true;
          coldLayer.moveTo(sh.x - ux * from, sh.y - uy * from).lineTo(sh.x - ux * to, sh.y - uy * to);
        }
        if (any) coldLayer.stroke({ width, color: light ? 0x3f6a08 : 0xb4e060, alpha, cap: 'round' });
      }
    }
    if (isVirga(w) || isFlock(w) || w.levels.dryShower) drawCold(w);
    for (const e of w.enemies) {
      if (!e.scour || e.hp <= 0) continue;
      const k = Math.max(0.6, e.r / 20);
      for (let i = 0; i < Math.min(6, e.scour); i++) {
        const [ox, oy] = SCRATCH[i];
        markLayer.moveTo(e.x + (ox - 4) * k, e.y + (oy + 3) * k).lineTo(e.x + (ox + 4) * k, e.y + (oy - 3) * k);
      }
      markLayer.stroke({ width: 1.8, color: 0xff5a46, alpha: 0.9, cap: 'round' });
    }
    // Zersetzt: a green ring around the enemy, one segment per stack (a gap between segments), brighter at the top
    for (const e of w.enemies) {
      if (!e.rot || e.hp <= 0) continue;
      stackRing(e.x, e.y, e.r + 4, e.rot, rotMax(w));
      markLayer.stroke({ width: 4.4, color: ROT_UNDER, alpha: 0.5, cap: 'round' });
      stackRing(e.x, e.y, e.r + 4, e.rot, rotMax(w));
      markLayer.stroke({ width: 2.4, color: ROT_RING, alpha: 0.95, cap: 'round' });
    }
    // the boss wears its stacks round the part hit last (the part moves, so the ring follows the nearest one)
    if (w.boss && w.bossRot > 0) {
      const spot = w.bossRotAt;
      const zones = bossZones(w.boss);
      const dist = (z: { x: number; y: number }) => (spot ? (z.x - spot.x) ** 2 + (z.y - spot.y) ** 2 : 0);
      const z = zones.length ? zones.reduce((p, q) => (dist(q) < dist(p) ? q : p)) : null;
      if (z) {
        if (spot) w.bossRotAt = { x: z.x, y: z.y };
        // a contrasting line underneath, so the green stands out on glowing parts
        stackRing(z.x, z.y, z.r + 7, w.bossRot, rotMax(w));
        markLayer.stroke({ width: 6, color: ROT_UNDER, alpha: 0.6, cap: 'round' });
        stackRing(z.x, z.y, z.r + 7, w.bossRot, rotMax(w));
        markLayer.stroke({ width: 3.4, color: ROT_RING, alpha: 0.98, cap: 'round' });
      }
    }
    // Rostwolke: a copper rim round every slowed shot, fading as it rusts away; in Rostnebel round every shot
    const rustFog = isRust(w) && w.special.active > 0;
    // the mine's mid-brown paper swallows the orange shots (about 1.1:1): a thin pale rim there, for every cloud; shots
    // that rust or fly through a fog have their own, stronger one
    if ((mine || mixed) && !(w.special.active > 0 && (isAcid(w) || isRust(w)))) {
      let any = false;
      for (const sh of w.enemyShots) {
        if (sh.r <= 0 || sh.shape || sh.mist || (sh.slow !== undefined && sh.slow < 1)) continue;
        markLayer.circle(sh.x, sh.y, sh.r + 1.2);
        any = true;
      }
      if (any) markLayer.stroke({ width: 1.4, color: MINE_RIM, alpha: 0.9 });
    }
    // Ruckler: where the enemies jump next
    if (random) {
      let any = false;
      for (const e of w.enemies) if (e.hop !== undefined) {
        const x = e.x + e.hop;
        for (let i = 0; i < 8; i++) markLayer.moveTo(x + Math.cos(i * 0.785) * e.r, e.y + Math.sin(i * 0.785) * e.r).arc(x, e.y, e.r, i * 0.785, i * 0.785 + 0.45);
        any = true;
      }
      if (any) markLayer.stroke({ width: 1.8, color: HOP_MARK, alpha: 0.85 });
    }
    if (isAcid(w) && w.special.active > 0) for (const sh of w.enemyShots) if (sh.r > 0) markLayer.circle(sh.x, sh.y, sh.r + 1.5).stroke({ width: 1.6, color: ACID_RIM, alpha: 0.85 });
    if (isRust(w) || isFlock(w) || w.levels.rustShower) for (const sh of w.enemyShots) {
      const slowed = sh.slow !== undefined && sh.slow < 1;
      if (sh.r > 0 && (slowed || rustFog)) markLayer.circle(sh.x, sh.y, sh.r + 1.5).stroke({ width: 1.8, color: RUST_RIM, alpha: rustFog ? 0.9 : Math.min(0.95, 0.25 + (sh.rustT ?? 0)) });
    }
    // the splash of a kill (Säurespritzer: larger): a green burst that widens and fades
    for (const p of w.splashes) {
      const k = 1 - p.life / SPLASH_LIFE;
      markLayer.circle(p.x, p.y, p.r * (0.4 + 0.6 * k)).fill({ color: 0x9ed040, alpha: 0.18 * (1 - k) }).stroke({ width: 2, color: ROT_RING, alpha: 0.85 * (1 - k) });
    }
  }
  /** Points per piece of a Zersetzt ring. */
  const RING_STEPS = 6;
  function drawFunnel(w: World, dt: number): void {
    const on = isTornado(w) && w.status !== 'dead';
    funnelSprite.visible = on;
    funnelFoot.visible = false;
    if (!on) return;
    const r = twisterRect(w);
    const vx = dt > 0 ? (w.player.x - funnelX) / dt : 0;
    funnelX = w.player.x;
    funnelLean += (Math.max(-1, Math.min(1, -vx / 260)) - funnelLean) * Math.min(1, dt * 6);
    const len = r.y1 - r.y0;
    funnelSprite.texture = textures.funnel[boil];
    funnelSprite.position.set(w.player.x, r.y0 - 4);
    funnelSprite.scale.set((r.x1 - r.x0) / 60, len / 200);
    funnelSprite.skew.x = funnelLean * 0.35 + Math.sin(w.time * 5) * 0.04;
    const stage = twisterStage(w);
    const storm = w.special.active > 0;
    funnelSprite.alpha = storm ? 0.9 : 0.55 + 0.1 * stage;
    if (r.y1 >= FIELD_H) {
      funnelFoot.visible = true;
      funnelFoot.texture = textures.funnelFoot[boil];
      funnelFoot.position.set(w.player.x - Math.tan(funnelSprite.skew.x) * len, FIELD_H - 10);
      funnelFoot.scale.set(((r.x1 - r.x0) / 60) * (1 + 0.06 * Math.sin(w.time * 9)));
      funnelFoot.alpha = funnelSprite.alpha;
      return;
    }
    if (storm || stage >= 3) return;
    // the next stage: a dashed mark at its length, and a dotted trail from the tip that grows towards it
    const next = stage + 1;
    const at = twisterStageTime(w, next);
    const from = twisterStageTime(w, stage);
    const k = at > from ? Math.max(0, Math.min(1, (w.twister.still - from) / (at - from))) : 0;
    const nextY = Math.min(FIELD_H - 6, r.y0 + FIELD_H * TWISTER_LEN[next]);
    const ink = 0x4a5268;
    teleLayer.moveTo(w.player.x - 10, nextY).lineTo(w.player.x - 3, nextY).moveTo(w.player.x + 3, nextY).lineTo(w.player.x + 10, nextY).stroke({ width: 2, color: ink, alpha: 0.5, cap: 'round' });
    const tipY = r.y1 + (nextY - r.y1) * k;
    for (let y = r.y1 + 6; y < tipY; y += 9) teleLayer.circle(w.player.x, y, 1.6).fill({ color: ink, alpha: 0.55 });
  }
  const clip = new Graphics().rect(0, 0, FIELD_W, FIELD_H).fill('#fff');
  world3.mask = clip;
  // forest: the rainbow rising over the field when the Clear-Cutter falls, and the blooms and meadow spots
  const rainbowSprite = new Sprite(textures.bgRainbow?.[0]);
  rainbowSprite.visible = false;
  const meadowLayer = new Container();
  const bloomLayer = new Container();
  const coinLayer = new Graphics();
  const starLayer = new Graphics();
  /** Night: the section's constellation figure (a hatched picture in field units) and its name once complete. */
  const figureSprite = new Sprite();
  figureSprite.visible = false;
  const starLabel = new Text({ text: '', style: { fontFamily: 'Georgia, serif', fontSize: 13, fill: 0xe0c48a, letterSpacing: 1 } });
  starLabel.resolution = 3;
  starLabel.visible = false;
  const lightLayer = new Graphics();
  // the aurora cloud's light curtain: a soft band that grows out of the cloud (see auroraCurtain.ts); additive on dark
  // paper, plain on light paper, where adding light would wash it out
  const curtain = avatar === 'auroraCloud' ? createAuroraCurtain() : null;
  /** What it gathers on its targets, over the curtain, so its light does not cover the rays. */
  const shineLayer = new Graphics();
  if (curtain) {
    curtain.mesh.blendMode = light ? 'normal' : 'add';
    curtain.mesh.visible = false;
  }
  // drawing order, back to front (2026-12-09): the backdrop, the player's own attacks, the coins, the enemies with their
  // announcements and hit bursts, the cloud, and the enemy shots on top, so the things that can hurt are always in front
  world3.addChild(clip, sky, figureSprite, starLayer, starLabel, smog, seaLayer, city, cleanRidge, ...(rifts ? [rifts.layer] : []), weather, meadowLayer, rainbowSprite, bloomLayer, lightLayer, reachLayer, ...(mammatus ? [mammatus.rain] : []), extrasView.back, beamLayer, mineLayer, lampLayer, fogLayer, fogBits, mistLayer, coldLayer, edgeLayer, shotLayer, ...(curtain ? [curtain.mesh, shineLayer] : []), blizzard, arcLayer, coinLayer, bossLayer, foeUnder, foeLayer, midBack, midPropLayer, enemyLayer, shellLayer, markLayer, aimLayer, dustLayer, teleLayer, cutFlame, hitLayer, runLayer, funnelSprite, funnelFoot, cloudHalo, shelfSprite, sunSprite, cloudRim, extrasView.front, ...(flock ? [flock.layer] : []), ...(mammatus ? [mammatus.pouches] : []), cloudSprite, ...(cloudLift ? [cloudLift] : []), coverLayer, flickerLayer, emberLayer, midInk, a11yLayer);
  // `?hitboxes=1` outlines every collision circle, to check them against the drawings
  const debug = new URLSearchParams(location.search).has('hitboxes') ? new Graphics() : null;
  if (debug) world3.addChild(debug);
  // Tablets and desktop: decorated side margins – the dusk sky and skyline continue, dimmed, outside
  // the play field, with a soft pencil line at its edges (plan 01 §4)
  const margin = new Container();
  const marginSky = new Sprite(textures[mixed ? BACKDROP[randomPlan(run!.seed).waves[run!.at].home].sky : themed.sky][0]);
  const marginCity = new TilingSprite({ texture: textures[themed.ground][0] });
  marginCity.visible = !mixed;
  const marginShade = new Graphics();
  const edges = new Graphics();
  margin.addChild(marginSky, marginCity, marginShade);
  app.stage.addChild(margin, world3, edges);

  // the Factory Stack: the sprites use the sketch's coordinates (x 200 = the stack's centre, y + 340 = field y)
  const towerSprite = new Sprite(textures.stackTower[0]);
  const pipeSprites = [new Sprite(textures.stackPipeL[0]), new Sprite(textures.stackPipeR[0])];
  // phase 3: the glow spreads over the whole stack
  const meltGlow = new Graphics().poly([150 - 200, 300 + 340, 164 - 200, 92 + 340, 236 - 200, 92 + 340, 250 - 200, 300 + 340]).fill({ color: 0xff6a1a });
  meltGlow.blendMode = 'add';
  meltGlow.visible = false;
  // phase 2: the lid on the opening
  const lidSprite = new Sprite(textures.stackLid[0]);
  // the Clear-Cutter: body (tracks, hull, cab), two saw arms and the burner, as in the sketch; the sprites' anchors are the arms' blades
  const cutBody = new Sprite(textures.cutterBody[0]);
  const cutSaws = [new Sprite(textures.cutterSawL[0]), new Sprite(textures.cutterSawR[0])];
  cutSaws[0].anchor.set(0.3, 0.3);
  cutSaws[1].anchor.set(0.7, 0.3);
  const cutBurner = new Sprite(textures.cutterBurner[0]);
  cutBurner.anchor.set(0.5, 40 / 90);
  // the cab's armoured roof: the cab is never a target
  const cutRoof = new Sprite(textures.cutterRoof?.[0]);
  cutRoof.anchor.set(0.5);
  // the saw blades in flight (phase 1), drawn over everything of the machine
  const cutBlades = [new Sprite(textures.cutterBlade[0]), new Sprite(textures.cutterBlade[0])];
  for (const sp of cutBlades) sp.anchor.set(0.5);
  // the Smoke Dragon: separate sprites for the far wing, tail, body, near wing and head, drawn in sketch coordinates and rotated around their joints
  const DRAGON_PARTS = [
    { key: 'dragonWingF', box: [195, 20], joint: [206, 160] },
    { key: 'dragonTail', box: [245, 160], joint: [262, 236] },
    { key: 'dragonBody', box: [100, 90], joint: [100, 90] },
    { key: 'dragonWingN', box: [170, 25], joint: [184, 158] },
    { key: 'dragonHead', box: [40, 36], joint: [126, 100] },
  ] as const;
  const dragonSprites = mountains
    ? DRAGON_PARTS.map((d) => {
      const sp = new Sprite(textures[d.key][0]);
      sp.pivot.set(d.joint[0] - d.box[0], d.joint[1] - d.box[1]);
      sp.scale.set(DRAGON_SCALE);
      return sp;
    })
    : [];
  // the Garbage Maelstrom: the spiral turns around its centre, three trash knots ride on it, the eye sits in the middle
  const spiralSprite = new Sprite(textures.maelstromSpiral?.[0]);
  spiralSprite.anchor.set(0.5);
  spiralSprite.position.set(CENTRE.x, CENTRE.y);
  // three knots of phase 1, then the two deep knots of phase 2
  const knotSprites = ocean ? [0, 1, 2, 3, 4].map(() => { const sp = new Sprite(textures.trashKnot[0]); sp.anchor.set(0.5); return sp; }) : [];
  const eyeLayer = new Graphics();
  // bubbles, stun stars, oil rings and the pull's swirl
  const maelFx = new Graphics();
  // the Bucket-Wheel Excavator: hull on crawlers, wheel and boom as separate sprites, the cab on top, lamps and the dust screen drawn over
  lidOpen = 0;
  lidAt = 0;
  armFellAt = [undefined, undefined];
  const excHull = new Sprite(textures.excHull?.[0]);
  excHull.anchor.set(0.5);
  const excWheel = new Sprite(textures.excWheel?.[0]);
  excWheel.anchor.set(0.5);
  const excBoom = new Sprite(textures.excBoom?.[0]);
  excBoom.anchor.set(0.5);
  const excCab = new Sprite(textures.excCab?.[0]);
  excCab.anchor.set(0.5);
  const excLayer = new Graphics();
  // the Light Eater: two lattice arms (lit, broken or a stump), the boxes that fell onto the hill, the billboard on its
  // pole with its ad; the glass, the previews and the spark warnings are drawn over it
  const lightArms = [new Sprite(textures.lightArm?.[0]), new Sprite(textures.lightArm?.[0])];
  const lightWrecks = [new Sprite(textures.lightWreck?.[0]), new Sprite(textures.lightWreck?.[0])];
  for (const w of lightWrecks) {
    w.anchor.set(0.5);
    w.visible = false;
  }
  const lightScreen = new Sprite(textures.lightScreen?.[0]);
  lightScreen.anchor.set(0.5, 46 / 188);
  const lightAd = new Text({ text: '', style: { fontFamily: 'Fredoka, sans-serif', fontWeight: '700', fontSize: 15, lineHeight: 17, align: 'center', fill: 0xff7ac8, stroke: { color: 0x4a0c36, width: 2 }, letterSpacing: 1 } });
  lightAd.anchor.set(0.5);
  lightAd.resolution = 3;
  const lightLayer2 = new Graphics();
  // the Giant Combine: the body (origin on the header line), the two halves of the reel, the auger turning on its
  // foot, the flap over the drum (then the open drum) and the warnings drawn over it
  const combBody = new Sprite(textures.combBody?.[0]);
  combBody.anchor.set(176 / 352, 160 / 200);
  const combReels = [new Sprite(textures.combReelHalf?.[0]), new Sprite(textures.combReelHalf?.[0])];
  for (const sp of combReels) sp.anchor.set(0.5);
  const combAuger = new Sprite(textures.combAuger?.[0]);
  combAuger.anchor.set(8 / 138, 0.5);
  const combDrum = new Sprite(textures.combDrum?.[0]);
  combDrum.anchor.set(0.5);
  const combFlap = new Sprite(textures.combFlap?.[0]);
  combFlap.anchor.set(0.5);
  const combFx = new Graphics();
  const hearthLayer = new Graphics();
  if (prairie) bossLayer.addChild(combAuger, combBody, combDrum, combFlap, ...combReels, combFx);
  else if (night) bossLayer.addChild(...lightWrecks, ...lightArms, lightScreen, lightAd, lightLayer2);
  else if (mine) bossLayer.addChild(excHull, excBoom, excWheel, excCab, excLayer);
  else if (ocean) bossLayer.addChild(spiralSprite, ...knotSprites, eyeLayer, maelFx);
  else if (mountains) bossLayer.addChild(...dragonSprites, hearthLayer);
  else if (forest) bossLayer.addChild(cutBody, cutRoof, ...cutSaws, cutBurner, ...cutBlades);
  else bossLayer.addChild(...pipeSprites, towerSprite, meltGlow, lidSprite);
  // the locust swarm is drawn bug by bug (foeBugs)
  const kinds = (Object.keys(ENEMY_DEFS) as EnemyKind[]).filter((k) => !ENEMY_DEFS[k].belt && k !== 'locusts');
  const foeCarts = new Pool<{ x: number; y: number; a: number }>(foeLayer, () => textures.cart ?? []);
  const foeBugs = new Pool<{ x: number; y: number; a: number }>(foeLayer, () => textures.locust ?? []);
  // bags, bottles, buds and matchsticks come in three looks, picked from the spawn position
  const look = (k: EnemyKind, e: Enemy) => (k === 'wheelCar' ? textures[`wheelCar${e.look ?? 0}`] : k === 'snakeBody' ? textures[`snakeBody${Math.min(3, Math.floor((e.look ?? 0) / 4))}`] : k === 'crabHouse' ? textures[`crabHouse${e.look ?? 0}`] : k === 'webKnot' ? textures.spiderThread :  k === 'pitchSpider' && world.mid?.mode === 'back' ? textures.pitchSpiderBack : k === 'sootTwin' ? textures.sootBall : k === 'foxStump' && world.mid?.under && world.mid.parts[world.mid.slot] === e ? textures.foxStumpEyes : THREE_LOOKS.includes(k) ? textures[`${k}${lookOf(e)}`] : k === 'beetleQueen' && midPhase === 2 ? textures.beetleQueenWings : textures[k]);
  const enemyPools = new Map(kinds.map((k) => [k, new Pool<Enemy>(enemyLayer, (e) => look(k, e) ?? [])]));
  // ice blocks over frozen enemies and the splinters of a block that just broke (above the enemies)
  const shells = new Pool<Enemy>(shellLayer, () => textures.iceShell ?? []);
  const shatters = new Pool<World['shatters'][number]>(shellLayer, () => textures.iceShards ?? []);
  // prairie: the sprayers' shots and the crop duster's mist are poison green, the stubble fire spits flames
  const POISON_FROM = new Set<EnemyKind | undefined>(['sprayCan', 'fieldSprayer', 'cropDuster', 'pivotArm']);
  const embers = new Pool<Shot>(emberLayer, (sh) => (sh.shape ? textures[sh.shape === 'smoke' ? 'smokeShot' : sh.shape === 'gust' ? 'gustShot' : sh.shape === 'spark' ? 'sparkShot' : 'spikeShot'] : sh.cap ? textures.cap : sh.grain ? textures.grainShot : sh.mist || sh.poison || POISON_FROM.has(sh.from!) ? textures.poisonShot : forest || sh.from === 'stubbleFire' ? textures.flameShot : textures.soot));
  const drops = new Pool<Shot>(shotLayer, (sh) => (sh.kind === 'bflake' ? textures.bloodFlake : sh.bead || sh.kind === 'acid' ? textures.acidBead : sh.rust !== undefined && sh.rust >= 0 ? textures.rustDrop : sh.kind && sh.kind !== 'dry' ? textures[sh.kind === 'hail' ? (light ? 'hailI' : 'hail') : sh.kind === 'flake' ? 'flake' : sh.kind === 'gust' ? 'gustFan' : light ? 'mistF' : 'mist'] : light ? textures.dropF : textures.drop));
  const blooms = new Pool<World['bloomFx'][number]>(bloomLayer, (b) => textures[bloomTexture(b.kind, b.look)]);
  const meadow = new Pool<{ look: number; i: number; x: number; y: number }>(meadowLayer, (m) => textures[`budOpen${m.look}`]);
  const whirls = new Pool<[number, number]>(shotLayer, () => textures[light ? 'whirlDark' : 'whirl']);

  const layout = () => {
    const fit = fitField(app!.screen.width, app!.screen.height);
    scale = fit.scale;
    fitX = fit.x;
    fitY = fit.y;
    world3.scale.set(fit.scale);
    world3.position.set(fit.x, fit.y);
    const sw = app!.screen.width;
    const sh = app!.screen.height;
    margin.visible = fit.x > 1;
    edges.clear();
    if (!margin.visible) return;
    // the sky covers the whole screen at the field's scale, the skyline repeats along the bottom
    const cover = Math.max(sw / FIELD_W, sh / FIELD_H);
    marginSky.scale.set(cover * (FIELD_W / marginSky.texture.width));
    marginSky.position.set((sw - marginSky.width) / 2, (sh - marginSky.height) / 2);
    // tiles line up with the skyline inside the field
    marginCity.tileScale.set(fit.scale);
    marginCity.tilePosition.set(fit.x, 0);
    marginCity.width = sw;
    marginCity.height = GROUND_H * fit.scale;
    marginCity.position.set(0, fit.y + GROUND_TOP * fit.scale);
    // the margins are dimmed: dark over the City's dusk, a cream veil over the forest
    marginShade.clear().rect(0, 0, sw, sh).fill(prairie ? { color: 0xf3ead0, alpha: 0.5 } : night ? { color: 0x060818, alpha: 0.6 } : mine ? { color: 0x1a1410, alpha: 0.6 } : ocean ? { color: 0x08201f, alpha: 0.6 } : forest ? { color: 0xf6efdc, alpha: 0.5 } : mountains ? { color: 0xeef3f7, alpha: 0.5 } : { color: 0x0b0a14, alpha: 0.6 });
    marginShade.rect(0, fit.y + (flat ? 505 : GROUND_Y) * fit.scale, sw, sh).fill(prairie ? { color: 0xd9c98e, alpha: 1 } : night ? { color: 0x10142c, alpha: 1 } : mine ? { color: 0x2a2218, alpha: 1 } : ocean ? { color: 0x0f3a38, alpha: 1 } : forest ? { color: 0xc9deb0, alpha: 1 } : mountains ? { color: 0xd8dfe6, alpha: 1 } : { color: 0x17151c, alpha: 1 });
    for (const x of [fit.x, fit.x + FIELD_W * fit.scale]) {
      edges.moveTo(x, fit.y).lineTo(x, fit.y + FIELD_H * fit.scale);
    }
    edges.stroke(light ? { width: 2, color: forest ? 0x3c6230 : prairie ? 0x6a5428 : 0x3a5068, alpha: 0.35 } : { width: 2, color: 0xe6ebff, alpha: 0.25 });
  };
  app.renderer.on('resize', layout);
  layout();

  app.ticker.add((ticker) => {
    padMove = props.hold ? { dx: 0, dy: 0 } : pollGamepad();
    if (paused.value || props.hold) return;
    if (resumeLeft.value > 0) {
      // frozen after a pause: nothing moves, and finger moves made meanwhile do not carry over
      // capped like the game's own step: the first tick after a pause can span the whole pause
      resumeLeft.value = Math.max(0, resumeLeft.value - Math.min(ticker.deltaMS / 1000, 0.05));
      pendingDx = pendingDy = 0;
      return;
    }
    const dt = Math.min(ticker.deltaMS / 1000, 0.05);
    lowerResolutionIfSlow(ticker.deltaMS);
    if (props.playtest?.god) world.invulnerable = Math.max(world.invulnerable, 1);
    if (props.playtest?.charged && world.status === 'playing') world.special.charge = maxCharge(world);
    step(world, dt, readInput(dt));
    // the Mammatuswolke's option: the pouches empty on their own once that many are full and something stands below
    if (controls.autoPour > 0 && isMammatus(world) && pourReady(world, controls.autoPour)) triggerSpecial();
    // Kein Taler verloren, Reine Luft: the world counts, the run adds up (every section has a world of its own)
    track.lostCoins += world.lostCoins;
    track.missed += world.missed;
    world.lostCoins = 0;
    world.missed = 0;
    if (world.status !== status.value) {
      status.value = world.status;
      if (world.status === 'dead') buzz(220);
      if (world.status === 'won') buzz([60, 60, 60, 60, 160]);
      // before the run's own bookkeeping: its checks at the end of a run read the save
      if (world.midBeaten && world.status !== 'dead' && !testRun) noteSeen({ mids: [world.midBeaten] });
      // the boss rush: a beaten mid-boss ends the fight (its shop opens in the next world, plan 14)
      if (world.status === 'cleared' && run?.mode === 'rush') runWon();
      else if (world.status === 'cleared' && random) randomCleared();
      else if (world.status === 'cleared') {
        refilled.value = false;
        shop.value = openShop(world.levels, lockedCards(), shopContext());
        if (world.log) logShopOpen(world.log, world.section, world.coins);
      }
      // a test run's statistics are kept on this device and can be shown and exported (plan 09 §13)
      if ((world.status === 'dead' || world.status === 'won') && world.log) {
        saveLog(world.log);
        runLog.value = world.log;
      }
      if (run) {
        if (world.status === 'won') runWon();
        if (world.status === 'dead') runLost();
      } else if (world.status === 'won' && !testRun) {
        const reward = CAMPAIGN_DEFS[campaign].unlocks;
        newUnlock.value = unlock(reward) ? reward : null;
      }
      // a run that ends (dead or won) is counted; a win marks the campaign as beaten with this cloud on this difficulty
      if (run) { /* recorded by runWon / runLost */ }
      else if (world.status === 'dead' && !testRun && canRetryWave.value) unrecorded = true;
      else if ((world.status === 'dead' || world.status === 'won') && !testRun) {
        const before = [hardUnlocked(), extremeUnlocked()];
        recordRun(campaign, world.avatar, world.score, world.status === 'won', difficulty);
        opened.value = !before[1] && extremeUnlocked() ? 'extreme' : !before[0] && hardUnlocked() ? 'hard' : null;
        reportRun(world.status === 'won' ? { bossWon: true, bossTime: world.time } : {});
      }
    }
    if (world.boss && world.special.active > 0) track.special = true;
    if (world.coins > track.coins) track.coins = world.coins;
    if (world.rock) track.rock = true;
    if (world.kills !== kills.value) kills.value = world.kills;
    if (world.score !== score.value) score.value = world.score;
    if (world.coins !== coins.value) coins.value = world.coins;
    const c = Math.round(world.special.charge * 100) / 100;
    // ready: the special is charged, or every pouch of the Mammatuswolke is full
    const ready = isMammatus(world) ? maxCharge(world) : 1;
    if (c >= ready && charge.value < ready && world.status === 'playing') buzz([30, 60, 30]);
    if (c !== charge.value) charge.value = c;
    if ((world.stats.specialCharges > 0) !== hasSpecial.value) hasSpecial.value = world.stats.specialCharges > 0;
    if (isMammatus(world) && pouchCount.value !== maxCharge(world)) pouchCount.value = maxCharge(world);
    const on = world.special.active > 0;
    if (on !== stormActive.value) stormActive.value = on;
    specialFrom = on ? Math.max(specialFrom, world.special.active) : 0;
    const left = on ? Math.round((world.special.active / specialFrom) * 100) / 100 : 0;
    if (left !== specialLeft.value) specialLeft.value = left;
    const lvl = isTornado(world) ? Math.round(twisterLevel(world) * 50) / 50 : null;
    if (lvl !== funnelLevel.value) funnelLevel.value = lvl;
    const rage = isBlood(world) ? (world.special.active > 0 ? 3 : Math.round(Math.min(3, world.rage / RAGE_STAGES[0]) * 50) / 50) : null;
    if (rage !== rageLevel.value) rageLevel.value = rage;
    const cb = world.levels.closeCall ? Math.round(CLOSE_CALL.step * 100) * world.close.n : null;
    if (cb !== closeBonus.value) closeBonus.value = cb;
    const ol = world.over.full > 0 ? Math.round((1 - world.over.full / OVERVOLTAGE.hold) * 50) / 50 : null;
    if (ol !== overLeft.value) overLeft.value = ol;
    const rd = rage !== null && world.special.active <= 0 && world.rage > 0 && world.rageIdle > (world.levels.boilingPoint ? BOILING_WAIT : RAGE_WAIT);
    if (rd !== rageDrain.value) rageDrain.value = rd;
    const drain = lvl !== null && world.twister.move > 0 && world.special.active <= 0 && lvl % 1 !== 0;
    if (drain !== funnelDrain.value) funnelDrain.value = drain;
    const wv = world.boss ? 1 : Math.round(Math.min(1, world.time / world.length) * 100) / 100;
    if (wv !== wave.value) wave.value = wv;

    arcLayer.clear();
    arcLayer.alpha = a11y.reduceFlashing ? 0.55 : 1;
    const bolts = world.arcs.map((arc) => boltPath(arc.pts, arc.seed));
    for (const [width, color, alpha] of [[7, 0xffcf3a, 0.3], [2.8, 0xffd84a, 1]] as const) {
      for (const b of bolts) polyline(arcLayer, b.main);
      arcLayer.stroke({ width, color, alpha, join: 'round', cap: 'round' });
    }
    for (const b of bolts) for (const seg of [...b.branches, ...b.spark]) polyline(arcLayer, seg);
    arcLayer.stroke({ width: 1.3, color: 0xffe27a, alpha: 0.85, cap: 'round' });
    for (const b of bolts) polyline(arcLayer, b.main);
    arcLayer.stroke({ width: 1.1, color: 0xfffbe6, join: 'round', cap: 'round' });
    // inside the thundercell, lightning flickers at irregular intervals (plan 01 §3)
    flickerLayer.clear();
    if (world.avatar === 'thundercell' && world.status !== 'dead') {
      if (!a11y.reduceFlashing && world.time >= flicker.next) {
        flicker.until = world.time + 0.07 + Math.random() * 0.06;
        flicker.next = world.time + 0.35 + Math.random() * 1.4;
        flicker.seed = Math.floor(Math.random() * 1e6);
      }
      if (world.time < flicker.until) {
        const k = cloudScale(world.player.r);
        const { x, y } = world.player;
        const sx = (flicker.seed % 2 ? 1 : -1) * 14 * k;
        const inner = boltPath([[x - sx, y - 12 * k], [x + sx * 0.3, y + 2 * k], [x + sx, y + 10 * k]], flicker.seed);
        polyline(flickerLayer, inner.main);
        flickerLayer.stroke({ width: 1.6, color: 0xffe27a, alpha: 0.9, join: 'round', cap: 'round' });
      }
    }
    boil = Math.floor(performance.now() / BOIL_MS) % 2;
    const looks = rageTextures?.[rageStage(world)] ?? cloudTextures;
    cloudSprite.texture = looks[boil];
    cloudRim.texture = looks[boil];
    if (cloudLift) cloudLift.texture = looks[boil];
    // the smog thins out over the whole run, and is thin during the boss fight (visual only, plan 03 §5)
    // ...and clears completely while the defeated Factory Stack collapses
    const progress = Math.min(1, (world.section - 1 + world.time / world.length) / SECTION_COUNT);
    // forest: the haze clears with the run and with every bloom (the "bloom meter" of plan 04 §2)
    const clearing = forest || ocean || mine ? Math.min(1, 0.65 * progress + 0.35 * Math.min(1, world.blooms / 80)) : progress;
    const collapse = world.boss ? Math.min(1, (world.boss.down ?? 0) / COLLAPSE_TIME) : 0;
    smog.alpha = world.boss ? (light ? 0.2 : 0.35) * (1 - collapse) : 1 - (light ? 0.8 : 0.65) * clearing;
    // ocean: the swell rolls on steadily towards the bottom and sways a little, the ripples drift faster and sideways
    // (standing still with reduced motion)
    // the oil lies over the sea: there the waves are dulled; they come out as it clears
    if (ocean) seaLayer.alpha = 1 - 0.5 * smog.alpha;
    if (ocean && !still) {
      const t = performance.now() / 1000;
      // the offsets stay within one tile: growing without end, after some minutes they were too large for the
      // shader's precision on phones and the waves fell apart into blocks (owner's screenshot, 2026-12-14)
      const wrap = (v: number, size: number) => ((v % size) + size) % size;
      for (const r of seaRows) {
        const { width: sw, height: sh } = r.swell.texture;
        const { width: rw, height: rh } = r.ripple.texture;
        r.swell.tilePosition.set(wrap(Math.sin(t * 0.35) * 10, sw), wrap(t * 9 - r.y, sh));
        r.ripple.tilePosition.set(wrap(-t * 5 + Math.sin(t * 0.6) * 6, rw), wrap(t * 15 - r.y, rh));
      }
    }
    // night: the dome of light is a thin veil (it thins with every light that goes out)
    if (night) smog.alpha = world.boss ? 0.12 * (1 - collapse) : 0.5 * (1 - 0.8 * clearing);
    // mountains: the snow on the slopes turns from grey to white as the run goes on, and all white once the dragon falls
    if (mountains) cleanRidge.alpha = world.boss ? Math.max(0.55, collapse) : 0.55 * progress;
    // mine: grass spreads over the terraces section by section, the pit turns green when the excavator stops
    if (mine) cleanRidge.alpha = world.boss ? Math.max(0.7, collapse) : 0.7 * progress;
    // prairie: the fields green up section by section, fully once the combine stops
    if (prairie) cleanRidge.alpha = world.boss ? Math.max(0.6, collapse) : 0.6 * progress;
    // the Clear-Cutter's burner heats the field: a shimmer over the haze in phase 3 (visual only)
    if (forest && world.boss && world.boss.phase === 2 && world.boss.down === undefined) smog.alpha = 0.3 + 0.12 * Math.sin(world.time * 6);
    rainbowSprite.visible = forest && !!world.boss && collapse > 0;
    rainbowSprite.alpha = collapse;
    rifts?.update(world.time, performance.now() / 1000, calm || a11y.reduceFlashing);
    cloudSprite.position.set(world.player.x, world.player.y);
    drawCover(world);
    drawRisk(world);
    drawMark(world);
    // pulses softly while it cannot be hit
    cloudSprite.alpha = world.status === 'dead' ? 0.35 : world.invulnerable > 0 ? 0.6 + 0.25 * Math.cos(world.time * 9) : 1;
    cloudSprite.scale.set(cloudScale(world.player.r));
    cloudHalo.position.set(world.player.x, world.player.y + 2 * cloudScale(world.player.r));
    cloudHalo.scale.set(cloudScale(world.player.r));
    cloudHalo.alpha = (light ? 0.32 : 0.55) * cloudSprite.alpha;
    cloudRim.position.set(world.player.x, world.player.y + cloudScale(world.player.r));
    cloudRim.scale.set(cloudScale(world.player.r) * 1.07);
    cloudRim.alpha = (light ? 0.5 : 0.65) * cloudSprite.alpha;
    if (cloudLift) {
      cloudLift.position.copyFrom(cloudSprite.position);
      cloudLift.scale.copyFrom(cloudSprite.scale);
      cloudLift.alpha = 0.45 * cloudSprite.alpha;
    }
    // night: inside a searchlight the whole cloud turns light red; when seen it blinks (steady with reduced motion)
    if (night) {
      const blink = world.seen && !calm ? (Math.floor(world.time * 6) % 2 === 0 ? 1 : 0.55) : 1;
      const k = world.seen ? blink : world.spot;
      const g = Math.round(255 - (255 - 0x6a) * k);
      cloudSprite.tint = (255 << 16) | (g << 8) | g;
      if (cloudLift) cloudLift.tint = cloudSprite.tint;
    }
    // flat, translucent rain layer under the cloud; wider than the cloud and growing with the drop front
    shelfSprite.position.set(world.player.x, world.player.y + SHELF_OFFSET * cloudScale(world.player.r));
    shelfSprite.width = mammatus ? mammatus.update(world, dt, boil, cloudSprite.alpha) : world.stats.shelfWidth;
    // the Schäfchenwolke rains nothing itself
    shelfSprite.visible = !flock;
    flock?.update(world, boil, cloudSprite.alpha);
    shelfSprite.height = SHELF_H * cloudScale(world.player.r);
    shelfSprite.alpha = world.status === 'dead' ? 0.15 : 1;
    const boss = world.boss;
    bossLayer.visible = !!boss;
    const hp = boss ? bossHealth(boss) : null;
    if (hp !== bossHp.value) bossHp.value = hp;
    if (START_MID_HP > 0 && world.mid && !midHpSet) {
      midHpSet = true;
      world.mid.e.hp = Math.round(world.mid.maxHp * START_MID_HP);
      for (const p of world.mid.parts) if (p.kind === 'netBuoy') p.hp = 0;
    }
    const mh = midHealth(world);
    const mhr = mh === null ? null : Math.round(mh * 100) / 100;
    if (mhr !== midHp.value) midHp.value = mhr;
    if ((world.mid?.kind ?? null) !== midKind.value) midKind.value = world.mid?.kind ?? null;
    const intro = (world.mid?.intro ?? 0) > 0;
    if (intro !== midIntro.value) midIntro.value = intro;
    midPhase = world.mid?.phase ?? 1;
    if (boss && boss.kind === 'cutter') {
      const c = boss.cut!;
      cutBody.texture = textures.cutterBody[boil];
      cutBody.position.set(boss.x - 100, CAB.y - 33 - 34);
      cutRoof.texture = textures.cutterRoof[boil];
      cutRoof.position.set(boss.x, CAB.y - 33 - 30 - 2);
      const tele = c.tele;
      c.parts.forEach((part) => {
        const sprite = part.id === 'burner' ? cutBurner : cutSaws[part.id === 'sawL' ? 0 : 1];
        sprite.visible = part.hp > 0;
        const at = armAt(boss, part);
        sprite.position.set(at.x, at.y);
        if (part.id === 'burner') {
          sprite.texture = textures.cutterBurner[boil];
          // cold and grey while the saws work; lit in phase 3, flaring while an attack is announced
          const flare = tele?.id === 'burner' ? 1 + 0.12 * Math.sin(world.time * 30) : 1;
          sprite.tint = boss.phase < 2 ? 0x9a9a9a : 0xffffff;
          sprite.scale.set(flare);
          sprite.rotation = boss.phase < 2 ? 0 : Math.sin(world.time * 9) * 0.05;
          return;
        }
        const blade = cutBlades[part.id === 'sawL' ? 0 : 1];
        const flying = c.blades.some((bl) => bl.id === part.id);
        sprite.texture = textures[flying ? (part.id === 'sawL' ? 'cutterArmL' : 'cutterArmR') : part.id === 'sawL' ? 'cutterSawL' : 'cutterSawR'][boil];
        blade.visible = flying && part.hp > 0;
        blade.texture = textures.cutterBlade[boil];
        blade.position.set(part.x, part.y);
        blade.rotation = world.time * (part.id === 'sawL' ? 14 : -14);
        // the arm that has just thrown sawdust swings up for a moment; before a throw it draws back, before sawdust it shakes
        const side = part.id === 'sawL' ? 1 : -1;
        const swing = c.swing && c.swing.id === part.id ? Math.sin((c.swing.t / 0.5) * Math.PI) : 0;
        const ready = tele?.id === part.id ? (tele.attack === 'blade' ? -0.35 * (1 - tele.left / tele.len) : Math.sin(world.time * 45) * 0.06) : 0;
        sprite.rotation = side * (swing * 0.45 + ready);
      });
      const k = Math.min(1, (boss.down ?? 0) / COLLAPSE_TIME);
      bossLayer.position.set(boss.down === undefined ? 0 : Math.sin(world.time * 40) * 3 * (1 - k), k * k * 40);
      bossLayer.alpha = 1 - 0.7 * k;
    } else if (boss && boss.kind === 'lighteater') {
      const le = boss.lite!;
      const scrAlive = lightPart(boss, 'screen').hp > 0;
      lightLayer2.clear();
      (['wingL', 'wingR'] as const).forEach((id, i) => {
        const part = lightPart(boss, id);
        const side = i === 0 ? 1 : -1;
        const ox = FIELD_W / 2 - side * WING_DX;
        const name = part.hp <= 0 ? 'lightStump' : armBroken(part) ? 'lightArmBroken' : 'lightArm';
        const sp = lightArms[i];
        const box = ARM_BOX[name];
        sp.texture = textures[name][boil];
        sp.anchor.set(-box[0] / box[2], -box[1] / box[3]);
        sp.position.set(ox, WING_Y);
        sp.scale.set(side, 1);
        // a fallen arm's box drops onto the hill and stays there
        const wr = lightWrecks[i];
        wr.visible = part.hp <= 0;
        if (part.hp <= 0) {
          armFellAt[i] ??= world.time;
          const k = Math.min(1, (world.time - armFellAt[i]!) / 0.5);
          const to = WRECK_AT[i];
          const fx = ox + side * HANG.dx;
          const fy = WING_Y + HANG.dy;
          wr.texture = textures.lightWreck[boil];
          wr.position.set(fx + (to.x - fx) * k, fy + (to.y - fy) * k * k);
          wr.scale.set(side, 1);
          wr.rotation = side * -0.42 * (1 - k);
        } else armFellAt[i] = undefined;
        // the torn cable flashes white just before it sprays its sparks
        const fallenTurn = boss.phase === 2 && scrAlive && le.cable.side === i && le.cable.cd < SPARK_WARN;
        if (fallenTurn || (part.hp > 0 && armBroken(part) && le.sparkCd[i] < SPARK_WARN)) {
          const c = cableEnd(id);
          const k = 0.6 + 0.4 * Math.sin(world.time * 40);
          lightLayer2.circle(c.x, c.y, 13).fill({ color: 0xfff2b0, alpha: 0.3 * k });
          lightLayer2.circle(c.x, c.y, 6).fill({ color: 0xffffff, alpha: 0.9 * k });
        }
      });
      const scr = lightPart(boss, 'screen');
      lightScreen.texture = textures.lightScreen[boil];
      lightScreen.position.set(scr.x, scr.y);
      lightScreen.tint = scr.hp <= 0 ? 0x4a4e66 : 0xffffff;
      const inner = { x0: scr.x - 44, x1: scr.x + 44, y0: scr.y - 30, y1: scr.y + 30 };
      // the ad (phase 1), losing letters and flickering once both arms are broken (phase 2); a preview replaces it
      lightAd.visible = scr.hp > 0 && boss.phase < 2 && !le.preview;
      if (lightAd.visible) {
        const ad = t('lightEaterAd');
        const tick = Math.floor(world.time * 5);
        lightAd.text = boss.phase === 0 ? ad : [...ad].map((ch, j) => (ch !== '\n' && hash01(j * 13 + tick) < 0.3 ? ' ' : ch)).join('');
        lightAd.alpha = boss.phase === 0 ? 1 : 0.55 + 0.45 * hash01(tick * 3 + 1);
        lightAd.position.set(scr.x, scr.y - 6);
      }
      // phase 2: scan lines of a broken picture; phase 3: static with the stars already shining through
      if (scr.hp > 0 && boss.phase === 1) {
        for (let j = 0; j < 4; j++) lightLayer2.rect(inner.x0, inner.y0 + 6 + ((j * 17 + Math.floor(world.time * 8) * 7) % 52), 88, 1.5).fill({ color: 0xc8d2f0, alpha: 0.2 });
      }
      if (scr.hp > 0 && boss.phase === 2 && !le.preview) {
        const tick = Math.floor(world.time * 12);
        for (let j = 0; j < 26; j++) lightLayer2.circle(inner.x0 + hash01(j * 5 + tick * 31) * 88, inner.y0 + hash01(j * 5 + tick * 31 + 2) * 60, 1).fill({ color: 0xc8d2f0, alpha: 0.5 });
      }
      // the screen shows the next attack 1 s ahead: arrows (fan), a ring or a curtain with a gap
      if (le.preview && scr.hp > 0) {
        const k = 0.6 + 0.4 * Math.sin(world.time * 18);
        const c = { x: scr.x, y: scr.y };
        if (le.preview.attack === 'ring') {
          lightLayer2.circle(c.x, c.y, 14).stroke({ width: 3, color: 0xffffff, alpha: k });
          lightLayer2.circle(c.x, c.y, 5).fill({ color: 0xffffff, alpha: k });
        } else if (le.preview.attack === 'fan') {
          for (const dx of [-14, 0, 14]) lightLayer2.moveTo(c.x + dx * 0.5, c.y - 10).lineTo(c.x + dx, c.y + 10).moveTo(c.x + dx - 5, c.y + 4).lineTo(c.x + dx, c.y + 10).lineTo(c.x + dx + 5, c.y + 4);
          lightLayer2.stroke({ width: 3, color: 0xffffff, alpha: k });
        } else {
          for (let x = -24; x <= 24; x += 8) if (Math.abs(x) > 6) lightLayer2.moveTo(c.x + x, c.y - 14).lineTo(c.x + x, c.y + 14);
          lightLayer2.stroke({ width: 3, color: 0xffffff, alpha: k });
        }
      }
      // the glass is protected until both arms have fallen: pale hatching and a frame; then it is cracked open
      if (scr.hp > 0 && screenLocked(boss)) {
        for (let x = inner.x0 - 40; x < inner.x1; x += 13) {
          const xa = Math.max(inner.x0, x);
          const xb = Math.min(inner.x1, x + 40);
          if (xb > xa) lightLayer2.moveTo(xa, inner.y1 - (xa - x) * 1.5).lineTo(xb, inner.y1 - (xb - x) * 1.5);
        }
        lightLayer2.stroke({ width: 1, color: 0xc8d8ff, alpha: 0.45 });
        lightLayer2.rect(inner.x0 - 2, inner.y0 - 2, 92, 64).stroke({ width: 2.4, color: 0xcdd6ff, alpha: 0.85 });
      } else if (scr.hp > 0) {
        lightLayer2.moveTo(inner.x0, inner.y0 + 12).lineTo(inner.x0 + 7, inner.y0 + 7).lineTo(inner.x0 + 9, inner.y0 + 14).lineTo(inner.x0 + 15, inner.y0 + 4);
        lightLayer2.moveTo(inner.x1, inner.y1 - 14).lineTo(inner.x1 - 6, inner.y1 - 10).lineTo(inner.x1 - 5, inner.y1 - 17).lineTo(inner.x1 - 12, inner.y1 - 11);
        lightLayer2.stroke({ width: 1.2, color: 0xc8d8ff, alpha: 0.8 });
      }
      const k = Math.min(1, (boss.down ?? 0) / COLLAPSE_TIME);
      bossLayer.position.set(boss.down === undefined ? 0 : Math.sin(world.time * 40) * 3 * (1 - k), k * k * 30);
      bossLayer.alpha = 1 - 0.85 * k;
    } else if (boss && boss.kind === 'combine') {
      const c = boss.comb!;
      const phase = combPhase(boss);
      combBody.texture = textures.combBody[boil];
      combBody.position.set(boss.x, COMB_Y);
      // the reel halves turn (a slight bob of the drawing); a broken half is gone
      combReels.forEach((sp, i) => {
        const part = combPart(boss, i === 0 ? 'reelL' : 'reelR');
        sp.texture = textures.combReelHalf[boil];
        sp.position.set(part.x, part.y + Math.sin(c.spin * 3 + i) * 1.5);
        sp.scale.x = i === 0 ? 1 : -1;
        sp.visible = part.hp > 0;
      });
      const auger = combPart(boss, 'auger');
      combAuger.texture = textures.combAuger[boil];
      combAuger.position.set(boss.x + AUGER_FOOT.dx, COMB_Y + AUGER_FOOT.dy);
      combAuger.rotation = c.angle;
      combAuger.visible = auger.hp > 0;
      const drum = combPart(boss, 'drum');
      combDrum.texture = textures.combDrum[boil];
      combDrum.position.set(drum.x, drum.y);
      combDrum.visible = drum.hp > 0;
      combFlap.texture = textures.combFlap[boil];
      combFlap.position.set(drum.x, drum.y);
      combFlap.visible = phase < 2 && drum.hp > 0;
      combFx.clear();
      const k = 0.5 + 0.5 * Math.sin(world.time * 20);
      // phase 1, and the hot drum: the gap of the next row of bales, marked on the ground ahead of the throw
      if (phase !== 1 && c.gap !== null) {
        const slot = (FIELD_W - 40) / (BALE_SLOTS - 1);
        const gx = 20 + c.gap * slot;
        // over the green body of the machine (the reel is gone then) the green mark needs a pale rim
        if (phase === 2) {
          combFx.moveTo(gx - 14, COMB_Y - 52).lineTo(gx, COMB_Y - 40).lineTo(gx + 14, COMB_Y - 52).stroke({ width: 7, color: 0xfff6dc, alpha: 0.9, cap: 'round', join: 'round' });
          combFx.circle(gx, COMB_Y - 30, 16).stroke({ width: 5, color: 0xfff6dc, alpha: 0.9 });
        }
        combFx.moveTo(gx - 14, COMB_Y - 52).lineTo(gx, COMB_Y - 40).lineTo(gx + 14, COMB_Y - 52).stroke({ width: 3, color: 0x2f7a3a, alpha: 0.6 + 0.4 * k, cap: 'round', join: 'round' });
        combFx.circle(gx, COMB_Y - 30, 16).stroke({ width: 2, color: 0x2f7a3a, alpha: 0.5 + 0.3 * k });
      }
      // phase 2: the spout flashes while it pours
      if (phase === 1 && auger.hp > 0 && c.pause <= 0) {
        const tip = augerTip(boss);
        combFx.circle(tip.x, tip.y, 5 + 2 * k).fill({ color: 0xe8b830, alpha: 0.5 + 0.3 * k });
      }
      // phase 3: the chute puffs before a dust front
      if (phase === 2 && drum.hp > 0 && c.puff > 0) {
        for (let j = 0; j < 5; j++) {
          const a = -Math.PI / 2 + (j - 2) * 0.45;
          const rr = 18 + 10 * k + j * 2;
          combFx.circle(drum.x + Math.cos(a) * rr, drum.y - drum.r + Math.sin(a) * rr * 0.6, 7 + 3 * k).fill({ color: 0xa08a5a, alpha: 0.45 });
        }
      }
      for (const part of c.parts) if (part.hp <= 0 && part.id !== 'auger') combFx.circle(part.x, part.y, part.r * 0.45).fill({ color: 0x4a3a20, alpha: 0.6 });
      const kd = Math.min(1, (boss.down ?? 0) / COLLAPSE_TIME);
      bossLayer.position.set(boss.down === undefined ? 0 : Math.sin(world.time * 40) * 3 * (1 - kd), kd * kd * 30);
      bossLayer.alpha = 1 - 0.8 * kd;
    } else if (boss && boss.kind === 'excavator') {
      const e = boss.exc!;
      excHull.texture = textures.excHull[boil];
      excHull.position.set(boss.x, EXC_Y + 70);
      excHull.scale.set(1.5);
      const wheel = excPart(boss, 'wheel');
      const boomP = excPart(boss, 'boom');
      const cab = excPart(boss, 'cab');
      excWheel.texture = textures.excWheel[boil];
      excWheel.position.set(wheel.x, wheel.y);
      excWheel.rotation = e.spin;
      excWheel.visible = wheel.hp > 0;
      excBoom.texture = textures.excBoom[boil];
      excBoom.position.set(boomP.x, boomP.y);
      excBoom.visible = boomP.hp > 0;
      excCab.texture = textures.excCab[boil];
      excCab.position.set(cab.x, cab.y);
      excCab.visible = cab.hp > 0;
      // warning lamps on the zone that attacks next, and the dust screen over the cab
      excLayer.clear();
      for (const part of e.parts) {
        const wreck = part.hp <= 0;
        if (wreck) excLayer.circle(part.x, part.y, part.r * 0.5).fill({ color: 0x3a322a, alpha: 0.7 });
        // in phase 3 the wrecked wheel attacks once more: its lamp warns as well
        if (wreck && boss.phase < 2) continue;
        if (e.tele && e.tele.attacks.includes(part.id)) {
          const k = 0.5 + 0.5 * Math.sin(world.time * 22);
          excLayer.circle(part.x, part.y - part.r - 6, 5 + 2 * k).fill({ color: 0xff7a1a, alpha: 0.6 + 0.4 * k });
          excLayer.circle(part.x, part.y, part.r * (1.5 + 0.3 * k)).stroke({ width: 2, color: 0xff7a1a, alpha: 0.5 });
        }
      }
      // the steel lid over the cab while an arm still stands (shots ping off it); once both arms are down it swings
      // open on its hinge at the left and stands up beside the cab
      const lidTarget = cabLocked(boss) ? 0 : 1;
      lidOpen += (lidTarget - lidOpen) * Math.min(1, Math.max(0, world.time - lidAt) * 5);
      lidAt = world.time;
      if (cab.hp > 0) {
        const hx = cab.x - 21;
        const hy = cab.y - 15;
        const ang = -1.9 * lidOpen;
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        const at = (u: number, v: number): [number, number] => [hx + u * ca - v * sa, hy + u * sa + v * ca];
        // a curved hood 42 wide over the cab's 36, down to its foot; hatched like steel, with rivets and a light edge
        const hood = [at(0, 30), at(0, 4), at(4, -1), at(38, -1), at(42, 4), at(42, 30)].flat();
        excLayer.poly(hood).fill({ color: 0x6e7276 });
        for (let u = 4; u < 42; u += 4.5) excLayer.moveTo(...at(u, 2)).lineTo(...at(u - 3, 29));
        excLayer.stroke({ width: 1.1, color: 0x3e4246, alpha: 0.8 });
        excLayer.poly(hood).stroke({ width: 1.8, color: 0xeef0f2, alpha: 0.9, join: 'round' });
        excLayer.moveTo(...at(2, 9)).lineTo(...at(40, 9)).stroke({ width: 1.2, color: 0xe8c048, alpha: 0.9 });
        for (const u of [6, 21, 36]) excLayer.circle(...at(u, 4.5), 1.4).fill({ color: 0xeef0f2 });
        excLayer.circle(hx, hy + 4, 2.4).fill({ color: 0x2a2e32 }).stroke({ width: 1, color: 0xeef0f2 });
      }
      const k = Math.min(1, (boss.down ?? 0) / COLLAPSE_TIME);
      bossLayer.position.set(boss.down === undefined ? 0 : Math.sin(world.time * 40) * 3 * (1 - k), k * k * 30);
      bossLayer.alpha = 1 - 0.8 * k;
    } else if (boss && boss.kind === 'maelstrom') {
      const m = boss.mael!;
      spiralSprite.texture = textures.maelstromSpiral[boil];
      spiralSprite.rotation = m.angle;
      const ks = m.parts.filter((p) => p.id !== 'eye');
      maelFx.clear();
      knotSprites.forEach((sp, i) => {
        const p = ks[i];
        sp.visible = p.hp > 0 && (p.id === 'knot' || !!p.up);
        sp.texture = textures.trashKnot[boil];
        sp.position.set(p.x, p.y);
        sp.scale.set((KNOT_R * 2) / 44);
        // a rammed knot wobbles under spinning stars
        sp.rotation = p.stun ? Math.sin(world.time * 18) * 0.2 : 0;
        if (p.hp > 0 && p.stun) {
          for (let j = 0; j < 3; j++) {
            const a = world.time * 5 + (j * Math.PI * 2) / 3;
            const sx = p.x + Math.cos(a) * 16;
            const sy = p.y - KNOT_R - 4 + Math.sin(a) * 5;
            maelFx.star(sx, sy, 5, 4, 1.8).fill({ color: 0xffe27a }).stroke({ width: 1, color: 0x5a4210 });
          }
        }
        // bubbles where a deep knot will come up
        if (p.id === 'deep' && p.hp > 0 && !p.up && p.under !== undefined && p.under <= SURFACE_WARN) {
          const k = 1 - p.under / SURFACE_WARN;
          for (let j = 0; j < 3; j++) {
            const r = ((k + j / 3) % 1) * KNOT_R * 1.3;
            maelFx.circle(p.x, p.y, r).stroke({ width: 1.6, color: 0xe2f6f2, alpha: 1 - r / (KNOT_R * 1.3) });
          }
          for (let j = 0; j < 5; j++) {
            const a = j * 1.3 + world.time * 2;
            maelFx.circle(p.x + Math.cos(a) * 10 * k, p.y + Math.sin(a) * 8 * k - k * 6, 2 + (j % 2)).stroke({ width: 1.2, color: 0xe2f6f2 });
          }
        }
      });
      // oil rings: a thick dark band per closed piece, with a thin sheen on top
      for (const o of m.oil) {
        for (let j = 0; j < OIL_PIECES; j++) {
          if (o.pieces[j] <= 0) continue;
          const a0 = Math.PI + (j * Math.PI) / OIL_PIECES;
          const a1 = a0 + Math.PI / OIL_PIECES;
          // each arc is a sub-path of its own (arcPath): without a moveTo the path ran on from the last point drawn, a
          // straight oil-wide streak across the field (owner's screenshot, 2026-12-14); with moveTo plus Pixi's arc the
          // start point came twice, NaN vertices that a phone drew as streaks to the corner (owner's video, 2026-12-20)
          const r1 = o.r - OIL_W * 0.2;
          arcPath(maelFx, CENTRE.x, CENTRE.y, o.r, a0, a1).stroke({ width: OIL_W, color: 0x14110e, alpha: o.pieces[j] > 1 ? 0.95 : 0.6 });
          arcPath(maelFx, CENTRE.x, CENTRE.y, r1, a0 + 0.02, a1 - 0.02).stroke({ width: 1.6, color: 0x7a6aa8, alpha: 0.7 });
        }
      }
      // the pull: arrows towards the eye while it warns, then swirl lines while it pulls
      const pull = pullState(boss);
      if (pull.warn > 0 || pull.pull) {
        const alpha = pull.pull ? 0.7 : 0.35 + 0.35 * Math.abs(Math.sin(world.time * 10));
        for (let j = 0; j < 6; j++) {
          const a = (j * Math.PI * 2) / 6 + (pull.pull ? world.time * 2 : 0);
          const r0 = pull.pull ? 150 - ((world.time * 60 + j * 20) % 110) : 120;
          const x0 = CENTRE.x + Math.cos(a) * r0;
          const y0 = CENTRE.y + Math.sin(a) * r0 * 0.8;
          const x1 = CENTRE.x + Math.cos(a + 0.35) * (r0 - 26);
          const y1 = CENTRE.y + Math.sin(a + 0.35) * (r0 - 26) * 0.8;
          maelFx.moveTo(x0, y0).lineTo(x1, y1).stroke({ width: 2.2, color: 0xe2f6f2, alpha });
          if (!pull.pull) maelFx.circle(x1, y1, 2.6).fill({ color: 0xe2f6f2, alpha });
        }
      }
      // the eye: a dark lid while a knot is still up, then an ember eye that pulses
      const eye = m.parts.find((p) => p.id === 'eye')!;
      eyeLayer.clear();
      if (eye.hp > 0) {
        if (eyeOpen(boss)) {
          const pulse = 1 + 0.12 * Math.sin(world.time * 7);
          eyeLayer.circle(eye.x, eye.y, EYE_R * 1.7 * pulse).fill({ color: 0xff7a1a, alpha: 0.3 });
          eyeLayer.circle(eye.x, eye.y, EYE_R * 0.9).fill({ color: 0xff9a2a }).stroke({ width: 1.4, color: 0x6a2406 });
          eyeLayer.circle(eye.x, eye.y, EYE_R * 0.35).fill({ color: 0x1a0a04 });
        } else {
          eyeLayer.circle(eye.x, eye.y, EYE_R).fill({ color: 0x1a1816 }).stroke({ width: 2, color: 0x8a8a80 });
          eyeLayer.moveTo(eye.x - EYE_R * 0.8, eye.y).lineTo(eye.x + EYE_R * 0.8, eye.y).stroke({ width: 2, color: 0x8a8a80 });
        }
      }
      const k = Math.min(1, (boss.down ?? 0) / COLLAPSE_TIME);
      bossLayer.position.set(boss.down === undefined ? 0 : Math.sin(world.time * 40) * 3 * (1 - k), k * k * 40);
      bossLayer.alpha = 1 - 0.9 * k;
    } else if (boss && boss.kind === 'dragon') {
      const d = boss.drg!;
      const lift = Math.sin((Math.PI * Math.min(d.hop, HOP_TIME)) / HOP_TIME) * (d.hop < HOP_TIME ? 40 : 0);
      const tele = d.tele;
      const prep = tele ? Math.min(1, (TELEGRAPH - tele.left) / 0.5) : 0;
      const announced = (a: 'maw' | 'wings' | 'tail') => !!tele && tele.attacks.includes(a);
      // wing beat: the wings lift and the dragon crouches, then the downstroke lifts it off the ridge
      const hopS = Math.min(1, d.hop / HOP_TIME);
      const wingAngle = announced('wings') ? -0.21 * prep : d.hop < HOP_TIME ? -0.21 * (1 - hopS) + 0.52 * Math.sin(Math.PI * hopS) : Math.sin(world.time * 1.2) * 0.04;
      const crouch = announced('wings') ? 6 * prep : 0;
      // head: raised before the maw fires, then swung forward; in between it turns slowly from side to side
      const sw = Math.min(1, d.swing / 0.5);
      // breathing in, the head rises high and holds
      const headAngle = d.inhale > 0 ? 0.32 : announced('maw') ? 0.26 * prep : d.swing < 0.5 ? 0.26 * (1 - sw) - 0.2 * Math.sin(Math.PI * sw) : Math.sin(world.time * 0.8) * 0.06;
      const tailAngle = announced('tail') ? 0.15 * prep : Math.sin(world.time * 1.1) * 0.07;
      const angles = [wingAngle, tailAngle, 0, wingAngle, headAngle];
      const down = (id: ZoneId) => dragonPart(boss, id).hp <= 0;
      DRAGON_PARTS.forEach((dp, i) => {
        const sp = dragonSprites[i];
        sp.texture = textures[dp.key][boil];
        sp.position.set(DRAGON_SCALE * dp.joint[0], DRAGON_Y + DRAGON_SCALE * dp.joint[1] - lift + crouch);
        const gone = (dp.key === 'dragonWingN' && down('wingN')) || (dp.key === 'dragonWingF' && down('wingF')) || (dp.key === 'dragonTail' && down('tail'));
        // a zone whose hearth is out frays: the wings hang down as thin wisps, the tail only smoulders
        sp.rotation = angles[i] + (gone && dp.key !== 'dragonTail' ? 0.95 : 0);
        sp.alpha = gone ? 0.4 : 1;
        sp.tint = gone ? 0x8a8076 : announced(dp.key === 'dragonHead' ? 'maw' : dp.key === 'dragonTail' ? 'tail' : dp.key === 'dragonBody' ? 'maw' : 'wings') && dp.key !== 'dragonBody' ? 0xffd0a0 : 0xffffff;
      });
      // the hearths: the real targets; the one about to attack flares, the head's is veiled until wings and tail are out
      hearthLayer.clear();
      d.parts.forEach((part, n) => {
        const attack = part.id === 'head' ? 'maw' : part.id === 'tail' ? 'tail' : 'wings';
        const out = part.hp <= 0;
        const flare = !out && announced(attack) ? 0.6 + 0.4 * Math.sin(world.time * 25) : 0;
        emberNest(hearthLayer, part.x, part.y, part.r, n, calm ? 0 : world.time, flare, out);
        if (out) return;
        if (part.id === 'head' && headLocked(boss)) {
          // the smoke veil: a dashed ring of smoke around the throat
          for (let k = 0; k < 10; k++) {
            const a0 = (k / 10) * Math.PI * 2 + world.time * 0.4;
            arcPath(hearthLayer, part.x, part.y, part.r + 1, a0, a0 + 0.42);
          }
          hearthLayer.stroke({ width: 3, color: 0x4a423a, alpha: 0.9 });
        }
      });
      const ph = dragonPhase(boss);
      // phase 1: the smoke coat over the wing hearths (and the tail still wrapped in smoke)
      const puff = (x: number, y: number, r: number, a: number) => {
        for (let k = 0; k < 4; k++) {
          const t = world.time * 0.7 + k * 1.6;
          hearthLayer.circle(x + Math.cos(t) * r * 0.35, y + Math.sin(t * 1.3) * r * 0.25, r * (0.75 + 0.15 * k)).fill({ color: k % 2 ? 0x7c848c : 0x5f666e, alpha: a });
        }
      };
      if (ph === 0 && boss.core.hp > 0) {
        for (const id of ['wingN', 'wingF'] as const) {
          const p = dragonPart(boss, id);
          if (p.hp > 0 && coated(boss)) puff(p.x, p.y, p.r * 1.25, 0.32);
        }
        const tail = dragonPart(boss, 'tail');
        puff(tail.x, tail.y, tail.r * 1.3, 0.38);
      }
      // the gust of a wing beat: white wind lines across the cloud's height, shown while it is announced and while it blows
      const windDir = d.wind ? d.wind.dir : announced('wings') ? d.windDir : 0;
      if (windDir) {
        const strong = !!d.wind;
        const py = world.player.y;
        for (let k = 0; k < 5; k++) {
          const y = py - 70 + k * 35;
          const len = 90 + (k % 2) * 40;
          const x0 = ((world.time * (strong ? 260 : 90) * -windDir + k * 97) % (FIELD_W + len) + FIELD_W + len) % (FIELD_W + len) - len / 2;
          const x1 = x0 + windDir * len;
          hearthLayer.moveTo(x0, y).quadraticCurveTo((x0 + x1) / 2, y - 8, x1, y).stroke({ width: 3.4, color: 0xffffff, alpha: strong ? 0.9 : 0.55 });
          hearthLayer.moveTo(x0, y).quadraticCurveTo((x0 + x1) / 2, y - 8, x1, y).stroke({ width: 1.2, color: 0x5c7a92, alpha: strong ? 0.9 : 0.55 });
          hearthLayer.moveTo(x1, y).lineTo(x1 - windDir * 8, y - 5).moveTo(x1, y).lineTo(x1 - windDir * 8, y + 4).stroke({ width: 1.4, color: 0x5c7a92, alpha: strong ? 0.9 : 0.55 });
        }
      }
      // phase 2: the dashed arc of a sweep that is coming, and the washed snowballs rolling back into the tail
      if (sweepAnnounced(boss)) {
        const tail = dragonPart(boss, 'tail');
        const a0 = -Math.PI / 2 - DRAGON_SWEEP * 0.8;
        for (let k = 0; k < 12; k++) {
          const a = a0 + (k / 12) * DRAGON_SWEEP;
          arcPath(hearthLayer, tail.x, tail.y - 24, 90, a, a + DRAGON_SWEEP / 24);
        }
        hearthLayer.stroke({ width: 2.4, color: 0xc4561e, alpha: 0.5 + 0.4 * Math.sin(world.time * 20) });
      }
      for (const r of d.rollers) {
        hearthLayer.circle(r.x, r.y, 13).fill({ color: 0xffffff }).stroke({ width: 1.6, color: 0x7c93a8 });
        const a = world.time * 9;
        hearthLayer.moveTo(r.x + Math.cos(a) * 8, r.y + Math.sin(a) * 8).lineTo(r.x - Math.cos(a) * 8, r.y - Math.sin(a) * 8).stroke({ width: 1.2, color: 0xb8c7d4 });
      }
      // phase 3: breathing in, the throat glows white and streaks of air run into the maw
      if (d.inhale > 0) {
        const head = dragonPart(boss, 'head');
        const m = mawAt(boss);
        hearthLayer.circle(head.x, head.y, head.r * 1.9).fill({ color: 0xfff1c4, alpha: 0.35 + 0.15 * Math.sin(world.time * 14) });
        for (let k = 0; k < 7; k++) {
          const a = -Math.PI / 2 + (k - 3) * 0.42;
          const f = (world.time * 1.6 + k * 0.37) % 1;
          const r0 = 120 * (1 - f) + 24;
          hearthLayer.moveTo(m.x + Math.cos(a) * r0, m.y + Math.sin(a) * r0).lineTo(m.x + Math.cos(a) * (r0 - 22), m.y + Math.sin(a) * (r0 - 22)).stroke({ width: 2, color: 0x6d747c, alpha: 0.7 * (1 - f) + 0.2 });
        }
      }
      const k = Math.min(1, (boss.down ?? 0) / COLLAPSE_TIME);
      bossLayer.position.set(0, k * k * 30);
      bossLayer.alpha = 1 - 0.8 * k;
    } else if (boss) {
      towerSprite.texture = textures.stackTower[boil];
      towerSprite.position.set(boss.x - 80, 20 + 340);
      pipeSprites[0].texture = textures.stackPipeL[boil];
      pipeSprites[0].position.set(boss.x - 150, 85 + 340);
      pipeSprites[1].texture = textures.stackPipeR[boil];
      pipeSprites[1].position.set(boss.x + 30, 85 + 340);
      // in phase 2 the pipes break off and fly on as drones (enemies of their own)
      for (const p of pipeSprites) p.visible = !boss.pipesOut;
      lidSprite.visible = boss.phase === 1 && boss.down === undefined;
      lidSprite.texture = textures.stackLid[boil];
      lidSprite.position.set(boss.x - 60, 40 + 340);
      const melt = boss.phase >= 2 && boss.down === undefined;
      meltGlow.visible = melt;
      meltGlow.x = boss.x;
      meltGlow.alpha = 0.22 + 0.1 * Math.sin(world.time * 6);
      towerSprite.tint = melt ? 0xffc9a0 : 0xffffff;
      // collapse: the stack shakes, sinks and fades
      const k = Math.min(1, (boss.down ?? 0) / COLLAPSE_TIME);
      bossLayer.position.set(boss.down === undefined ? 0 : Math.sin(world.time * 40) * 3 * (1 - k), k * k * 70);
      bossLayer.alpha = 1 - 0.85 * k;
    }
    if (debug) {
      debug.clear();
      const ring = (x: number, y: number, r: number) => debug.circle(x, y, Math.abs(r)).stroke({ color: '#ff3030', width: 1 });
      debug.ellipse(world.player.x, world.player.y, world.player.r, world.player.r * HIT_ASPECT).stroke({ color: '#ff3030', width: 1 });
      for (const e of world.enemies) ring(e.x, e.y, e.r);
      for (const sh of world.shots) ring(sh.x, sh.y, sh.r);
      for (const sh of world.enemyShots) ring(sh.x, sh.y, sh.r);
      for (const z of world.boss ? bossZones(world.boss) : []) ring(z.x, z.y, z.r);
      const lid = world.boss ? bossLid(world.boss) : null;
      if (lid) debug.circle(lid.x, lid.y, lid.r).stroke({ color: '#a0a0ff', width: 1 });
    }
    for (const k of kinds) enemyPools.get(k)!.sync(world.enemies.filter((e) => e.kind === k), (sp, e) => {
      sp.position.set(e.x, e.y);
      // statuses show as a coloured tint: ice white, wet blue, gusted grey (plan 02 §3); a matchstick's head flares before each shot
      sp.tint = (e.chill ?? 0) > 0 ? 0xdff2ff : (e.nass ?? 0) > 0 ? 0x86b8ff : (e.gust ?? 0) > 0 ? 0xb4b4bc : e.kind === 'matchstick' && e.fireCd < 0.35 && e.y < FIELD_H - 40 ? 0xffb070 : 0xffffff;
      // a hit that did damage: the enemy flashes red for a moment (an ice shell shows chips instead)
      if (!a11y.reduceFlashing && (e.ice ?? 0) <= 0 && e.hitAt !== undefined && world.time - e.hitAt < HIT_FLASH) sp.tint = 0xff7070;
      sp.rotation = e.kind === 'glassShard' || e.kind === 'pivotArm' ? e.age * 1.2 : e.kind === 'toxicDrum' ? e.age * 1.4 : e.kind === 'plasticIslet' ? e.age * 0.5 : e.kind === 'chaffSwirl' ? e.age * 4 : 0;
      // the toxic drum's lid pops: it flares and swells for the 0.8 s before the ring flies
      if (e.tele !== undefined) {
        sp.tint = e.kind === 'flashCamera' ? 0xffffff : 0xffb070;
        sp.scale.set(1.15 + 0.1 * Math.sin(world.time * 30));
      } else sp.scale.set(1);
      // the crop duster flies nose first (drawn facing right)
      if (e.kind === 'cropDuster') sp.scale.x = (e.dir ?? 1) * Math.abs(sp.scale.x);
      // mid-bosses (plan 12): the groomer and the baler drive blade and reel first (drawn facing left), the ghost net
      // sways and spins in its second phase, the drill shakes as it breaks through
      if (e.kind === 'groomer' || e.kind === 'balePress') sp.scale.x = -(e.dir ?? 1) * Math.abs(sp.scale.x);
      // the second mid-bosses: fox and truck look where they go, the ball hangs on its rope, the snowballs shrink and roll
      if (e.kind === 'emberFox' || e.kind === 'blastMaster' || e.kind === 'seedDrill') sp.scale.x = (e.dir ?? 1) * Math.abs(sp.scale.x);
      if (e.kind === 'ironBall' && world.mid) sp.rotation = Math.atan2(e.y - world.mid.e.y, e.x - world.mid.e.x) - Math.PI / 2;
      if (e.kind === 'sootBall' || e.kind === 'sootTwin') {
        sp.scale.set(e.r / 58);
        sp.rotation = (world.mid?.angle ?? 0) * (e.kind === 'sootTwin' ? -1 : 1);
      }
      // the third ones: the snake looks where it goes (never upside down), a web's knots are small, the house sinks in
      if (e.kind === 'neonSnake' && world.mid) {
        sp.rotation = world.mid.angle;
        if (Math.abs(world.mid.angle) > 2) sp.scale.y = -Math.abs(sp.scale.y);
      }
      if (e.kind === 'viceNut' && world.mid) {
        const j = world.mid.x.jaws[world.mid.parts.indexOf(e)];
        sp.rotation = (j?.k ?? 0) * 0.12;
        sp.alpha = j?.loaded ? 1 : 0.45;
      }
      if (e.kind === 'krakenArm') sp.scale.set(e.r / 12);
      if (e.kind === 'scarecrow') sp.rotation = calm ? 0 : Math.sin(e.age * 2.4) * 0.05;
      if (e.kind === 'ghostNet') sp.rotation = midPhase === 2 ? e.age * 2.1 : Math.sin(e.age) * 0.15;
      if (e.kind === 'megaDrill' && world.mid?.mode === 'up' && world.mid.modeT > DRILL_UP - 0.4 && !calm) sp.rotation = Math.sin(world.time * 60) * 0.05;
      if (e.mid && world.mid && world.mid.flash > 0 && !a11y.reduceFlashing) sp.tint = 0xffd070;
      // hard-only enemies (plan 15): the blower's tube points along its cone, the mirror turns, the sponge swells,
      // announced attacks glow, a burning bud turns orange
      if (ENEMY_DEFS[e.kind].hard || e.burn) foeLook(sp, e);
      // Kleinformat, Großformat
      if (e.size) sp.scale.set(sp.scale.x * e.size, sp.scale.y * e.size);
      sp.alpha = (e.ice ?? 0) > 0 ? 0.85 : 1;
    });
    // ice blocks over the frozen enemies; the enemy shows through, its eyes glowing
    shells.sync(world.enemies.filter((e) => (e.ice ?? 0) > 0), (sp, e) => {
      sp.position.set(e.x, e.y);
      sp.scale.set((e.r * 2.1) / 48);
      sp.alpha = 0.55 + 0.45 * Math.min(1, (e.ice ?? 0) / 40);
    });
    drawHits(world);
    shatters.sync(world.shatters, (sp, f) => {
      const k = 1 - f.life / 0.5;
      sp.position.set(f.x, f.y);
      sp.scale.set((f.r / 22) * (0.8 + 0.9 * k));
      sp.alpha = 1 - k * k;
    });
    embers.sync(world.enemyShots, (s, sh) => {
      s.position.set(sh.x, sh.y);
      s.scale.set(ENEMY_SHOT_SCALE * (sh.size ?? 1));
      // the dragon's gusts and spikes point where they fly
      // forest flames trail their tip behind them
      s.rotation = sh.shape === 'spike' || sh.shape === 'gust' || sh.shape === 'spark' ? Math.atan2(sh.vy, sh.vx) + Math.PI / 2 : forest && !sh.shape ? Math.atan2(-sh.vx, sh.vy) : 0;
      // a spark burns out over its last half second
      // a spark burns out over its last half second, the poison mist over its last second
      s.alpha = sh.shape === 'spark' ? Math.min(1, (sh.life ?? 1) / 0.5) : sh.mist ? Math.min(0.85, (sh.life ?? 1)) : 1;
      // Rostwolke: a slowed shot (in Rostnebel every shot) turns a dull rust brown; its rim fades before the rust flakes off (the shot itself stays, so it
      // must never look as if it vanished)
      const rusted = sh.slow !== undefined && sh.slow < 1;
      s.tint = rusted || (isRust(world) && world.special.active > 0) ? (light ? 0xb88a70 : 0xd8ac90) : 0xffffff;
      if (sh.mist) s.scale.set(ENEMY_SHOT_SCALE * (1.25 - 0.1 * (sh.life ?? 0)));
    });
    drops.sync(world.shots, (s, sh) => {
      s.position.set(sh.x, sh.y);
      s.scale.set(sh.pellet ? 0.55 : sh.kind && sh.kind !== 'dry' ? 1 : (DROP_DRAW_SCALE * sh.r) / BASE_DROP_RADIUS);
      // a gust of the gust cloud is drawn the other way round (owner, 2026-12-07: it looks like a little whirlwind)
      s.rotation = sh.kind === 'flake' || sh.kind === 'bflake' ? world.time * (sh.kind === 'bflake' ? 3 : 2) + sh.x : Math.atan2(-sh.vx, sh.vy) + (sh.kind === 'gust' ? Math.PI : 0);
      // Ätzperlen: small round pearls, drawn a little larger than they reach
      s.tint = sh.rust !== undefined && sh.rust >= 0 ? RUST_TINT[Math.min(RUST_TINT.length - 1, sh.rust)] : sh.bead || sh.kind === 'acid' ? BEAD_TINT : 0xffffff;
      if (sh.bead || sh.kind === 'acid') s.scale.set(sh.r / 3.4);
      // Rosttropfen: heavier with every stage (only drawn so, its reach stays)
      if (sh.rust !== undefined && sh.rust >= 0) s.scale.set(((DROP_DRAW_SCALE * sh.r) / BASE_DROP_RADIUS) * (1.05 + 0.08 * sh.rust));
      if (sh.kind === 'bflake') s.scale.set(0.9);
      // shots with a limited range (drizzle, flakes, splinters, spray, gusts) die away at its end instead of vanishing;
      // a gust also widens a little; Sunshower droplets are drawn as coloured dots below
      const k = shotFade(sh);
      s.alpha = sh.color === undefined ? k : 0;
      if (sh.kind === 'gust' && k < 1) s.scale.set(1 + 0.35 * (1 - k));
      // a salvo's drop shrinks by its own radius
      if (sh.virga !== undefined && !sh.salvo) {
        const left = Math.min(1, Math.max(0, (sh.virga - sh.y) / 120));
        s.alpha = 0.35 + 0.65 * left;
        s.scale.set(((DROP_DRAW_SCALE * sh.r) / BASE_DROP_RADIUS) * (0.55 + 0.45 * left));
      }
    });
    // always, also without a card that needs them: a pool left out of a frame keeps what it drew last (rims of the last run stayed in the field)
    shotEdges.sync(world.shots.filter((sh) => sh.r > 0 && (sh.bead || sh.kind === 'acid' || (sh.rust !== undefined && sh.rust >= 0))), (s, sh) => {
      s.position.set(sh.x, sh.y);
      s.rotation = sh.bead || sh.kind === 'acid' ? 0 : Math.atan2(-sh.vx, sh.vy);
      s.tint = sh.bead || sh.kind === 'acid' ? BEAD_EDGE : CLOT_EDGE;
      s.scale.set(sh.bead || sh.kind === 'acid' ? ((sh.r / 3.4) * 4.95 + 1.3) / 10 : ((DROP_DRAW_SCALE * sh.r) / BASE_DROP_RADIUS) * (1.05 + 0.08 * (sh.rust ?? 0)));
    });
    drawNewClouds(world, dt);
    extrasView.update(world, dt, boil, cloudSprite.alpha);
    // Whirlwind: smaller and see-through (2026-12-09: drawn as big and bright as the cloud, it drew the eye away from it);
    // the drawn funnel now matches its reach (14 units plus the enemy)
    whirls.sync([...whirlPositions(world), ...world.extra.devils.map((d): [number, number] => [d.x, d.y])], (s, p) => {
      s.position.set(p[0], p[1]);
      s.rotation = Math.sin(world.time * 6) * 0.15;
      s.scale.set(WHIRL_DRAW_SCALE);
      s.alpha = WHIRL_ALPHA;
    });
    // Sun Behind: the sun peeks out at the cloud's edge, the rainbow beam sweeps below
    // the herd shows the sun below its small cloud
    sunSprite.visible = !!world.beam && !flock;
    sunSprite.position.set(world.player.x + 22 * cloudScale(world.player.r), world.player.y - 16 * cloudScale(world.player.r));
    sunSprite.texture = textures.sun[boil];
    sunSprite.scale.set(cloudScale(world.player.r));
    beamLayer.clear();
    teleLayer.clear();
    a11yLayer.clear();
    drawDust(world);
    drawFunnel(world, dt);
    drawMid(world);
    drawFoes(world);
    drawRun(world);
    // accessibility options (plan 09 §8.3): outlines for contrast, symbols for statuses (not colour alone)
    if (a11y.contrast) {
      a11yLayer.circle(world.player.x, world.player.y, world.player.r).stroke({ width: 1.5, color: 0xffffff, alpha: 0.7 });
      for (const sh of world.enemyShots) a11yLayer.circle(sh.x, sh.y, sh.r + 2).stroke({ width: 1.5, color: 0xffffff, alpha: 0.75 });
    }
    if (a11y.markers) {
      for (const e of world.enemies) {
        const y = e.y - e.r - 6;
        if ((e.nass ?? 0) > 0) a11yLayer.poly([e.x - 9, y + 4, e.x - 6, y - 3, e.x - 3, y + 4]).fill({ color: 0x86b8ff });
        if ((e.chill ?? 0) > 0 || (e.ice ?? 0) > 0) a11yLayer.poly([e.x, y - 3, e.x + 3, y, e.x, y + 3, e.x - 3, y]).fill({ color: 0xffffff });
        if ((e.gust ?? 0) > 0) a11yLayer.moveTo(e.x + 4, y).lineTo(e.x + 11, y).stroke({ width: 2, color: 0xb4b4bc });
      }
    }
    if (world.beam) {
      const { angle, len, x: beamX, y: beamY } = world.beam;
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      const colors = [0xe0524a, 0xe8963a, 0xe8cf48, 0x5fb46a, 0x4a8fd8, 0x7a62d0];
      // the beam fades out smoothly along its length instead of ending abruptly
      const SEGS = 14;
      colors.forEach((c, i) => {
        const o = (i - 2.5) * 2.6;
        const ox = -dy * o;
        const oy = 6 + dx * o;
        for (let k = 0; k < SEGS; k++) {
          const t0 = k / SEGS;
          const t1 = (k + 1) / SEGS;
          // it stays strong for most of its reach, so one sees what it hits (owner, 2026-12-27: it is longer now)
          const fade = 1 - ((t0 + t1) / 2) ** 2;
          beamLayer.moveTo(beamX + dx * len * t0 + ox, beamY + dy * len * t0 + oy).lineTo(beamX + dx * len * t1 + ox, beamY + dy * len * t1 + oy);
          beamLayer.stroke({ width: 2.8, color: c, alpha: 0.72 * fade, cap: 'butt' });
        }
      });
    }
    // Sunshower droplets: small dots in their rainbow colour with a soft halo
    for (const sh of world.shots) {
      if (sh.color === undefined || sh.r <= 0) continue;
      const k = shotFade(sh);
      beamLayer.circle(sh.x, sh.y, 4.5).fill({ color: sh.color, alpha: 0.3 * k });
      beamLayer.circle(sh.x, sh.y, 2.2).fill({ color: sh.color, alpha: k });
    }
    // rainbow cloud: the arc over the cloud in the beams' own bands, red outside, running into the two beams at its feet
    if (world.avatar === 'rainbowCloud' && world.status !== 'dead') {
      const s = cloudScale(world.player.r);
      const cx = world.player.x;
      const cy = world.player.y + BEAM_TWIN_DROP * s;
      const rr = BEAM_TWIN_OFFSET * s;
      arcPath(beamLayer, cx, cy, rr, Math.PI - 0.04, Math.PI * 2 + 0.04).stroke({ width: 9 * BEAM_WIDTH, color: 0xffffff, alpha: 0.14 });
      RAINBOW.forEach((c, k) => {
        const r = rr + (2.5 - k) * 1.7 * BEAM_WIDTH;
        // a hair past the feet, so no seam shows where the beams start
        arcPath(beamLayer, cx, cy, r, Math.PI - 0.04, Math.PI * 2 + 0.04).stroke({ width: 1.9 * BEAM_WIDTH, color: c, alpha: 0.85, cap: 'butt' });
      });
      arcPath(beamLayer, cx, cy, rr, Math.PI - 0.04, Math.PI * 2 + 0.04).stroke({ width: 1.5, color: 0xffffff, alpha: 0.45 });
    }
    // rainbow cloud: the beam, six colour bands side by side with a bright core, ending where it hits; red runs on the
    // outside of both feet like the arc above the cloud, so the left beam's bands are mirrored
    // behind the first enemy each goes on thinner and paler
    for (const [[ax, ay], [bx, by]] of world.rtails) {
      const mirror = ax < world.player.x - 1 ? -1 : 1;
      const len = Math.hypot(bx - ax, by - ay) || 1;
      RAINBOW.forEach((c, k) => {
        const o = mirror * (k - 2.5) * 1.05 * BEAM_WIDTH;
        const ox = (-(by - ay) / len) * o;
        const oy = ((bx - ax) / len) * o;
        beamLayer.moveTo(ax + ox, ay + oy).lineTo(bx + ox, by + oy).stroke({ width: 1.15 * BEAM_WIDTH, color: c, alpha: 0.6, cap: 'butt' });
      });
    }
    for (const pts of world.rbeams) {
      const mirror = pts[0][0] < world.player.x - 1 ? -1 : 1;
      for (let i = 1; i < pts.length; i++) {
        const [ax, ay] = pts[i - 1];
        const [bx, by] = pts[i];
        const len = Math.hypot(bx - ax, by - ay) || 1;
        const nx = -(by - ay) / len;
        const ny = (bx - ax) / len;
        beamLayer.moveTo(ax, ay).lineTo(bx, by).stroke({ width: 9 * BEAM_WIDTH, color: 0xffffff, alpha: 0.14, cap: 'butt' });
        RAINBOW.forEach((c, k) => {
          const o = mirror * (k - 2.5) * 1.7 * BEAM_WIDTH;
          beamLayer.moveTo(ax + nx * o, ay + ny * o).lineTo(bx + nx * o, by + ny * o).stroke({ width: 1.9 * BEAM_WIDTH, color: c, alpha: 0.85, cap: 'butt' });
        });
        beamLayer.moveTo(ax, ay).lineTo(bx, by).stroke({ width: 1.5, color: 0xffffff, alpha: 0.45 });
      }
      const [ex, ey] = pts[pts.length - 1];
      beamLayer.circle(ex, ey, 4).fill({ color: 0xffffff, alpha: 0.5 });
    }
    // glass shard as a magnifying glass: a cone of sunlight from the glass to its focus, faint while it gathers, bright while the focus burns
    for (const e of world.enemies) {
      const g = e.glint;
      const def = ENEMY_DEFS[e.kind].glint;
      if (!g || !def) continue;
      const len = Math.hypot(g.x - e.x, g.y - e.y) || 1;
      const nx = -(g.y - e.y) / len;
      const ny = (g.x - e.x) / len;
      const half = e.r * 1.1;
      const k = g.burning ? 1 : 1 - g.left / def.telegraph;
      const flicker = g.burning ? 0.85 + 0.15 * Math.sin(world.time * 40) : 1;
      // strong colours with a dark amber outline, so the cone stands out on light paper too
      teleLayer.poly([e.x + nx * half, e.y + ny * half, g.x, g.y, e.x - nx * half, e.y - ny * half]).fill({ color: 0xffc23a, alpha: (g.burning ? 0.62 : 0.2 + 0.32 * k) * flicker });
      teleLayer.moveTo(e.x + nx * half, e.y + ny * half).lineTo(g.x, g.y).lineTo(e.x - nx * half, e.y - ny * half);
      teleLayer.stroke({ width: 2, color: 0x8a3c00, alpha: g.burning ? 0.95 : 0.45 + 0.45 * k, join: 'round' });
      // the focus: a dark ring marks where it will burn while a point of light grows hot, then a burning spot of the focus radius
      if (g.burning) {
        teleLayer.circle(g.x, g.y, def.focusR * 1.6 * flicker).fill({ color: 0xff5a10, alpha: 0.45 });
        teleLayer.circle(g.x, g.y, def.focusR).fill({ color: 0xff9a1a, alpha: 0.95 });
        teleLayer.circle(g.x, g.y, def.focusR).stroke({ width: 2, color: 0x8a3c00, alpha: 0.9 });
        teleLayer.circle(g.x, g.y, def.focusR * 0.45).fill({ color: 0xfff6d0, alpha: 1 });
      } else {
        teleLayer.circle(g.x, g.y, def.focusR).stroke({ width: 2, color: 0x8a3c00, alpha: 0.3 + 0.5 * k });
        teleLayer.circle(g.x, g.y, 2 + 4 * k).fill({ color: 0xffa020, alpha: 0.55 + 0.45 * k });
      }
    }
    // the Clear-Cutter's announcements: the blade's dashed line and landing ring, the arc the flames will sweep,
    // and glowing ground where the undergrowth catches fire
    if (world.boss?.kind === 'cutter' && world.boss.down === undefined) {
      const b = world.boss;
      const t = b.cut!.tele;
      const k = t ? 1 - t.left / t.len : 0;
      const pulse = 0.5 + 0.5 * Math.sin(world.time * 20);
      if (t?.attack === 'blade') {
        const p = armAt(b, b.cut!.parts.find((q) => q.id === t.id)!);
        const len = Math.hypot(t.x! - p.x, t.y! - p.y);
        const ux = (t.x! - p.x) / len;
        const uy = (t.y! - p.y) / len;
        for (let d = 20; d < len; d += 16) teleLayer.moveTo(p.x + ux * d, p.y + uy * d).lineTo(p.x + ux * Math.min(len, d + 8), p.y + uy * Math.min(len, d + 8));
        teleLayer.stroke({ width: 3, color: 0x3a4046, alpha: 0.45 + 0.5 * k, cap: 'round' });
        teleLayer.circle(t.x!, t.y!, 20).stroke({ width: 3, color: 0x3a4046, alpha: 0.45 + 0.5 * k });
      } else if (t?.attack === 'sweep') {
        const p = b.cut!.parts.find((q) => q.id === 'burner')!;
        const r = 520;
        const pts = [p.x, p.y - 26];
        for (let i = 0; i <= 12; i++) {
          const a = t.a! - SWEEP_ARC / 2 + (i / 12) * SWEEP_ARC;
          pts.push(p.x + Math.cos(a) * r, p.y - 26 + Math.sin(a) * r);
        }
        // the narrow cone of the coming flame stream fills up and its edges flicker faster towards the end
        teleLayer.poly(pts).fill({ color: 0xff7a1a, alpha: 0.06 + 0.2 * k });
        const edge = 0.35 + 0.45 * k * (0.6 + 0.4 * Math.sin(world.time * (12 + 24 * k)));
        for (const a of [t.a! - SWEEP_ARC / 2, t.a! + SWEEP_ARC / 2]) teleLayer.moveTo(p.x, p.y - 26).lineTo(p.x + Math.cos(a) * r, p.y - 26 + Math.sin(a) * r);
        teleLayer.stroke({ width: 2.5, color: 0xff7a1a, alpha: edge });
      } else if (t?.attack === 'seed') {
        for (let i = -1; i <= 1; i++) teleLayer.ellipse(t.x! + i * 50, FIELD_H - 18, 16, 6).fill({ color: 0xff7a1a, alpha: (0.3 + 0.4 * k) * (0.7 + 0.3 * pulse) });
      }
    }
    // the burning flame fills the whole cone: a sprite in coloured pencil like the forest's other flames (owner
    // 2026-12-13: the hatching drawn by code did not match), swapping its hatching variant with the sprites; it flares up
    // quickly from the nozzle, flickers a little and dies down at the end
    const fl = world.boss?.kind === 'cutter' && world.boss.down === undefined ? world.boss.cut!.sweep : null;
    cutFlame.visible = !!fl && !!textures.cutterFlame;
    if (fl && world.boss) {
      const o = flameAt(world.boss);
      const grow = Math.min(1, fl.t / 0.12);
      cutFlame.texture = textures.cutterFlame[boil];
      cutFlame.position.set(o.x, o.y);
      cutFlame.rotation = fl.a + Math.PI / 2;
      cutFlame.scale.set(0.7 + 0.3 * grow + 0.02 * Math.sin(world.time * 23), (SWEEP_REACH / 520) * grow * (1 + 0.015 * Math.sin(world.time * 17)));
      cutFlame.alpha = 0.9 * Math.min(1, (SWEEP_TIME - fl.t) / 0.25);
    }
    // flowers in bloom: the opened flower fades and sinks, then rests as a spot in the meadow at the field's edge
    blooms.sync(world.bloomFx, (sp, b) => {
      const k = 1 - b.life / BLOOM_TIME;
      // a freed animal swims or flies off (gulls upwards, out of the field), a flower sinks
      if (ANIMALS.includes(b.kind)) sp.position.set(b.x + (b.look % 2 ? 1 : -1) * 20 * k, b.y - (b.kind === 'gull' ? 120 : 50) * k);
      else sp.position.set(b.x, b.y + 30 * k);
      sp.scale.set(ANIMALS.includes(b.kind) ? 1 : 1.1 - 0.5 * k);
      sp.alpha = 1 - k * k;
    });
    // the back row first, so the front row is drawn over it; the order never changes between frames
    meadow.sync((ocean ? [] : world.meadow).map((look, i) => ({ look, i, ...meadowSpot(i) })).sort((a, b) => a.y - b.y || a.x - b.x), (sp, m) => {
      sp.position.set(m.x, m.y);
      sp.scale.set(MEADOW_SCALE);
    });
    // mine: dust streaks blow with a gust; the windsock on the left rim turns and stiffens 1 s ahead of it, the gust
    // swells from there to full strength and dies down to calm
    const gust = mine || hasMod(world, 'foehn') ? world.gust : null;
    const strength = gust ? (gust.tele > 0 ? 0.35 * (1 - gust.tele / WIND_TELE) : gust.left > WIND_LEN / 2 ? 0.35 + 0.65 * windStrength(gust.left) : windStrength(gust.left)) : 0;
    if (gust) {
      vaneDir = gust.dir;
      for (let i = 0; i < 18; i++) {
        const y = ((i * 53 + world.time * 40) % (GROUND_Y - 40)) + 10;
        const x = ((((i * 83 + world.time * 220 * gust.dir * strength) % (FIELD_W + 60)) + FIELD_W + 60) % (FIELD_W + 60)) - 30;
        beamLayer.moveTo(x, y).lineTo(x + gust.dir * (14 + (i % 3) * 8) * strength, y + 1);
      }
      beamLayer.stroke({ width: 1.6, color: 0xe8dcc0, alpha: 0.55 * strength, cap: 'round' });
    }
    if (vaneSock) {
      // calm: the sock hangs down the mast; in the wind it stands out and flutters
      vaneSock.scale.set(vaneDir * (0.7 + 0.3 * strength), 0.85 + 0.15 * strength);
      vaneSock.rotation = vaneDir * ((1 - strength) * 1.25 + Math.sin(world.time * 9) * 0.07 * strength);
    }
    // belts: every lane of the section is there from its start; while one runs its box's gate is open and the cleats move
    const lanes = mine && !world.boss ? lanesOf(world.script) : [];
    for (const l of lanes) {
      const on = world.belts.some((b) => b.x0 === l.x0 && b.y0 === l.y0);
      const len = Math.hypot(l.x1 - l.x0, l.y1 - l.y0);
      const ux = (l.x1 - l.x0) / len;
      const uy = (l.y1 - l.y0) / len;
      const [ax, ay, bx, by] = [l.x0, l.y0 + 12, l.x1, l.y1 + 12];
      beamLayer.moveTo(ax, ay).lineTo(bx, by).stroke({ width: 8, color: 0x2a221c, alpha: on ? 0.9 : 0.7, cap: 'round' });
      beamLayer.moveTo(ax, ay - 3).lineTo(bx, by - 3).stroke({ width: 1.2, color: 0xcfc8bc, alpha: on ? 0.75 : 0.45 });
      for (let d = 10; d < len; d += 22) beamLayer.circle(ax + ux * d, ay + uy * d + 1, 2).fill({ color: 0x8a8278, alpha: 0.8 });
      if (on) {
        for (let d = (world.time * BELT_SPEED) % 14; d < len; d += 14) {
          const x = ax + ux * d;
          const y = ay + uy * d;
          beamLayer.moveTo(x - uy * 3, y + ux * 3 - 3).lineTo(x + uy * 3, y - ux * 3 - 3);
        }
        beamLayer.stroke({ width: 1.4, color: 0xe8dcc0, alpha: 0.6 });
      }
    }
    beltBoxes.sync(lanes.map((lane) => ({ lane, open: world.belts.some((b) => b.x0 === lane.x0 && b.y0 === lane.y0) })), (sp, b) => {
      const dir = b.lane.x1 > b.lane.x0 ? 1 : -1;
      sp.position.set(b.lane.x0 + dir * (BELT_BOX - 14), b.lane.y0 - 6);
      sp.scale.set(dir, 1);
    });
    // each box's signal lamp on the roof: red while the gate is shut, green from 1 s before it opens until it shuts
    lampLayer.clear();
    for (const lane of lanes) {
      const dir = lane.x1 > lane.x0 ? 1 : -1;
      const x = lane.x0 + dir * (BELT_BOX - 14 - 12);
      const y = lane.y0 - 6 - 27;
      const green = beltLampGreen(world, lane);
      const color = green ? 0x5ee05a : 0xff4a3a;
      lampLayer.rect(x - 1, y + 2, 2, 4).fill({ color: 0x2c241c });
      lampLayer.circle(x, y, 7).fill({ color, alpha: 0.28 });
      lampLayer.circle(x, y, 3.6).fill({ color }).stroke({ width: 1.2, color: 0x2c241c });
      lampLayer.circle(x - 1, y - 1.2, 1.1).fill({ color: 0xffffff, alpha: 0.8 });
    }
    // night: stars, searchlight cones, the flash camera's glow and the aurora curtain
    lightLayer.clear();
    if (night) {
      starLayer.clear();
      const progress2 = Math.min(1, (world.section - 1 + world.time / world.length) / SECTION_COUNT);
      const total = world.boss ? 1 : progress2;
      const count = Math.min(DECOR_STARS.length, Math.round(DECOR_STARS.length * Math.min(1, 0.12 + 0.7 * total + world.lit / 70)));
      for (let i = 0; i < count; i++) {
        const [x, y, r] = DECOR_STARS[i];
        // the bright ones with a soft halo, like a star chart
        if (r > 1.5) starLayer.circle(x, y, r * 3.2).fill({ color: 0xdfe6ff, alpha: 0.12 });
        starLayer.circle(x, y, r * (0.85 + 0.15 * Math.sin(world.time * 2 + i))).fill({ color: 0xf4f6ff, alpha: 0.9 });
      }
      // section 5 and the boss: the Milky Way as a band of fine dots
      if (world.section >= SECTION_COUNT) {
        const band = world.boss ? Math.min(1, 0.4 + (world.boss.down ?? 0) / COLLAPSE_TIME) : Math.min(1, world.time / world.length);
        for (let i = 0; i < 90; i++) {
          const u = i / 89;
          const x = -10 + u * (FIELD_W + 20);
          const y = 330 - u * 250 + Math.sin(i * 7.3) * 26;
          starLayer.circle(x + Math.cos(i * 3.1) * 12, y, 0.9 + (i % 3) * 0.4).fill({ color: 0xdfe6ff, alpha: 0.5 * band });
        }
      }
      // the section's constellation: a dotted outline, lit stars, joined by lines when all five are lit; a constellation
      // with its art (real stars, lines, a hatched figure) shows the figure faintly from the start, clearer with every
      // star, and once complete its further stars, golden lines and its name
      const cs = world.stars;
      const done = cs.length > 0 && cs.every((c) => c.lit);
      // a world without stars (the mid-boss wave, owner 2026-12-20/23: the Laser Show) draws no constellation at all:
      // the art's lines point at the section's stars, and drawing them without stars stopped the game every frame
      const art = cs.length > 0 ? CONSTELLATION_ART[world.section - 1] : undefined;
      const litShare = cs.length ? cs.filter((c) => c.lit).length / cs.length : 0;
      figureSprite.visible = !!art && !!textures[art.figure] && !world.boss;
      if (figureSprite.visible) {
        figureSprite.texture = textures[art!.figure!][0];
        // the figure's sprite box starts at its top left corner in field units
        figureSprite.position.set(art!.box[0], art!.box[1]);
        figureSprite.alpha = done ? 0.55 : 0.14 + 0.16 * litShare;
      }
      starLabel.visible = !!art && done && !world.boss;
      if (art && starLabel.visible) {
        starLabel.text = t(`constellations.${CONSTELLATION_NAMES[world.section - 1]}`);
        starLabel.position.set(art.label[0], art.label[1]);
      }
      const pts = art ? [...cs.map((c) => [c.x, c.y] as [number, number]), ...art.extra] : cs.map((c) => [c.x, c.y] as [number, number]);
      const lines = art ? art.lines : cs.slice(1).map((_, i) => [i, i + 1] as [number, number]);
      for (const [i, j] of lines) {
        const [ax, ay] = pts[i];
        const [bx, by] = pts[j];
        if (done) starLayer.moveTo(ax, ay).lineTo(bx, by).stroke({ width: art ? 1.5 : 1.2, color: art ? 0xe0c48a : 0xcfd8ff, alpha: 0.85 });
        else for (let k = 0.1; k < 1; k += 0.16) starLayer.circle(ax + (bx - ax) * k, ay + (by - ay) * k, 0.8).fill({ color: 0xcfd8ff, alpha: 0.28 });
      }
      if (art && done) {
        art.extra.forEach(([x, y], k) => {
          const r = art.size[cs.length + k] ?? 1.2;
          starLayer.circle(x, y, r * 2.6).fill({ color: 0xdfe6ff, alpha: 0.14 });
          starLayer.circle(x, y, r).fill({ color: 0xf6f8ff });
        });
      }
      cs.forEach((c, k) => {
        if (!c.lit) starLayer.circle(c.x, c.y, 2.2).stroke({ width: 1, color: 0xcfd8ff, alpha: 0.4 });
        else {
          const g = art ? (art.size[k] ?? 2) / 2 : 1;
          starLayer.circle(c.x, c.y, 7 * g).fill({ color: 0xdfe6ff, alpha: 0.16 });
          starLayer.poly([c.x, c.y - 6 * g, c.x + 1.8 * g, c.y - 1.8 * g, c.x + 6 * g, c.y, c.x + 1.8 * g, c.y + 1.8 * g, c.x, c.y + 6 * g, c.x - 1.8 * g, c.y + 1.8 * g, c.x - 6 * g, c.y, c.x - 1.8 * g, c.y - 1.8 * g]).fill({ color: 0xffffff });
        }
      });
      // after the Light Eater: the aurora waves over the hill
      if (world.boss && (world.boss.down ?? 0) > 0) {
        const k = Math.min(1, (world.boss.down ?? 0) / COLLAPSE_TIME);
        for (let band = 0; band < 3; band++) {
          for (let x = 0; x <= FIELD_W; x += 12) {
            const y = 120 + band * 26 + Math.sin(x * 0.03 + world.time * 0.8 + band) * 18;
            starLayer.moveTo(x, y).lineTo(x, y + 60 + 20 * Math.sin(x * 0.07 + band));
          }
          starLayer.stroke({ width: 10, color: band === 1 ? 0xa890ff : 0x5fe0a0, alpha: 0.22 * k });
        }
      }
      // searchlight cones: soft, cold white, harmless
      for (const b of beams(world)) {
        const a0 = b.angle - b.half;
        const a1 = b.angle + b.half;
        lightLayer.poly([b.x, b.y, b.x + Math.cos(a0) * 640, b.y + Math.sin(a0) * 640, b.x + Math.cos(a1) * 640, b.y + Math.sin(a1) * 640]).fill({ color: 0xe6ecff, alpha: 0.16 });
        lightLayer.poly([b.x, b.y, b.x + Math.cos(b.angle - b.half * 0.4) * 640, b.y + Math.sin(b.angle - b.half * 0.4) * 640, b.x + Math.cos(b.angle + b.half * 0.4) * 640, b.y + Math.sin(b.angle + b.half * 0.4) * 640]).fill({ color: 0xffffff, alpha: 0.12 });
      }
      // the flash camera charges: a growing white glow
      for (const e of world.enemies) {
        if (e.kind === 'flashCamera' && e.tele !== undefined) {
          const k = 1 - e.tele / (ENEMY_DEFS.flashCamera.telegraph ?? 0.8);
          teleLayer.circle(e.x, e.y, 6 + 22 * k).fill({ color: 0xffffff, alpha: 0.2 + 0.5 * k });
        }
      }
    }
    // the aurora cloud's light curtain, in every campaign (it was drawn only at night: elsewhere enemies burst for no
    // visible reason): it grows out of the cloud and fades out to the sides and the bottom, stronger on light paper
    if (curtain) {
      shineLayer.clear();
      // Überspannung blew: the light is out until the cloud can attack again
      curtain.mesh.visible = world.status !== 'dead' && world.over.short <= 0;
      if (curtain.mesh.visible) {
        const r = curtainRect(world);
        const k = cloudScale(world.player.r);
        curtain.update({ topX: world.player.x, topY: world.player.y + 6 * k, x0: r.x0, x1: r.x1, y1: r.y1, cloudW: CLOUD_WIDTH * k, time: world.time });
        const storm = world.special.active > 0;
        curtain.mesh.alpha = (storm ? 0.75 : 0.55) * (light ? 1.3 : 1) * (0.92 + 0.08 * Math.sin(world.time * 1.7));
        // the longer a target stays inside, the brighter it shines there: a halo and upright rays that grow, steady, no flicker
        const shine = (x: number, y: number, rad: number, s: number) => {
          const g = s / SHINE_TIME;
          if (g < 0.15) return;
          shineLayer.circle(x, y, rad + 16).fill({ color: SHINE_RAYS[0], alpha: 0.1 * g });
          shineLayer.circle(x, y, rad + 8).fill({ color: SHINE_RAYS[0], alpha: 0.18 * g });
          for (let i = -2; i <= 2; i++) {
            const rx = x + (i * (rad + 4)) / 2;
            const half = (rad + 24 - 5 * Math.abs(i)) * (0.5 + 0.5 * g);
            shineLayer.moveTo(rx, y - half).lineTo(rx, y + half).stroke({ width: 2.4, color: SHINE_RAYS[Math.abs(i) % 2], alpha: 0.85 * g, cap: 'round' });
          }
        };
        for (const e of world.enemies) if (e.shine && e.hp > 0) shine(e.x, e.y, e.r, e.shine);
        if (world.bossShine > 0) for (const z of curtainZones(world)) shine(z.x, z.y, z.r, world.bossShine);
      }
    }
    // ocean: the cloud's soft shadow on the water (helps to judge its position)
    if (ocean && world.status !== 'dead') {
      const k = cloudScale(world.player.r);
      beamLayer.ellipse(world.player.x + 8, world.player.y + 26, 30 * k, 10 * k).fill({ color: 0x06201f, alpha: 0.28 });
    }
    // swirl cloud: the rings (white core, light outline, so they stand out on the green-blue sea) and the waterspout
    for (const r of world.rings) {
      const rad = ringRadius(world, r.age);
      // a ring fades over its last 0.4 s and is gone when it stops hurting (before: invisible for its last second)
      const fade = Math.max(0, Math.min(1, (RING_LIFE - r.age) / 0.4));
      beamLayer.ellipse(r.x, r.y, rad, rad * 0.8).stroke({ width: 4.5, color: 0xffffff, alpha: 0.18 * fade });
      beamLayer.ellipse(r.x, r.y, rad, rad * 0.8).stroke({ width: 1.8, color: 0xe8fbff, alpha: 0.9 * fade });
      for (let a = 0; a < 3; a++) {
        const an = world.time * 6 + (a * Math.PI * 2) / 3;
        beamLayer.circle(r.x + Math.cos(an) * rad, r.y + Math.sin(an) * rad * 0.8, 1.8).fill({ color: 0xffffff, alpha: 0.9 * fade });
      }
    }
    if (swirlStorm(world)) {
      const { x, y } = world.player;
      const wob = Math.sin(world.time * 5) * 4;
      beamLayer.poly([x - 8, y + 12, x + 8, y + 12, x + FUNNEL_HALF + wob, FIELD_H, x - FUNNEL_HALF + wob, FIELD_H]).fill({ color: 0xcfeff0, alpha: 0.2 });
      for (let i = 0; i < 6; i++) {
        const yy = y + 20 + ((i * 97 + world.time * 220) % (FIELD_H - y - 20));
        const half = 8 + ((yy - y) / (FIELD_H - y)) * (FUNNEL_HALF - 8);
        beamLayer.moveTo(x - half + wob * (yy / FIELD_H), yy).lineTo(x + half + wob * (yy / FIELD_H), yy + 6).stroke({ width: 1.6, color: 0xffffff, alpha: 0.6 });
      }
    }
    // gondola cables: the line is shown a second before the gondola comes, and stays faintly while it runs
    // (a crop duster's flight line is the same dashed line at its own height); an arrow at the edge shows the side it comes from
    for (const c of world.cables) {
      const k = 1 - c.left / 1;
      const duster = c.kind === 'cropDuster';
      const color = duster ? 0x5a4a1a : 0x2e3640;
      const y = duster ? c.y : c.y - 28;
      for (let x = 0; x < FIELD_W; x += 14) beamLayer.moveTo(x, y).lineTo(x + 8, y);
      beamLayer.stroke({ width: 1.6, color, alpha: 0.25 + 0.6 * k, cap: 'round' });
      const x0 = c.dir > 0 ? 8 : FIELD_W - 8;
      beamLayer.moveTo(x0, y - 7).lineTo(x0 + c.dir * 9, y).lineTo(x0, y + 7).stroke({ width: 2.4, color, alpha: 0.4 + 0.6 * k, cap: 'round', join: 'round' });
    }
    for (const e of world.enemies) {
      if (!ENEMY_DEFS[e.kind].cable || e.kind === 'cropDuster') continue;
      const hang = e.kind === 'cabin' ? 34 : 27;
      beamLayer.moveTo(0, e.y - hang).lineTo(FIELD_W, e.y - hang).stroke({ width: 1, color: 0x2e3640, alpha: 0.4 });
    }
    // weather of the mountains: snow falls in the background (more as the run clears), hail falls once the dragon is down
    if (mountains) {
      const flakes = flakeSprites(Math.round(10 + 40 * progress));
      for (let i = 0; i < flakes.length; i++) {
        if (!flakes[i].visible) break;
        flakes[i].position.set((i * 97 + Math.sin(world.time * 0.7 + i) * 14 + FIELD_W) % FIELD_W, (i * 61 + world.time * (22 + (i % 4) * 8)) % (GROUND_Y + 20));
        flakes[i].scale.set((1 + (i % 3) * 0.45) / 1.9);
        flakes[i].alpha = 0.85;
      }
      const stones = hailSprites(world.boss && world.boss.down !== undefined ? Math.round(70 * collapse) : 0);
      for (let i = 0; i < stones.length && stones[i].visible; i++) {
        stones[i].position.set((i * 53) % FIELD_W, (i * 37 + (world.boss?.down ?? 0) * (240 + (i % 5) * 40)) % (FIELD_H + 30) - 15);
      }
    }
    // Blizzard: white snow drives across the field
    const streaks = streakSprites(world.avatar === 'hailCloud' && world.special.active > 0 ? 46 : 0);
    for (let i = 0; i < streaks.length && streaks[i].visible; i++) {
      const len = 14 + ((i * 7) % 5) * 6;
      const x = ((i * 83 + world.time * (260 + (i % 4) * 60)) % (FIELD_W + 80)) - 40;
      const y = (i * 53 + world.time * 40 * (1 + (i % 3))) % FIELD_H;
      streaks[i].position.set(x + len / 2, y + (len * 0.18) / 2);
      streaks[i].scale.set(len / 32);
      streaks[i].alpha = 0.85;
    }
    // coins: gold discs that spin (they narrow and widen) with a white rim and a twinkle, so they never read as the
    // round orange enemy shots; bigger for more value; they blink out in their last second and a half
    coinLayer.clear();
    for (const c of world.coinDrops) {
      if (c.age > coinLife(world) - 1.5 && Math.floor(c.age * 8) % 2 === 0) continue;
      const rr = c.value > 1 ? 6.2 : 5;
      const phase = c.age * 5 + c.x * 0.1;
      const rx = calm ? rr : rr * Math.max(0.3, Math.abs(Math.cos(phase)));
      coinLayer.ellipse(c.x, c.y, rx + 1.6, rr + 1.6).fill({ color: 0xffffff, alpha: 0.85 });
      coinLayer.ellipse(c.x, c.y, rx, rr).fill(0xffd23a).stroke({ width: 1.2, color: 0x8a5a08 });
      coinLayer.ellipse(c.x - rx * 0.3, c.y - rr * 0.3, rx * 0.3, rr * 0.3).fill({ color: 0xfffbe0, alpha: 0.95 });
      // a four-pointed twinkle at the rim, now and then
      const tw = calm ? 0 : Math.max(0, Math.sin(c.age * 3 + c.x));
      if (tw > 0.6) {
        const s = 2 + 3 * (tw - 0.6) / 0.4;
        const tx = c.x + rr * 0.8;
        const ty = c.y - rr * 0.8;
        coinLayer.poly([tx, ty - s, tx + s * 0.25, ty - s * 0.25, tx + s, ty, tx + s * 0.25, ty + s * 0.25, tx, ty + s, tx - s * 0.25, ty + s * 0.25, tx - s, ty, tx - s * 0.25, ty - s * 0.25]).fill({ color: 0xffffff, alpha: 0.95 });
      }
    }
    // Heat Storm: an ember ring grows and fades where an enemy exploded
    for (const b of world.blasts) {
      const k = 1 - b.life / 0.3;
      beamLayer.circle(b.x, b.y, b.r * (0.5 + 0.5 * k)).fill({ color: 0xff7a2a, alpha: 0.25 * (1 - k) });
      beamLayer.circle(b.x, b.y, b.r * (0.5 + 0.5 * k)).stroke({ width: 2, color: 0xffb060, alpha: 0.8 * (1 - k) });
    }
  });
  // everything is drawn and the scene is built: the loading screen may let the player start
  emit('progress', 1);
  emit('ready');
}

onMounted(() => {
  startField().catch(fail);
});

onBeforeUnmount(() => {
  destroyed = true;
  // "Einfach": a run left after a hit counts as ended there
  recordPending();
  window.removeEventListener('keydown', onKeyDown);
  window.removeEventListener('keyup', onKeyUp);
  window.removeEventListener('blur', onBlur);
  document.removeEventListener('visibilitychange', onHidden);
  screen.orientation?.removeEventListener('change', onBlur);
  rifts?.destroy();
  app?.destroy(true, { children: true });
  app = undefined;
});

window.addEventListener('keydown', onKeyDown);
window.addEventListener('keyup', onKeyUp);
// Keys released while the window is not focused would otherwise stay "held" and keep moving the cloud.
window.addEventListener('blur', onBlur);
// a hidden page or a turned device pauses the run, with "Continue" as the one main action
function onHidden() { if (document.hidden) onBlur(); }
document.addEventListener('visibilitychange', onHidden);
screen.orientation?.addEventListener('change', onBlur);
</script>

<template>
  <div
    ref="host"
    class="playfield"
    :class="{ lefty: controls.leftHanded }"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="onPointerEnd"
    @pointercancel="onPointerEnd"
  >
    <div
      class="sr-only"
      role="status"
      aria-live="polite"
    >
      {{ announce }}
    </div>
    <!-- the mid-boss arrives (plan 12): its title and name for a moment in the upper middle of the field -->
    <div
      v-if="midIntro && midKind"
      class="mid-banner"
      :class="{ forest: forest || prairie, mountains }"
      aria-hidden="true"
    >
      <small>{{ t('mid.title') }}</small>
      <strong>{{ t(`mid.names.${midKind}`) }}</strong>
    </div>
    <div
      class="hud"
      :class="{ forest: forest || prairie, mountains }"
    >
      <div
        class="hud-label"
        :class="{ run: !!runLabel }"
      >
        {{ runLabel ?? (section > SECTION_COUNT ? t('boss') : midWave ? t('mid.title') : t('waveOf', { n: section, total: SECTION_COUNT })) }}<span
          v-if="hard"
          class="hud-hard"
        ><DifficultyBadge
          :level="difficulty"
          :size="14"
        />{{ t(`difficulty.levels.${difficulty}`) }}</span>
      </div>
      <!-- the wave's progress; in the boss fight the boss's health with the marks where its phases start -->
      <div
        class="hud-bar"
        :class="{ boss: bossHp !== null || midHp !== null }"
        role="progressbar"
        aria-valuemin="0"
        aria-valuemax="100"
        :aria-valuenow="Math.round((bossHp ?? midHp ?? wave) * 100)"
        :aria-label="section > SECTION_COUNT ? t('boss') : midWave && midKind ? t('mid.bar', { name: t(`mid.names.${midKind}`) }) : t('waveOf', { n: section, total: SECTION_COUNT })"
      >
        <div
          class="hud-fill"
          :style="{ width: `${Math.round((bossHp ?? midHp ?? wave) * 100)}%` }"
        />
        <template v-if="bossHp !== null">
          <div
            v-for="at in marks"
            :key="at"
            class="hud-mark"
            :style="{ left: `${at * 100}%` }"
          />
        </template>
        <div
          v-else-if="midHp !== null && midKind !== 'ghostNet'"
          class="hud-mark"
          :style="{ left: `${MID_PHASE_AT * 100}%` }"
        />
      </div>
      <div
        v-if="midKind"
        class="hud-mid"
      >
        {{ t(`mid.names.${midKind}`) }}
      </div>
      <div
        class="hud-score"
        :aria-label="t('score', { n: score })"
      >
        {{ score }}
      </div>
      <div
        class="hud-coins"
        :aria-label="t('shop.coins', { n: coins })"
      >
        <span
          class="coin"
          aria-hidden="true"
        />{{ coins }}
      </div>
      <!-- the world tour's weather modifiers of this world (plan 13) -->
      <div
        v-if="run && run.mods.length"
        class="hud-mods"
      >
        <span
          v-for="m in run.mods"
          :key="m"
          class="hud-mod"
          :title="t(`mods.${m}.text`)"
        >{{ t(`mods.${m}.name`) }}</span>
      </div>
      <!-- the Randomizer: how many modifiers hold; the pause menu names them (plan 28) -->
      <div
        v-if="modsOn.length"
        class="hud-mods"
      >
        <span class="hud-mod glitch">{{ t('random.mods', { n: modsOn.length }, modsOn.length) }}</span>
      </div>
      <!-- tornado cloud: the funnel's stages, named and drawn as a funnel; a segment fills while the cloud stands still
           and the top one drains while it moves, gone just as the funnel shrinks (owner, 2026-12-16/17) -->
      <div
        v-if="funnelLevel !== null"
        class="hud-funnel"
        role="meter"
        aria-valuemin="0"
        aria-valuemax="3"
        :aria-valuenow="Math.floor(funnelLevel)"
        :aria-label="t('funnelGauge', { n: Math.floor(funnelLevel) })"
      >
        <svg
          viewBox="0 0 16 16"
          aria-hidden="true"
        ><path d="M2 3h12l-3.4 4-1.6 3.5-.8 3.5H7.8l-.4-3.5L5.6 7Z" /></svg>
        <span aria-hidden="true">{{ t('funnelName') }}</span>
        <span
          class="hud-funnel-segs"
          aria-hidden="true"
        ><span
          v-for="i in 3"
          :key="i"
          class="hud-funnel-seg"
          :class="{ drain: funnelDrain && funnelSeg(i - 1) > 0 && funnelSeg(i - 1) < 1 }"
          :style="{ width: `${(14 + 4 * i)}px` }"
        ><span :style="{ transform: `scaleX(${funnelSeg(i - 1)})` }" /></span></span>
      </div>
      <!-- Blutschnee: the rage in three stages (plan 18); the segment filling pulses, decay drains it -->
      <div
        v-if="rageLevel !== null"
        class="hud-funnel hud-rage"
        role="meter"
        aria-valuemin="0"
        aria-valuemax="3"
        :aria-valuenow="Math.floor(rageLevel)"
        :aria-label="t('rageGauge', { n: Math.floor(rageLevel) })"
      >
        <svg
          viewBox="0 0 16 16"
          aria-hidden="true"
        ><path d="M8 1.5v13M2.4 4.8l11.2 6.4M2.4 11.2l11.2-6.4" /></svg>
        <span aria-hidden="true">{{ t('rageName') }}</span>
        <span
          class="hud-funnel-segs"
          aria-hidden="true"
        ><span
          v-for="i in 3"
          :key="i"
          class="hud-funnel-seg"
          :class="{ drain: rageDrain && rageSeg(i - 1) > 0, filling: rageSeg(i - 1) > 0 && rageSeg(i - 1) < 1 }"
          style="width: 20px"
        ><span :style="{ transform: `scaleX(${rageSeg(i - 1)})` }" /></span></span>
      </div>
      <!-- Tuchfühlung: the damage the near misses add right now (plan 25) -->
      <div
        v-if="closeBonus !== null"
        class="hud-funnel hud-close"
        role="meter"
        aria-valuemin="0"
        aria-valuemax="50"
        :aria-valuenow="closeBonus"
        :aria-label="t('closeGauge', { n: closeBonus })"
      >
        <span aria-hidden="true">{{ t('cards.closeCall.name') }} +{{ closeBonus }} %</span>
      </div>
    </div>
    <div
      v-if="modBanner"
      class="mod-banner"
      role="status"
    >
      <strong>+ {{ t(`random.names.${modBanner}`) }}</strong>
      <span>{{ t('random.untilEnd') }}</span>
    </div>
    <div
      v-if="joy"
      class="joy"
      :style="{ left: `${joy.ox}px`, top: `${joy.oy}px` }"
    >
      <div
        class="joy-knob"
        :style="{ transform: `translate(${knob.x}px, ${knob.y}px)` }"
      />
    </div>
    <button
      v-if="status === 'playing' && !paused"
      class="pause"
      type="button"
      :aria-label="t('pause')"
      @pointerdown.stop
      @click="togglePause"
    >
      ❚❚
    </button>
    <EntryDialog
      v-if="entering"
      :avatar="world.avatar"
      @start="(r) => emit('advance', r)"
      @close="entering = false"
    />
    <!-- the special: a ring fills as it charges; a tap on it (top right, the big one bottom left, the cloud, or Space) starts it -->
    <template v-if="status === 'playing' && !paused && hasSpecial">
      <button
        v-for="place in ['top', 'big']"
        :key="place"
        class="special-btn"
        :class="{ big: place === 'big', ready: charge >= 1, active: stormActive }"
        type="button"
        :disabled="charge < 1"
        :aria-label="t(`specials.${avatar}`)"
        :title="t(`specials.${avatar}`)"
        :style="{ '--charge': `${Math.round(Math.min(1, charge) * 100)}%`, '--left': `${Math.round(specialLeft * 100)}%`, ...(overLeft !== null ? { background: `conic-gradient(var(--hud-boss) ${overLeft * 360}deg, var(--hud-ring) 0)` } : pouchRing ? { background: pouchRing } : {}) }"
        @pointerdown.stop
        @click="triggerSpecial"
      >
        <img
          v-if="specialIcon"
          :src="specialIcon"
          alt=""
        >
        <span
          v-if="charge >= 2 && !pouchRing"
          class="charges"
        >×2</span>
      </button>
    </template>
    <!-- after a pause: the field stays frozen for a moment, a ring runs down around 3 · 2 · 1 -->
    <div
      v-if="resumeLeft > 0 && status === 'playing' && !paused"
      class="resume"
      aria-hidden="true"
    >
      <svg viewBox="0 0 100 100">
        <circle
          class="resume-track"
          cx="50"
          cy="50"
          r="44"
        />
        <circle
          class="resume-ring"
          cx="50"
          cy="50"
          r="44"
          pathLength="1"
          :stroke-dashoffset="1 - resumeRing"
        />
      </svg>
      <span
        :key="resumeCount"
        class="resume-count"
      >{{ resumeCount }}</span>
    </div>
    <SwapPanel
      v-if="swapping !== null && shop?.offers[swapping]"
      :card="shop.offers[swapping]!"
      :price="price(shop.offers[swapping]!)"
      :choices="swapsFor(shop.offers[swapping]!, coins)"
      :levels="ownedLevels"
      :avatar="world.avatar"
      @swap="swapOffer"
      @close="swapping = null"
    />
    <UpgradesPanel
      v-if="showUpgrades && ((paused && status === 'playing') || (status === 'cleared' && shop))"
      :levels="ownedLevels"
      :avatar="world.avatar"
      :run="!!run"
      :places="status === 'cleared' && shop ? places : null"
      @sell="sellCard"
      @close="showUpgrades = false"
    />
    <div
      v-if="paused && status === 'playing'"
      class="overlay"
      role="dialog"
      aria-modal="true"
      @pointerdown.stop
    >
      <h2>{{ t('paused') }}</h2>
      <details
        v-if="modsOn.length"
        class="mod-list"
      >
        <summary>{{ t('random.mods', { n: modsOn.length }, modsOn.length) }}</summary>
        <ul>
          <li
            v-for="m in modsOn"
            :key="m"
          >
            <ModIcon :id="m" />
            <span><strong>{{ t(`random.names.${m}`) }}</strong> {{ t(`random.texts.${m}`) }}</span>
          </li>
        </ul>
      </details>
      <button
        class="primary"
        type="button"
        @click="paused = false"
      >
        <MenuIcon name="play" />
        {{ t('resume') }}
      </button>
      <button
        type="button"
        @click="showUpgrades = true"
      >
        <MenuIcon name="cards" />
        {{ t('upgrades.open') }}
      </button>
      <button
        type="button"
        @click="emit('exit')"
      >
        <MenuIcon name="home" />
        {{ t('back') }}
      </button>
    </div>
    <RunStatsPanel
      v-else-if="showStats && runLog"
      :log="runLog"
      @close="showStats = false"
    />
    <!-- the Randomizer is won (plan 28): the entry comes back -->
    <div
      v-else-if="runEnd?.kind === 'randomDone'"
      class="overlay run-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="random-won-title"
      @pointerdown.stop
    >
      <h2 id="random-won-title">
        {{ runEndTitle }}
      </h2>
      <p class="earned">
        <DieIcon :size="26" />{{ t('random.back', { n: ENTRY }) }}
      </p>
      <p>{{ t('random.doneBy', { cloud: t(`avatars.${world.avatar}`) }) }}</p>
      <AchievementStrip
        v-if="achNews"
        :news="achNews"
      />
      <p>{{ t('kills', { n: kills }) }} · {{ t('score', { n: score }) }}</p>
      <button
        class="primary"
        type="button"
        @click="newRunOfMode"
      >
        <MenuIcon name="retry" />
        {{ t('newRun') }}
      </button>
      <button
        type="button"
        class="share-btn"
        :disabled="sharing"
        @click="shareRun"
      >
        <ShareIcon />
        {{ t('share.button') }}
      </button>
      <p
        v-if="shareNote"
        class="share-note"
        role="status"
      >
        {{ shareNote }}
      </p>
      <button
        type="button"
        @click="emit('exit')"
      >
        <MenuIcon name="home" />
        {{ t('back') }}
      </button>
    </div>
    <!-- a run's world or fight is won (plans 13, 14): the next one, or the end of a lap or pass with "go on" or "stop" -->
    <div
      v-else-if="runEnd"
      class="overlay run-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="run-end-title"
      @pointerdown.stop
    >
      <h2 id="run-end-title">
        {{ runEndTitle }}
      </h2>
      <AchievementStrip
        v-if="achNews"
        :news="achNews"
      />
      <p>{{ t('kills', { n: kills }) }} · {{ t('score', { n: score }) }}</p>
      <p v-if="run?.mode === 'rush'">
        {{ t('run.fightTime', { time: clock(runEnd.time) }) }}<template v-if="runEnd.bonus">
          · {{ t('run.timeBonus', { n: runEnd.bonus }) }}
        </template>
      </p>
      <p>
        {{ t('run.reward', { n: runReward }) }}
      </p>
      <p
        v-if="runEnd.kind === 'rushDone' && run?.round === 1"
        class="opened"
      >
        {{ t('run.passTime', { time: clock(run.time + runEnd.time) }) }}
      </p>
      <p
        v-if="runEnd.kind === 'fight' || runEnd.kind === 'world'"
        class="next-up"
      >
        <strong>{{ nextUp }}</strong>
      </p>
      <p
        v-if="runEnd.next.mods.length && runEnd.kind !== 'rushDone'"
        class="next-mods"
      >
        {{ t('run.weather', { list: runEnd.next.mods.map((m) => t(`mods.${m}.name`)).join(', ') }) }}
      </p>
      <button
        class="primary"
        type="button"
        @click="goOn"
      >
        <MenuIcon name="next" />
        {{ runEnd.kind === 'rushDone' ? t('run.nextPass', { n: runEnd.next.round }) : runEnd.kind === 'tourDone' ? t('run.nextLap', { n: runEnd.next.round }) : t('run.goOn') }}
      </button>
      <button
        v-if="runEnd.kind === 'rushDone' || runEnd.kind === 'tourDone'"
        type="button"
        class="share-btn"
        :disabled="sharing"
        @click="shareRun"
      >
        <ShareIcon />
        {{ t('share.button') }}
      </button>
      <p
        v-if="shareNote"
        class="share-note"
        role="status"
      >
        {{ shareNote }}
      </p>
      <button
        v-if="runEnd.kind === 'rushDone' || runEnd.kind === 'tourDone'"
        type="button"
        @click="stopRun"
      >
        <MenuIcon name="home" />
        {{ t('run.stop') }}
      </button>
    </div>
    <div
      v-else-if="status === 'dead'"
      class="overlay"
      role="dialog"
      aria-modal="true"
      @pointerdown.stop
    >
      <h2>{{ canRetryWave ? t('hitTaken') : t('runEnded') }}</h2>
      <AchievementStrip
        v-if="achNews"
        :news="achNews"
      />
      <p v-if="runLabel">
        {{ t('run.reached', { at: runLabel }) }}
      </p>
      <p>{{ t('kills', { n: kills }) }} · {{ t('score', { n: score }) }}</p>
      <p v-if="run && coinBonus">
        {{ t('run.coinPoints', { coins: coinBonus / COIN_POINTS, n: coinBonus }) }}
      </p>
      <p v-if="hard">
        {{ t(extreme ? 'difficulty.onExtreme' : 'difficulty.onHard') }}
      </p>
      <p v-if="easy">
        {{ t('difficulty.onEasy') }}
      </p>
      <button
        v-if="canRetryWave"
        class="primary"
        type="button"
        @click="retryWave"
      >
        <MenuIcon name="retry" />
        {{ section > SECTION_COUNT ? t('retryBoss') : t('retryWave', { n: section }) }}
      </button>
      <button
        :class="{ primary: !canRetryWave }"
        type="button"
        @click="run ? newRunOfMode() : restart()"
      >
        <MenuIcon :name="canRetryWave ? 'restart' : 'retry'" />
        {{ canRetryWave ? t('newRun') : t('retry') }}
      </button>
      <button
        v-if="run"
        type="button"
        class="share-btn"
        :disabled="sharing"
        @click="shareRun"
      >
        <ShareIcon />
        {{ t('share.button') }}
      </button>
      <button
        v-if="runLog"
        type="button"
        @click="showStats = true"
      >
        <MenuIcon name="stats" />
        {{ t('stats.open') }}
      </button>
      <button
        type="button"
        @click="emit('exit')"
      >
        <MenuIcon name="home" />
        {{ t('back') }}
      </button>
    </div>
    <div
      v-else-if="status === 'won'"
      class="overlay"
      role="dialog"
      aria-modal="true"
      @pointerdown.stop
    >
      <h2>{{ t('bossDefeated') }}</h2>
      <AchievementStrip
        v-if="achNews"
        :news="achNews"
      />
      <figure
        v-if="newUnlock"
        class="unlock"
      >
        <img
          :src="spriteUrl(newUnlock)"
          alt=""
          width="264"
          height="192"
        >
        <figcaption>{{ t(`${newUnlock}Unlocked`) }}</figcaption>
      </figure>
      <p>{{ t('kills', { n: kills }) }} · {{ t('score', { n: score }) }}</p>
      <p
        v-if="earned"
        class="earned"
      >
        <DieIcon :size="26" />{{ t('random.earned', { n: earned }, earned) }}
      </p>
      <p v-if="hard">
        {{ t(extreme ? 'difficulty.onExtreme' : 'difficulty.onHard') }}
      </p>
      <p
        v-if="opened"
        class="opened"
      >
        {{ t(`difficulty.opened.${opened}`) }}
      </p>
      <button
        class="primary"
        type="button"
        @click="restart"
      >
        <MenuIcon name="retry" />
        {{ t('retry') }}
      </button>
      <button
        type="button"
        class="share-btn"
        :disabled="sharing"
        @click="shareWin"
      >
        <ShareIcon />
        {{ t('share.button') }}
      </button>
      <p
        v-if="shareNote"
        class="share-note"
        role="status"
      >
        {{ shareNote }}
      </p>
      <button
        v-if="runLog"
        type="button"
        @click="showStats = true"
      >
        <MenuIcon name="stats" />
        {{ t('stats.open') }}
      </button>
      <button
        type="button"
        @click="emit('exit')"
      >
        <MenuIcon name="home" />
        {{ t('back') }}
      </button>
    </div>
    <!-- the shop between the sections (plan 02 §9): buy any number, lock offers, reroll the rest -->
    <HerdPick
      v-else-if="herdOffer"
      :offer="herdOffer"
      :run="!!run"
      @pick="pickHerd"
    />
    <div
      v-else-if="status === 'cleared' && shop"
      class="overlay shop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shop-title"
      @pointerdown.stop
    >
      <h2 id="shop-title">
        {{ shopTitle }}
      </h2>
      <p
        v-if="shopAhead"
        class="boss-ahead"
      >
        {{ shopAhead }}
      </p>
      <p
        v-if="refilled"
        class="refilled"
        role="status"
      >
        {{ t('shop.refilled') }}
      </p>
      <p
        class="purse"
        role="status"
      >
        <span
          class="coin"
          aria-hidden="true"
        />{{ t('shop.coins', { n: coins }) }}<template v-if="places">
          · {{ t('shop.places', places) }}
        </template>
      </p>
      <button
        type="button"
        class="owned-btn"
        @click="showUpgrades = true"
      >
        <MenuIcon name="cards" />
        {{ t('upgrades.open') }}
      </button>
      <!-- four tiles of one size (2026-12-09): name, a short text, level and price; the whole text and the synergies in an overlay -->
      <div class="offers">
        <div
          v-for="(card, i) in shop.offers"
          :key="card ? card.id : `sold${i}`"
          class="offer"
        >
          <button
            v-if="card"
            class="tile"
            :class="[card.category, card.rarity, { dear: !buyable(card) }]"
            type="button"
            :disabled="!buyable(card)"
            @click="buyOffer(i)"
          >
            <span class="band">{{ t(`rarity.${card.rarity}`) }}</span>
            <span
              v-if="!takeable(card)"
              class="no-slot"
            >{{ swapsFor(card).length ? t('shop.swap') : blocked(card) }}</span>
            <span class="picture"><CardIcon :markup="iconOf(card)" /></span>
            <span class="cat">{{ t(`glossary.cat.${card.category}.name`) }}</span>
            <strong>{{ t(`cards.${card.id}.name`) }}</strong>
            <span class="desc">{{ cardText(card, 'desc') }}</span>
            <em
              v-if="synergiesFor(card).length"
              class="synergy"
            >★ {{ t('shop.synergy') }}</em>
            <span class="foot">
              <span
                class="pips"
                role="img"
                :aria-label="t('level', { n: (world.levels[card.id] ?? 0) + 1, max: card.max })"
              ><i
                v-for="(on, n) in pips(card)"
                :key="n"
                :class="{ on }"
              /></span>
              <b class="price"><span
                class="coin"
                aria-hidden="true"
              />{{ t('shop.price', { n: price(card) }) }}</b>
            </span>
          </button>
          <div
            v-else
            class="tile sold"
          >
            {{ shop.sold?.[i] ? t('shop.sold') : t('shop.empty') }}
          </div>
          <button
            v-if="card"
            class="info"
            type="button"
            :aria-label="t('shop.details', { name: t(`cards.${card.id}.name`) })"
            @click="detail = card"
          >
            i
          </button>
          <button
            v-if="card"
            class="lock"
            :class="{ on: shop.locked[i] }"
            type="button"
            :aria-pressed="shop.locked[i]"
            :aria-label="t('shop.lock', { name: t(`cards.${card.id}.name`) })"
            :title="t('shop.lockHint')"
            @click="lockOffer(i)"
          >
            <LockIcon :shut="shop.locked[i]" />
          </button>
        </div>
      </div>
      <div
        v-if="detail"
        class="detail"
        role="dialog"
        aria-modal="true"
        :aria-label="t(`cards.${detail.id}.name`)"
        @click.self="detail = null"
      >
        <div
          class="card"
          :class="[detail.category, detail.rarity]"
        >
          <div class="head">
            <span class="big-icon"><CardIcon :markup="iconOf(detail)" /></span>
            <strong>{{ t(`cards.${detail.id}.name`) }}</strong>
          </div>
          <span>{{ cardText(detail, 'more') }}</span>
          <ol class="levels">
            <li
              v-for="(line, n) in levelLines(detail)"
              :key="n"
              :class="{ owned: n < (world.levels[detail.id] ?? 0), next: n === (world.levels[detail.id] ?? 0) }"
            >
              {{ t('shop.levelLine', { n: n + 1, text: line }) }}
            </li>
          </ol>
          <p
            v-for="c in [collectLine('card', detail.id)].filter((x) => !!x)"
            :key="c.text"
            class="collect"
            :class="{ has: c.has }"
          >
            {{ c.text }}
          </p>
          <p
            v-if="goesWith(detail).length"
            class="partners"
          >
            {{ goesWith(detail).length > 1 ? t('shop.goesWith2', { a: goesWith(detail)[0], b: goesWith(detail)[1] }) : t('shop.goesWith', { a: goesWith(detail)[0] }) }}
          </p>
          <div
            v-for="r in recipesOf(detail)"
            :key="r.id"
            class="recipe"
            :class="{ fresh: r.fresh }"
          >
            <span class="r-icon"><CardIcon :markup="r.left" /></span>
            <span aria-hidden="true">+</span>
            <span class="r-icon"><CardIcon :markup="iconOf(detail)" /></span>
            <p>
              <b>{{ t('shop.synergyName', { name: t(`synergies.${r.id}.name`) }) }}</b>
              {{ t(`synergies.${r.id}.desc`) }}
              <span
                v-for="c in [collectLine('synergy', r.id)].filter((x) => !!x)"
                :key="c.text"
                class="collect"
                :class="{ has: c.has }"
              >{{ c.text }}</span>
            </p>
          </div>
          <small><span
            class="pips"
            aria-hidden="true"
          ><i
            v-for="(on, n) in pips(detail)"
            :key="n"
            :class="{ on }"
          /></span> {{ t(`glossary.cat.${detail.category}.name`) }} · {{ t(`rarity.${detail.rarity}`) }} · {{ t('shop.price', { n: price(detail) }) }}</small>
          <button
            type="button"
            @click="detail = null"
          >
            {{ t('shop.close') }}
          </button>
        </div>
      </div>
      <div class="shop-actions">
        <button
          type="button"
          class="reroll"
          :disabled="rerollNow > coins || shop.offers.every((c, i) => c && shop!.locked[i])"
          :aria-label="freeLeft ? t('shop.rerollFree', { n: freeLeft }) : t('shop.rerollFor', { n: rerollNow })"
          @click="rerollShop"
        >
          <svg
            viewBox="0 0 32 24"
            aria-hidden="true"
            class="dice"
          ><rect
            x="2"
            y="5"
            width="15"
            height="15"
            rx="3.5"
            transform="rotate(-12 9.5 12.5)"
          /><rect
            x="14"
            y="3"
            width="15"
            height="15"
            rx="3.5"
            transform="rotate(10 21.5 10.5)"
          /><circle
            cx="6.5"
            cy="9.5"
            r="1.4"
          /><circle
            cx="12.5"
            cy="15.5"
            r="1.4"
          /><circle
            cx="9.5"
            cy="12.5"
            r="1.4"
          /><circle
            cx="18.5"
            cy="7"
            r="1.4"
          /><circle
            cx="24.5"
            cy="8"
            r="1.4"
          /><circle
            cx="18"
            cy="13"
            r="1.4"
          /><circle
            cx="24"
            cy="14"
            r="1.4"
          /></svg>
          <span>{{ t('shop.reroll') }}</span>
          <b
            v-if="freeLeft"
            class="cost free"
          >{{ t('shop.free', { n: freeLeft }) }}</b>
          <b
            v-else
            class="cost"
          ><span
            class="coin"
            aria-hidden="true"
          />{{ rerollNow }}</b>
        </button>
        <button
          class="primary"
          type="button"
          @click="leaveShop"
        >
          <MenuIcon :name="toBoss ? 'boss' : 'next'" />
          {{ leaveLabel }}
        </button>
      </div>
    </div>
    <div
      v-else-if="status === 'cleared'"
      class="overlay"
      role="dialog"
      aria-modal="true"
      @pointerdown.stop
    >
      <h2>
        {{ t('bossTestPick', { n: testStep + 1, total: TEST_PICKS.length }) }}
      </h2>
      <p>{{ t('pickCard') }}</p>
      <button
        v-for="card in offer"
        :key="card.id"
        class="card"
        :class="[card.category, card.rarity]"
        type="button"
        @click="pickCard(card.id)"
      >
        <span class="picture"><CardIcon :markup="iconOf(card)" /></span>
        <strong>{{ t(`cards.${card.id}.name`) }}</strong>
        <span>{{ cardText(card, 'desc') }}</span>
        <em
          v-for="s in synergiesFor(card)"
          :key="s"
          class="synergy"
        >{{ t('completesSynergy', { name: t(`synergies.${s}.name`) }) }}</em>
        <small><span
          class="pips"
          role="img"
          :aria-label="t('level', { n: (world.levels[card.id] ?? 0) + 1, max: card.max })"
        ><i
          v-for="(on, n) in pips(card)"
          :key="n"
          :class="{ on }"
        /></span> {{ t(`rarity.${card.rarity}`) }}</small>
      </button>
    </div>
  </div>
</template>

<style scoped>
/* every value comes from src/theme.css: menus and overlays use the themed tokens, what sits on the play field
   (HUD, special button, joystick) the fixed game-field tokens */
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.playfield { position: absolute; inset: 0; touch-action: none; user-select: none; }
.playfield :deep(canvas) { display: block; }
.pause { position: absolute; top: calc(10px + env(safe-area-inset-top)); right: calc(72px + env(safe-area-inset-right)); z-index: 1; min-width: 44px; min-height: 44px; padding: 0 10px; opacity: .85;
  background: var(--hud-button); color: var(--hud-ink); border-color: var(--hud-mark); }
.hud { position: absolute; top: calc(8px + env(safe-area-inset-top)); left: calc(12px + env(safe-area-inset-left)); z-index: 1; width: min(42vw, 170px); pointer-events: none; font-weight: bold; text-align: left; color: var(--hud-ink); }
.hud-label { font-size: .85rem; display: flex; align-items: center; gap: 6px; white-space: nowrap; }
/* on "Schwer" the HUD says so next to the wave, with the badge of the difficulty */
.hud-hard { display: inline-flex; align-items: center; gap: 3px; }
.hud-bar { position: relative; height: 8px; margin: 3px 0 4px; border-radius: 4px; background: var(--hud-shade); }
.hud-fill { height: 100%; border-radius: 4px; background: var(--hud-fill); transition: width .2s linear; }
.hud-bar.boss .hud-fill { background: var(--hud-boss); }
.hud-mark { position: absolute; top: -2px; bottom: -2px; width: 2px; margin-left: -1px; background: var(--hud-mark); }
/* the running mid-boss's name under its bar, and the banner when it arrives */
.hud-mid { font-size: .75rem; margin: -2px 0 3px; white-space: nowrap; }
/* a run's label (plans 13, 14) is longer: it may wrap */
.hud-label.run { font-size: .75rem; white-space: normal; line-height: 1.2; }
.hud-mods { display: flex; flex-wrap: wrap; gap: 3px; margin-top: 3px; }
.hud-mod.glitch { background: var(--die-ink); color: var(--die); font-weight: 600; }
.mod-banner { position: absolute; z-index: 3; top: 22%; left: 50%; transform: translateX(-50%); display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 8px 18px;
  width: max-content; max-width: 88%; box-sizing: border-box; border-radius: var(--r-card); background: var(--die-ink); color: var(--hud-ink); text-align: center; pointer-events: none; }
.mod-banner strong { font-family: var(--font-display); font-size: 1.3rem; font-weight: 600; color: var(--die); }
.mod-banner span { font-size: var(--fs-small); }
.earned { display: flex; align-items: center; justify-content: center; gap: 8px; font-weight: 700; }
.mod-list { box-sizing: border-box; width: min(100%, 22rem); padding-inline: var(--sp-4); text-align: left; }
.mod-list summary { cursor: pointer; text-align: center; min-height: 44px; line-height: 44px; }
.mod-list ul { list-style: none; margin: 0; padding: 0; max-height: 38vh; overflow-y: auto; display: flex; flex-direction: column; gap: 8px; font-size: var(--fs-small); }
@media (max-height: 480px) { .mod-list ul { max-height: 22vh; } .overlay:has(> .mod-list) { gap: 6px; } }
.mod-list li { display: flex; gap: 10px; align-items: flex-start; }
.hud-mod { font-size: .7rem; padding: 1px 6px; border-radius: var(--r-chip); background: var(--hud-shade); white-space: nowrap; }
.run-end .next-up { font-size: 1.1rem; }
.run-end .next-mods { font-style: italic; }
.mid-banner { position: absolute; top: 30%; left: 50%; transform: translateX(-50%); z-index: 1; pointer-events: none; display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 8px 18px; border-radius: 10px; background: var(--hud-shade); color: var(--hud-ink); font-weight: bold; text-align: center; animation: mid-in .35s ease-out; }
.mid-banner small { font-size: .75rem; text-transform: uppercase; letter-spacing: .08em; }
.mid-banner strong { font-size: 1.35rem; }
.mid-banner.forest { background: var(--hud-paper-shade); color: var(--hud-paper-ink); }
.mid-banner.mountains { background: var(--hud-paper-shade); color: var(--hud-snow-ink); }
@keyframes mid-in { from { opacity: 0; transform: translate(-50%, -8px); } }
@media (prefers-reduced-motion: reduce) { .mid-banner { animation: none; } }
.hud-score { font-size: 1.1rem; font-variant-numeric: tabular-nums; }
.hud-coins { display: flex; align-items: center; gap: 4px; font-variant-numeric: tabular-nums; }
/* the funnel gauge: a funnel sign, its name and one segment per stage, widening like the funnel; the stage that is
   running out while the cloud moves turns the special's yellow (the forest and mountain paper: a darker ochre) */
.hud-funnel { display: flex; align-items: center; gap: 4px; margin-top: 3px; font-size: .8rem; white-space: nowrap; }
.hud-funnel svg { width: 14px; height: 14px; flex: none; fill: currentColor; }
.hud-funnel-segs { display: flex; align-items: center; gap: 3px; margin-left: 2px; }
.hud-funnel-seg { display: block; height: 8px; border-radius: 3px; background: var(--hud-shade); overflow: hidden; }
.hud-funnel-seg > span { display: block; height: 100%; background: var(--hud-fill); transform-origin: 0 50%; }
.hud-funnel-seg.drain > span { background: var(--hud-active); }
.hud-rage svg path { fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; }
.hud-rage .hud-funnel-seg > span, .hud.forest .hud-rage .hud-funnel-seg > span, .hud.mountains .hud-rage .hud-funnel-seg > span { background: var(--hud-boss); }
.hud-rage .hud-funnel-seg.filling > span { animation: rage-pulse .8s ease-in-out infinite alternate; }
@keyframes rage-pulse { from { opacity: .65; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .hud-rage .hud-funnel-seg.filling > span { animation: none; } }
.hud-close { font-variant-numeric: tabular-nums; }
.lefty .hud-funnel { justify-content: flex-end; }
.hud.forest .hud-funnel-seg, .hud.mountains .hud-funnel-seg { background: var(--hud-paper-shade); }
.hud.forest .hud-funnel-seg > span, .hud.mountains .hud-funnel-seg > span { background: var(--hud-paper-fill); }
.hud.forest .hud-funnel-seg.drain > span, .hud.mountains .hud-funnel-seg.drain > span { background: var(--hud-paper-active); }
.hud.forest .hud-bar, .hud.mountains .hud-bar { background: var(--hud-paper-shade); }
.hud.forest .hud-fill, .hud.mountains .hud-fill { background: var(--hud-paper-fill); }
.hud.forest { color: var(--hud-paper-ink); text-shadow: 0 0 4px var(--hud-paper-glow), 0 0 2px var(--hud-paper-glow); }
.hud.mountains { color: var(--hud-snow-ink); text-shadow: 0 0 4px var(--hud-snow-glow), 0 0 2px var(--hud-snow-glow); }
.coin { display: inline-block; width: .8em; height: .8em; margin-right: 4px; border-radius: 50%; background: radial-gradient(circle at 35% 35%, var(--coin-hi) 0 18%, var(--coin) 22%); border: 1px solid var(--coin-edge); vertical-align: -0.05em; }

/* overlays over the field: pause, shop, won and lost */
.overlay { position: absolute; inset: 0; z-index: 2; display: flex; flex-direction: column; align-items: center;
  justify-content: center; gap: var(--sp-3); background: var(--scrim); color: var(--ink); animation: fade-in var(--t-overlay) ease-out;
  /* the app runs full screen: keep the content clear of a camera cutout and the rounded corners (owner, 2026-12-15:
     the shop was cut by the punch hole of a Galaxy S21 FE) */
  box-sizing: border-box; padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left); }
.overlay h2 { font-size: var(--fs-title); }
/* the countdown after a pause: over the field, it lets every touch through */
.resume { position: absolute; left: 50%; top: 50%; z-index: 1; width: 128px; height: 128px; margin: -64px 0 0 -64px;
  display: grid; place-items: center; pointer-events: none; border-radius: 50%; background: var(--scrim); }
.resume svg { position: absolute; inset: 0; width: 100%; height: 100%; transform: rotate(-90deg); }
.resume circle { fill: none; stroke-width: 7; }
.resume-track { stroke: var(--hud-shade); }
.resume-ring { stroke: var(--hud-fill); stroke-linecap: round; stroke-dasharray: 1; }
.resume-count { position: relative; font-size: 3.4rem; font-weight: bold; color: var(--ink); font-variant-numeric: tabular-nums;
  animation: resume-pop .5s ease-out; }
@keyframes resume-pop { from { transform: scale(1.5); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .resume-count { animation: none; } }
.overlay h2, .overlay p { margin: 0; }
@keyframes fade-in { from { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .overlay { animation: none; } }
.unlock { margin: 0; display: flex; flex-direction: column; align-items: center; gap: var(--sp-1); }
.unlock img { width: min(264px, 70vw); height: auto; aspect-ratio: 132 / 96; object-fit: contain; filter: drop-shadow(0 0 12px var(--glow)); }
.unlock figcaption { font-weight: 600; color: var(--accent-ink); }
/* menu buttons with a sign before their text (MenuIcon, ShareIcon) */
button:has(> .menu-ic), .share-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
/* pause and the end of a run: one width for all buttons below each other (owner, 2026-12-25) */
.overlay:not(.shop) > button:has(> .menu-ic), .overlay:not(.shop) > .share-btn { box-sizing: border-box; width: min(300px, calc(100% - 2 * var(--sp-4))); padding-inline: var(--sp-3); }
.share-note { margin: 0; font-size: var(--fs-small); color: var(--accent-ink); }

/* the shop: four tiles of one size; a long text is cut off and the info button shows it whole */
.shop { justify-content: flex-start; overflow-y: auto; gap: var(--sp-2);
  padding: calc(var(--sp-3) + env(safe-area-inset-top)) calc(var(--sp-2) + env(safe-area-inset-right)) calc(var(--sp-4) + env(safe-area-inset-bottom)) calc(var(--sp-2) + env(safe-area-inset-left)); }
.shop .purse { font-size: 1.1rem; font-weight: bold; }
.shop > * { flex: none; }
/* the tiles take the height the screen has (2026-12-10): two rows that grow up to a comfortable size */
.shop > .offers { flex: 1 0 auto; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); grid-auto-rows: minmax(220px, 1fr);
  gap: var(--sp-2); width: min(440px, 100%); max-height: 540px; }
.offer { position: relative; min-height: 0; container-type: size; }
.tile { position: relative; box-sizing: border-box; width: 100%; height: 100%; display: flex; flex-direction: column; gap: 4px; padding: 44px 10px 8px 12px;
  text-align: left; background: var(--surface); border: 2px solid var(--line); border-radius: var(--r-card); box-shadow: var(--shadow); overflow: hidden; }
.tile > * { flex: none; }
.tile .cat { display: flex; align-items: center; gap: 5px; font-size: .75rem; font-weight: 600; letter-spacing: .03em; text-transform: uppercase; color: var(--mute); }
.tile .cat::before { content: ''; width: 10px; height: 10px; border-radius: 2px; background: var(--cat); }
.tile strong { font-size: 1.05rem; line-height: 1.2; overflow-wrap: anywhere; hyphens: auto; display: -webkit-box; -webkit-line-clamp: 2; line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.tile .desc { flex: 0 1 auto; min-height: 0; font-size: var(--fs-small); line-height: 1.3; color: var(--mute); display: -webkit-box; -webkit-line-clamp: 5; line-clamp: 5; -webkit-box-orient: vertical; overflow: hidden; }
/* the short text gets the lines the tile has room for; the name and the foot always stay whole */
@container (max-height: 300px) { .tile .desc { -webkit-line-clamp: 4; line-clamp: 4; } .tile:has(.synergy) .desc { -webkit-line-clamp: 3; line-clamp: 3; } }
@container (max-height: 250px) { .tile .desc { -webkit-line-clamp: 3; line-clamp: 3; } .tile:has(.synergy) .desc { -webkit-line-clamp: 2; line-clamp: 2; } }
.tile .synergy, .card .synergy { font-style: normal; font-size: var(--fs-small); color: var(--success); font-weight: 600; }
.tile .foot { margin-top: auto; display: flex; flex-direction: column; gap: 4px; padding-right: 50px; }
.tile .price, .card .price { font-size: 1rem; color: var(--accent-ink); }
.tile .picture { position: absolute; right: 6px; bottom: 6px; width: 48px; height: 48px; pointer-events: none; }
.tile.sold { padding: 0; display: flex; align-items: center; justify-content: center; text-align: center; color: var(--mute); font-weight: 600; border-style: dashed; box-shadow: none; background: transparent; }
/* level pips: drawn circles of one size, filled up to the level after buying */
.pips { display: inline-flex; gap: 4px; align-items: center; vertical-align: middle; }
.pips i { box-sizing: border-box; width: 10px; height: 10px; border-radius: 50%; border: 2px solid var(--mute); }
.pips i.on { background: var(--ink); border-color: var(--ink); }
/* the rarity is what a tile shows first (2026-12-10): a coloured band across the top with its name, the frame in the
   same colour, thicker on the left edge, and a tinted ground; the category is the square before its name */
.tile .band { position: absolute; top: 0; left: 0; right: 0; height: 40px; box-sizing: border-box; padding: 0 36px 0 38px; display: flex; align-items: center; justify-content: center;
  font-size: var(--fs-small); font-weight: 700; letter-spacing: .02em; background: var(--band-common); color: var(--on-band-common); }
.tile.common { border-color: var(--band-common); }
.tile.rare { background: var(--rare); border: 3px solid var(--band-rare); }
.tile.rare .band { background: var(--band-rare); color: var(--on-band-rare); }
.tile.epic { background: var(--epic); border: 3px solid var(--band-epic); box-shadow: 0 0 14px var(--epic-glow); }
.tile.epic .band { background: var(--band-epic); color: var(--on-band-epic); }
.tile:not(.sold) { border-left-width: 6px; }
.tile.weapon { --cat: var(--cat-weapon); }
.tile.projectile { --cat: var(--cat-projectile); }
.tile.element { --cat: var(--cat-element); }
.tile.special { --cat: var(--cat-special); }
.tile.control { --cat: var(--cat-control); }
.tile.risk { --cat: var(--cat-risk); }
.card.weapon { border-color: var(--cat-weapon); }
.card.projectile { border-color: var(--cat-projectile); }
.card.element { border-color: var(--cat-element); }
.card.special { border-color: var(--cat-special); }
.card.control { border-color: var(--cat-control); }
.card.risk { border-color: var(--cat-risk); }
.card.rare { background: var(--rare); }
.card.epic { background: var(--epic); box-shadow: 0 0 12px var(--epic-glow); }
.tile:disabled { opacity: .6; }
/* a new projectile type once the slots are full: it cannot be bought, a pill says why (2026-12-12) */
.tile .no-slot { align-self: flex-start; padding: 1px 8px; border: 2px solid var(--ink); border-radius: 999px; font-size: .75rem; font-weight: 700; color: var(--ink); }
.offer .info, .offer .lock { position: absolute; top: 5px; z-index: 1; min-height: 0; width: 32px; height: 32px; padding: 0; border-radius: 50%;
  display: flex; align-items: center; justify-content: center; font-size: .85rem; color: var(--ink); background: var(--surface); border: 2px solid var(--ink); }
.offer .info { right: 5px; font-weight: 700; font-style: italic; font-family: Georgia, serif; }
/* the lock sits right of the category stripe; one colour from the theme, filled with the accent when locked */
.offer .lock { left: 10px; }
/* two tiles side by side at 320 px: the rarity's name fits between the round buttons (2026-12-25) */
@container (max-width: 160px) { .tile .band { font-size: .72rem; letter-spacing: 0; } }
.lock.on { background: var(--accent); color: var(--on-accent); border-color: var(--on-accent); box-shadow: 0 0 0 2px var(--accent); }
.detail { position: absolute; inset: 0; z-index: 3; display: flex; align-items: center; justify-content: center; padding: var(--sp-4); background: var(--scrim); }
.detail .card { width: min(340px, 92vw); max-height: 92%; overflow-y: auto; }
.detail .card button { margin-top: var(--sp-2); }
.shop-actions { display: flex; gap: var(--sp-2); width: min(440px, 100%); }
.shop-actions button { flex: 1 1 0; min-width: 0; padding-inline: var(--sp-2); }
.reroll { display: flex; align-items: center; justify-content: center; gap: 6px; padding-inline: var(--sp-2); }
.dice { width: 26px; height: 20px; flex: none; }
.reroll span { line-height: 1.15; }
.dice rect { fill: var(--surface); stroke: currentColor; stroke-width: 1.8; }
.dice circle { fill: currentColor; }
.reroll .cost { display: inline-flex; align-items: center; color: var(--accent-ink); }
.reroll .cost.free { color: var(--success); font-weight: 700; }
.refilled { margin: 0; color: var(--accent-ink); font-weight: 600; }
.shop .boss-ahead { margin: 0; color: var(--accent-ink); font-weight: 600; }
.shop .owned-btn { min-height: 0; padding: 6px var(--sp-3); font-size: var(--fs-small); }

/* the card choice (pick a card) and the detail card */
.card { position: relative; box-sizing: border-box; display: flex; flex-direction: column; gap: var(--sp-1); width: min(300px, 86vw); padding: var(--sp-3) var(--sp-4); text-align: left; background: var(--surface);
  border: 2px solid var(--line); border-radius: var(--r-card); box-shadow: var(--shadow); }
.card span { color: var(--ink); }
.card small { color: var(--mute); }
.card.dear { opacity: .55; }
.card.sold { display: flex; align-items: center; justify-content: center; min-height: 56px; border-style: dashed; color: var(--mute); }
.card:has(.picture) { padding-right: 60px; }
.card .picture { position: absolute; right: 10px; top: 50%; width: 44px; height: 44px; transform: translateY(-50%); pointer-events: none; }
.card .head { display: flex; align-items: center; gap: var(--sp-2); }
.card .big-icon { flex: none; width: 56px; height: 56px; }
.card .levels { margin: 0; padding-left: 0; list-style: none; font-size: var(--fs-small); color: var(--mute); }
.card .levels .owned { color: var(--ink); }
.card .levels .next { color: var(--ink); font-weight: 700; }
.card .partners { margin: 0; font-size: var(--fs-small); color: var(--muted); }
.card .recipe { display: grid; grid-template-columns: 36px auto 36px minmax(0, 1fr); align-items: center; gap: 4px; padding-top: var(--sp-1); border-top: 1px solid var(--line); font-size: var(--fs-small); }
.card .recipe .r-icon { width: 36px; height: 36px; }
.card .recipe p { margin: 0 0 0 4px; }
.card .recipe.fresh b { color: var(--success); }
/* does it still count for a collection achievement? missing stands out, counted steps back */
.card .collect { display: block; margin: 2px 0 0; font-size: var(--fs-small); font-weight: 600; color: var(--accent-ink); }
.card .collect.has { font-weight: 400; color: var(--mute); }

/* on the field: joystick and the special button (a ring fills as it charges) */
.joy { position: absolute; z-index: 1; width: 112px; height: 112px; margin: -56px 0 0 -56px; border-radius: 50%;
  border: 2px solid var(--joy); background: var(--joy-fill); pointer-events: none; }
.joy-knob { position: absolute; left: 36px; top: 36px; width: 40px; height: 40px; border-radius: 50%; background: var(--joy-knob); }
.special-btn { position: absolute; top: calc(6px + env(safe-area-inset-top)); right: calc(10px + env(safe-area-inset-right)); z-index: 1; width: 56px; height: 56px; min-height: 0; padding: 0; border-radius: 50%;
  border: none; background: conic-gradient(var(--hud-active) var(--charge), var(--hud-ring) var(--charge)); opacity: .9; }
.special-btn::before { content: ''; position: absolute; inset: 4px; border-radius: 50%; background: var(--hud-button); }
.special-btn img { position: relative; width: 42px; height: 42px; object-fit: contain; opacity: .45; }
.special-btn:disabled { cursor: default; opacity: .9; }
.special-btn.ready { box-shadow: 0 0 12px var(--glow); opacity: 1; }
.special-btn.ready img, .special-btn.active img { opacity: 1; }
.special-btn.ready::before { background: var(--hud-button-ready); }
.special-btn.active { background: var(--hud-active); }
/* while the special runs the button is filled, and the fill sinks from the top as its time runs out */
.special-btn.active::before { background: linear-gradient(to top, var(--hud-active) var(--left), var(--hud-button) var(--left)); }
.special-btn .charges { position: absolute; right: -4px; bottom: -2px; padding: 0 4px; border-radius: var(--r-chip); background: var(--hud-button); color: var(--hud-ink); font-size: .75em; font-weight: bold; }
/* the big special button bottom left, easy to reach with the thumb; above the safe zone of the home indicator */
.special-btn.big { top: auto; right: auto; bottom: calc(30px + env(safe-area-inset-bottom)); left: 14px; width: 84px; height: 84px; opacity: .75; }
.special-btn.big::before { inset: 6px; }
.special-btn.big img { width: 62px; height: 62px; }
.special-btn.big.ready { opacity: 1; }
/* left-handed: the HUD swaps sides, the buttons come to the left, the big special to the right */
.lefty .hud { left: auto; right: calc(12px + env(safe-area-inset-right)); text-align: right; }
.lefty .hud-coins, .lefty .hud-label { justify-content: flex-end; }
.lefty .pause { right: auto; left: calc(72px + env(safe-area-inset-left)); }
.lefty .special-btn { right: auto; left: calc(10px + env(safe-area-inset-left)); }
.lefty .special-btn.big { left: auto; right: 14px; }
</style>
