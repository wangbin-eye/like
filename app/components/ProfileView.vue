<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { Camera, Sparkles } from '@lucide/vue'
import { useAnniversaries } from '../composables/useAnniversaries'
import { useAccountManagement } from '../composables/useAccountManagement'
import { useCoupleAuth } from '../composables/useCoupleAuth'
import { prepareImageForUpload } from '../composables/useMediaUrls'
import { moodById, useMoodCheckin } from '../composables/useMoodCheckin'
import { useTheme } from '../composables/useTheme'
import { useAsset } from '../composables/useAsset'
import { nextFestival } from '../utils/festivals'

const asset = useAsset()
const { loveDays, relationshipStart, loadAnniversaries } = useAnniversaries()
const { profile, demoMode } = useCoupleAuth()
const { members, loadMembers, uploadAvatar } = useAccountManagement()
const { totalCheckins, recent, loadStats, loadRecent } = useMoodCheckin()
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
const today = new Date().toLocaleDateString('sv-SE')

function dayLabel(date: string) {
  if (date === today) return '今天'
  const [, m, d] = date.split('-')
  return `${Number(m)}月${Number(d)}日`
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
  void loadRecent()
})

watch(() => profile.value?.coupleId, (coupleId) => {
  if (coupleId) {
    void loadStats()
    void loadRecent()
    void loadMembers()
  }
})
</script>

<template>
  <main class="pv-page">
    <section class="pv-cover" aria-label="专属空间">
      <img class="pv-cover-art" :src="asset('/cover-profile.jpg')" alt="" aria-hidden="true">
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
        <span>一起走过</span>
        <small>个月</small>
      </div>
      <div class="pv-stat">
        <b>{{ totalCheckins }}</b>
        <span>心情打卡</span>
        <small>次</small>
      </div>
      <div class="pv-stat">
        <b>{{ toThousand }}</b>
        <span>到第 1000 天</span>
        <small>还差</small>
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

    <section class="pv-mood" aria-label="最近的心情">
      <header>
        <h2>最近的心情</h2>
        <span>MOOD</span>
      </header>
      <ul v-if="recent.length" class="pv-mood-list">
        <li v-for="row in recent" :key="row.date">
          <span class="pv-mood-emoji" aria-hidden="true">{{ moodById(row.mood).emoji }}</span>
          <div class="pv-mood-copy">
            <strong>{{ moodById(row.mood).label }}</strong>
            <small>{{ row.note || moodById(row.mood).hint }}</small>
          </div>
          <em>{{ dayLabel(row.date) }}</em>
        </li>
      </ul>
      <p v-else class="pv-mood-empty">还没有记录，等她点下第一个心情吧。</p>
    </section>

    <footer class="pv-foot">
      <p><span aria-hidden="true">♥</span> 只属于王彬和常景琪的小空间</p>
      <small>MADE BY 王彬 · SINCE {{ startLabel }}</small>
    </footer>
  </main>
</template>

<style scoped>
.pv-page{display:flex;flex-direction:column;gap:13px;padding-bottom:10px}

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

/* —— 主题 —— */
.pv-theme{border-radius:24px;padding:14px;background:#fffdfe;border:1px solid #f3e3f0;box-shadow:0 12px 28px rgba(150,110,160,.12)}
.pv-theme header{display:flex;align-items:center;justify-content:space-between;margin-bottom:11px}
.pv-theme h2{display:flex;align-items:center;gap:6px;margin:0;font-size:13.5px;font-weight:900;color:#6f4a70}
.pv-theme header > span{font-size:8px;letter-spacing:1.6px;color:#c8a6bb;font-weight:700}
.pv-swatches{display:grid;grid-template-columns:repeat(4,1fr);gap:7px}
.pv-swatch{display:flex;flex-direction:column;align-items:center;gap:6px;padding:10px 3px 8px;border-radius:15px;border:1px solid #f4e6f0;background:#fff;cursor:pointer;transition:transform .18s ease,box-shadow .18s ease,border-color .18s ease}
.pv-swatch.active{border-color:#f0b7cf;background:linear-gradient(170deg,#fff8fc,#fdf0f8);box-shadow:0 10px 20px rgba(224,140,180,.22);transform:translateY(-2px)}
.pv-dot{width:24px;height:24px;border-radius:50%;box-shadow:inset 0 0 0 3px rgba(255,255,255,.72),0 3px 8px rgba(150,110,150,.18)}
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

/* —— 最近的心情 —— */
.pv-mood{border-radius:22px;padding:14px 15px 12px;background:#fffdfe;border:1px solid #f3e3f0;box-shadow:0 12px 26px rgba(150,110,160,.11)}
.pv-mood header{display:flex;align-items:center;justify-content:space-between;margin-bottom:9px}
.pv-mood h2{margin:0;font-size:13px;font-weight:900;color:#6f4a70}
.pv-mood header span{font-size:8px;letter-spacing:1.6px;color:#c8a6bb;font-weight:700}
.pv-mood-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:7px}
.pv-mood-list li{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:14px;background:linear-gradient(120deg,#fff8fc,#fbf5ff);border:1px solid #f7eaf3}
.pv-mood-emoji{flex:0 0 auto;width:30px;height:30px;border-radius:11px;display:grid;place-items:center;font-size:16px;background:#fff;border:1px solid #f6e6f0}
.pv-mood-copy{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
.pv-mood-copy strong{font-size:11.5px;color:#54344f;font-weight:800}
.pv-mood-copy small{font-size:9.5px;color:#ab93a8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pv-mood-list em{font-style:normal;font-size:8.5px;color:#c0aabb;flex:0 0 auto}
.pv-mood-empty{margin:4px 0 2px;font-size:10px;color:#b0a0ae;text-align:center;padding:10px 0 6px}

/* —— 页脚 —— */
.pv-foot{display:flex;flex-direction:column;align-items:center;gap:4px;padding:6px 0 2px}
.pv-foot p{margin:0;font-size:9.5px;color:#b39fac;display:flex;align-items:center;gap:5px}
.pv-foot p span{color:#e79ec2;font-size:9px}
.pv-foot small{font-size:7.5px;letter-spacing:1.4px;color:#cbb6c2;font-weight:700}
</style>
