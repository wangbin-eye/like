<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Volume2 } from '@lucide/vue'
import { useDailyGreeting, specialGreetingFor } from '../composables/useDailyGreeting'
import { useAnniversaries } from '../composables/useAnniversaries'

const { activeSlot, maybeShow, dismiss, greetingFor } = useDailyGreeting()
const { relationshipStart, loadAnniversaries } = useAnniversaries()
const asset = useAsset()

const audioEl = ref<HTMLAudioElement | null>(null)
const showPlayButton = ref(false)
const burst = ref(false)
const particles = ref<Array<{ id: number; x: number; y: number; kind: 'heart' | 'star'; delay: number }>>([])

const isLate = computed(() => activeSlot.value === 'late')
const greeting = computed(() => (activeSlot.value ? greetingFor(activeSlot.value) : ''))
const special = computed(() => (activeSlot.value === 'day' ? specialGreetingFor(relationshipStart.value) : null))
const dayTitle = computed(() => special.value?.title || '今天也要好好的呀')
const dayText = computed(() => special.value?.text || greeting.value)
const dayEyebrow = computed(() => (special.value ? `A SPECIAL DAY · ${special.value.name}` : 'A LITTLE GREETING FOR YOU'))
const dateLabel = computed(() => {
  const now = new Date()
  const hour = String(now.getHours()).padStart(2, '0')
  const minute = String(now.getMinutes()).padStart(2, '0')
  return `${now.getMonth() + 1}月${now.getDate()}日 · ${hour}:${minute}`
})

async function tryPlay() {
  const el = audioEl.value
  if (!el) return
  try {
    el.volume = 0.9
    await el.play()
    showPlayButton.value = false
  } catch {
    // iPhone Safari 会拦截自动播放：给一个自然的触发方式，而不是换掉声音
    showPlayButton.value = true
  }
}

function onAudioError() {
  // 音频缺失或地址失效时不改用浏览器朗读，只是安静地显示文字
  showPlayButton.value = false
}

function closeByRabbit() {
  if (burst.value) return
  burst.value = true
  particles.value = Array.from({ length: 16 }, (_, index) => ({
    id: index,
    x: 20 + Math.random() * 60,
    y: 20 + Math.random() * 50,
    kind: index % 3 === 0 ? 'star' : 'heart',
    delay: Math.random() * 220,
  }))
  window.setTimeout(() => {
    dismiss()
    burst.value = false
    particles.value = []
  }, 900)
}

function closeDay() {
  dismiss()
}

onMounted(async () => {
  void loadAnniversaries()
  await maybeShow()
  if (activeSlot.value === 'late') {
    window.setTimeout(() => void tryPlay(), 400)
  }
})
</script>

<template>
  <Transition name="greet-fade">
    <div v-if="activeSlot" class="greet-overlay" :class="{ late: isLate }" role="dialog" aria-modal="true">
      <section v-if="!isLate" class="greet-card day">
        <p class="greet-eyebrow">{{ dayEyebrow }}</p>
        <h2>{{ dayTitle }}</h2>
        <p class="greet-text">{{ dayText }}</p>
        <button class="greet-continue" type="button" @click="closeDay">开启今天的小世界 ♡</button>
        <p class="greet-date">{{ dateLabel }}</p>
      </section>

      <section v-else class="greet-card night" :class="{ burst }">
        <div class="night-sky" aria-hidden="true">
          <i v-for="n in 18" :key="`s${n}`" :style="{ left: `${(n * 37) % 100}%`, top: `${(n * 53) % 90}%`, animationDelay: `${(n % 6) * 0.4}s` }" />
        </div>
        <p class="greet-eyebrow night">A SECRET FOR MIDNIGHT</p>
        <h2>景琪，还没睡呀</h2>
        <p class="greet-text night">{{ greeting }}</p>

        <button class="rabbit-stage" type="button" aria-label="小兔子" @click="closeByRabbit">
          <span class="rabbit-glow" />
          <svg class="rabbit" viewBox="0 0 200 210" role="img" aria-hidden="true">
            <ellipse class="ear ear-left" cx="74" cy="52" rx="16" ry="40" fill="#fff6fa" stroke="#f3c9dd" stroke-width="3" transform="rotate(-9 74 52)" />
            <ellipse class="ear-inner ear-left" cx="74" cy="55" rx="7.5" ry="28" fill="#ffd3e5" transform="rotate(-9 74 55)" />
            <ellipse class="ear ear-right" cx="126" cy="52" rx="16" ry="40" fill="#fff6fa" stroke="#f3c9dd" stroke-width="3" transform="rotate(9 126 52)" />
            <ellipse class="ear-inner ear-right" cx="126" cy="55" rx="7.5" ry="28" fill="#ffd3e5" transform="rotate(9 126 55)" />
            <ellipse cx="100" cy="124" rx="54" ry="50" fill="#fffafd" stroke="#f3c9dd" stroke-width="3" />
            <ellipse class="cheek" cx="66" cy="136" rx="11" ry="7" fill="#ffcfe1" opacity=".85" />
            <ellipse class="cheek" cx="134" cy="136" rx="11" ry="7" fill="#ffcfe1" opacity=".85" />
            <g class="eyes">
              <ellipse cx="80" cy="118" rx="7" ry="8.5" fill="#5a3a4c" />
              <ellipse cx="120" cy="118" rx="7" ry="8.5" fill="#5a3a4c" />
              <circle cx="82.4" cy="115" r="2.4" fill="#fff" />
              <circle cx="122.4" cy="115" r="2.4" fill="#fff" />
            </g>
            <ellipse cx="100" cy="132" rx="4.6" ry="3.4" fill="#f28fb4" />
            <path d="M94 139q6 6 12 0" stroke="#e88aab" stroke-width="2.6" fill="none" stroke-linecap="round" />
            <path d="M147 100l9-12 9 12-9 12z" fill="#ffb3d1" opacity=".9" />
            <circle cx="156" cy="100" r="3.2" fill="#fff" opacity=".9" />
          </svg>
          <span class="rabbit-hint" aria-hidden="true">轻轻碰一下它</span>
        </button>

        <span v-for="particle in particles" :key="particle.id" class="particle" :class="particle.kind" :style="{ left: `${particle.x}%`, top: `${particle.y}%`, animationDelay: `${particle.delay}ms` }">{{ particle.kind === 'heart' ? '♡' : '✦' }}</span>

        <button v-if="showPlayButton" class="greet-play" type="button" @click="tryPlay">
          <Volume2 :size="15" /> 点一下，听我说句话
        </button>
        <audio ref="audioEl" class="greet-audio" preload="none" :src="asset('/audio/late-greeting.mp3')" @error="onAudioError" />

        <p class="greet-date night">{{ dateLabel }} · 只给你一个人的深夜惊喜</p>
      </section>
    </div>
  </Transition>
</template>

<style scoped>
.greet-overlay{position:fixed;inset:0;z-index:130;display:flex;align-items:center;justify-content:center;padding:22px;background:rgba(46,20,40,.42);backdrop-filter:blur(6px)}
.greet-overlay.late{background:rgba(18,10,32,.72)}
.greet-card{position:relative;width:min(100%,360px);border-radius:28px;padding:26px 22px 20px;text-align:center;overflow:hidden}
.greet-card.day{background:linear-gradient(165deg,#fff8fc,#fdf0f8 60%,#f5eeff);border:1px solid #fff;box-shadow:0 26px 60px rgba(120,60,100,.24)}
.greet-eyebrow{margin:0;font-size:9px;letter-spacing:2.4px;color:#c58fae;font-weight:800}
.greet-card h2{margin:8px 0 10px;font-size:20px;color:#9a4168}
.greet-text{margin:0;font-size:13.5px;line-height:1.9;color:#855b74}
.greet-continue{margin-top:20px;border:0;border-radius:999px;padding:11px 20px;background:linear-gradient(100deg,#f794b8,#e9a1d4);color:#fff;font-weight:800;font-size:13px;box-shadow:0 10px 22px rgba(231,140,179,.34)}
.greet-date{margin:14px 0 0;font-size:10px;color:#c0a3b2}
.greet-card.night{background:radial-gradient(120% 90% at 50% 0%,#3a2450 0%,#241733 55%,#1a1026 100%);border:1px solid rgba(255,255,255,.12);box-shadow:0 26px 70px rgba(10,4,20,.6)}
.greet-card.night h2{color:#ffd7e8}
.greet-eyebrow.night{color:#c9a7d8}
.greet-text.night{color:#e8d2e6}
.night-sky{position:absolute;inset:0;pointer-events:none}
.night-sky i{position:absolute;width:3px;height:3px;border-radius:50%;background:#ffe6f4;opacity:.7;animation:twinkle 2.6s ease-in-out infinite}
@keyframes twinkle{0%,100%{opacity:.2;transform:scale(.8)}50%{opacity:.95;transform:scale(1.25)}}
.rabbit-stage{position:relative;display:block;margin:16px auto 4px;width:190px;height:200px;border:0;background:transparent;padding:0}
.rabbit-glow{position:absolute;inset:14px 8px 0;border-radius:50%;background:radial-gradient(circle,rgba(255,196,225,.42),rgba(255,196,225,0) 70%);animation:glowPulse 3.2s ease-in-out infinite}
@keyframes glowPulse{0%,100%{opacity:.55;transform:scale(.96)}50%{opacity:.95;transform:scale(1.04)}}
.rabbit{position:relative;width:100%;height:100%;filter:drop-shadow(0 12px 22px rgba(255,150,200,.35));animation:floaty 3.4s ease-in-out infinite;transform-origin:50% 90%}
@keyframes floaty{0%,100%{transform:translateY(0) rotate(-1.6deg)}50%{transform:translateY(-7px) rotate(1.6deg)}}
.ear{transform-box:fill-box;transform-origin:50% 100%;animation:earSway 2.8s ease-in-out infinite}
.ear-right{animation-delay:.6s}
.ear-inner{animation:earSway 2.8s ease-in-out infinite}
@keyframes earSway{0%,100%{transform:rotate(-4deg)}50%{transform:rotate(5deg)}}
.eyes{animation:blink 4.4s infinite}
@keyframes blink{0%,92%,100%{transform:scaleY(1)}95%{transform:scaleY(.12)}}
.cheek{animation:cheekPulse 3.4s ease-in-out infinite}
@keyframes cheekPulse{0%,100%{opacity:.6}50%{opacity:.95}}
.rabbit-hint{position:absolute;left:0;right:0;bottom:-2px;font-size:9.5px;color:#b498c8;opacity:.75}
.greet-card.burst .rabbit{animation:hop .55s ease-out}
@keyframes hop{0%{transform:translateY(0) scale(1)}35%{transform:translateY(-26px) scale(1.06)}70%{transform:translateY(2px) scale(.97)}100%{transform:translateY(0) scale(1)}}
.particle{position:absolute;font-size:16px;color:#ff9bc4;pointer-events:none;opacity:0;animation:rise 900ms ease-out forwards}
.particle.star{color:#ffe2a4;font-size:14px}
@keyframes rise{0%{opacity:0;transform:translateY(0) scale(.6)}25%{opacity:1}100%{opacity:0;transform:translateY(-86px) scale(1.15)}}
.greet-play{position:relative;display:inline-flex;align-items:center;gap:6px;margin-top:12px;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.12);color:#ffd9ea;border-radius:999px;padding:9px 15px;font-size:12px}
.greet-audio{display:none}
.greet-date.night{margin-top:16px;color:#9c86b0}
.greet-fade-enter-active,.greet-fade-leave-active{transition:opacity .3s ease}
.greet-fade-enter-from,.greet-fade-leave-to{opacity:0}
</style>
