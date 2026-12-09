<script setup lang="ts">
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";
import Button from "primevue/button"; import Select from "primevue/select"; import Message from "primevue/message";
import type { aggregate } from "../../backend/calculations/statistics";
import type { DayStats } from "../../backend/models/types";
import { useResource } from "../composables/useResource"; import { useFormat } from "../composables/useFormat";
import { daysAgo, today } from "../lib/http";
const props = defineProps<{ overview?: boolean }>(); const { t } = useI18n(); const { number, date, productName } = useFormat();
const from = ref(daysAgo(props.overview ? 6 : 29)); const to = ref(today()); const grouping = ref("daily");
type Metric = "sugar" | "foodEnergy" | "activityEnergy" | "activityMinutes";
const metric = ref<Metric>("sugar"); const keys: Metric[] = ["sugar", "foodEnergy", "activityEnergy", "activityMinutes"];
const units = { sugar: "g", foodEnergy: "kcal", activityEnergy: "kcal", activityMinutes: "min" };
const resource = useResource<ReturnType<typeof aggregate>>(() => `statistics?from=${from.value}&to=${to.value}`);
const days = computed(() => resource.data.value?.daily || []);
const periods = computed(() => grouping.value === "daily" ? days.value : resource.data.value?.weekly || []);
const metrics = computed(() => keys.map(value => ({ label: t(`stats.${value}`), value })));
const groups = computed(() => ["daily", "weekly"].map(value => ({ label: t(`stats.${value}`), value })));
function total(key: Metric) { const values = days.value.map(d => d[key]).filter((v): v is number => v !== null); return values.length ? values.reduce((a, b) => a + b, 0) : null; }
const missing = (day: DayStats) => day.missingSugar + day.missingFoodEnergy + day.missingActivityEnergy;
const max = computed(() => Math.max(1, ...periods.value.map(d => d[metric.value] ?? 0)));
const points = computed(() => periods.value.map((day, i) => ({ value: day[metric.value], x: 50 + i * 720 / Math.max(1, periods.value.length - 1), y: 180 - (day[metric.value] ?? 0) * 150 / max.value })));
const segments = computed(() => {
  const lines: string[] = []; let current: string[] = [];
  for (const point of points.value) { if (point.value === null) { if (current.length) lines.push(current.join(" ")); current = []; } else current.push(`${point.x},${point.y}`); }
  if (current.length) lines.push(current.join(" ")); return lines;
});
</script>
<template>
  <div class="stack"><header class="page-heading"><h1>{{ t(overview ? 'stats.overview' : 'stats.title') }}</h1><p>{{ t('stats.description') }}</p></header>
    <div class="row"><label for="stats-from">{{ t('common.from') }}<input id="stats-from" v-model="from" type="date" min="1900-01-01" max="2100-12-31" required /></label><label for="stats-to">{{ t('common.to') }}<input id="stats-to" v-model="to" type="date" min="1900-01-01" max="2100-12-31" required /></label><Button :label="t('stats.last7')" severity="secondary" @click="from = daysAgo(6); to = today()" /></div>
    <p v-if="resource.loading.value" role="status">{{ t('common.loading') }}</p><Message v-else-if="resource.error.value" severity="error" :closable="false"><div class="row">{{ t(resource.error.value) }}<Button :label="t('common.retry')" severity="secondary" @click="resource.reload" /></div></Message>
    <template v-else-if="resource.data.value"><dl class="metrics"><div v-for="key in keys" :key="key" class="panel"><dt>{{ t(`stats.${key}`) }}</dt><dd>{{ number(total(key), units[key]) }}</dd></div></dl>
      <p v-if="!days.some(d => d.foodCount || d.activityCount)">{{ t('common.empty') }}</p><Message v-if="days.some(d => missing(d))" severity="warn" :closable="false">{{ t('diary.missing') }} {{ t('stats.missing') }}: {{ number(days.reduce((sum, d) => sum + missing(d), 0)) }}</Message>
      <section class="panel stack"><div class="row"><label for="stats-metric">{{ t('stats.metric') }}<Select input-id="stats-metric" :aria-label="t('stats.metric')" v-model="metric" :options="metrics" option-label="label" option-value="value" /></label><label for="stats-group">{{ t('stats.group') }}<Select input-id="stats-group" :aria-label="t('stats.group')" v-model="grouping" :options="groups" option-label="label" option-value="value" /></label></div>
        <svg class="chart" viewBox="0 0 800 220" role="img" :aria-label="t('stats.chart')"><line class="chart-axis" x1="50" y1="180" x2="770" y2="180" /><text class="chart-text" x="0" y="35">{{ number(max) }}</text><text class="chart-text" x="0" y="180">{{ number(0) }}</text><polyline v-for="(segment, i) in segments" :key="i" class="chart-line" :points="segment" /><circle v-for="(point, i) in points.filter(p => p.value !== null)" :key="i" class="chart-point" :cx="point.x" :cy="point.y" r="3" /><text class="chart-text" x="50" y="210">{{ date(periods[0]?.date) }}</text><text class="chart-text" x="770" y="210" text-anchor="end">{{ date(periods.at(-1)?.date) }}</text></svg>
        <p v-if="grouping === 'weekly'" class="hint">{{ t('stats.weekNote') }}</p>
      </section>
      <section class="panel stack"><h2>{{ t('stats.contributors') }}</h2><ol><li v-for="(product, i) in (resource.data.value?.topProducts || [])" :key="i">{{ productName(product) }} - {{ number(product.sugar, 'g') }} <small v-if="product.missing">({{ t('stats.missing') }}: {{ product.missing }})</small></li></ol><p class="hint">{{ t('stats.note') }}</p></section>
      <details class="stack"><summary>{{ t('stats.exact') }}</summary><table class="records-table"><thead><tr><th>{{ t('common.date') }}</th><th v-for="key in keys" :key="key">{{ t(`stats.${key}`) }} ({{ units[key] }})</th><th>{{ t('stats.missing') }}</th></tr></thead><tbody><tr v-for="day in periods" :key="day.date"><th scope="row">{{ date(day.date) }}</th><td v-for="key in keys" :key="key" :data-label="`${t(`stats.${key}`)} (${units[key]})`">{{ number(day[key]) }}</td><td :data-label="t('stats.missing')">{{ number(missing(day)) }}</td></tr></tbody></table></details>
    </template>
  </div>
</template>
