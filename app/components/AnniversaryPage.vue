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

const dayText = computed(() => elapsed.value.days.toLocaleString('en-US'))
const hourText = computed(() => String(elapsed.value.hours).padStart(2, '0'))
const minuteText = computed(() => String(elapsed.value.minutes).padStart(2, '0'))
const secondText = computed(() => String(elapsed.value.seconds).padStart(2, '0'))

const startLabel = computed(() => {
  const d = startDate.value
  return `从 ${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日 开始，每分每秒都在继续`
})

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

      <p class="an-since"><i aria-hidden="true" />{{ startLabel }}</p>
    </section>
  </main>
</template>

<style scoped>
.an-page{display:flex;flex-direction:column;gap:16px;padding-bottom:8px}
.an-kicker{margin:0;font-size:9.5px;letter-spacing:2.4px;color:#b48fb0;font-weight:800}
.an-head h1{margin:6px 0 0;font-size:clamp(26px,7vw,32px);font-weight:900;color:#3d2547;letter-spacing:.5px}
.an-sub{margin:8px 0 0;font-size:11.5px;color:#9b8a9e}

.an-hero{position:relative;overflow:hidden;margin-top:6px;padding:20px 16px 18px;border-radius:26px;background:linear-gradient(150deg,#fffdfe,#fff0f8 58%,#f6ecff);border:1px solid #ffe4f0;box-shadow:0 18px 40px rgba(190,130,170,.18)}
.an-hero-glow{position:absolute;top:-70px;right:-50px;width:190px;height:190px;border-radius:50%;background:radial-gradient(circle,rgba(255,196,226,.55),rgba(255,196,226,0) 70%);pointer-events:none}
.an-hero-title{position:relative;display:flex;align-items:center;gap:7px;margin:0 0 15px;font-size:12.5px;font-weight:800;color:#b3527f}
.an-heart{display:grid;place-items:center;color:#ea6f9f;animation:heartbeat 2.4s ease-in-out infinite}
@keyframes heartbeat{0%,100%{transform:scale(1)}12%{transform:scale(1.18)}24%{transform:scale(1)}36%{transform:scale(1.12)}48%{transform:scale(1)}}

.an-units{position:relative;display:grid;grid-template-columns:1.22fr 1fr 1fr 1fr;gap:8px}
.an-unit{display:flex;flex-direction:column;align-items:center;gap:4px;padding:13px 4px 11px;border-radius:17px;background:rgba(255,255,255,.92);border:1px solid #fdeaf3;box-shadow:0 6px 16px rgba(200,150,180,.1)}
.an-unit.sec{background:linear-gradient(160deg,#fff8f3,#ffefe6);border-color:#ffddcb}

.an-num{display:flex;align-items:center;justify-content:center;font-size:clamp(24px,7.9vw,33px);line-height:1;height:1.22em}
.an-slot{position:relative;display:inline-flex;align-items:center;justify-content:center;width:.62em;height:1.22em;overflow:hidden;text-align:center}
.an-digit{display:block;font-size:inherit;line-height:1.22;font-weight:900;color:#8a3fbf;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.an-unit.days .an-digit{color:#7a35b4}
.an-unit.sec .an-digit{color:#e0632f}
.an-sep{display:inline-block;width:.26em;text-align:center;font-size:.9em;font-weight:900;color:#b98fc4}
.an-label{font-size:9.5px;color:#a892ad;font-weight:700;letter-spacing:.4px}

.roll-enter-from{transform:translateY(105%);opacity:0}
.roll-enter-active{transition:transform .34s cubic-bezier(.22,.9,.32,1),opacity .24s ease}
.roll-leave-to{transform:translateY(-105%);opacity:0}
.roll-leave-active{position:absolute;inset:0;transition:transform .3s cubic-bezier(.4,0,.6,1),opacity .22s ease}

.an-since{position:relative;display:flex;align-items:center;gap:6px;margin:15px 0 0;font-size:10.5px;color:#a190a5}
.an-since i{width:5px;height:5px;border-radius:50%;background:#f0a9c9;box-shadow:0 0 0 3px rgba(240,169,201,.22)}

@media (prefers-reduced-motion: reduce){
  .an-heart{animation:none}
  .roll-enter-active,.roll-leave-active{transition:none}
}
</style>
