<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'
import { Camera, Sparkles } from '@lucide/vue'
import { useAnniversaries } from '../composables/useAnniversaries'
import { useAccountManagement } from '../composables/useAccountManagement'
import { useCoupleAuth } from '../composables/useCoupleAuth'
import { prepareImageForUpload } from '../composables/useMediaUrls'
import { useMoodCheckin } from '../composables/useMoodCheckin'
import { useTheme } from '../composables/useTheme'
import { useAsset } from '../composables/useAsset'
import MoodPanel from './MoodPanel.vue'
import { festivalsOf, nextFestival } from '../utils/festivals'

const asset = useAsset()
const { loveDays, relationshipStart, loadAnniversaries } = useAnniversaries()
const { profile, demoMode } = useCoupleAuth()
const { members, loadMembers, uploadAvatar } = useAccountManagement()
const { totalCheckins, loadStats } = useMoodCheckin()
const { current, themes, setTheme } = useTheme()

const nextFest = computed(() => nextFestival(relationshipStart.value))
const nextFestDate = computed(() => {
  const d = nextFest.value?.date
  return d ? `${d.getMonth() + 1}月${d.getDate()}日` : ''
})

const fileInput = ref<HTMLInputElement | null>(null)
const busy = ref(false)
const hint = ref('')
const preview = ref('')

const selfMember = computed(() => members.value.find(m => m.id === profile.value?.id) || members.value[0])
const avatar = computed(() => preview.value || selfMember.value?.avatarUrl || '')
const name = computed(() => (profile.value?.displayName && profile.value.displayName !== 'wbcjq' ? profile.value.displayName : '常景琪'))
const startLabel = computed(() => {
  const [y, m, d] = (relationshipStart.value || '2025-10-06').split('-')
  return `${y}.${m}.${d}`
})
const months = computed(() => {
  const s = new Date(`${relationshipStart.value || '2025-10-06'}T00:00:00`)
  const n = new Date()
  let diff = (n.getFullYear() - s.getFullYear()) * 12 + (n.getMonth() - s.getMonth())
  if (n.getDate() < s.getDate()) diff--
  return Math.max(0, diff)
})
const toThousand = computed(() => Math.max(0, 1000 - loveDays.value))

const poked = ref(false)
const moodOpen = ref(false)
const saying = ref('')
const hearts = ref<{ id: number; dx: number; dy: number; dl: number; sz: number; icon: string }[]>([])
const LINES = [
  '苹果给你，甜的那一口也给你',
  '我在呢，一直在这儿',
  '今天累不累？靠一会儿吧',
  '想被哄的时候，就戳我一下',
  '偷偷说：王彬很想你',
  '小傻瓜，天天开心哦',
]
const ICONS = ['🍎', '✨', '🍎', '💫', '🌸', '🍏']
const WINTER_ICONS = ['🍎', '❄️', '✨', '💫', '❄️', '🍏']
const todayFest = computed(() => festivalsOf(new Date(), relationshipStart.value))
const specialLines = computed(() => todayFest.value.map(item => item.kind === 'love'
  ? `今天是${item.name}，第 ${loveDays.value} 天也一起过`
  : `今天是${item.name}，${name.value}，节日快乐呀`))
const timeLine = computed(() => {
  const hour = new Date().getHours()
  if (hour < 5) return '这么晚还没睡？我陪你一会儿'
  if (hour < 10) return '早安呀，今天也要记得吃早饭'
  if (hour < 13) return '到饭点啦，别又忙到忘记吃饭'
  if (hour < 18) return '下午了，起来走两步、喝口水'
  if (hour < 23) return '晚上好，今天辛苦啦'
  return '要准备睡啦，被子盖好一点'
})
const linePool = computed(() => [...specialLines.value, timeLine.value, ...LINES])
const opening = computed(() => specialLines.value[0] || timeLine.value)
let sayTimer: ReturnType<typeof setTimeout> | null = null
let pokeTimer: ReturnType<typeof setTimeout> | null = null
let burstTimer: ReturnType<typeof setTimeout> | null = null
let idleTimer: ReturnType<typeof setInterval> | null = null
let seed = 0

function say(text: string, hold = 3800) {
  saying.value = text
  if (sayTimer) clearTimeout(sayTimer)
  sayTimer = setTimeout(() => { saying.value = '' }, hold)
}

function poke() {
  poked.value = false
  requestAnimationFrame(() => { poked.value = true })
  say(linePool.value[Math.floor(Math.random() * linePool.value.length)]!)
  if (pokeTimer) clearTimeout(pokeTimer)
  pokeTimer = setTimeout(() => { poked.value = false }, 640)
  seed += 1
  const iconSet = current.value === 'winter' ? WINTER_ICONS : ICONS
  hearts.value = Array.from({ length: 10 }, (_, i) => ({
    id: seed * 100 + i,
    dx: Math.round((Math.random() - 0.5) * 148),
    dy: -(38 + Math.random() * 66),
    dl: i * 38,
    sz: 13 + Math.round(Math.random() * 11),
    icon: iconSet[i % iconSet.length]!,
  }))
  if (burstTimer) clearTimeout(burstTimer)
  burstTimer = setTimeout(() => { hearts.value = [] }, 1600)
}

function pickAvatar() {
  if (busy.value) return
  fileInput.value?.click()
}

async function onFileChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  if (!file.type.startsWith('image/')) {
    hint.value = '选一张图片吧'
    setTimeout(() => { hint.value = '' }, 2400)
    return
  }
  busy.value = true
  hint.value = ''
  try {
    const prepared = await prepareImageForUpload(file, 640, 0.86)
    if (demoMode.value) preview.value = URL.createObjectURL(prepared)
    else await uploadAvatar(prepared)
    hint.value = '头像已经换好啦'
  } catch {
    hint.value = '这张图没换成功，换一张试试'
  } finally {
    busy.value = false
    setTimeout(() => { hint.value = '' }, 2800)
  }
}

onMounted(() => {
  void loadAnniversaries()
  void loadMembers()
  void loadStats()
  window.setTimeout(() => { if (!saying.value) say(opening.value, 5200) }, 1400)
  idleTimer = setInterval(() => {
    if (!saying.value) say(linePool.value[Math.floor(Math.random() * linePool.value.length)]!, 3400)
  }, 15000)
})

onUnmounted(() => {
  if (idleTimer) clearInterval(idleTimer)
  if (sayTimer) clearTimeout(sayTimer)
  if (pokeTimer) clearTimeout(pokeTimer)
  if (burstTimer) clearTimeout(burstTimer)
})

watch(() => profile.value?.coupleId, (coupleId) => {
  if (coupleId) {
    void loadStats()
    void loadMembers()
  }
})
</script>

<template>
  <main class="pv-page">
    <section class="pv-cover" aria-label="专属空间">
      <img class="pv-cover-art" :src="asset(current === 'winter' ? '/cover-winter.jpg' : '/cover-profile.jpg')" alt="" aria-hidden="true">
      <span class="pv-shade" aria-hidden="true" />
      <span class="pv-tag">THE ONE</span>
      <i class="pv-spark p1" aria-hidden="true">✦</i>
      <i class="pv-spark p2" aria-hidden="true">✧</i>
      <i class="pv-spark p3" aria-hidden="true">✦</i>

      <div class="pv-cover-body">
        <button
          type="button"
          class="pv-avatar"
          :class="{ loading: busy }"
          aria-label="更换头像"
          @click="pickAvatar"
        >
          <img v-if="avatar" :src="avatar" alt="常景琪的头像">
          <span v-else class="pv-avatar-letter">琪</span>
          <i class="pv-avatar-cam" aria-hidden="true"><Camera :size="11" /></i>
        </button>
        <input
          ref="fileInput"
          class="pv-file"
          type="file"
          accept="image/*"
          @change="onFileChange"
        >
        <div class="pv-cover-copy">
          <p class="pv-made">MADE WITH LOVE · FOR HER</p>
          <h1 class="pv-name">{{ name }}</h1>
          <small class="pv-sub">{{ hint || '点一下头像，就能换成她的照片' }}</small>
        </div>
      </div>

      <div class="pv-days">
        <span class="pv-days-heart" aria-hidden="true">♥</span>
        <span class="pv-days-label">在一起</span>
        <b>{{ loveDays }}</b>
        <span class="pv-days-label">天</span>
        <em>从 {{ startLabel }} 开始</em>
      </div>
    </section>

    <section class="pv-stats3" aria-label="我们的数据">
      <div class="pv-stat">
        <b>{{ months }}</b>
        <span>个月</span>
        <small>一起走过</small>
      </div>
      <button type="button" class="pv-stat pv-stat-open" aria-label="打开心情打卡" @click="moodOpen = true">
        <b>{{ totalCheckins }}</b>
        <span>次</span>
        <small>心情打卡 <em>›</em></small>
      </button>
      <div class="pv-stat">
        <b>{{ toThousand }}</b>
        <span>天</span>
        <small>到第 1000 天</small>
      </div>
    </section>

    <section class="pv-theme" aria-label="主题">
      <header>
        <h2><Sparkles :size="15" /> 换一种心情</h2>
        <span>THEME</span>
      </header>
      <div class="pv-swatches">
        <button
          v-for="theme in themes"
          :key="theme.id"
          type="button"
          class="pv-swatch"
          :class="{ active: current === theme.id }"
          :aria-pressed="current === theme.id"
          @click="setTheme(theme.id)"
        >
          <span class="pv-dot" :style="{ background: theme.color }" />
          <strong>{{ theme.label }}</strong>
        </button>
      </div>
    </section>

    <section v-if="nextFest" class="pv-next" aria-label="下一个重要的日子">
      <div class="pv-next-num">
        <b>{{ nextFest.days }}</b>
        <small>{{ nextFest.days === 0 ? '今天' : '天后' }}</small>
      </div>
      <div class="pv-next-copy">
        <span>下一个重要的日子</span>
        <strong>{{ nextFest.name }}</strong>
        <small>{{ nextFestDate }} · {{ nextFest.days === 0 ? '就是今天呀' : `还有 ${nextFest.days} 天` }}</small>
      </div>
      <i class="pv-next-star" aria-hidden="true">✦</i>
    </section>

    <section class="pv-pet" aria-label="小熊猫">
      <button
        type="button"
        class="pv-pet-stage"
        :class="{ poked }"
        aria-label="戳一下小熊猫"
        @click="poke"
      >
        <span class="pv-pet-glow" aria-hidden="true" />
        <span class="pv-pet-ring" aria-hidden="true" />
        <span class="pv-pet-shadow" aria-hidden="true" />
        <span v-if="poked" class="pv-pet-ripple" aria-hidden="true" />
        <span class="pv-pet-wrap">
          <img class="pv-pet-img" :src="asset(current === 'winter' ? '/panda-winter.png' : '/panda.png')" alt="抱着苹果的小熊猫">
        </span>
        <i class="pv-pet-star s1" aria-hidden="true">✦</i>
        <i class="pv-pet-star s2" aria-hidden="true">✧</i>
        <i class="pv-pet-star s3" aria-hidden="true">✦</i>
        <span
          v-for="h in hearts"
          :key="h.id"
          class="pv-pet-heart"
          :style="{ '--dx': `${h.dx}px`, '--dy': `${h.dy}px`, '--dl': `${h.dl}ms`, '--sz': `${h.sz}px` }"
          aria-hidden="true"
        >{{ h.icon }}</span>
      </button>
      <p class="pv-pet-say" :class="{ on: !!saying }">{{ saying || '戳一下试试' }}</p>
    </section>

    <footer class="pv-foot">
      <p><span aria-hidden="true">♥</span> 只属于王彬和常景琪的小空间</p>
      <small>MADE BY 王彬 · SINCE {{ startLabel }}</small>
    </footer>

    <MoodPanel :open="moodOpen" @close="moodOpen = false" />
  </main>
</template>

<style scoped>
.pv-page{display:flex;flex-direction:column;gap:13px;padding-bottom:104px}

/* —— 封面 —— */
.pv-cover{position:relative;border-radius:26px;overflow:hidden;padding:13px 15px 12px;min-height:250px;display:flex;flex-direction:column;justify-content:space-between;box-shadow:0 18px 40px rgba(152,106,158,.28);isolation:isolate}
.pv-cover-art{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 62%;z-index:-2}
.pv-shade{position:absolute;inset:0;z-index:-1;background:linear-gradient(180deg,rgba(46,24,56,.50) 0%,rgba(44,22,52,.30) 30%,rgba(36,18,44,.76) 74%,rgba(28,14,36,.90) 100%),radial-gradient(105% 58% at 2% 92%,rgba(40,20,48,.55),transparent 62%),radial-gradient(120% 68% at 8% 100%,rgba(255,152,196,.26),transparent 62%)}
.pv-cover::after{content:'';position:absolute;inset:6px;border-radius:21px;border:1px solid rgba(255,255,255,.28);pointer-events:none}
.pv-tag{align-self:flex-end;font-size:8px;letter-spacing:1.8px;font-weight:800;color:#fff;border:1px solid rgba(255,255,255,.5);background:rgba(255,255,255,.18);backdrop-filter:blur(8px);border-radius:999px;padding:5px 11px}
.pv-spark{position:absolute;color:rgba(255,255,255,.9);text-shadow:0 0 10px rgba(255,210,236,.9);animation:pvTwinkle 3.4s ease-in-out infinite}
.pv-spark.p1{top:26%;left:9%;font-size:12px}
.pv-spark.p2{top:16%;right:26%;font-size:9px;animation-delay:1.1s}
.pv-spark.p3{bottom:44%;right:11%;font-size:11px;animation-delay:2.1s}
@keyframes pvTwinkle{0%,100%{opacity:.25;transform:scale(.8)}50%{opacity:1;transform:scale(1.15)}}

.pv-cover-body{display:flex;align-items:center;gap:13px;margin-top:auto}
.pv-avatar{position:relative;flex:0 0 auto;width:68px;height:68px;padding:0;border-radius:22px;border:2.5px solid rgba(255,255,255,.92);display:grid;place-items:center;overflow:visible;cursor:pointer;background:linear-gradient(135deg,var(--lavender,#b184e0),var(--pink,#f19bc0));box-shadow:0 10px 24px rgba(48,26,54,.35);transition:transform .18s ease}
.pv-avatar:active{transform:scale(.95)}
.pv-avatar.loading{opacity:.55}
.pv-avatar img{width:100%;height:100%;border-radius:19px;object-fit:cover;display:block}
.pv-avatar-letter{font-size:24px;font-weight:900;color:#fff}
.pv-avatar-cam{position:absolute;right:-5px;bottom:-5px;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;background:#fff;color:#c2729f;border:1px solid #f6dfe9;box-shadow:0 4px 10px rgba(40,20,48,.28)}
.pv-file{display:none}
.pv-cover-copy{min-width:0;display:flex;flex-direction:column;gap:3px}
.pv-made{margin:0;font-size:8px;letter-spacing:1.7px;color:rgba(255,255,255,.78);font-weight:700}
.pv-name{margin:0;font-size:clamp(22px,6.4vw,27px);line-height:1.1;font-weight:900;color:#fff;letter-spacing:1px;text-shadow:0 4px 14px rgba(48,22,58,.55)}
.pv-sub{font-size:9.5px;color:rgba(255,255,255,.82)}

.pv-days{margin-top:12px;display:flex;align-items:center;gap:6px;padding:9px 12px;border-radius:15px;background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.3);backdrop-filter:blur(10px)}
.pv-days-heart{font-size:11px;color:#ffc7e0}
.pv-days-label{font-size:10px;font-weight:700;color:rgba(255,255,255,.9)}
.pv-days b{font-size:23px;line-height:1;font-weight:900;color:#fff;letter-spacing:-.5px;font-variant-numeric:tabular-nums;text-shadow:0 2px 10px rgba(50,20,60,.4)}
.pv-days em{margin-left:auto;font-style:normal;font-size:9px;color:rgba(255,255,255,.75);font-variant-numeric:tabular-nums}

/* —— 数据 —— */
.pv-stats3{display:grid;grid-template-columns:repeat(3,1fr);gap:9px}
.pv-stat{position:relative;border-radius:19px;padding:12px 10px 11px;background:linear-gradient(160deg,#fffdfe,#fdf4fa);border:1px solid #f5e3ef;box-shadow:0 10px 24px rgba(160,120,160,.11);display:flex;flex-direction:column;align-items:center;gap:1px;overflow:hidden}
.pv-stat::before{content:'';position:absolute;top:-24px;right:-18px;width:56px;height:56px;border-radius:50%;background:radial-gradient(circle,rgba(244,166,201,.30),transparent 70%)}
.pv-stat b{font-size:23px;line-height:1.1;font-weight:900;color:var(--pink,#d95f95);letter-spacing:-.5px;font-variant-numeric:tabular-nums}
.pv-stat span{font-size:9.5px;font-weight:800;color:#6f4a70}
.pv-stat small{font-size:8.5px;color:#b6a5b3}
.pv-stat-open{font:inherit;cursor:pointer;transition:transform .18s cubic-bezier(.2,.9,.3,1.3),box-shadow .22s,border-color .22s;border:1px solid #f5cfe4;background:linear-gradient(160deg,#fffdfe,#ffeef7)}
.pv-stat-open:active{transform:scale(.96)}
.pv-stat-open:hover{box-shadow:0 14px 30px rgba(226,140,185,.26);border-color:#f3b9d7}
.pv-stat-open small em{font-style:normal;font-weight:900;color:var(--pink,#d95f95);margin-left:1px}
.pv-stat-open::after{content:'';position:absolute;inset:0;border-radius:inherit;box-shadow:0 0 0 0 rgba(244,166,201,.5);animation:pvStatPulse 2.6s ease-out infinite;pointer-events:none}
@keyframes pvStatPulse{0%{box-shadow:0 0 0 0 rgba(244,166,201,.42)}70%{box-shadow:0 0 0 9px rgba(244,166,201,0)}100%{box-shadow:0 0 0 0 rgba(244,166,201,0)}}

/* —— 主题 —— */
.pv-theme{border-radius:24px;padding:14px;background:#fffdfe;border:1px solid #f3e3f0;box-shadow:0 12px 28px rgba(150,110,160,.12)}
.pv-theme header{display:flex;align-items:center;justify-content:space-between;margin-bottom:11px}
.pv-theme h2{display:flex;align-items:center;gap:6px;margin:0;font-size:13.5px;font-weight:900;color:#6f4a70}
.pv-theme header > span{font-size:8px;letter-spacing:1.6px;color:#c8a6bb;font-weight:700}
.pv-swatches{display:grid;grid-template-columns:repeat(5,1fr);gap:5px}
.pv-swatch{display:flex;flex-direction:column;align-items:center;gap:6px;padding:9px 2px 7px;border-radius:14px;border:1px solid #f4e6f0;background:#fff;cursor:pointer;transition:transform .18s ease,box-shadow .18s ease,border-color .18s ease}
.pv-swatch.active{border-color:#f0b7cf;background:linear-gradient(170deg,#fff8fc,#fdf0f8);box-shadow:0 10px 20px rgba(224,140,180,.22);transform:translateY(-2px)}
.pv-dot{width:21px;height:21px;border-radius:50%;box-shadow:inset 0 0 0 3px rgba(255,255,255,.72),0 3px 8px rgba(150,110,150,.18)}
.pv-swatch.active .pv-dot{box-shadow:inset 0 0 0 3px rgba(255,255,255,.78),0 0 0 3px rgba(240,183,207,.35),0 5px 12px rgba(150,110,150,.22)}
.pv-swatch strong{font-size:10px;color:#59465a;font-weight:800}

/* —— 下一个重要日子 —— */
.pv-next{position:relative;display:flex;align-items:center;gap:13px;border-radius:22px;padding:14px 15px;background:linear-gradient(125deg,#fff6fb,#f8f0ff 62%,#fff8fc);border:1px solid #f3e2ee;box-shadow:0 12px 26px rgba(150,110,160,.12);overflow:hidden}
.pv-next-num{flex:0 0 auto;display:flex;flex-direction:column;align-items:center;justify-content:center;width:64px;height:58px;border-radius:16px;background:linear-gradient(150deg,#fde3ef,#f1e2ff);border:1px solid #f6d9e9}
.pv-next-num b{font-size:24px;line-height:1;font-weight:900;color:#d05f96;font-variant-numeric:tabular-nums}
.pv-next-num small{font-size:8.5px;color:#a58aa4;margin-top:2px}
.pv-next-copy{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.pv-next-copy span{font-size:8.5px;letter-spacing:.6px;color:#bda5b9;font-weight:700}
.pv-next-copy strong{font-size:15px;font-weight:900;color:#54344f}
.pv-next-copy small{font-size:9.5px;color:#ab93a8}
.pv-next-star{position:absolute;right:14px;top:12px;font-size:11px;color:#eab6d1;animation:pvTwinkle 4s ease-in-out infinite}

/* —— 小熊猫 —— */
.pv-pet{display:flex;flex-direction:column;align-items:center;padding:2px 0 0}
.pv-pet-stage{position:relative;width:100%;max-width:280px;height:188px;padding:0;border:0;background:transparent;display:grid;place-items:end center;cursor:pointer;-webkit-tap-highlight-color:transparent;isolation:isolate}
.pv-pet-glow{position:absolute;left:50%;bottom:0;width:228px;height:158px;margin-left:-114px;border-radius:50%;background:radial-gradient(circle at 50% 62%,rgba(255,146,188,.36),rgba(255,178,210,.16) 54%,transparent 74%);filter:blur(3px);z-index:-1;animation:petGlow 4.4s ease-in-out infinite}
.pv-pet-ring{position:absolute;left:50%;bottom:16px;width:152px;height:152px;margin-left:-76px;border-radius:50%;border:1px dashed rgba(226,158,196,.36);z-index:-1;animation:petSpin 28s linear infinite}
.pv-pet-ripple{position:absolute;left:50%;bottom:18px;width:118px;height:118px;margin-left:-59px;border-radius:50%;border:2px solid rgba(246,178,212,.75);animation:petRipple .75s ease-out forwards;pointer-events:none}
.pv-pet-shadow{position:absolute;left:50%;bottom:5px;width:98px;height:13px;margin-left:-49px;border-radius:50%;background:radial-gradient(ellipse,rgba(142,74,104,.3),transparent 70%);animation:petShadow 4.6s ease-in-out infinite}
.pv-pet-wrap{position:relative;display:block;animation:petFloat 4.6s ease-in-out infinite;will-change:transform}
.pv-pet-img{display:block;height:132px;width:auto;filter:drop-shadow(0 10px 18px rgba(168,88,120,.22))}
.poked .pv-pet-img{animation:petPoke .64s cubic-bezier(.34,1.56,.64,1)}
.pv-pet-star{position:absolute;color:#f6b6d3;text-shadow:0 0 8px rgba(255,190,222,.9);pointer-events:none}
.pv-pet-star.s1{top:14px;left:44px;font-size:13px;animation:pvTwinkle 3.2s ease-in-out infinite}
.pv-pet-star.s2{top:6px;right:52px;font-size:10px;animation:pvTwinkle 3.8s ease-in-out infinite 1.2s}
.pv-pet-star.s3{bottom:52px;right:26px;font-size:11px;animation:pvTwinkle 4.4s ease-in-out infinite 2.2s}
.pv-pet-heart{position:absolute;left:50%;bottom:54%;font-size:var(--sz,14px);line-height:1;pointer-events:none;opacity:0;animation:petHeart 1.4s cubic-bezier(.2,.7,.3,1) forwards;animation-delay:var(--dl,0ms)}
.pv-pet-say{margin:8px 0 0;min-height:24px;padding:5px 13px;border-radius:999px;font-size:10.5px;line-height:1.3;color:#b0709c;background:rgba(255,255,255,.72);border:1px solid #f6e3ef;box-shadow:0 6px 16px rgba(180,130,170,.12);opacity:.62;transition:opacity .3s ease,transform .3s ease}
.pv-pet-say.on{opacity:1;transform:translateY(-2px);color:#c25f95}

@keyframes petFloat{0%,100%{transform:translateY(0) rotate(-1.1deg)}50%{transform:translateY(-7px) rotate(1.3deg)}}
@keyframes petGlow{0%,100%{opacity:.72;transform:scale(1)}50%{opacity:1;transform:scale(1.05)}}
@keyframes petShadow{0%,100%{opacity:.28;transform:scaleX(.9)}50%{opacity:.16;transform:scaleX(1.06)}}
@keyframes petSpin{to{transform:rotate(360deg)}}
@keyframes petPoke{0%{transform:scale(1) rotate(0)}28%{transform:scale(1.09) rotate(-3.2deg)}52%{transform:scale(.955) rotate(2deg)}76%{transform:scale(1.03) rotate(-.8deg)}100%{transform:scale(1) rotate(0)}}
@keyframes petRipple{0%{opacity:.85;transform:scale(.55)}100%{opacity:0;transform:scale(1.55)}}
@keyframes petHeart{0%{opacity:0;transform:translate(-50%,6px) scale(.35)}16%{opacity:1}62%{opacity:1}100%{opacity:0;transform:translate(calc(-50% + var(--dx)),var(--dy)) scale(1.05) rotate(14deg)}}

@media (prefers-reduced-motion: reduce){
  .pv-pet-wrap,.pv-pet-glow,.pv-pet-ring,.pv-pet-shadow,.pv-pet-star,.poked .pv-pet-img{animation:none}
}

/* —— 页脚 —— */
.pv-foot{display:flex;flex-direction:column;align-items:center;gap:4px;padding:6px 0 2px}
.pv-foot p{margin:0;font-size:9.5px;color:#b39fac;display:flex;align-items:center;gap:5px}
.pv-foot p span{color:#e79ec2;font-size:9px}
.pv-foot small{font-size:7.5px;letter-spacing:1.4px;color:#cbb6c2;font-weight:700}
</style>




