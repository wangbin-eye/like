<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { CalendarDays, ChevronLeft, ChevronRight } from '@lucide/vue'
import { useAnniversaries } from '../composables/useAnniversaries'
import { festivalsInMonth, festivalsOf, lunarDayLabel } from '../utils/festivals'

const { anniversaries, relationshipStart, loadAnniversaries } = useAnniversaries()

type ViewMode = '月' | '周' | '日'
const view = ref<ViewMode>('月')
const cursor = ref(new Date())
const today = new Date()

const WEEK = ['日', '一', '二', '三', '四', '五', '六']

const marks = computed(() => {
  const set: string[] = []
  for (const item of anniversaries.value) set.push(item.eventDate.slice(5))
  return set
})

const monthLabel = computed(() => `${cursor.value.getFullYear()}年${cursor.value.getMonth() + 1}月`)

function isToday(d: Date) {
  return d.getFullYear() === today.getFullYear() && d.getMonth() === today.getMonth() && d.getDate() === today.getDate()
}

function festsOf(date: Date) {
  return festivalsOf(date, relationshipStart.value)
}

function subLabel(date: Date) {
  const fest = festsOf(date)[0]
  if (fest) return { text: fest.name, kind: fest.kind }
  return { text: lunarDayLabel(date), kind: 'lunar-day' }
}

const monthFests = computed(() => festivalsInMonth(cursor.value.getFullYear(), cursor.value.getMonth() + 1, relationshipStart.value))

const monthCells = computed(() => {
  const year = cursor.value.getFullYear()
  const month = cursor.value.getMonth()
  const startPad = new Date(year, month, 1).getDay()
  const total = new Date(year, month + 1, 0).getDate()
  const prevTotal = new Date(year, month, 0).getDate()
  const list: { key: string; day: number; out: boolean; today: boolean; mark: boolean; date: Date; label: string; kind: string; fest: boolean }[] = []
  for (let i = startPad - 1; i >= 0; i -= 1) {
    const d = new Date(year, month - 1, prevTotal - i)
    list.push({ key: `p${i}`, day: prevTotal - i, out: true, today: false, mark: false, date: d, label: '', kind: '', fest: false })
  }
  for (let d = 1; d <= total; d += 1) {
    const date = new Date(year, month, d)
    const key = `${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    const sub = subLabel(date)
    list.push({
      key: `c${d}`,
      day: d,
      out: false,
      today: isToday(date),
      mark: marks.value.includes(key),
      date,
      label: sub.text,
      kind: sub.kind,
      fest: sub.kind !== 'lunar-day',
    })
  }
  let next = 1
  while (list.length % 7 !== 0) {
    const date = new Date(year, month + 1, next)
    list.push({ key: `n${next}`, day: next, out: true, today: false, mark: false, date, label: '', kind: '', fest: false })
    next += 1
  }
  return list
})

const weekCells = computed(() => {
  const base = new Date(cursor.value)
  const start = new Date(base.getFullYear(), base.getMonth(), base.getDate() - base.getDay())
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)
    const key = `${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
    const sub = subLabel(date)
    return { key, day: date.getDate(), today: isToday(date), mark: marks.value.includes(key), date, label: sub.text, kind: sub.kind, fest: sub.kind !== 'lunar-day' }
  })
})

const dayLabel = computed(() => {
  const d = cursor.value
  return `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日`
})

const dayWeekday = computed(() => `星期${WEEK[cursor.value.getDay()]}`)
const dayFests = computed(() => festsOf(cursor.value))
const dayLunar = computed(() => {
  const label = lunarDayLabel(cursor.value)
  return label ? `农历 ${label}` : ''
})

function shift(step: number) {
  if (view.value === '日') cursor.value = new Date(cursor.value.getFullYear(), cursor.value.getMonth(), cursor.value.getDate() + step)
  else if (view.value === '周') cursor.value = new Date(cursor.value.getFullYear(), cursor.value.getMonth(), cursor.value.getDate() + step * 7)
  else cursor.value = new Date(cursor.value.getFullYear(), cursor.value.getMonth() + step, 1)
}

function jumpToday() { cursor.value = new Date() }

function pick(date: Date) {
  cursor.value = new Date(date)
}

function gotoDay(day: number) {
  cursor.value = new Date(cursor.value.getFullYear(), cursor.value.getMonth(), day)
  view.value = '日'
}

onMounted(() => { void loadAnniversaries() })
</script>

<template>
  <main class="main-content cal-page">
    <header class="cal-head">
      <span class="cal-badge"><CalendarDays :size="18" /></span>
      <div>
        <p class="cal-kicker">OUR SHARED TIME</p>
        <h1>共享日历</h1>
      </div>
    </header>

    <div class="cal-bar">
      <div class="cal-arrows">
        <button type="button" aria-label="上一页" @click="shift(-1)"><ChevronLeft :size="16" /></button>
        <button type="button" class="cal-today-btn" @click="jumpToday">今天</button>
        <button type="button" aria-label="下一页" @click="shift(1)"><ChevronRight :size="16" /></button>
      </div>
      <strong>{{ view === '日' ? dayLabel : monthLabel }}</strong>
    </div>

    <div class="cal-tabs" role="tablist">
      <button
        v-for="mode in (['月', '周', '日'] as ViewMode[])"
        :key="mode"
        type="button"
        role="tab"
        :aria-selected="view === mode"
        :class="{ active: view === mode }"
        @click="view = mode"
      >{{ mode }}</button>
    </div>

    <section v-if="view === '月'" class="cal-card" aria-label="月历">
      <div class="cal-week cal-week-head" aria-hidden="true">
        <span v-for="w in WEEK" :key="w">{{ w }}</span>
      </div>
      <div class="cal-grid">
        <button
          v-for="cell in monthCells"
          :key="cell.key"
          type="button"
          class="cal-cell"
          :class="{ out: cell.out, today: cell.today, fest: cell.fest, love: cell.kind === 'love' }"
          @click="pick(cell.date)"
        >
          <b>{{ cell.day }}</b>
          <small v-if="cell.label" :class="['cal-sub', `k-${cell.kind}`]">{{ cell.label }}</small>
          <i v-if="cell.mark" aria-hidden="true" />
        </button>
      </div>
    </section>

    <section v-else-if="view === '周'" class="cal-card" aria-label="周历">
      <div class="cal-week cal-week-head"><span v-for="w in WEEK" :key="w">{{ w }}</span></div>
      <div class="cal-grid cal-grid-week">
        <button
          v-for="cell in weekCells"
          :key="cell.key"
          type="button"
          class="cal-cell"
          :class="{ today: cell.today, fest: cell.fest, love: cell.kind === 'love' }"
          @click="pick(cell.date)"
        >
          <b>{{ cell.day }}</b>
          <small v-if="cell.label" :class="['cal-sub', `k-${cell.kind}`]">{{ cell.label }}</small>
          <i v-if="cell.mark" aria-hidden="true" />
        </button>
      </div>
    </section>

    <section v-else class="cal-day" aria-label="单日">
      <p class="cal-day-weekday">{{ dayWeekday }}</p>
      <p class="cal-day-num">{{ cursor.getDate() }}</p>
      <p class="cal-day-month">{{ cursor.getFullYear() }}年{{ cursor.getMonth() + 1 }}月<template v-if="dayLunar"> · {{ dayLunar }}</template></p>
      <div v-if="dayFests.length" class="cal-day-fests">
        <span v-for="f in dayFests" :key="f.name" :class="['cal-chip', `k-${f.kind}`]">{{ f.name }}</span>
      </div>
      <p class="cal-day-tip">{{ dayFests.length ? '这一天值得记下来' : (isToday(cursor) ? '就是今天呀' : '这一天还没有安排') }}</p>
    </section>

    <section v-if="view !== '日' && monthFests.length" class="cal-fest" aria-label="本月节日">
      <header>
        <h2>这个月的日子</h2>
        <span>{{ monthFests.length }} 个</span>
      </header>
      <ul>
        <li v-for="item in monthFests" :key="`${item.day}-${item.name}`" @click="gotoDay(item.day)">
          <b>{{ item.day }}</b>
          <span>{{ item.name }}</span>
          <small>{{ WEEK[item.date.getDay()] }}</small>
        </li>
      </ul>
    </section>

    <p class="cal-foot">粉色小点 = 纪念日 · 日期下方的小字 = 节日与农历</p>
  </main>
</template>

<style scoped>
.cal-page{display:flex;flex-direction:column;gap:14px;padding-bottom:8px}
.cal-head{display:flex;align-items:center;gap:11px}
.cal-badge{width:42px;height:42px;border-radius:14px;display:grid;place-items:center;background:#fff;border:1px solid #f3e1ef;box-shadow:0 8px 18px rgba(190,140,180,.16);color:#a24a9b}
.cal-kicker{margin:0;font-size:9px;letter-spacing:2.2px;color:#b48fb0;font-weight:800}
.cal-head h1{margin:3px 0 0;font-size:clamp(24px,6.6vw,30px);font-weight:900;color:#3d2547}
.cal-bar{display:flex;align-items:center;justify-content:space-between;gap:10px}
.cal-arrows{display:flex;align-items:center;gap:8px}
.cal-arrows button{height:36px;min-width:36px;padding:0 10px;border-radius:12px;border:1px solid #f4e3ef;background:#fff;color:#8a5f92;display:grid;place-items:center;cursor:pointer;box-shadow:0 6px 14px rgba(190,150,180,.14)}
.cal-today-btn{font-size:11px;font-weight:800;color:#a3497f}
.cal-bar strong{font-size:12.5px;font-weight:800;color:#5b3f63}
.cal-tabs{display:inline-flex;padding:4px;gap:4px;border-radius:14px;background:#fff;border:1px solid #f4e4ef;width:fit-content;box-shadow:0 6px 16px rgba(190,150,180,.12)}
.cal-tabs button{min-width:52px;height:32px;border:0;border-radius:10px;background:transparent;font-size:11.5px;font-weight:800;color:#9b86a0;cursor:pointer}
.cal-tabs button.active{background:linear-gradient(135deg,#e9d6fb,#fbd6e7);color:#7a3f86}
.cal-card{padding:14px 10px;border-radius:24px;background:#fffdfe;border:1px solid #f6e6f1;box-shadow:0 14px 32px rgba(170,120,160,.14)}
.cal-week{display:grid;grid-template-columns:repeat(7,1fr);text-align:center;font-size:9.5px;color:#bda6bb;font-weight:800}
.cal-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;margin-top:8px}
.cal-cell{position:relative;height:46px;padding:5px 0 0;border:0;background:transparent;border-radius:12px;font-size:12.5px;font-weight:700;color:#584a5c;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:1px;line-height:1.1}
.cal-cell b{font-size:12.5px;font-weight:800}
.cal-cell.out{color:#cbbfcc}
.cal-cell.today{background:linear-gradient(135deg,#e7d3fb,#fbd4e6);color:#7b2f76;font-weight:900}
.cal-cell.fest:not(.today){background:rgba(255,240,248,.75)}
.cal-cell i{position:absolute;top:4px;right:6px;width:4px;height:4px;border-radius:50%;background:#ef7ba9}
.cal-sub{max-width:100%;font-size:8px;line-height:1.15;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transform:scale(.96);color:#c1a9c0}
.cal-sub.k-solar{color:#b3709e}
.cal-sub.k-lunar{color:#c08a5b}
.cal-sub.k-love{color:#e05b8f}
.cal-grid-week .cal-cell{height:58px}
.cal-day{padding:26px 18px;border-radius:24px;text-align:center;background:linear-gradient(150deg,#fffdfe,#fdf0f7 60%,#f4ecff);border:1px solid #f7e6f1;box-shadow:0 16px 34px rgba(170,120,160,.15)}
.cal-day-weekday{margin:0;font-size:11px;letter-spacing:1.6px;color:#a98fa9;font-weight:800}
.cal-day-num{margin:6px 0 0;font-size:56px;font-weight:900;line-height:1;color:#a34a8f}
.cal-day-month{margin:8px 0 0;font-size:11px;color:#9c8aa0}
.cal-day-fests{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin-top:12px}
.cal-chip{font-size:10px;font-weight:800;padding:4px 10px;border-radius:999px;background:#fff;border:1px solid #f2dcea;color:#a45f8f}
.cal-chip.k-lunar{border-color:#f2e0cd;color:#b07c45;background:#fffaf4}
.cal-chip.k-love{border-color:#f7d3e3;color:#d94a82;background:#fff5f9}
.cal-day-tip{margin:12px 0 0;font-size:11px;color:#b09ab0}
.cal-fest{border-radius:22px;padding:14px;background:#fffdfe;border:1px solid #f6e6f1;box-shadow:0 12px 28px rgba(170,120,160,.12)}
.cal-fest header{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}
.cal-fest h2{margin:0;font-size:12.5px;font-weight:900;color:#6f4a70}
.cal-fest header span{font-size:9px;color:#bfa6bd;font-weight:700}
.cal-fest ul{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:2px}
.cal-fest li{display:flex;align-items:center;gap:9px;padding:7px 6px;border-radius:11px;cursor:pointer}
.cal-fest li:active{background:#fdf1f8}
.cal-fest li b{width:26px;height:26px;border-radius:9px;display:grid;place-items:center;font-size:11.5px;font-weight:900;color:#a34a8f;background:linear-gradient(135deg,#f8e6fb,#fde3ee)}
.cal-fest li span{flex:1;font-size:12px;font-weight:800;color:#5b4359}
.cal-fest li small{font-size:9.5px;color:#bdaab9}
.cal-foot{margin:0 2px;font-size:9px;color:#c0adbd}
</style>
