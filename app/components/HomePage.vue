<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { Crown, Heart, Sparkles } from '@lucide/vue'
import { useAnniversaries } from '../composables/useAnniversaries'
import { nextFestival } from '../utils/festivals'
import { MOODS, ENERGY_STEPS, decodeNote, energyLabel, moodById, useMoodCheckin } from '../composables/useMoodCheckin'

defineProps<{ navigate?: (label: string) => void }>()
defineEmits<{ timeline: [] }>()

const { loveDays, relationshipStart } = useAnniversaries()
const { todayMood, saving, load: loadMood, submit: submitMood, subscribe: subscribeMood, disconnect: disconnectMood } = useMoodCheckin()
const asset = useAsset()

const GREETINGS = [
  '今天也要被温柔和好运包围呀，愿你每一天都闪闪发光。',
  '今天的任务：开心一点，再开心一点，我一直站在你这边。',
  '把今天的小烦恼交给风，把大大的快乐留给自己。',
  '新的一天也要记得吃饭、喝水、好好爱自己，想你啦。',
  '愿今天的阳光、晚风和所有小惊喜，都刚好属于你。',
  '不管今天忙不忙，都要记得：你是我心里最特别的小公主。',
  '今天也一起收集生活里的小星星吧，平凡日子也值得纪念。',
  '你负责可可爱爱，我负责把你宠成小女皇。',
  '如果今天有点累，就把头靠过来，剩下的交给我。',
  '今天也请尽情做自己，我永远是你最忠实的观众。',
]

const now = new Date()
const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
const dayIndex = Math.floor((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(now.getFullYear(), 0, 0)) / 86400000)
const dailyGreeting = computed(() => GREETINGS[dayIndex % GREETINGS.length])
const greetingWord = computed(() => {
  const hour = now.getHours()
  if (hour < 6) return '凌晨好'
  if (hour < 11) return '早上好'
  if (hour < 14) return '中午好'
  if (hour < 18) return '下午好'
  return '晚上好'
})
const dateLabel = `${now.getMonth() + 1}月${now.getDate()}日 · ${WEEK[now.getDay()]} · ${greetingWord.value}`
const shortDate = `${now.getMonth() + 1}.${String(now.getDate()).padStart(2, '0')}`
const nextFest = computed(() => nextFestival(relationshipStart.value))
const nextFestText = computed(() => {
  const item = nextFest.value
  if (!item) return ''
  if (item.days === 0) return `今天就是${item.name}`
  return `距 ${item.name} 还有 ${item.days} 天`
})

const draft = ref<MoodId | ''>('')
const note = ref('')
const energy = ref(3)
const celebrating = ref(false)
const moodError = ref('')
const burst = ref<{ id: number; x: string; y: string; d: string; s: string; e: string }[]>([])
type MoodId = 'happy' | 'tired' | 'love' | 'sad'

const currentMood = computed(() => (todayMood.value ? moodById(todayMood.value.mood) : null))
const tone = computed(() => todayMood.value?.mood || draft.value || 'idle')
const todayNote = computed(() => {
  if (!todayMood.value) return ''
  return todayMood.value.note ? decodeNote(todayMood.value.note).text : ''
})
const todayEnergy = computed(() => todayMood.value?.energy || 0)
const todayEnergyLabel = computed(() => (todayEnergy.value ? energyLabel(todayEnergy.value) : ''))

function pickMood(id: MoodId) {
  if (todayMood.value) return
  draft.value = draft.value === id ? '' : id
}

function celebrate() {
  const emojis = ['💗', '💖', '✨', '🌸', '💫', '🤍', '💞']
  const stamp = Date.now()
  burst.value = Array.from({ length: 14 }, (_, i) => ({
    id: stamp + i,
    x: `${(Math.random() * 2 - 1) * 74}px`,
    y: `${-16 - Math.random() * 48}px`,
    d: `${i * 0.028}s`,
    s: `${0.6 + Math.random() * 0.7}`,
    e: emojis[i % emojis.length]!,
  }))
  celebrating.value = true
  window.setTimeout(() => { burst.value = []; celebrating.value = false }, 1500)
}

async function submit() {
  if (!draft.value || saving.value) return
  const picked = draft.value
  const text = note.value
  const power = energy.value
  note.value = ''
  draft.value = ''
  energy.value = 3
  celebrate()
  try {
    await submitMood(picked, text, power)
  } catch {
    moodError.value = '这次没记上，等会儿再试一次'
    window.setTimeout(() => { moodError.value = '' }, 2800)
  }
}

onMounted(() => {
  void loadMood()
  void subscribeMood()
})
onBeforeUnmount(() => { void disconnectMood() })
</script>

<template>
  <main class="main-content home-v2">
    <header class="hv-top">
      <div>
        <p class="hv-made">MADE WITH LOVE · FOR HER</p>
        <h1 class="hv-title">常景琪的专属时光</h1>
      </div>
      <span class="hv-crown" aria-hidden="true"><Crown :size="19" /></span>
    </header>

    <section class="hv-hero" aria-label="常景琪的专属首页">
      <img class="hv-hero-art" :src="asset('/hero-princess.jpg')" alt="拿着星星魔法棒和小樱牌的常景琪" fetchpriority="high">
      <span class="hv-hero-glow" aria-hidden="true" />
      <span class="hv-hero-pill">MY PRINCESS · 专属时光</span>
      <div class="hv-hero-copy">
        <p class="hv-kicker">A LITTLE WORLD BUILT FOR YOU</p>
        <h2>常景琪</h2>
        <p class="hv-sub">今天也想把最好的，都给你。</p>
        <div class="hv-days">
          <Heart :size="13" fill="currentColor" />
          <span class="hv-days-pre">在一起</span>
          <span class="hv-days-num">{{ loveDays }}</span>
          <span class="hv-days-txt">天</span>
        </div>
      </div>
    </section>

    <div class="hv-today">
      <span class="hv-today-date">{{ dateLabel }}</span>
      <span v-if="nextFestText" class="hv-today-next">{{ nextFestText }}</span>
    </div>

    <section class="mo-card" :class="['tone-' + tone, { celebrating }]" aria-label="今天的心情">
      <i class="mo-blob" aria-hidden="true" />
      <i class="mo-sparkle s1" aria-hidden="true" />
      <i class="mo-sparkle s2" aria-hidden="true" />
      <header class="mo-head">
        <h3><Sparkles :size="13" /> 今天的心情</h3>
        <span>{{ shortDate }} · MOOD</span>
      </header>

      <template v-if="!currentMood">
        <p class="mo-ask">{{ moodError || '点一个，让王彬知道你今天过得怎么样' }}</p>
        <div class="mo-options">
          <button
            v-for="m in MOODS"
            :key="m.id"
            type="button"
            class="mo-opt"
            :class="{ active: draft === m.id }"
            @click="pickMood(m.id)"
          >
            <span class="mo-emoji">{{ m.emoji }}</span>
            <span class="mo-label">{{ m.label }}</span>
            <i class="mo-ring" aria-hidden="true" />
          </button>
        </div>

        <Transition name="mo-drop">
          <div v-if="draft" class="mo-editor">
            <div class="mo-power">
              <span class="mo-power-label">今天电量</span>
              <div class="mo-power-dots">
                <button
                  v-for="s in ENERGY_STEPS"
                  :key="s.level"
                  type="button"
                  class="mo-power-dot"
                  :class="{ on: energy >= s.level }"
                  :aria-label="s.label"
                  @click="energy = s.level"
                />
              </div>
              <em class="mo-power-word">{{ energyLabel(energy) }}</em>
            </div>
            <div class="mo-editor-row">
              <input
                v-model="note"
                maxlength="24"
                :placeholder="`${moodById(draft).hint}…（选填一句）`"
              >
              <button type="button" :disabled="saving" @click="submit">
                {{ saving ? '记录中…' : '记下来' }}
              </button>
            </div>
          </div>
        </Transition>
      </template>

      <div v-else class="mo-done">
        <div class="mo-done-emoji">
          <i class="mo-halo" aria-hidden="true" />
          <span>{{ currentMood.emoji }}</span>
        </div>
        <div class="mo-done-copy">
          <strong>{{ currentMood.label }}</strong>
          <p v-if="todayNote">「{{ todayNote }}」</p>
          <div class="mo-done-power">
            <span>今天电量</span>
            <i v-for="s in ENERGY_STEPS" :key="s.level" :class="{ on: todayEnergy >= s.level }" />
            <em>{{ todayEnergyLabel || '没填' }}</em>
          </div>
          <small>今天已经记下啦 · 明天再来</small>
        </div>
      </div>

      <span
        v-for="p in burst"
        :key="p.id"
        class="mo-particle"
        aria-hidden="true"
        :style="{ '--x': p.x, '--y': p.y, '--d': p.d, '--s': p.s }"
      >{{ p.e }}</span>
    </section>

    <section class="hv-note" aria-label="今日情话">
      <span class="hv-note-mark" aria-hidden="true">“</span>
      <p>{{ dailyGreeting }}</p>
      <span class="hv-note-seal" aria-hidden="true">王彬</span>
    </section>

    <p class="hv-sign">只属于王彬和常景琪的小小空间 ♡</p>
  </main>
</template>

<style scoped>
.home-v2{display:flex;flex-direction:column;gap:12px;padding-bottom:6px}
.hv-top{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}
.hv-made{margin:0;font-size:9.5px;letter-spacing:2.2px;color:#b99cb0;font-weight:700}
.hv-title{margin:5px 0 0;font-size:clamp(20px,5.6vw,25px);color:#3f3340;font-weight:900;letter-spacing:.3px}
.hv-crown{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;background:#fff;border:1px solid #f6e2ee;box-shadow:0 6px 16px rgba(206,148,180,.18);color:#d98bb0}

.hv-hero{position:relative;border-radius:28px;overflow:hidden;aspect-ratio:1/1.12;box-shadow:0 20px 44px rgba(120,86,140,.26);border:1px solid #fff;background:#ead9ea}
.hv-hero-art{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 24%;transform:scale(1.02)}
.hv-hero::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(30,18,40,.14) 0%,rgba(30,18,40,0) 34%,rgba(38,20,48,.34) 68%,rgba(26,12,36,.78) 100%)}
.hv-hero::before{content:"";position:absolute;inset:6px;border-radius:23px;border:1px solid rgba(255,255,255,.28);z-index:2;pointer-events:none}
.hv-hero-glow{position:absolute;z-index:1;left:-30%;bottom:-18%;width:120%;height:52%;background:radial-gradient(ellipse at 40% 80%,rgba(255,196,226,.34),rgba(255,196,226,0) 66%);pointer-events:none}
.hv-hero-pill{position:absolute;z-index:3;top:16px;left:16px;padding:6px 13px;border-radius:999px;background:rgba(255,255,255,.2);border:1px solid rgba(255,255,255,.5);backdrop-filter:blur(10px);color:#fff;font-size:9.5px;letter-spacing:1.6px;font-weight:700}
.hv-hero-copy{position:absolute;z-index:3;left:18px;right:18px;bottom:18px;color:#fff}
.hv-kicker{margin:0;font-size:9px;letter-spacing:2px;opacity:.86;font-weight:700}
.hv-hero-copy h2{margin:6px 0 0;font-size:clamp(28px,8.4vw,36px);font-weight:900;letter-spacing:1px;text-shadow:0 2px 12px rgba(40,16,48,.35)}
.hv-sub{margin:6px 0 0;font-size:11.5px;opacity:.94}
.hv-days{display:inline-flex;align-items:baseline;gap:6px;margin-top:13px;padding:9px 15px 10px 13px;border-radius:18px;background:rgba(255,255,255,.18);border:1px solid rgba(255,255,255,.42);backdrop-filter:blur(12px);box-shadow:0 8px 20px rgba(40,16,48,.22)}
.hv-days-pre{font-size:9.5px;font-weight:700;opacity:.9;letter-spacing:.4px}
.hv-days-num{font-size:26px;line-height:.9;font-weight:900;letter-spacing:-.5px;font-variant-numeric:tabular-nums}
.hv-days-txt{font-size:10px;font-weight:800;opacity:.95}

.hv-today{display:flex;align-items:center;gap:8px;padding:9px 14px;border-radius:16px;background:rgba(255,255,255,.72);border:1px solid #f7e6f1;box-shadow:0 8px 18px rgba(190,140,180,.1);backdrop-filter:blur(10px)}
.hv-today-date{font-size:10.5px;font-weight:800;color:#8d6a89;letter-spacing:.2px}
.hv-today-next{margin-left:auto;font-size:10px;font-weight:800;color:#c1618f}

.mo-card{position:relative;overflow:hidden;padding:15px 15px 16px;border-radius:24px;border:1px solid #f8e3f0;background:linear-gradient(150deg,#fffafd,#fff1f8 55%,#f7eeff);box-shadow:0 14px 32px rgba(190,130,170,.16);transition:background .5s ease}
.mo-card::after{content:"";position:absolute;inset:5px;border-radius:19px;border:1px solid rgba(255,214,234,.6);pointer-events:none}
.mo-card::before{content:"";position:absolute;inset:0;background:linear-gradient(115deg,transparent 34%,rgba(255,255,255,.9) 50%,transparent 66%);transform:translateX(-130%);opacity:0;pointer-events:none}
.mo-card.celebrating::before{opacity:1;animation:moSheen .95s ease}
@keyframes moSheen{0%{transform:translateX(-130%)}100%{transform:translateX(130%)}}
.mo-card.celebrating{animation:moFlash .9s ease}
@keyframes moFlash{0%{box-shadow:0 0 0 0 rgba(245,166,201,.55)}45%{box-shadow:0 0 0 12px rgba(245,166,201,0)}100%{box-shadow:0 14px 32px rgba(190,130,170,.16)}}
.mo-sparkle{position:absolute;width:5px;height:5px;border-radius:50%;background:#fff;box-shadow:0 0 8px rgba(255,170,210,.95);pointer-events:none;animation:moTwinkle 3.2s ease-in-out infinite}
.mo-sparkle.s1{top:46px;right:26px}
.mo-sparkle.s2{bottom:24px;left:22px;width:4px;height:4px;animation-delay:1.4s}
@keyframes moTwinkle{0%,100%{opacity:.2;transform:scale(.6)}50%{opacity:1;transform:scale(1.2)}}
.mo-blob{position:absolute;width:210px;height:210px;right:-70px;top:-90px;border-radius:50%;background:radial-gradient(circle,rgba(255,190,225,.55),rgba(255,190,225,0) 68%);animation:moDrift 9s ease-in-out infinite;pointer-events:none}
@keyframes moDrift{0%,100%{transform:translate(0,0) scale(1)}50%{transform:translate(-14px,16px) scale(1.08)}}
.mo-head{position:relative;display:flex;align-items:center;justify-content:space-between;z-index:2}
.mo-head h3{display:flex;align-items:center;gap:6px;margin:0;font-size:12.5px;font-weight:900;color:#7c4a72}
.mo-head span{font-size:8.5px;letter-spacing:1.6px;font-weight:800;color:#c9a6c3}
.mo-ask{margin:8px 0 0;font-size:10px;color:#ab96ab}
.mo-options{position:relative;display:grid;grid-template-columns:repeat(4,1fr);gap:7px;margin-top:12px;z-index:2}
.mo-opt{position:relative;display:flex;flex-direction:column;align-items:center;gap:5px;padding:10px 4px 8px;border-radius:18px;border:1px solid #f7e8f2;background:#fff;cursor:pointer;transition:transform .2s cubic-bezier(.2,.9,.3,1.2),box-shadow .2s,border-color .2s}
.mo-opt:active{transform:scale(.94)}
.mo-emoji{font-size:23px;line-height:1;transition:transform .25s cubic-bezier(.2,.9,.3,1.4)}
.mo-opt.active{border-color:#f7b6d3;background:linear-gradient(165deg,#fff,#ffeaf4);box-shadow:0 10px 22px rgba(235,140,185,.28);transform:translateY(-3px)}
.mo-opt.active .mo-emoji{animation:moPop 1.4s ease-in-out infinite}
.mo-label{font-size:9.5px;font-weight:800;color:#6d4c69}
.mo-ring{position:absolute;inset:-1px;border-radius:18px;border:1px solid transparent}
.mo-opt.active .mo-ring{border-color:rgba(247,182,211,.7);animation:moRing 1.9s ease-out infinite}
@keyframes moRing{0%{box-shadow:0 0 0 0 rgba(247,168,205,.5)}100%{box-shadow:0 0 0 10px rgba(247,168,205,0)}}
@keyframes moPop{0%,100%{transform:scale(1.16)}50%{transform:scale(1.28)}}

.mo-editor{position:relative;display:flex;flex-direction:column;gap:8px;margin-top:11px;z-index:2}
.mo-editor-row{display:flex;gap:8px}
.mo-power{display:flex;align-items:center;gap:8px;padding:7px 11px;border-radius:13px;background:rgba(255,255,255,.72);border:1px solid #f6e2ef}
.mo-power-label{font-size:9px;font-weight:800;color:#a98aa5;letter-spacing:.3px}
.mo-power-dots{display:flex;gap:5px}
.mo-power-dot{width:13px;height:13px;padding:0;border:1px solid #f0d9e8;border-radius:50%;background:#fff;cursor:pointer;transition:transform .18s cubic-bezier(.2,.9,.3,1.4),background .22s,box-shadow .22s}
.mo-power-dot:active{transform:scale(.86)}
.mo-power-dot.on{border-color:transparent;background:linear-gradient(135deg,#c89bf0,#f5a6c9);box-shadow:0 0 8px rgba(240,150,195,.55)}
.mo-power-word{margin-left:auto;font-style:normal;font-size:9px;font-weight:900;color:#d16b96}
.mo-editor input{flex:1;min-width:0;height:38px;padding:0 13px;border-radius:13px;border:1px solid #f4dcea;background:rgba(255,255,255,.92);font-size:11px;color:#5f4459;outline:none}
.mo-editor input::placeholder{color:#c0aabf}
.mo-editor input:focus{border-color:#f0b3d0;box-shadow:0 0 0 3px rgba(244,190,215,.28)}
.mo-editor-row button{flex:0 0 auto;height:38px;padding:0 16px;border-radius:13px;border:0;background:linear-gradient(135deg,#f5a6c9,#c89bf0);color:#fff;font-size:11.5px;font-weight:900;cursor:pointer;box-shadow:0 10px 20px rgba(226,140,185,.32)}
.mo-editor-row button:disabled{opacity:.6}

.mo-done{position:relative;display:flex;align-items:center;gap:14px;margin-top:12px;z-index:2}
.mo-done-emoji{position:relative;width:64px;height:64px;flex:0 0 auto;border-radius:22px;display:grid;place-items:center;font-size:32px;background:linear-gradient(160deg,#fff,#fdeef7);border:1px solid #fbdcec;box-shadow:0 10px 24px rgba(230,150,190,.22);animation:moFloat 3.6s ease-in-out infinite}
.mo-halo{position:absolute;inset:-10px;border-radius:26px;background:radial-gradient(circle,rgba(255,180,215,.55),rgba(255,180,215,0) 66%);z-index:-1;animation:moHalo 2.8s ease-in-out infinite}
@keyframes moFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}
@keyframes moHalo{0%,100%{opacity:.55;transform:scale(.96)}50%{opacity:1;transform:scale(1.06)}}
.mo-done-copy{flex:1;min-width:0}
.mo-done-copy strong{display:block;font-size:14px;font-weight:900;color:#7a3f6d}
.mo-done-copy p{margin:4px 0 0;font-size:11px;color:#8c6a86;line-height:1.6}
.mo-done-copy small{display:block;margin-top:5px;font-size:9px;color:#bda4b9}
.mo-done-power{display:flex;align-items:center;gap:4px;margin-top:6px}
.mo-done-power span{font-size:8.5px;font-weight:800;color:#b190ae;margin-right:2px}
.mo-done-power i{width:7px;height:7px;border-radius:50%;background:#f1dcea}
.mo-done-power i.on{background:linear-gradient(135deg,#c89bf0,#f5a6c9);box-shadow:0 0 6px rgba(240,150,195,.6)}
.mo-done-power em{margin-left:4px;font-style:normal;font-size:8.5px;font-weight:900;color:#d16b96}

.mo-particle{position:absolute;left:50%;top:46%;font-size:12px;pointer-events:none;opacity:0;z-index:5;animation:moBurst 1s ease-out var(--d) forwards}
@keyframes moBurst{0%{opacity:1;transform:translate(-50%,-50%) scale(.4)}100%{opacity:0;transform:translate(calc(-50% + var(--x)),calc(-50% + var(--y))) scale(var(--s)) rotate(18deg)}}

.tone-happy{background:linear-gradient(150deg,#fffdf6,#fff3e2 55%,#ffeaf3)}
.tone-tired{background:linear-gradient(150deg,#fafcff,#eef3ff 60%,#f6f0ff)}
.tone-love{background:linear-gradient(150deg,#fff9fd,#ffe9f3 58%,#fdeeff)}
.tone-sad{background:linear-gradient(150deg,#f8f7fc,#eef0f8 60%,#f2ecf8)}

.hv-note{position:relative;padding:16px 16px 20px;border-radius:22px;background:linear-gradient(150deg,#fffafd,#fff2f8 60%,#f8efff);border:1px solid #fbe6f2;box-shadow:0 12px 28px rgba(190,140,180,.13)}
.hv-note p{margin:0;padding-left:14px;padding-right:46px;font-size:12px;line-height:1.85;color:#6b5168;letter-spacing:.2px}
.hv-note-mark{position:absolute;left:12px;top:6px;font-size:30px;line-height:1;color:#f2c7dd;font-family:Georgia,serif}
.hv-note-seal{position:absolute;right:14px;bottom:12px;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font-size:9.5px;font-weight:800;color:#d16b96;border:1px dashed #f2bad2;background:rgba(255,255,255,.7);transform:rotate(-9deg)}

.hv-sign{margin:4px 0 0;text-align:center;font-size:9.5px;color:#c0adbd}

@media (prefers-reduced-motion: reduce){
  .mo-blob,.mo-opt.active .mo-emoji,.mo-opt.active .mo-ring,.mo-done-emoji,.mo-halo,.mo-card.celebrating,.mo-particle{animation:none !important}
}
</style>
