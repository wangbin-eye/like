<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { Heart, Sparkles } from '@lucide/vue'
import { daysUntil, useAnniversaries } from '../composables/useAnniversaries'

const { loveDays, sorted, loadAnniversaries } = useAnniversaries()

const counts = computed(() => sorted.value.map(item => ({ ...item, days: daysUntil(item) })))

function label(days: number) {
  if (days === 0) return '就是今天'
  if (days === 1) return '明天'
  return `还有 ${days} 天`
}

onMounted(() => { void loadAnniversaries() })
</script>

<template>
  <section class="ha-card" aria-label="纪念日">
    <header class="ha-head">
      <h2><Heart :size="15" fill="currentColor" /> 纪念日</h2>
      <span>ANNIVERSARY</span>
    </header>

    <div class="ha-hero">
      <p class="ha-hero-kicker">我们在一起</p>
      <p class="ha-hero-days"><b>{{ loveDays }}</b> 天</p>
      <p class="ha-hero-sub">每一秒都算数</p>
    </div>

    <ul class="ha-list">
      <li v-for="item in counts" :key="item.id">
        <span class="ha-dot" aria-hidden="true">✦</span>
        <div class="ha-copy">
          <strong>{{ item.title }}</strong>
          <small>{{ item.eventDate }}</small>
        </div>
        <em :class="{ today: item.days === 0 }">{{ label(item.days) }}</em>
      </li>
      <li v-if="!counts.length" class="ha-empty">
        <Sparkles :size="14" />
        <span>还没有纪念日，先把在一起的那天记下吧</span>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.ha-card{position:relative;border-radius:24px;padding:16px 16px 10px;background:linear-gradient(160deg,#fffdfe,#ffeef6 70%);border:1px solid #ffe3ef;box-shadow:0 12px 30px rgba(206,148,180,.16)}
.ha-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.ha-head h2{display:flex;align-items:center;gap:6px;margin:0;font-size:14.5px;font-weight:900;color:#7a4763}
.ha-head span{font-size:8.5px;letter-spacing:1.6px;color:#c8a6bb;font-weight:700}
.ha-hero{margin-top:12px;padding:12px 14px;border-radius:18px;background:radial-gradient(circle at 88% 12%,rgba(255,255,255,.85),transparent 45%),linear-gradient(135deg,#ffd9ea,#f3e2ff);text-align:center}
.ha-hero-kicker{margin:0;font-size:9.5px;letter-spacing:1.4px;color:#a5698b;font-weight:700}
.ha-hero-days{margin:4px 0 0;font-size:12px;color:#8a466a;font-weight:700}
.ha-hero-days b{font-size:30px;font-weight:900;letter-spacing:-.5px;color:var(--pink,#e25f96);margin:0 3px}
.ha-hero-sub{margin:2px 0 0;font-size:9.5px;color:#ac93a3;letter-spacing:.6px}
.ha-list{list-style:none;margin:10px 0 0;padding:0;display:flex;flex-direction:column}
.ha-list li{display:flex;align-items:center;gap:9px;padding:9px 2px;border-bottom:1px solid rgba(214,160,188,.16)}
.ha-list li:last-child{border-bottom:0}
.ha-dot{color:#eab0cb;font-size:10px}
.ha-copy{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
.ha-copy strong{font-size:12.5px;color:#4c3a48;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ha-copy small{font-size:9.5px;color:#b1a0ac}
.ha-list em{font-style:normal;font-size:10.5px;font-weight:800;color:var(--pink,#c07ba0);white-space:nowrap}
.ha-list em.today{color:#fff;background:#ef7ba9;padding:3px 9px;border-radius:999px}
.ha-empty{gap:7px;color:#b6a3b0;font-size:10.5px}
</style>
