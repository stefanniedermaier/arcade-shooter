<script setup lang="ts">
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { clearLogs, exportLog, loadLogs, summarize, type RunLog } from './runStats';

/** The balancing statistics of a finished test run (plan 09 §13), with JSON export of this run or all kept runs. */
const props = defineProps<{ log: RunLog }>();
const emit = defineEmits<{ (e: 'close'): void }>();
const { t, te } = useI18n();

const sum = computed(() => summarize(props.log));
const kept = ref(loadLogs().length);
const note = ref('');

const pct = (n: number) => `${Math.round(n * 100)} %`;
const num = (n: number) => (Math.round(n * 10) / 10).toLocaleString();
const foe = (id: string) => (te(`foes.${id}.name`) ? t(`foes.${id}.name`) : te(`mid.names.${id}`) ? t(`mid.names.${id}`) : id);
const card = (id: string) => (te(`cards.${id}.name`) ? t(`cards.${id}.name`) : id);
const source = (id: string) => (te(`stats.src.${id}`) ? t(`stats.src.${id}`) : id);
const sectionName = (s: number | 'boss') => (s === 'boss' ? t('stats.boss') : String(s));
const cause = computed(() => {
  const d = props.log.death;
  if (!d) return '';
  const [kind, who] = d.cause.split(':');
  const boss = t(`campaignBosses.${props.log.campaign}`);
  const what = !who || who === '?' ? '' : kind === 'boss' || who === 'boss' ? boss : foe(who);
  return `${t(`stats.cause.${kind}`)}${what ? `: ${what}` : ''} (${t('stats.section')} ${sectionName(d.section)}, ${num(d.time)} s)`;
});
const cards = computed(() => Object.entries(props.log.levels).map(([id, lv]) => `${card(id)} ${lv}`).join(', ') || '–');

function fileName(what: string) {
  const stamp = props.log.startedAt.slice(0, 19).replace(/[:T]/g, '-');
  return `cumulo-${what}-${props.log.campaign}-${stamp}.json`;
}

function download(name: string, data: unknown) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const exportRun = () => download(fileName('run'), exportLog(props.log));
const exportAll = () => download(fileName('runs'), loadLogs());

async function copy() {
  try {
    await navigator.clipboard.writeText(JSON.stringify(exportLog(props.log), null, 2));
    note.value = t('stats.copied');
  } catch {
    note.value = t('stats.copyFailed');
  }
}

function clearAll() {
  clearLogs();
  kept.value = 0;
  note.value = t('stats.cleared');
}
</script>

<template>
  <div
    class="stats"
    role="dialog"
    aria-modal="true"
    aria-labelledby="stats-title"
    @pointerdown.stop
  >
    <div class="body">
      <h2 id="stats-title">
        {{ t('stats.title') }}
      </h2>
      <p class="meta">
        {{ t(`campaigns.${log.campaign}`) }} · {{ t(`avatars.${log.avatar}`) }} · v{{ log.version }}
        <template v-if="log.options.god">
          · {{ t('playtest.god') }}
        </template>
        <template v-if="log.options.charged">
          · {{ t('playtest.charged') }}
        </template>
      </p>

      <dl class="totals">
        <dt>{{ t('stats.result') }}</dt>
        <dd>{{ t(`stats.results.${log.result ?? 'dead'}`) }}</dd>
        <dt>{{ t('stats.time') }}</dt>
        <dd>{{ num(sum.time) }} s</dd>
        <dt>{{ t('stats.damage') }}</dt>
        <dd>{{ num(sum.damage) }}</dd>
        <dt>{{ t('stats.dps') }}</dt>
        <dd>{{ num(sum.dps) }}</dd>
        <dt>{{ t('stats.killsScore') }}</dt>
        <dd>{{ log.kills }} · {{ log.score }}</dd>
        <dt>{{ t('stats.specials') }}</dt>
        <dd>{{ log.specials }}</dd>
        <dt>{{ t('stats.coins') }}</dt>
        <dd>{{ t('stats.coinLine', { dropped: log.coins.dropped, collected: log.coins.collected, expired: log.coins.expired, spent: log.coins.spent }) }}</dd>
        <template v-if="cause">
          <dt>{{ t('stats.death') }}</dt>
          <dd>{{ cause }}</dd>
        </template>
        <dt>{{ t('stats.cards') }}</dt>
        <dd>{{ cards }}</dd>
      </dl>

      <h3>{{ t('stats.sections') }}</h3>
      <div class="scroll">
        <table>
          <thead>
            <tr>
              <th>{{ t('stats.section') }}</th><th>{{ t('stats.time') }}</th><th>{{ t('stats.damage') }}</th><th>{{ t('stats.dps') }}</th><th>{{ t('stats.kills') }}</th><th>{{ t('stats.coinsShort') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="(s, i) in log.sections"
              :key="i"
            >
              <td>{{ sectionName(s.section) }}</td><td>{{ num(s.time) }} s</td><td>{{ num(s.damage) }}</td><td>{{ num(s.dps) }}</td><td>{{ s.kills }}</td><td>{{ s.coinsCollected }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h3>{{ t('stats.sources') }}</h3>
      <div class="scroll">
        <table>
          <thead>
            <tr>
              <th>{{ t('stats.source') }}</th><th>{{ t('stats.damage') }}</th><th>{{ t('stats.share') }}</th><th>{{ t('stats.dps') }}</th><th>{{ t('stats.hits') }}</th><th>{{ t('stats.perHit') }}</th><th>{{ t('stats.empty') }}</th><th>{{ t('stats.overkill') }}</th><th>{{ t('stats.ice') }}</th><th>{{ t('stats.missed') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="s in sum.sources"
              :key="s.id"
            >
              <td>{{ source(s.id) }}</td><td>{{ num(s.damage) }}</td><td>{{ pct(s.share) }}</td><td>{{ num(s.dps) }}</td><td>{{ s.hits }}</td><td>{{ num(s.perHit) }}</td><td>{{ pct(s.emptyShare) }}</td><td>{{ num(s.overkill) }}</td><td>{{ num(s.ice) }}</td><td>{{ s.missed }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h3>{{ t('stats.enemies') }}</h3>
      <div class="scroll">
        <table>
          <thead>
            <tr>
              <th>{{ t('stats.enemy') }}</th><th>{{ t('stats.hp') }}</th><th>{{ t('stats.spawned') }}</th><th>{{ t('stats.killed') }}</th><th>{{ t('stats.saved') }}</th><th>{{ t('stats.escaped') }}</th><th>{{ t('stats.lifeKilled') }}</th><th>{{ t('stats.lifeEscaped') }}</th><th>{{ t('stats.taken') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="e in sum.enemies"
              :key="e.id"
            >
              <td>{{ foe(e.id) }}</td><td>{{ e.hp }}</td><td>{{ e.spawned }}</td><td>{{ e.killed }}</td><td>{{ e.saved }}</td><td>{{ e.escaped }}</td><td>{{ e.killed ? `${num(e.avgLifeKilled)} s` : '–' }}</td><td>{{ e.escaped ? `${num(e.avgLifeEscaped)} s` : '–' }}</td><td>{{ num(e.damageTaken) }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h3>{{ t('stats.cardValues') }}</h3>
      <p
        v-if="sum.cards.length === 0"
      >
        –
      </p>
      <div
        v-else
        class="scroll"
      >
        <table>
          <thead>
            <tr>
              <th>{{ t('stats.card') }}</th><th>{{ t('stats.level') }}</th><th>{{ t('stats.since') }}</th><th>{{ t('stats.held') }}</th><th>{{ t('stats.damage') }}</th><th>{{ t('stats.dpsSince') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="c in sum.cards"
              :key="c.id"
            >
              <td>{{ card(c.id) }}</td><td>{{ c.level }}</td><td>{{ num(c.since) }} s</td><td>{{ num(c.held) }} s</td><td>{{ c.damage === null ? '–' : num(c.damage) }}</td><td>{{ c.dps === null ? '–' : num(c.dps) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="hint">
        {{ t('stats.cardHint') }}
      </p>

      <h3>{{ t('stats.shops') }}</h3>
      <p v-if="log.shops.length === 0">
        –
      </p>
      <ul
        v-else
        class="shops"
      >
        <li
          v-for="(s, i) in log.shops"
          :key="i"
        >
          <strong>{{ t('stats.after', { n: s.after }) }}</strong>
          {{ t('stats.shopLine', { before: s.coinsBefore, after: s.coinsAfter, rerolls: s.rerolls, cost: s.rerollCoins }) }}
          <br>
          {{ s.bought.length ? s.bought.map((b) => `${card(b.id)} → ${b.level} (${t(`rarity.${b.rarity}`)}, ${b.price})`).join(', ') : t('stats.nothingBought') }}
          <template v-if="s.locked.length">
            <br>{{ t('stats.locked') }}: {{ s.locked.map(card).join(', ') }}
          </template>
        </li>
      </ul>
    </div>

    <div class="actions">
      <button
        class="primary"
        type="button"
        @click="exportRun"
      >
        {{ t('stats.exportRun') }}
      </button>
      <button
        type="button"
        @click="copy"
      >
        {{ t('stats.copy') }}
      </button>
      <button
        type="button"
        :disabled="kept === 0"
        @click="exportAll"
      >
        {{ t('stats.exportAll', { n: kept }) }}
      </button>
      <button
        type="button"
        :disabled="kept === 0"
        @click="clearAll"
      >
        {{ t('stats.clear') }}
      </button>
      <button
        type="button"
        @click="emit('close')"
      >
        {{ t('stats.close') }}
      </button>
      <p
        class="note"
        role="status"
      >
        {{ note }}
      </p>
    </div>
  </div>
</template>

<style scoped>
.stats { position: absolute; inset: 0; z-index: 3; display: flex; flex-direction: column; background: var(--bg); color: var(--ink);
  box-sizing: border-box; padding: env(safe-area-inset-top) env(safe-area-inset-right) 0 env(safe-area-inset-left); }
.body { flex: 1; overflow: auto; padding: 12px 14px; font-size: 13px; text-align: left; }
h2, h3 { margin: 10px 0 6px; }
h2 { margin-top: 0; text-align: center; }
.meta { margin: 0 0 8px; opacity: .8; }
.totals { display: grid; grid-template-columns: max-content 1fr; gap: 2px 12px; margin: 0; }
.totals dt { opacity: .7; }
.totals dd { margin: 0; }
.scroll { overflow-x: auto; }
table { border-collapse: collapse; font-variant-numeric: tabular-nums; white-space: nowrap; }
th, td { padding: 2px 8px; text-align: right; border-bottom: 1px solid var(--line); }
th:first-child, td:first-child { text-align: left; }
th { font-weight: 600; opacity: .8; }
.shops { margin: 0; padding-left: 18px; }
.hint { margin: 4px 0 0; opacity: .7; font-size: 12px; }
.shops li { margin-bottom: 6px; }
.actions { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; padding: 10px 12px calc(10px + env(safe-area-inset-bottom));
  border-top: 1px solid var(--line); }
.actions button { padding: 8px 14px; font-size: 14px; }
.note { flex-basis: 100%; margin: 0; min-height: 1.2em; text-align: center; font-size: 13px; opacity: .8; }
</style>
