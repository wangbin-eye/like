<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { CalendarDays, Check, Heart, LoaderCircle, Plus, Sparkles, Star, Trash2, X } from '@lucide/vue'
import type { Anniversary, AnniversaryKind } from '../composables/useAnniversaries'
import { useAnniversaries } from '../composables/useAnniversaries'
import { useAsset } from '../composables/useAsset'
import { useTheme } from '../composables/useTheme'

const asset = useAsset()
const { current: themeId } = useTheme()
const coverSrc = computed(() => asset(themeId.value === 'winter' ? '/cover-winter.jpg' : '/cover-anniversary.jpg'))
const { anniversaries, relationshipStart, loadAnniversaries, createAnniversary, updateAnniversary, deleteAnniversary } = useAnniversaries()

const now = ref(new Date())
let timer: ReturnType<typeof setInterval> | undefined

const startDate = computed(() => {
  const [y, m, d] = (relationshipStart.value || '2025-10-06').split('-').map(Number)
  return new Date(y!, m! - 1, d!, 0, 0, 0)
})
const todayMid = computed(() => {
  const n = now.value
  return new Date(n.getFullYear(), n.getMonth(), n.getDate())
})

const totalSeconds = computed(() => Math.max(0, Math.floor((now.value.getTime() - startDate.value.getTime()) / 1000)))
const elapsed = computed(() => ({
  days: Math.floor(totalSeconds.value / 86400),
  hours: Math.floor((totalSeconds.value % 86400) / 3600),
  minutes: Math.floor((totalSeconds.value % 3600) / 60),
  seconds: totalSeconds.value % 60,
}))
const shownDays = ref(0)
const shownRing = ref(0)
const shownMonths = ref(0)
const shownHours = ref(0)
const shownGrand = ref(0)
let tweenReady = false
const counting = ref(true)
const bump = ref(false)
let bumpTimer: ReturnType<typeof setTimeout> | undefined

function finishCount() {
  counting.value = false
  bump.value = true
  if (bumpTimer) clearTimeout(bumpTimer)
  bumpTimer = setTimeout(() => { bump.value = false }, 760)
}

function tweenTo(target: { value: number }, to: number, duration = 1100, onDone?: () => void) {
  if (!import.meta.client) { target.value = to; onDone?.(); return }
  const from = target.value
  const started = performance.now()
  const run = (t: number) => {
    const p = Math.min(1, (t - started) / duration)
    const eased = 1 - Math.pow(1 - p, 3)
    target.value = Math.round(from + (to - from) * eased)
    if (p < 1) requestAnimationFrame(run)
    else onDone?.()
  }
  requestAnimationFrame(run)
}

const dayText = computed(() => shownDays.value.toLocaleString('en-US'))
const hourText = computed(() => String(elapsed.value.hours).padStart(2, '0'))
const minuteText = computed(() => String(elapsed.value.minutes).padStart(2, '0'))
const secondText = computed(() => String(elapsed.value.seconds).padStart(2, '0'))
const hms = computed(() => [
  { label: '时', value: hourText.value },
  { label: '分', value: minuteText.value },
  { label: '秒', value: secondText.value },
])
const beat = ref(false)
let beatTimer: ReturnType<typeof setTimeout> | undefined
const showerOn = ref(false)
let showerTimer: ReturnType<typeof setInterval> | undefined
let showerOffTimer: ReturnType<typeof setTimeout> | undefined
const showerDrops = [
  { left: '4%', delay: '0s', dur: '2.9s', size: 28, char: '♥', rot: '-24deg' },
  { left: '12%', delay: '.35s', dur: '3.3s', size: 20, char: '✦', rot: '18deg' },
  { left: '21%', delay: '.12s', dur: '3.1s', size: 34, char: '♥', rot: '22deg' },
  { left: '30%', delay: '.55s', dur: '2.7s', size: 22, char: '♥', rot: '-12deg' },
  { left: '39%', delay: '.24s', dur: '3.4s', size: 26, char: '✦', rot: '30deg' },
  { left: '47%', delay: '.7s', dur: '3s', size: 36, char: '♥', rot: '-28deg' },
  { left: '55%', delay: '.05s', dur: '3.2s', size: 20, char: '♥', rot: '16deg' },
  { left: '63%', delay: '.45s', dur: '2.8s', size: 30, char: '♥', rot: '-18deg' },
  { left: '71%', delay: '.28s', dur: '3.5s', size: 24, char: '✦', rot: '24deg' },
  { left: '79%', delay: '.62s', dur: '3s', size: 28, char: '♥', rot: '-22deg' },
  { left: '88%', delay: '.16s', dur: '3.2s', size: 22, char: '♥', rot: '14deg' },
  { left: '95%', delay: '.5s', dur: '3.4s', size: 32, char: '♥', rot: '-16deg' },
  { left: '8%', delay: '.9s', dur: '3.1s', size: 24, char: '♥', rot: '20deg' },
  { left: '34%', delay: '1.05s', dur: '2.9s', size: 30, char: '♥', rot: '-20deg' },
  { left: '59%', delay: '.85s', dur: '3.3s', size: 22, char: '✦', rot: '26deg' },
  { left: '84%', delay: '1.15s', dur: '3s', size: 34, char: '♥', rot: '-14deg' },
]
function startShower() {
  showerOn.value = true
  if (showerOffTimer) clearTimeout(showerOffTimer)
  showerOffTimer = setTimeout(() => { showerOn.value = false }, 4200)
}
const sparkSpots = [
  { left: '16%', bottom: '26%', size: 9, delay: '0s' },
  { left: '42%', bottom: '62%', size: 7, delay: '.12s' },
  { left: '68%', bottom: '30%', size: 10, delay: '.05s' },
  { left: '86%', bottom: '58%', size: 7, delay: '.18s' },
]
watch(secondText, () => {
  beat.value = true
  if (beatTimer) clearTimeout(beatTimer)
  beatTimer = setTimeout(() => { beat.value = false }, 640)
})
const startLabel = computed(() => {
  const d = startDate.value
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')} 开始`
})

const dayCount = computed(() => elapsed.value.days)
const milestone = computed(() => (dayCount.value > 0 && dayCount.value % 100 === 0 ? dayCount.value : Math.ceil(dayCount.value / 100) * 100))
const toMilestone = computed(() => Math.max(0, milestone.value - dayCount.value))
const milestoneDate = computed(() => new Date(startDate.value.getFullYear(), startDate.value.getMonth(), startDate.value.getDate() + milestone.value))

const monthsTogether = computed(() => {
  const s = startDate.value
  const n = now.value
  let months = (n.getFullYear() - s.getFullYear()) * 12 + (n.getMonth() - s.getMonth())
  if (n.getDate() < s.getDate()) months -= 1
  return Math.max(0, months)
})
const toGrand = computed(() => Math.max(0, 1000 - dayCount.value))

const KIND_META: Record<AnniversaryKind, { label: string; emoji: string }> = {
  anniversary: { label: '纪念日', emoji: '💞' },
  birthday: { label: '生日', emoji: '🎂' },
  travel: { label: '旅行', emoji: '✈️' },
  custom: { label: '小日子', emoji: '✨' },
}

function localDate(value: string) {
  const [y, m, d] = value.split('-').map(Number)
  return new Date(y!, m! - 1, d!)
}
function occurrenceOf(item: Anniversary) {
  const base = localDate(item.eventDate)
  if (!item.recurring) return base
  const today = todayMid.value
  let next = new Date(today.getFullYear(), base.getMonth(), base.getDate())
  if (next.getTime() < today.getTime()) next = new Date(today.getFullYear() + 1, base.getMonth(), base.getDate())
  return next
}
function daysOf(item: Anniversary) {
  return Math.round((occurrenceOf(item).getTime() - todayMid.value.getTime()) / 86400000)
}

const list = computed(() =>
  anniversaries.value
    .map(item => ({
      ...item,
      days: daysOf(item),
      years: occurrenceOf(item).getFullYear() - Number(item.eventDate.slice(0, 4)),
    }))
    .sort((a, b) => Number(a.days < 0) - Number(b.days < 0) || a.days - b.days),
)
const nextItem = computed(() => list.value.find(item => item.days >= 0) || null)

const nextDays = computed(() => (nextItem.value ? nextItem.value.days : toMilestone.value))
const nextTitle = computed(() => (nextItem.value ? nextItem.value.title : `第 ${milestone.value} 天`))
const nextDate = computed(() => (nextItem.value ? occurrenceOf(nextItem.value) : milestoneDate.value))
const nextDateLabel = computed(() => `${nextDate.value.getFullYear()}年${nextDate.value.getMonth() + 1}月${nextDate.value.getDate()}日`)
const nextExtra = computed(() => {
  const item = nextItem.value
  if (!item) return `在一起 ${milestone.value} 天`
  if (item.kind === 'birthday') return item.recurring ? '每年这天' : '生日'
  if (item.recurring && item.years >= 1) return `第 ${item.years} 周年`
  return item.recurring ? '每年这天' : '只此一天'
})
const ringPct = computed(() => {
  const days = nextDays.value
  const clamp = (n: number) => Math.min(100, Math.max(0, Math.round(n)))
  if (nextItem.value) {
    const item = nextItem.value
    const cycle = item.recurring
      ? 365
      : Math.max(1, Math.round((localDate(item.eventDate).getTime() - startDate.value.getTime()) / 86400000))
    return clamp(((cycle - days) / cycle) * 100)
  }
  return clamp(100 - days)
})
const RING_LEN = 263.89
const ringOffset = computed(() => (RING_LEN * (1 - shownRing.value / 100)).toFixed(1))

const hoursNumber = computed(() => Math.floor(totalSeconds.value / 3600))
const hoursText = computed(() => shownHours.value.toLocaleString('en-US'))

watch(() => elapsed.value.days, value => { if (tweenReady) shownDays.value = value })
watch(ringPct, value => { if (tweenReady) shownRing.value = value })
watch(hoursNumber, value => { if (tweenReady) shownHours.value = value })

const roadPct = computed(() => Math.min(100, Math.max(0, (dayCount.value / 1000) * 100)).toFixed(1))
const ticks = [0, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000]

function monthOf(item: Anniversary) {
  return `${localDate(item.eventDate).getMonth() + 1}月`
}
function dayOf(item: Anniversary) {
  return localDate(item.eventDate).getDate()
}
function daysText(item: { days: number }) {
  if (item.days === 0) return '就是今天'
  if (item.days < 0) return `${Math.abs(item.days)} 天前`
  return `还有 ${item.days} 天`
}

const stars = [
  { top: '10%', left: '7%', size: 2, delay: '0s' },
  { top: '16%', left: '32%', size: 3, delay: '.9s' },
  { top: '8%', left: '62%', size: 2, delay: '1.7s' },
  { top: '24%', left: '86%', size: 3, delay: '.4s' },
  { top: '44%', left: '12%', size: 2, delay: '2.2s' },
  { top: '52%', left: '78%', size: 2, delay: '1.2s' },
  { top: '34%', left: '52%', size: 2, delay: '2.8s' },
  { top: '66%', left: '38%', size: 3, delay: '.7s' },
]

function chars(value: string) {
  return value.split('')
}

const sheetOpen = ref(false)
const editingId = ref<string | null>(null)
const form = reactive({
  title: '',
  date: new Date().toISOString().slice(0, 10),
  kind: 'anniversary' as AnniversaryKind,
  recurring: true,
  note: '',
})
const saving = ref(false)
const adding = ref(false)
const confirmDelete = ref(false)
const errorMessage = ref('')
const toast = ref('')
const bursting = ref(false)
let toastTimer: ReturnType<typeof setTimeout> | undefined
let burstTimer: ReturnType<typeof setTimeout> | undefined

function showToast(text: string) {
  toast.value = text
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { toast.value = '' }, 2000)
}
function burst() {
  bursting.value = true
  if (burstTimer) clearTimeout(burstTimer)
  burstTimer = setTimeout(() => { bursting.value = false }, 900)
}
function openCreate(prefill?: Partial<{ title: string; date: string; kind: AnniversaryKind; recurring: boolean; note: string }>) {
  editingId.value = null
  Object.assign(form, {
    title: '',
    date: new Date().toISOString().slice(0, 10),
    kind: 'anniversary' as AnniversaryKind,
    recurring: true,
    note: '',
  }, prefill || {})
  errorMessage.value = ''
  confirmDelete.value = false
  sheetOpen.value = true
}
function openEdit(item: Anniversary) {
  editingId.value = item.id
  Object.assign(form, { title: item.title, date: item.eventDate, kind: item.kind, recurring: item.recurring, note: item.note || '' })
  errorMessage.value = ''
  confirmDelete.value = false
  sheetOpen.value = true
}
function closeSheet() {
  if (saving.value) return
  sheetOpen.value = false
}

async function save() {
  if (saving.value) return
  if (!form.title.trim()) { errorMessage.value = '给这个日子起个名字吧'; return }
  if (!form.date) { errorMessage.value = '选一个日期'; return }
  saving.value = true
  errorMessage.value = ''
  try {
    if (editingId.value) {
      await updateAnniversary(editingId.value, { ...form, title: form.title.trim() })
      showToast('改好啦 ✨')
    } else {
      await createAnniversary({ ...form, title: form.title.trim() })
      showToast('记下来啦 ❤️')
    }
    burst()
    sheetOpen.value = false
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '保存失败，再试一次'
  } finally {
    saving.value = false
  }
}

async function removeCurrent() {
  if (!editingId.value || saving.value) return
  if (!confirmDelete.value) { confirmDelete.value = true; return }
  saving.value = true
  try {
    const target = anniversaries.value.find(item => item.id === editingId.value)
    if (target) await deleteAnniversary(target)
    sheetOpen.value = false
    showToast('已经移除')
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '删除失败，再试一次'
  } finally {
    saving.value = false
    confirmDelete.value = false
  }
}

const kinds = (Object.keys(KIND_META) as AnniversaryKind[]).map(id => ({ id, ...KIND_META[id] }))

const templates = [
  { title: '我们在一起啦', date: '2025-10-06', kind: 'anniversary' as AnniversaryKind, recurring: true, note: '故事从这天开始' },
  { title: '在一起 500 天', date: '2027-02-18', kind: 'anniversary' as AnniversaryKind, recurring: false, note: '第 500 天' },
  { title: '在一起 1000 天', date: '2028-07-02', kind: 'anniversary' as AnniversaryKind, recurring: false, note: '第 1000 天' },
  { title: '景琪的生日', date: '', kind: 'birthday' as AnniversaryKind, recurring: true, note: '每年都要记得' },
  { title: '再加一个日子', date: '', kind: 'custom' as AnniversaryKind, recurring: true, note: '' },
]

async function useTemplate(tpl: (typeof templates)[number]) {
  if (tpl.title === '再加一个日子') { openCreate(); return }
  if (!tpl.date) { openCreate({ title: tpl.title, date: '', kind: tpl.kind, recurring: tpl.recurring, note: tpl.note }); return }
  if (adding.value) return
  adding.value = true
  try {
    await createAnniversary({ title: tpl.title, eventDate: tpl.date, kind: tpl.kind, recurring: tpl.recurring, note: tpl.note })
    showToast('记下来啦 ❤️')
    burst()
  } catch (error) {
    showToast(error instanceof Error ? error.message : '添加失败，再试一次')
  } finally {
    adding.value = false
  }
}

onMounted(() => {
  void loadAnniversaries()
  timer = setInterval(() => { now.value = new Date() }, 1000)
  tweenReady = true
  tweenTo(shownDays, elapsed.value.days, 1200, finishCount)
  tweenTo(shownRing, ringPct.value, 1200)
  tweenTo(shownMonths, monthsTogether.value, 1000)
  tweenTo(shownHours, Math.floor(totalSeconds.value / 3600), 1200)
  tweenTo(shownGrand, toGrand.value, 1200)
  showerTimer = setInterval(startShower, 10000)
  setTimeout(startShower, 5200)
})
onBeforeUnmount(() => {
  if (timer) clearInterval(timer)
  if (toastTimer) clearTimeout(toastTimer)
  if (burstTimer) clearTimeout(burstTimer)
  if (bumpTimer) clearTimeout(bumpTimer)
  if (beatTimer) clearTimeout(beatTimer)
  if (showerTimer) clearInterval(showerTimer)
  if (showerOffTimer) clearTimeout(showerOffTimer)
})
</script>

<template>
  <main class="av-page">
    <section class="av-cover" :class="{ beat }" aria-label="在一起的时间">
      <img :src="coverSrc" alt="" aria-hidden="true" fetchpriority="high">
      <div class="av-cover-shade" aria-hidden="true" />
      <span v-for="(s, i) in stars" :key="i" class="av-star" aria-hidden="true" :style="{ top: s.top, left: s.left, width: s.size + 'px', height: s.size + 'px', animationDelay: s.delay }" />
      <div class="av-bubbles" aria-hidden="true">
        <i /><i /><i />
      </div>

      <div class="av-cover-top">
        <p class="av-kicker">SPECIAL DAYS</p>
        <h1 class="av-title">我们的<span>纪念日</span></h1>
      </div>

      <div class="av-glass" :class="{ beat }">
        <span class="av-glass-sparks" aria-hidden="true">
          <i
            v-for="(spot, i) in sparkSpots"
            :key="'gs' + secondText + i"
            :style="{ left: spot.left, bottom: spot.bottom, fontSize: spot.size + 'px', animationDelay: spot.delay }"
          >{{ i % 2 ? '✦' : '♥' }}</i>
        </span>
        <div class="av-days" :class="{ 'is-counting': counting, bump }">
          <span class="av-num">
            <template v-for="(ch, i) in chars(dayText)" :key="'d' + i">
              <span v-if="ch === ','" class="av-sep">,</span>
              <span v-else class="av-slot">
                <span :key="ch" class="av-digit">{{ ch }}</span>
              </span>
            </template>
          </span>
          <span class="av-tian">天</span>
        </div>
        <div class="av-hms">
          <div v-for="u in hms" :key="u.label" :class="{ tick: u.label === '秒' }">
            <b :key="u.value">{{ u.value }}</b>
            <small>{{ u.label }}</small>
            <span v-if="u.label === '秒'" :key="'sp' + u.value" class="av-spark" aria-hidden="true" />
          </div>
        </div>
      </div>

      <p class="av-since">
        <Heart :size="10" fill="currentColor" />
        {{ startLabel }}
        <span class="av-since-tag">一直在一起</span>
      </p>
    </section>

    <section class="av-next" :class="{ 'is-today': nextDays === 0 }">
      <span class="av-next-glow" aria-hidden="true" />
      <span class="av-next-glow warm" aria-hidden="true" />
      <div class="av-next-copy">
        <p class="av-next-kicker">
          <Sparkles :size="12" />
          {{ nextItem ? '下一个纪念日' : '下一个里程碑' }}
        </p>
        <h2 class="av-next-title">{{ nextTitle }}</h2>
        <p class="av-next-big">
          <template v-if="nextDays > 0">还有 <b>{{ nextDays }}</b> 天</template>
          <template v-else>就是今天！</template>
        </p>
        <p class="av-next-sub">{{ nextDateLabel }} · {{ nextExtra }}</p>
      </div>

      <div class="av-ring" aria-hidden="true">
        <svg viewBox="0 0 100 100">
          <circle class="av-ring-bg" cx="50" cy="50" r="42" />
          <circle class="av-ring-fg" cx="50" cy="50" r="42" :style="{ strokeDashoffset: ringOffset }" />
        </svg>
        <span class="av-ring-txt">{{ shownRing }}<small>%</small></span>
        <span class="av-ring-spark" />
      </div>
    </section>

    <section class="av-road">
      <div class="av-road-head">
        <h3>我们的 1000 天</h3>
        <span>{{ shownDays }} / 1000</span>
      </div>
      <div class="av-axis">
        <span class="av-axis-fill" :style="{ width: roadPct + '%' }" />
        <i
          v-for="t in ticks"
          :key="t"
          class="av-tick"
          :class="{ lit: t <= dayCount, big: t === milestone }"
          :style="{ left: t / 10 + '%' }"
        />
        <span class="av-axis-dot" :style="{ left: roadPct + '%' }" />
      </div>
      <div class="av-road-foot">
        <span>起点</span>
        <span class="av-road-now">第 {{ milestone }} 天 · 还有 {{ toMilestone }} 天</span>
        <span>1000 天</span>
      </div>
    </section>

    <section class="av-list">
      <header class="av-list-head">
        <h3>纪念日清单</h3>
        <span>{{ list.length ? `共 ${list.length} 个日子` : 'ADD YOUR DAYS' }}</span>
      </header>

      <div v-if="list.length" class="av-items">
        <button
          v-for="(item, index) in list"
          :key="item.id"
          type="button"
          class="av-item"
          :class="{ 'is-today': item.days === 0, 'is-past': item.days < 0 }"
          :style="{ animationDelay: index * 55 + 'ms' }"
          @click="openEdit(item)"
        >
          <span class="av-date">
            <small>{{ monthOf(item) }}</small>
            <b>{{ dayOf(item) }}</b>
          </span>
          <span class="av-item-copy">
            <strong>{{ item.title }}</strong>
            <small>
              <i>{{ KIND_META[item.kind].emoji }}</i>
              {{ KIND_META[item.kind].label }}
              <template v-if="item.recurring && item.years >= 1"> · 第 {{ item.years }} 周年</template>
              <template v-else-if="item.recurring"> · 每年</template>
            </small>
          </span>
          <span class="av-left-days">{{ daysText(item) }}</span>
          <span class="av-item-heart" aria-hidden="true"><Heart :size="10" fill="currentColor" /></span>
        </button>
      </div>

      <div v-else class="av-empty">
        <span class="av-ghost" aria-hidden="true"><Star :size="26" fill="currentColor" /></span>
        <p class="av-empty-title">还没有纪念日</p>
        <p class="av-empty-sub">挑一个先放进来，之后随时都能改</p>
        <div class="av-tpl">
          <button v-for="tpl in templates" :key="tpl.title" type="button" :disabled="adding" @click="useTemplate(tpl)">
            <span>{{ tpl.title }}</span>
            <small>{{ tpl.date ? tpl.date.replace(/-/g, '.') : '点一下填日期' }}</small>
            <i>+</i>
          </button>
        </div>
      </div>
    </section>

    <section class="av-brief" aria-label="一起走过的时光">
      <div>
        <b>{{ shownMonths }}</b>
        <span>个月 · 一起走过</span>
      </div>
      <div>
        <b>{{ hoursText }}</b>
        <span>小时 · 一起度过</span>
      </div>
      <div>
        <b>{{ shownGrand }}</b>
        <span>天 · 到 1000 天</span>
      </div>
    </section>

    <p class="av-foot">每一个被记住的日子，都属于我们</p>

    <Teleport to="body">
      <button v-if="!sheetOpen && list.length" class="av-add" type="button" aria-label="添加纪念日" title="添加纪念日" @click="openCreate()">
        <Plus :size="22" />
      </button>
    </Teleport>

    <Teleport to="body">
      <div v-if="sheetOpen" class="av-overlay" @click.self="closeSheet">
        <section class="av-sheet" role="dialog" aria-modal="true" aria-labelledby="av-sheet-title">
          <header>
            <div>
              <p class="av-sheet-kicker">{{ editingId ? 'EDIT A DAY' : 'NEW DAY' }}</p>
              <h2 id="av-sheet-title">{{ editingId ? '这个日子' : '记一个日子' }}</h2>
            </div>
            <button type="button" aria-label="关闭" @click="closeSheet"><X :size="19" /></button>
          </header>

          <label class="av-field">
            <span>叫什么</span>
            <input v-model="form.title" maxlength="30" placeholder="例如：第一次一起看海">
          </label>

          <div class="av-field-row">
            <label class="av-field">
              <span>哪一天</span>
              <div class="av-input-icon">
                <CalendarDays :size="16" />
                <input v-model="form.date" type="date">
              </div>
            </label>
            <label class="av-field">
              <span>每年都过</span>
              <button type="button" class="av-switch" :class="{ on: form.recurring }" @click="form.recurring = !form.recurring">
                <i />
                <em>{{ form.recurring ? '每年重复' : '只此一次' }}</em>
              </button>
            </label>
          </div>

          <div class="av-kinds">
            <button
              v-for="kind in kinds"
              :key="kind.id"
              type="button"
              :class="{ active: form.kind === kind.id }"
              @click="form.kind = kind.id"
            >
              <i>{{ kind.emoji }}</i>{{ kind.label }}
            </button>
          </div>

          <label class="av-field">
            <span>想说的话（可不填）</span>
            <textarea v-model="form.note" rows="2" maxlength="120" placeholder="写一句只属于这天的备注…" />
          </label>

          <p v-if="errorMessage" class="av-error">{{ errorMessage }}</p>

          <footer>
            <button v-if="editingId" type="button" class="av-del" :disabled="saving" @click="removeCurrent">
              <Trash2 :size="15" /> {{ confirmDelete ? '确定删除？' : '删除' }}
            </button>
            <span class="av-spacer" />
            <button type="button" class="av-cancel" @click="closeSheet">取消</button>
            <button type="button" class="av-save" :disabled="saving" @click="save">
              <LoaderCircle v-if="saving" class="spin" :size="16" />
              <Check v-else :size="16" />
              {{ editingId ? '保存' : '记下来' }}
            </button>
          </footer>
        </section>
      </div>
    </Teleport>

    <Teleport to="body">
      <div v-if="showerOn" class="av-shower" aria-hidden="true">
        <i
          v-for="(drop, i) in showerDrops"
          :key="i"
          :style="{ left: drop.left, fontSize: drop.size + 'px', animationDelay: drop.delay, animationDuration: drop.dur, '--rot': drop.rot }"
        >{{ drop.char }}</i>
      </div>
    </Teleport>

    <Teleport to="body">
      <div v-if="toast" class="av-toast"><Heart :size="13" fill="currentColor" /> {{ toast }}</div>
    </Teleport>

    <Teleport to="body">
      <div v-if="bursting" class="av-burst" aria-hidden="true">
        <span v-for="n in 10" :key="n" :style="{ '--a': n * 36 + 'deg', '--d': (n % 3) * 90 + 'ms' }"><Star :size="12" fill="currentColor" /></span>
      </div>
    </Teleport>
  </main>
</template>

<style scoped>
.av-page{
  --script: 'STXingkai','Xingkai SC','KaiTi','STKaiti','Kaiti SC',serif;
  display:flex;flex-direction:column;gap:16px;width:min(100%,1000px);margin:0 auto;padding-bottom:104px;
}

/* ---------- 封面 ---------- */
.av-cover{position:relative;overflow:hidden;border-radius:28px;aspect-ratio:2/1.06;background:#0b1530;box-shadow:0 22px 50px rgba(18,26,52,.34),inset 0 1px 0 rgba(255,255,255,.18);transition:filter .26s ease}
.av-cover.beat{filter:brightness(1.14) saturate(1.12)}
.av-cover::after{content:'';position:absolute;inset:0;z-index:1;background:radial-gradient(58% 46% at 50% 34%,rgba(255,185,224,.58),transparent 72%);opacity:0;transition:opacity .3s ease;pointer-events:none}
.av-cover.beat::after{opacity:1}
.av-cover>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform:scale(1.02);animation:avDrift 26s ease-in-out infinite alternate}
@keyframes avDrift{0%{transform:scale(1.02) translate3d(0,0,0)}100%{transform:scale(1.07) translate3d(-1.5%,-1.5%,0)}}
.av-cover-shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(9,15,34,.52),rgba(9,15,34,.12) 34%,rgba(9,15,34,.68))}
.av-cover-top{position:absolute;top:16px;left:18px;right:18px;z-index:2}
.av-kicker{margin:0;font-size:8.5px;letter-spacing:3px;font-weight:800;color:rgba(255,255,255,.7)}
.av-title{margin:8px 0 0;font-family:var(--script);font-size:clamp(26px,7.6vw,34px);line-height:1.15;font-weight:400;letter-spacing:2px;color:#fff;text-shadow:0 4px 18px rgba(6,12,28,.6)}
.av-title span{color:#ffc3e0;margin:0 2px}

.av-star{position:absolute;z-index:2;border-radius:50%;background:#fff;box-shadow:0 0 7px rgba(255,255,255,.95);animation:avTwinkle 3.2s ease-in-out infinite;transition:transform .28s ease,box-shadow .28s ease}
.av-cover.beat .av-star{transform:scale(2.1);box-shadow:0 0 16px #fff,0 0 28px rgba(255,200,235,.85)}
@keyframes avTwinkle{0%,100%{opacity:.2;transform:scale(.6)}50%{opacity:1;transform:scale(1.35)}}
.av-bubbles{position:absolute;inset:0;z-index:1;pointer-events:none}
.av-bubbles i{position:absolute;bottom:-14px;width:7px;height:7px;border-radius:50%;background:radial-gradient(circle,rgba(255,214,234,.95),rgba(255,214,234,0));box-shadow:0 0 10px rgba(255,180,215,.7);animation:avBubble 9s ease-in infinite}
.av-bubbles i:nth-child(1){left:22%;animation-delay:0s}
.av-bubbles i:nth-child(2){left:56%;width:5px;height:5px;animation-delay:3.2s}
.av-bubbles i:nth-child(3){left:78%;width:6px;height:6px;animation-delay:6s}
@keyframes avBubble{0%{transform:translateY(0) scale(.7);opacity:0}14%{opacity:.9}82%{opacity:.55}100%{transform:translateY(-190px) scale(1.15);opacity:0}}

.av-glass{position:absolute;z-index:3;left:16px;right:16px;bottom:44px;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 14px;border:1px solid rgba(255,255,255,.26);border-radius:20px;background:rgba(12,22,44,.4);backdrop-filter:blur(14px);box-shadow:0 14px 34px rgba(6,12,28,.34),inset 0 1px 0 rgba(255,255,255,.24);transform-origin:50% 60%}
.av-glass::before{content:'';position:absolute;inset:-2px;border-radius:inherit;border:1px solid rgba(255,186,226,.6);opacity:0;pointer-events:none}
.av-glass.beat{animation:avBeat .62s cubic-bezier(.3,1.36,.42,1);box-shadow:0 16px 38px rgba(6,12,28,.38),0 0 30px rgba(255,150,205,.42),inset 0 1px 0 rgba(255,255,255,.3)}
.av-glass.beat::before{animation:avGlassRing .62s ease-out}
@keyframes avBeat{0%{transform:scale(1)}26%{transform:scale(1.042)}54%{transform:scale(.994)}100%{transform:scale(1)}}
@keyframes avGlassRing{0%{opacity:.95;transform:scale(1)}100%{opacity:0;transform:scale(1.075)}}
.av-glass-sparks{position:absolute;inset:0;pointer-events:none;overflow:hidden;border-radius:inherit}
.av-glass-sparks i{position:absolute;font-style:normal;color:#ffd0e8;text-shadow:0 0 8px rgba(255,160,210,.95);opacity:0;animation:avRise .95s ease-out forwards}
@keyframes avRise{0%{opacity:0;transform:translateY(6px) scale(.6)}22%{opacity:1}100%{opacity:0;transform:translateY(-42px) scale(1.25)}}
.av-days{display:flex;align-items:flex-end;gap:4px;min-width:0;transform-origin:left bottom}
.av-days.bump{animation:avBump .72s cubic-bezier(.22,1.2,.36,1)}
.av-num{display:flex;align-items:center;font-size:clamp(30px,9.6vw,40px);line-height:1;height:1.16em;color:#fff;font-weight:900;letter-spacing:-.02em;font-variant-numeric:tabular-nums;text-shadow:0 0 18px rgba(160,196,255,.55);animation:avNumGlow 3.6s ease-in-out infinite}
@keyframes avNumGlow{0%,100%{text-shadow:0 0 16px rgba(150,190,255,.45)}50%{text-shadow:0 0 26px rgba(190,215,255,.85),0 0 46px rgba(150,170,255,.35)}}
.av-slot{position:relative;display:inline-flex;align-items:center;justify-content:center;width:.62em;height:1.16em;overflow:hidden}
.av-digit{display:block;line-height:1.16;font-weight:900;color:#fff;text-shadow:0 0 16px rgba(170,200,255,.6);animation:avPop .52s cubic-bezier(.22,1.15,.36,1) both}
.av-days.is-counting .av-digit{animation:none;opacity:1;transform:none}
.av-sep{display:inline-block;width:.24em;text-align:center;font-size:.86em;opacity:.7}
.av-tian{margin:0 0 5px 2px;font-size:10.5px;font-weight:700;color:rgba(255,255,255,.72)}
.av-hms{display:flex;gap:6px;flex:none}
.av-hms>div{position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;min-width:30px;padding:6px 5px 4px;border-radius:11px;background:rgba(255,255,255,.13);border:1px solid rgba(255,255,255,.14)}
.av-hms b{font-size:12.5px;font-weight:900;color:#eaf2ff;font-variant-numeric:tabular-nums;animation:avPopSm .46s cubic-bezier(.22,1.15,.36,1)}
.av-hms small{font-size:8px;color:rgba(255,255,255,.62)}
.av-hms>div.tick{border-color:rgba(255,196,226,.5);background:rgba(255,180,214,.16);box-shadow:0 0 14px rgba(255,170,210,.28),inset 0 0 10px rgba(255,190,225,.16)}
.av-hms>div.tick b{animation:avFlip .55s cubic-bezier(.2,1.24,.32,1);text-shadow:0 0 10px rgba(255,170,215,.85)}
.av-hms>div.tick::after{content:'';position:absolute;left:5px;right:5px;top:50%;height:1px;background:linear-gradient(90deg,rgba(255,190,225,0),rgba(255,190,225,.5),rgba(255,190,225,0));pointer-events:none}
@keyframes avFlip{0%{transform:perspective(64px) rotateX(-86deg) translateY(-3px);opacity:.1}58%{transform:perspective(64px) rotateX(11deg);opacity:1}100%{transform:none;opacity:1}}
.av-spark{position:absolute;left:50%;top:3px;width:6px;height:6px;margin-left:-3px;border-radius:50%;background:radial-gradient(circle,#fff,rgba(255,190,225,0));box-shadow:0 0 9px rgba(255,190,225,.9);animation:avSpark .8s ease-out forwards;pointer-events:none}

.av-since{position:absolute;z-index:3;left:18px;bottom:15px;display:flex;align-items:center;gap:6px;margin:0;font-size:9.5px;letter-spacing:.4px;color:rgba(255,255,255,.74)}
.av-since svg{color:#ffb4d4}
.av-since-tag{margin-left:2px;padding:2px 7px;border-radius:999px;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.1);font-size:8px;letter-spacing:.6px}

/* ---------- 下一个纪念日 ---------- */
.av-next{position:relative;overflow:hidden;display:flex;align-items:center;gap:12px;padding:16px 16px 15px;border:1px solid var(--line);border-radius:24px;background:var(--surface);backdrop-filter:blur(14px);box-shadow:0 18px 40px rgba(120,80,150,.12),inset 0 1px 0 rgba(255,255,255,.4)}
.av-next-glow{position:absolute;top:-70px;right:-40px;width:200px;height:200px;border-radius:50%;background:radial-gradient(circle,var(--pink) 0%,transparent 68%);opacity:.26;filter:blur(6px);animation:avGlow 7s ease-in-out infinite}
.av-next-glow.warm{bottom:-90px;left:-50px;top:auto;right:auto;width:180px;height:180px;background:radial-gradient(circle,var(--lavender) 0%,transparent 70%);opacity:.22;animation-delay:2.4s}
@keyframes avGlow{0%,100%{transform:scale(1);opacity:.2}50%{transform:scale(1.16);opacity:.34}}
.av-next-copy{position:relative;z-index:2;flex:1;min-width:0}
.av-next-kicker{display:flex;align-items:center;gap:5px;margin:0;font-size:9px;letter-spacing:1.8px;font-weight:800;color:var(--muted)}
.av-next-kicker svg{color:var(--pink)}
.av-next-title{margin:7px 0 0;font-size:15px;font-weight:800;letter-spacing:.4px;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.av-next-big{margin:6px 0 0;font-size:12px;font-weight:700;color:var(--muted)}
.av-next-big b{font-size:30px;line-height:1;font-weight:900;margin:0 3px;letter-spacing:-1px;background:linear-gradient(135deg,var(--lavender),var(--pink));-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 2px 8px rgba(180,120,220,.28))}
.av-next-sub{margin:6px 0 0;font-size:9.5px;color:var(--muted);opacity:.9}
.av-next.is-today .av-next-big{color:var(--pink)}
.av-next.is-today .av-next-big b{display:none}

.av-ring{position:relative;z-index:2;flex:none;width:78px;height:78px;display:grid;place-items:center}
.av-ring svg{position:absolute;inset:0;width:100%;height:100%;transform:rotate(-90deg)}
.av-ring circle{fill:none;stroke-width:6}
.av-ring-bg{stroke:var(--pink-soft)}
.av-ring-fg{stroke:var(--pink);stroke-linecap:round;stroke-dasharray:263.89;transition:stroke-dashoffset 1.1s cubic-bezier(.22,.9,.3,1);filter:drop-shadow(0 0 5px var(--pink));animation:avRingPulse 3.4s ease-in-out infinite}
@keyframes avRingPulse{0%,100%{opacity:.9}50%{opacity:1}}
.av-ring-txt{position:relative;font-size:16px;font-weight:900;color:var(--ink);font-variant-numeric:tabular-nums}
.av-ring-txt small{font-size:8px;font-weight:700;color:var(--muted);margin-left:1px}
.av-ring-spark{position:absolute;top:2px;right:6px;width:5px;height:5px;border-radius:50%;background:var(--pink);box-shadow:0 0 8px var(--pink);animation:avTwinkle2 2.6s ease-in-out infinite}
@keyframes avTwinkle2{0%,100%{opacity:.2;transform:scale(.7)}50%{opacity:1;transform:scale(1.3)}}

/* ---------- 清单 ---------- */
.av-list-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px;padding:2px 4px 10px}
.av-list-head h3{margin:0;font-size:14px;font-weight:800;color:var(--ink);letter-spacing:.4px}
.av-list-head span{font-size:9px;letter-spacing:1.6px;font-weight:700;color:var(--muted)}
.av-items{display:flex;flex-direction:column;gap:9px}
.av-item{position:relative;overflow:hidden;display:flex;align-items:center;gap:12px;width:100%;padding:11px 13px;border:1px solid var(--line);border-radius:19px;background:var(--surface);backdrop-filter:blur(12px);text-align:left;cursor:pointer;opacity:0;transform:translateY(10px);animation:avIn .5s cubic-bezier(.22,.9,.3,1) forwards;transition:transform .22s ease,box-shadow .22s ease,border-color .22s ease;box-shadow:0 10px 26px rgba(120,80,150,.08)}
@keyframes avIn{to{opacity:1;transform:none}}
.av-item:active{transform:scale(.985)}
.av-item.is-today{border-color:var(--pink);box-shadow:0 14px 32px rgba(200,120,180,.22),0 0 0 1px var(--pink) inset}
.av-item.is-today::after{content:'';position:absolute;inset:0;border-radius:inherit;box-shadow:0 0 0 1px var(--pink);animation:avPulse 2.4s ease-out infinite;pointer-events:none}
@keyframes avPulse{0%{opacity:.7;transform:scale(1)}70%{opacity:0;transform:scale(1.02)}100%{opacity:0}}
.av-item.is-past{opacity:.72}
.av-date{flex:none;display:flex;flex-direction:column;align-items:center;justify-content:center;width:46px;height:50px;border-radius:14px;background:linear-gradient(160deg,var(--pink-soft),transparent 120%);border:1px solid var(--line)}
.av-date small{font-size:8.5px;font-weight:800;color:var(--muted);letter-spacing:.3px}
.av-date b{font-size:18px;line-height:1.05;font-weight:900;color:var(--ink);font-variant-numeric:tabular-nums}
.av-item-copy{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}
.av-item-copy strong{font-size:12.5px;font-weight:800;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.av-item-copy small{display:flex;align-items:center;gap:4px;font-size:9px;color:var(--muted)}
.av-item-copy i{font-style:normal;font-size:10px}
.av-left-days{flex:none;font-size:9.5px;font-weight:800;color:var(--pink);letter-spacing:.2px}
.av-item.is-past .av-left-days{color:var(--muted);font-weight:700}
.av-item-heart{position:absolute;right:-2px;bottom:-4px;color:var(--pink);opacity:.14}
.av-item-heart svg{width:22px;height:22px}

/* ---------- 空状态 ---------- */
.av-empty{position:relative;overflow:hidden;display:flex;flex-direction:column;align-items:center;padding:20px 14px 16px;border:1px dashed var(--line);border-radius:22px;background:var(--surface)}
.av-ghost{display:grid;place-items:center;width:52px;height:52px;margin-bottom:9px;border-radius:50%;color:var(--pink);background:var(--pink-soft);box-shadow:0 0 0 8px rgba(255,255,255,.06);animation:avFloat 4s ease-in-out infinite}
@keyframes avFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
.av-empty-title{margin:0;font-size:13px;font-weight:800;color:var(--ink)}
.av-empty-sub{margin:5px 0 14px;font-size:10px;color:var(--muted)}
.av-tpl{display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%}
.av-tpl button{position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:3px;padding:10px 11px;border:1px solid var(--line);border-radius:14px;background:var(--pink-soft);color:var(--ink);cursor:pointer;text-align:left;transition:transform .18s ease,box-shadow .18s ease}
.av-tpl button:active{transform:scale(.97)}
.av-tpl button span{font-size:11px;font-weight:800}
.av-tpl button small{font-size:8.5px;color:var(--muted);letter-spacing:.3px}
.av-tpl button:last-child{grid-column:1 / -1}
.av-tpl button i{position:absolute;top:8px;right:9px;font-style:normal;font-size:13px;font-weight:900;color:var(--pink);line-height:1}

/* ---------- 1000 天轴 ---------- */
.av-road{padding:14px 15px 12px;border:1px solid var(--line);border-radius:20px;background:var(--surface);backdrop-filter:blur(12px);box-shadow:0 12px 30px rgba(120,80,150,.08)}
.av-road-head{display:flex;align-items:baseline;justify-content:space-between}
.av-road-head h3{margin:0;font-size:11.5px;font-weight:800;color:var(--ink)}
.av-road-head span{font-size:9.5px;font-weight:800;color:var(--pink);font-variant-numeric:tabular-nums}
.av-axis{position:relative;height:22px;margin:14px 2px 6px}
.av-axis::before{content:'';position:absolute;left:0;right:0;top:9px;height:4px;border-radius:999px;background:var(--pink-soft)}
.av-axis-fill{position:absolute;left:0;top:9px;height:4px;border-radius:999px;background:linear-gradient(90deg,var(--lavender),var(--pink));box-shadow:0 0 12px var(--pink);transition:width .8s ease}
.av-axis-fill::after{content:'';position:absolute;inset:0;border-radius:inherit;background:linear-gradient(90deg,transparent,rgba(255,255,255,.55),transparent);animation:avSheen 2.6s linear infinite}
@keyframes avSheen{0%{transform:translateX(-100%)}100%{transform:translateX(100%)}}
.av-tick{position:absolute;top:7px;width:8px;height:8px;margin-left:-4px;border-radius:50%;background:var(--surface-solid);border:1px solid var(--line);transition:background .4s ease,box-shadow .4s ease}
.av-tick.lit{background:var(--surface-solid);border-color:var(--pink);box-shadow:0 0 0 2px rgba(238,120,167,.16),0 0 8px rgba(238,120,167,.5)}
.av-tick.big{top:5px;width:12px;height:12px;margin-left:-6px;border:2px solid var(--pink);background:var(--surface-solid);box-shadow:0 0 0 3px rgba(238,120,167,.14),0 0 12px var(--pink)}
.av-axis-dot{position:absolute;top:4px;width:14px;height:14px;margin-left:-7px;border-radius:50%;border:2px solid var(--pink);background:var(--surface-solid);box-shadow:0 0 0 4px rgba(238,120,167,.14),0 0 18px var(--pink);animation:avDot 2.6s ease-in-out infinite;transition:left .8s ease}
@keyframes avDot{0%,100%{transform:scale(1)}50%{transform:scale(1.14)}}
.av-road-foot{display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:8.5px;color:var(--muted)}
.av-road-now{font-weight:800;color:var(--pink)}

/* ---------- 数据 ---------- */
.av-brief{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.av-brief>div{display:flex;flex-direction:column;align-items:center;gap:4px;padding:12px 6px;border:1px solid var(--line);border-radius:17px;background:var(--surface);box-shadow:0 8px 20px rgba(120,80,150,.07)}
.av-brief b{font-size:17px;font-weight:900;letter-spacing:-.4px;font-variant-numeric:tabular-nums;background:linear-gradient(135deg,var(--lavender),var(--pink));-webkit-background-clip:text;background-clip:text;color:transparent}
.av-brief span{font-size:8.5px;font-weight:700;color:var(--muted);text-align:center}

.av-foot{display:flex;align-items:center;justify-content:center;gap:6px;margin:4px 0 0;font-family:var(--script);font-size:13px;letter-spacing:1.4px;color:var(--muted);opacity:.85}

/* ---------- 悬浮按钮 ---------- */
.av-add{position:fixed;right:16px;bottom:calc(94px + env(safe-area-inset-bottom));z-index:31;display:grid;place-items:center;width:54px;height:54px;padding:0;border:0;border-radius:50%;background:linear-gradient(135deg,var(--lavender),var(--pink));color:#fff;box-shadow:0 16px 34px rgba(150,90,180,.42),inset 0 0 0 1px rgba(255,255,255,.25);cursor:pointer}
.av-add::after{content:'';position:absolute;inset:-5px;border:1px solid var(--pink);border-radius:50%;opacity:.5;animation:avRingOut 3.2s ease-out infinite;pointer-events:none}
@keyframes avRingOut{0%{transform:scale(.94);opacity:.5}70%{transform:scale(1.22);opacity:0}100%{transform:scale(1.22);opacity:0}}

/* ---------- 抽屉 ---------- */
.av-overlay{position:fixed;z-index:60;inset:0;display:flex;align-items:flex-end;justify-content:center;padding:16px;background:rgba(20,16,30,.42);backdrop-filter:blur(10px);animation:avFade .22s ease}
@keyframes avFade{from{opacity:0}to{opacity:1}}
.av-sheet{width:min(100%,560px);max-height:calc(100vh - 32px);overflow:auto;padding:20px 20px 18px;border:1px solid var(--line);border-radius:26px;background:var(--surface-solid);color:var(--ink);box-shadow:0 30px 80px rgba(20,16,30,.34);animation:avUp .3s cubic-bezier(.22,.9,.3,1)}
@keyframes avUp{from{transform:translateY(22px);opacity:0}to{transform:none;opacity:1}}
.av-sheet>header{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
.av-sheet-kicker{margin:0 0 4px;font-size:8.5px;letter-spacing:2.2px;font-weight:800;color:var(--muted)}
.av-sheet h2{margin:0;font-size:20px;font-weight:800}
.av-sheet>header button{display:grid;place-items:center;width:34px;height:34px;border:0;border-radius:11px;background:var(--pink-soft);color:var(--ink);cursor:pointer}
.av-field{display:block;margin-top:14px}
.av-field>span{display:block;margin-bottom:7px;font-size:10.5px;font-weight:700;color:var(--ink);opacity:.82}
.av-field>input,.av-field textarea{width:100%;padding:12px 13px;border:1px solid var(--line);border-radius:14px;outline:0;background:var(--surface);color:var(--ink);font:inherit;font-size:12.5px}
.av-field textarea{resize:vertical;line-height:1.6}
.av-field>input:focus,.av-field textarea:focus{border-color:var(--pink)}
.av-field-row{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.av-input-icon{display:flex;align-items:center;gap:8px;padding:0 12px;height:44px;border:1px solid var(--line);border-radius:14px;background:var(--surface);color:var(--muted)}
.av-input-icon input{width:100%;min-width:0;border:0;outline:0;background:transparent;color:var(--ink);font:inherit;font-size:11.5px}
.av-switch{display:flex;align-items:center;gap:8px;width:100%;height:44px;padding:0 10px;border:1px solid var(--line);border-radius:14px;background:var(--surface);cursor:pointer}
.av-switch i{position:relative;flex:none;width:34px;height:19px;border-radius:999px;background:var(--pink-soft);transition:background .24s ease}
.av-switch i::after{content:'';position:absolute;top:2px;left:2px;width:15px;height:15px;border-radius:50%;background:var(--surface-solid);box-shadow:0 1px 4px rgba(0,0,0,.2);transition:transform .24s cubic-bezier(.22,.9,.3,1)}
.av-switch.on i{background:linear-gradient(135deg,var(--lavender),var(--pink))}
.av-switch.on i::after{transform:translateX(15px)}
.av-switch em{font-style:normal;font-size:10.5px;font-weight:700;color:var(--ink);opacity:.8}
.av-kinds{display:flex;gap:7px;margin-top:12px;overflow-x:auto;scrollbar-width:none}
.av-kinds::-webkit-scrollbar{display:none}
.av-kinds button{flex:none;display:inline-flex;align-items:center;gap:4px;height:33px;padding:0 12px;border:1px solid var(--line);border-radius:999px;background:var(--pink-soft);color:var(--muted);font-size:10.5px;font-weight:700;cursor:pointer;transition:transform .16s ease}
.av-kinds button i{font-style:normal;font-size:11px}
.av-kinds button.active{border-color:transparent;background:linear-gradient(135deg,var(--lavender),var(--pink));color:#fff;box-shadow:0 6px 16px rgba(160,100,190,.28)}
.av-error{margin:10px 0 0;font-size:10.5px;color:#d6668a}
.av-sheet>footer{display:flex;align-items:center;gap:8px;margin-top:18px}
.av-spacer{flex:1}
.av-sheet>footer button{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:42px;padding:0 16px;border:0;border-radius:13px;font-size:11.5px;font-weight:800;cursor:pointer}
.av-del{background:rgba(214,102,138,.12);color:#d6668a}
.av-cancel{background:var(--pink-soft);color:var(--ink)}
.av-save{background:linear-gradient(135deg,var(--lavender),var(--pink));color:#fff;box-shadow:0 10px 24px rgba(160,100,190,.3)}
.av-save:disabled,.av-del:disabled{opacity:.68;cursor:default}

/* ---------- 爱心雨 ---------- */
.av-shower{position:fixed;inset:0;z-index:40;overflow:hidden;pointer-events:none}
.av-shower i{position:absolute;top:-8vh;font-style:normal;line-height:1;color:#ff74b6;text-shadow:0 0 10px rgba(255,255,255,.9),0 0 22px rgba(255,120,190,.95),0 0 40px rgba(255,170,215,.7);opacity:0;animation-name:avFall;animation-timing-function:linear;animation-fill-mode:forwards}
.av-shower i:nth-child(3n){color:#ffe0ef}
.av-shower i:nth-child(3n+2){color:#ff9ed2}
@keyframes avFall{0%{opacity:0;transform:translateY(0) rotate(0) scale(.7)}10%{opacity:1}72%{opacity:.95}100%{opacity:0;transform:translateY(112vh) rotate(var(--rot,20deg)) scale(1.1)}}

/* ---------- 提示 & 星星爆发 ---------- */
.av-toast{position:fixed;z-index:70;left:50%;bottom:calc(150px + env(safe-area-inset-bottom));display:flex;align-items:center;gap:6px;transform:translateX(-50%);padding:9px 15px;border:1px solid var(--line);border-radius:999px;background:var(--surface-solid);color:var(--ink);font-size:11px;font-weight:700;box-shadow:0 14px 36px rgba(30,20,50,.24);animation:avToast .34s cubic-bezier(.22,.9,.3,1)}
@keyframes avToast{from{opacity:0;transform:translate(-50%,10px)}to{opacity:1;transform:translate(-50%,0)}}
.av-toast svg{color:var(--pink)}
.av-burst{position:fixed;z-index:69;left:50%;top:46%;width:0;height:0;pointer-events:none}
.av-burst span{position:absolute;color:var(--pink);animation:avBurst .9s ease-out forwards;animation-delay:var(--d);opacity:0}
@keyframes avBurst{0%{opacity:1;transform:rotate(var(--a)) translateY(0) scale(.6)}70%{opacity:1}100%{opacity:0;transform:rotate(var(--a)) translateY(-78px) scale(1.05)}}

@keyframes avPop{0%{transform:translateY(44%) scale(.68);opacity:0}52%{transform:translateY(-8%) scale(1.16);opacity:1}76%{transform:translateY(1%) scale(.98)}100%{transform:none;opacity:1}}
@keyframes avPopSm{0%{transform:translateY(38%) scale(.74);opacity:.25}55%{transform:translateY(-5%) scale(1.14);opacity:1}100%{transform:none;opacity:1}}
@keyframes avBump{0%{transform:scale(1)}34%{transform:scale(1.075)}66%{transform:scale(.982)}100%{transform:scale(1)}}
@keyframes avSpark{0%{opacity:.95;transform:translateY(3px) scale(.45)}55%{opacity:.85}100%{opacity:0;transform:translateY(-18px) scale(1.5)}}
@keyframes spin{to{transform:rotate(360deg)}}

@media(min-width:720px){
  .av-page{gap:18px}
  .av-cover{aspect-ratio:2/0.92;border-radius:30px}
  .av-glass{left:22px;right:22px;bottom:52px;padding:14px 18px}
  .av-since{left:24px;bottom:20px;font-size:10px}
  .av-brief>div{padding:16px 8px}
  .av-item{padding:13px 16px}
  .av-overlay{align-items:center;padding:28px}
}

@media (prefers-reduced-motion: reduce){
  .av-cover>img,.av-star,.av-bubbles i,.av-next-glow,.av-ghost,.av-tick,.av-ring-fg,.av-ring-spark,.av-axis-dot,.av-axis-fill::after,.av-add::after,.av-item.is-today::after,.av-digit,.av-hms b,.av-spark,.av-days.bump,.av-glass,.av-glass.beat,.av-glass.beat::before,.av-glass-sparks i,.av-num{animation:none}
  .av-item{opacity:1;transform:none;animation:none}
  .av-shower i{animation:none;opacity:0}
  .av-cover,.av-cover.beat{filter:none}
  .av-ring-fg,.av-axis-fill,.av-axis-dot{transition:none}
}
</style>
