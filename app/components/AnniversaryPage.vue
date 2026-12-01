<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { Heart } from '@lucide/vue'
import { useAnniversaries } from '../composables/useAnniversaries'

const { relationshipStart, loadAnniversaries } = useAnniversaries()

const now = ref(new Date())
let timer: ReturnType<typeof setInterval> | undefined

const startDate = computed(() => {
  const [y, m, d] = (relationshipStart.value || '2025-10-06').split('-').map(Number)
  return new Date(y!, m! - 1, d!, 0, 0, 0)
})

const elapsed = computed(() => {
  const diff = Math.max(0, now.value.getTime() - startDate.value.getTime())
  const totalSeconds = Math.floor(diff / 1000)
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  }
})

const startLabel = computed(() => {
  const d = startDate.value
  return `从 ${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 开始，每分每秒都在继续`
})

onMounted(() => {
  void loadAnniversaries()
  timer = setInterval(() => { now.value = new Date() }, 1000)
})
onBeforeUnmount(() => { if (timer) clearInterval(timer) })
</script>

<template>
  <main class="main-content an-page">
    <header class="an-head">
      <p class="an-kicker">SPECIAL DAYS</p>
      <h1>我们的纪念日</h1>
      <p class="an-sub">记住重要的日子，也期待下一次共同庆祝。</p>
    </header>

    <section class="an-hero" aria-label="在一起的时间">
      <p class="an-hero-title"><Heart :size="14" fill="currentColor" /> 我们在一起</p>
      <div class="an-units">
        <div class="an-unit"><b>{{ elapsed.days }}</b><span>天</span></div>
        <div class="an-unit"><b>{{ elapsed.hours }}</b><span>时</span></div>
        <div class="an-unit"><b>{{ elapsed.minutes }}</b><span>分</span></div>
        <div class="an-unit sec"><b>{{ String(elapsed.seconds).padStart(2, '0') }}</b><span>秒</span></div>
      </div>
      <p class="an-since">{{ startLabel }}</p>
    </section>
  </main>
</template>

<style scoped>
.an-page{display:flex;flex-direction:column;gap:16px;padding-bottom:8px}
.an-kicker{margin:0;font-size:9.5px;letter-spacing:2.4px;color:#b48fb0;font-weight:800}
.an-head h1{margin:6px 0 0;font-size:clamp(26px,7vw,32px);font-weight:900;color:#3d2547;letter-spacing:.5px}
.an-sub{margin:8px 0 0;font-size:11.5px;color:#9b8a9e}
.an-hero{margin-top:6px;padding:20px 16px 18px;border-radius:26px;background:linear-gradient(145deg,#fffdfe,#ffeff7 62%,#f7ecff);border:1px solid #ffe4f0;box-shadow:0 18px 40px rgba(190,130,170,.18)}
.an-hero-title{display:flex;align-items:center;gap:7px;margin:0 0 14px;font-size:12.5px;font-weight:800;color:#b3527f}
.an-units{display:grid;grid-template-columns:repeat(4,1fr);gap:9px}
.an-unit{display:flex;flex-direction:column;align-items:center;gap:3px;padding:12px 4px;border-radius:16px;background:#fff;border:1px solid #fdeaf3;box-shadow:0 6px 16px rgba(200,150,180,.1)}
.an-unit b{font-size:clamp(22px,7.4vw,30px);font-weight:900;line-height:1;color:#8a3fbf;letter-spacing:-1px;font-variant-numeric:tabular-nums}
.an-unit.sec b{color:#e0632f}
.an-unit span{font-size:9.5px;color:#a892ad;font-weight:700}
.an-since{margin:14px 0 0;font-size:10.5px;color:#a190a5}
</style>
