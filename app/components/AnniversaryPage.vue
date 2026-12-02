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

const totalSeconds = computed(() => Math.max(0, Math.floor((now.value.getTime() - startDate.value.getTime()) / 1000)))

const elapsed = computed(() => ({
  days: Math.floor(totalSeconds.value / 86400),
  hours: Math.floor((totalSeconds.value % 86400) / 3600),
  minutes: Math.floor((totalSeconds.value % 3600) / 60),
  seconds: totalSeconds.value % 60,
}))

const dayText = computed(() => elapsed.value.days.toLocaleString('en-US'))
const hourText = computed(() => String(elapsed.value.hours).padStart(2, '0'))
const minuteText = computed(() => String(elapsed.value.minutes).padStart(2, '0'))
const secondText = computed(() => String(elapsed.value.seconds).padStart(2, '0'))

const startLabel = computed(() => {
  const d = startDate.value
  return `从 ${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 开始，每分每秒都在继续`
})

const dayCount = computed(() => elapsed.value.days + 1)
const milestone = computed(() => Math.ceil(dayCount.value / 100) * 100)
const toMilestone = computed(() => Math.max(0, milestone.value - dayCount.value))
const milestonePct = computed(() => {
  if (toMilestone.value === 0) return 100
  return Math.min(100, Math.max(4, dayCount.value % 100))
})

const monthsTogether = computed(() => {
  const s = startDate.value
  const n = now.value
  let months = (n.getFullYear() - s.getFullYear()) * 12 + (n.getMonth() - s.getMonth())
  if (n.getDate() < s.getDate()) months -= 1
  return Math.max(0, months)
})

const grandMilestone = 1000
const toGrand = computed(() => Math.max(0, grandMilestone - dayCount.value))

const hoursTogether = computed(() => Math.floor(totalSeconds.value / 3600).toLocaleString('en-US'))

const sparks = [
  { top: '14%', left: '8%', size: 3, delay: '0s' },
  { top: '22%', left: '88%', size: 4, delay: '1.1s' },
  { top: '72%', left: '14%', size: 3, delay: '2s' },
  { top: '62%', left: '80%', size: 3, delay: '.6s' },
  { top: '40%', left: '48%', size: 2, delay: '1.6s' },
]

function chars(value: string) {
  return value.split('')
}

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
      <div class="an-hero-glow" aria-hidden="true" />
      <div class="an-hero-glow warm" aria-hidden="true" />
      <span
        v-for="(s, i) in sparks"
        :key="'sp' + i"
        class="an-spark"
        aria-hidden="true"
        :style="{ top: s.top, left: s.left, width: s.size + 'px', height: s.size + 'px', animationDelay: s.delay }"
      />
      <span class="an-ribbon" aria-hidden="true">DAY BY DAY</span>

      <p class="an-hero-title">
        <span class="an-heart"><Heart :size="13" fill="currentColor" /></span>
        我们在一起
      </p>

      <div class="an-units">
        <div class="an-unit days">
          <span class="an-num">
            <template v-for="(ch, i) in chars(dayText)" :key="'d' + i">
              <span v-if="ch === ','" class="an-sep">,</span>
              <span v-else class="an-slot">
                <Transition name="roll">
                  <span :key="ch" class="an-digit">{{ ch }}</span>
                </Transition>
              </span>
            </template>
          </span>
          <span class="an-label">天</span>
        </div>

        <div class="an-unit">
          <span class="an-num">
            <span v-for="(ch, i) in chars(hourText)" :key="'h' + i" class="an-slot">
              <Transition name="roll">
                <span :key="ch" class="an-digit">{{ ch }}</span>
              </Transition>
            </span>
          </span>
          <span class="an-label">时</span>
        </div>

        <div class="an-unit">
          <span class="an-num">
            <span v-for="(ch, i) in chars(minuteText)" :key="'m' + i" class="an-slot">
              <Transition name="roll">
                <span :key="ch" class="an-digit">{{ ch }}</span>
              </Transition>
            </span>
          </span>
          <span class="an-label">分</span>
        </div>

        <div class="an-unit sec">
          <span class="an-num">
            <span v-for="(ch, i) in chars(secondText)" :key="'s' + i" class="an-slot">
              <Transition name="roll">
                <span :key="ch" class="an-digit">{{ ch }}</span>
              </Transition>
            </span>
          </span>
          <span class="an-label">秒</span>
        </div>
      </div>

      <div class="an-milestone">
        <div class="an-milestone-row">
          <span>距离第 {{ milestone }} 天</span>
          <b>还有 {{ toMilestone }} 天</b>
        </div>
        <div class="an-track"><i :style="{ width: milestonePct + '%' }" /></div>
      </div>

      <p class="an-since"><i aria-hidden="true" />{{ startLabel }}</p>
    </section>

    <section class="an-brief" aria-label="一起走过的时光">
      <div>
        <b>{{ monthsTogether }}</b>
        <span>个月 · 一起走过</span>
      </div>
      <div>
        <b>{{ hoursTogether }}</b>
        <span>小时 · 一起度过</span>
      </div>
      <div>
        <b>{{ toGrand }}</b>
        <span>天 · 到 1000 天</span>
      </div>
    </section>
  </main>
</template>

<style scoped>
.an-page{display:flex;flex-direction:column;gap:16px;padding-bottom:8px}
.an-kicker{margin:0;font-size:9.5px;letter-spacing:2.4px;color:#b48fb0;font-weight:800}
.an-head h1{margin:6px 0 0;font-size:clamp(26px,7vw,32px);font-weight:900;color:#3d2547;letter-spacing:.5px}
.an-sub{margin:8px 0 0;font-size:11.5px;color:#9b8a9e}

.an-hero{position:relative;overflow:hidden;margin-top:6px;padding:22px 16px 18px;border-radius:28px;background:linear-gradient(155deg,#fffdfe,#fff1f9 46%,#f7ecff 78%,#fff5fa);border:1px solid #ffe4f0;box-shadow:0 20px 44px rgba(190,130,170,.2),inset 0 1px 0 rgba(255,255,255,.9)}
.an-hero::after{content:'';position:absolute;inset:6px;border-radius:22px;border:1px solid rgba(255,214,234,.65);pointer-events:none}
.an-hero-glow{position:absolute;top:-70px;right:-50px;width:200px;height:200px;border-radius:50%;background:radial-gradient(circle,rgba(255,196,226,.6),rgba(255,196,226,0) 70%);pointer-events:none}
.an-hero-glow.warm{top:auto;right:auto;bottom:-90px;left:-60px;width:220px;height:220px;background:radial-gradient(circle,rgba(206,186,255,.55),rgba(206,186,255,0) 70%)}
.an-spark{position:absolute;border-radius:50%;background:#fff;box-shadow:0 0 6px rgba(255,190,220,.9);animation:twinkle 3.4s ease-in-out infinite}
@keyframes twinkle{0%,100%{opacity:.25;transform:scale(.7)}50%{opacity:1;transform:scale(1.25)}}
.an-ribbon{position:absolute;top:14px;right:14px;font-size:7.5px;letter-spacing:2.4px;font-weight:800;color:#c68cae;border:1px solid #f7dcea;border-radius:999px;padding:4px 9px;background:rgba(255,255,255,.72)}
.an-hero-title{position:relative;display:flex;align-items:center;gap:7px;margin:0 0 15px;font-size:12.5px;font-weight:800;color:#b3527f}
.an-heart{display:grid;place-items:center;color:#ea6f9f;animation:heartbeat 2.4s ease-in-out infinite}
@keyframes heartbeat{0%,100%{transform:scale(1)}12%{transform:scale(1.18)}24%{transform:scale(1)}36%{transform:scale(1.12)}48%{transform:scale(1)}}

.an-units{position:relative;display:grid;grid-template-columns:1.22fr 1fr 1fr 1fr;gap:8px}
.an-unit{display:flex;flex-direction:column;align-items:center;gap:4px;padding:13px 4px 11px;border-radius:18px;background:rgba(255,255,255,.94);border:1px solid #fdeaf3;box-shadow:0 8px 18px rgba(200,150,180,.13),inset 0 1px 0 #fff}
.an-unit.days{background:linear-gradient(165deg,#fff,#fbf1ff);border-color:#eddcfb}
.an-unit.sec{background:linear-gradient(160deg,#fff8f3,#ffefe6);border-color:#ffddcb}

.an-num{display:flex;align-items:center;justify-content:center;font-size:clamp(24px,7.9vw,33px);line-height:1;height:1.22em}
.an-slot{position:relative;display:inline-flex;align-items:center;justify-content:center;width:.62em;height:1.22em;overflow:hidden;text-align:center}
.an-digit{display:block;font-size:inherit;line-height:1.22;font-weight:900;color:#8a3fbf;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.an-unit.days .an-digit{color:#7a35b4;text-shadow:0 1px 0 rgba(255,255,255,.9)}
.an-unit.sec .an-digit{color:#e0632f}
.an-sep{display:inline-block;width:.26em;text-align:center;font-size:.9em;font-weight:900;color:#b98fc4}
.an-label{font-size:9.5px;color:#a892ad;font-weight:700;letter-spacing:.4px}

.an-milestone{position:relative;margin-top:15px;padding:11px 13px;border-radius:16px;background:rgba(255,255,255,.78);border:1px solid #fbe4f1}
.an-milestone-row{display:flex;align-items:center;justify-content:space-between;gap:8px}
.an-milestone-row span{font-size:10px;color:#a48ca4;font-weight:700}
.an-milestone-row b{font-size:10.5px;color:#bd4c85;font-weight:900}
.an-track{position:relative;height:6px;margin-top:8px;border-radius:999px;background:#f7e6f1;overflow:hidden}
.an-track i{position:absolute;top:0;bottom:0;left:0;border-radius:999px;background:linear-gradient(90deg,#e9b7f4,#f9a9c9);box-shadow:0 0 10px rgba(240,150,190,.6);transition:width .6s ease}
.an-track i::after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.75),rgba(255,255,255,0));animation:sheen 2.8s linear infinite}
@keyframes sheen{0%{transform:translateX(-100%)}100%{transform:translateX(100%)}}

.roll-enter-from{transform:translateY(105%);opacity:0}
.roll-enter-active{transition:transform .34s cubic-bezier(.22,.9,.32,1),opacity .24s ease}
.roll-leave-to{transform:translateY(-105%);opacity:0}
.roll-leave-active{position:absolute;inset:0;transition:transform .3s cubic-bezier(.4,0,.6,1),opacity .22s ease}

.an-since{position:relative;display:flex;align-items:center;gap:6px;margin:14px 0 0;font-size:10.5px;color:#a190a5}
.an-since i{width:5px;height:5px;border-radius:50%;background:#f0a9c9;box-shadow:0 0 0 3px rgba(240,169,201,.22)}

.an-brief{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.an-brief > div{display:flex;flex-direction:column;align-items:center;gap:4px;padding:12px 6px;border-radius:18px;background:#fffdfe;border:1px solid #f6e6f1;box-shadow:0 8px 20px rgba(180,130,170,.1)}
.an-brief b{font-size:18px;font-weight:900;color:#8a3fbf;letter-spacing:-.5px;font-variant-numeric:tabular-nums}
.an-brief span{font-size:8.5px;color:#ab9aab;font-weight:700;text-align:center}

@media (prefers-reduced-motion: reduce){
  .an-heart,.an-spark,.an-track i::after{animation:none}
  .roll-enter-active,.roll-leave-active{transition:none}
}
</style>
