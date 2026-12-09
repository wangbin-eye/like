<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ChevronLeft, ChevronRight, X } from '@lucide/vue'
import { ENERGY_STEPS, MOODS, energyLabel, moodById, useMoodCheckin, type MoodRow } from '../composables/useMoodCheckin'
import { useCoupleAuth } from '../composables/useCoupleAuth'

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ close: [] }>()

const { profile } = useCoupleAuth()
const { allRows, todayMood, loadAll } = useMoodCheckin()

type Tab = 'a' | 'b' | 'c'
const tab = ref<Tab>('a')
const busy = ref(false)
const error = ref('')

function monthStart(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1)
}
function keyOf(d: Date) {
  return d.toLocaleDateString('sv-SE')
}

const cursor = ref(monthStart(new Date()))
const todayK = keyOf(new Date())

const meId = computed(() => profile.value?.id || '')
function isMe(userId: string) {
  return userId === meId.value
}
const myName = computed(() => {
  const n = profile.value?.displayName || ''
  if (!n || n === 'wbcjq') return '王彬'
  return n
})
const taName = computed(() => profile.value?.partnerName || '常景琪')
function nameOf(userId: string) {
  return isMe(userId) ? myName.value : taName.value
}

watch(() => props.open, async (open) => {
  if (!open) return
  busy.value = true
  error.value = ''
  try {
    await loadAll(true)
  } catch {
    error.value = '数据没拉到，关掉再打开试试'
  } finally {
    busy.value = false
  }
})

/* ---------- 月历 ---------- */
const monthPrefix = computed(() => keyOf(cursor.value).slice(0, 7))
const monthLabel = computed(() => `${cursor.value.getFullYear()} 年 ${cursor.value.getMonth() + 1} 月`)
const monthRows = computed(() => allRows.value.filter(r => r.date.startsWith(monthPrefix.value)))

const byDate = computed(() => {
  const map = new Map<string, MoodRow[]>()
  for (const row of allRows.value) {
    const list = map.get(row.date) || []
    list.push(row)
    map.set(row.date, list)
  }
  return map
})

const cells = computed(() => {
  const first = cursor.value
  const lead = first.getDay()
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate()
  const out: ({ day: number; date: string; rows: MoodRow[] } | null)[] = []
  for (let i = 0; i < lead; i++) out.push(null)
  for (let d = 1; d <= days; d++) {
    const date = keyOf(new Date(first.getFullYear(), first.getMonth(), d))
    out.push({ day: d, date, rows: byDate.value.get(date) || [] })
  }
  return out
})

const streak = computed(() => {
  const set = new Set(allRows.value.map(r => r.date))
  const d = new Date()
  if (!set.has(keyOf(d))) d.setDate(d.getDate() - 1)
  let n = 0
  while (set.has(keyOf(d)) && n < 999) {
    n++
    d.setDate(d.getDate() - 1)
  }
  return n
})

const monthCount = computed(() => monthRows.value.length)
const monthTop = computed(() => {
  const list = MOODS
    .map(m => ({ ...m, count: monthRows.value.filter(r => r.mood === m.id).length }))
    .sort((a, b) => b.count - a.count)
  return list[0]?.count ? list[0] : null
})

const monthDuo = computed(() => {
  const me = monthRows.value.filter(r => isMe(r.userId)).length
  return { me, ta: monthRows.value.length - me }
})

const latest = computed(() => allRows.value[0] || null)
const todayEnergy = computed(() => todayMood.value?.energy || 0)
const todayMoodItem = computed(() => (todayMood.value ? moodById(todayMood.value.mood) : null))

/* ---------- 时间轴 ---------- */
const timeline = computed(() => allRows.value.slice(0, 30))

function shortDate(date: string) {
  const [, m, d] = date.split('-')
  return `${Number(m)}月${Number(d)}日`
}
function weekdayOf(date: string) {
  const d = new Date(`${date}T00:00:00`)
  return `周${'日一二三四五六'[d.getDay()]}`
}

/* ---------- 报告 ---------- */
const totalAll = computed(() => allRows.value.length)
const dist = computed(() => MOODS.map(m => ({ ...m, count: allRows.value.filter(r => r.mood === m.id).length })))

const donutStyle = computed(() => {
  if (!totalAll.value) return { background: 'conic-gradient(var(--pink-soft) 0 100%)' }
  let acc = 0
  const stops: string[] = []
  for (const d of dist.value) {
    if (!d.count) continue
    const pct = (d.count / totalAll.value) * 100
    stops.push(`${d.tone} ${acc.toFixed(2)}% ${(acc + pct).toFixed(2)}%`)
    acc += pct
  }
  return { background: `conic-gradient(from -90deg, ${stops.join(',')})` }
})

const duo = computed(() => {
  const me = allRows.value.filter(r => isMe(r.userId))
  const ta = allRows.value.filter(r => !isMe(r.userId))
  const topOf = (rows: MoodRow[]) => {
    const list = MOODS.map(m => ({ ...m, count: rows.filter(r => r.mood === m.id).length })).sort((a, b) => b.count - a.count)
    return list[0]?.count ? list[0] : null
  }
  const total = allRows.value.length || 1
  return {
    me: { count: me.length, pct: Math.round((me.length / total) * 100), top: topOf(me) },
    ta: { count: ta.length, pct: Math.round((ta.length / total) * 100), top: topOf(ta) },
  }
})

const spark = computed(() => {
  const days: { date: string; value: number }[] = []
  for (let i = 13; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const k = keyOf(d)
    const list = allRows.value.filter(r => r.date === k && r.energy > 0)
    const avg = list.length ? list.reduce((s, r) => s + r.energy, 0) / list.length : 0
    days.push({ date: k, value: avg })
  }
  return days
})
const sparkPoints = computed(() => {
  const h = 34
  return spark.value
    .map((d, i) => {
      const x = (i / (spark.value.length - 1)) * 100
      const y = h - (d.value / 5) * h
      return `${x.toFixed(2)},${y.toFixed(2)}`
    })
    .join(' ')
})
const sparkStart = computed(() => (spark.value[0] ? shortDate(spark.value[0].date) : ''))
const sparkEnd = computed(() => {
  const last = spark.value[spark.value.length - 1]
  return last ? shortDate(last.date) : ''
})
const avgEnergy = computed(() => {
  const list = allRows.value.filter(r => r.energy > 0)
  if (!list.length) return 0
  return Math.round((list.reduce((s, r) => s + r.energy, 0) / list.length) * 10) / 10
})

function shiftMonth(step: number) {
  cursor.value = new Date(cursor.value.getFullYear(), cursor.value.getMonth() + step, 1)
}
</script>

<template>
  <Teleport to="body">
    <Transition name="mp">
      <div v-if="open" class="mp-overlay" @click.self="emit('close')">
        <div class="mp-sheet" role="dialog" aria-label="心情打卡面板">
          <header class="mp-head">
            <div>
              <p class="mp-kicker">MOOD · 一起走过的心情</p>
              <h2>心情打卡</h2>
            </div>
            <span class="mp-total">共 {{ totalAll }} 次</span>
            <button class="mp-close" type="button" aria-label="关闭" @click="emit('close')">
              <X :size="16" />
            </button>
          </header>

          <nav class="mp-tabs" aria-label="切换视图">
            <button type="button" :class="{ on: tab === 'a' }" @click="tab = 'a'">月历</button>
            <button type="button" :class="{ on: tab === 'b' }" @click="tab = 'b'">时间轴</button>
            <button type="button" :class="{ on: tab === 'c' }" @click="tab = 'c'">报告</button>
          </nav>

          <p v-if="error" class="mp-error">{{ error }}</p>
          <p v-else-if="busy && !allRows.length" class="mp-loading">正在翻我们的心情本…</p>

          <!-- A · 月历 -->
          <section v-if="tab === 'a'" class="mp-pane">
            <div class="mp-cards">
              <div><b>{{ streak }}</b><span>连续天数</span></div>
              <div><b>{{ monthCount }}</b><span>本月打卡</span></div>
              <div><b>{{ monthTop ? monthTop.emoji : '·' }}</b><span>{{ monthTop ? monthTop.label + '最多' : '还没记录' }}</span></div>
            </div>

            <div class="mp-today">
              <div class="mp-today-mood">
                <template v-if="todayMoodItem">
                  <span class="mp-emoji">{{ todayMoodItem.emoji }}</span>
                  <strong>{{ todayMoodItem.label }}</strong>
                </template>
                <template v-else>
                  <span class="mp-emoji dim">🫧</span>
                  <strong>今天还没打卡</strong>
                </template>
              </div>
              <div class="mp-scale">
                <small>今天的电量</small>
                <div class="mp-dots">
                  <i v-for="s in ENERGY_STEPS" :key="s.level" :class="{ on: todayEnergy >= s.level }" />
                </div>
                <em>{{ todayEnergy ? energyLabel(todayEnergy) : '未填' }}</em>
              </div>
            </div>

            <div class="mp-cal">
              <header>
                <button type="button" aria-label="上个月" @click="shiftMonth(-1)"><ChevronLeft :size="15" /></button>
                <strong>{{ monthLabel }}</strong>
                <button type="button" aria-label="下个月" @click="shiftMonth(1)"><ChevronRight :size="15" /></button>
              </header>
              <div class="mp-week">
                <span v-for="w in ['日', '一', '二', '三', '四', '五', '六']" :key="w">{{ w }}</span>
              </div>
              <div class="mp-grid">
                <div v-for="(cell, i) in cells" :key="i" class="mp-cell" :class="{ today: cell?.date === todayK, empty: !cell }">
                  <template v-if="cell">
                    <span class="mp-day">{{ cell.day }}</span>
                    <div class="mp-cell-dots">
                      <i v-for="(row, ri) in cell.rows.slice(0, 2)" :key="ri" :style="{ background: moodById(row.mood).tone }" />
                    </div>
                  </template>
                </div>
              </div>
              <div class="mp-legend">
                <span v-for="m in MOODS" :key="m.id"><i :style="{ background: m.tone }" />{{ m.label }}</span>
              </div>
            </div>

            <div class="mp-duo">
              <div class="mp-duo-row">
                <span class="mp-avatar">{{ myName.slice(0, 1) }}</span>
                <span class="mp-duo-name">{{ myName }}</span>
                <b>{{ monthDuo.me }} 次</b>
              </div>
              <div class="mp-duo-row">
                <span class="mp-avatar ta">{{ taName.slice(0, 1) }}</span>
                <span class="mp-duo-name">{{ taName }}</span>
                <b>{{ monthDuo.ta }} 次</b>
              </div>
            </div>

            <div v-if="latest" class="mp-latest">
              <small>最近一条 · {{ shortDate(latest.date) }} · {{ nameOf(latest.userId) }}</small>
              <p>
                <span>{{ moodById(latest.mood).emoji }} {{ moodById(latest.mood).label }}</span>
                <em v-if="latest.note">「{{ latest.note }}」</em>
              </p>
            </div>
            <p v-else class="mp-empty">还没有打卡记录，去首页点一个心情吧</p>
          </section>

          <!-- B · 时间轴 -->
          <section v-else-if="tab === 'b'" class="mp-pane">
            <div class="mp-topbar">
              <small>今天的电量</small>
              <div class="mp-dots">
                <i v-for="s in ENERGY_STEPS" :key="s.level" :class="{ on: todayEnergy >= s.level }" />
              </div>
              <em>{{ todayEnergy ? energyLabel(todayEnergy) : '未填' }}</em>
            </div>

            <div v-if="timeline.length" class="mp-timeline">
              <article v-for="row in timeline" :key="row.date + row.userId" class="mp-item">
                <div class="mp-item-head">
                  <span class="mp-item-date">{{ shortDate(row.date) }}</span>
                  <span class="mp-item-week">{{ weekdayOf(row.date) }}</span>
                  <span class="mp-item-who" :class="{ ta: !isMe(row.userId) }">{{ nameOf(row.userId) }}</span>
                </div>
                <div class="mp-item-body">
                  <span class="mp-item-emoji">{{ moodById(row.mood).emoji }}</span>
                  <div class="mp-item-copy">
                    <strong>{{ moodById(row.mood).label }}</strong>
                    <p v-if="row.note">{{ row.note }}</p>
                    <p v-else class="dim">这天没说别的，就记了个心情</p>
                  </div>
                  <div class="mp-item-power">
                    <i v-for="s in ENERGY_STEPS" :key="s.level" :class="{ on: row.energy >= s.level }" />
                  </div>
                </div>
              </article>
            </div>
            <p v-else class="mp-empty">还没有心情记录</p>
          </section>

          <!-- C · 报告 -->
          <section v-else class="mp-pane">
            <div class="mp-report">
              <div class="mp-donut" :style="donutStyle">
                <div class="mp-donut-in">
                  <b>{{ totalAll }}</b>
                  <small>总打卡</small>
                </div>
              </div>
              <div class="mp-report-legend">
                <span v-for="d in dist" :key="d.id">
                  <i :style="{ background: d.tone }" />
                  <em>{{ d.label }}</em>
                  <b>{{ d.count }}</b>
                </span>
              </div>
            </div>

            <div class="mp-block">
              <header>
                <small>平均电量</small>
                <b v-if="avgEnergy">{{ avgEnergy }}<em> / 5</em></b>
                <b v-else class="dim">未填</b>
              </header>
              <div class="mp-bars">
                <i v-for="s in ENERGY_STEPS" :key="s.level" :class="{ on: Math.round(avgEnergy) >= s.level }" />
              </div>
            </div>

            <div class="mp-duo-bars">
              <div class="mp-duo-bar">
                <span>{{ myName }}</span>
                <b>{{ duo.me.pct }}%</b>
                <div class="mp-bar"><i :style="{ width: duo.me.pct + '%' }" /></div>
                <small>{{ duo.me.count }} 次 · {{ duo.me.top ? duo.me.top.label + '最多' : '还没有记录' }}</small>
              </div>
              <div class="mp-duo-bar ta">
                <span>{{ taName }}</span>
                <b>{{ duo.ta.pct }}%</b>
                <div class="mp-bar"><i :style="{ width: duo.ta.pct + '%' }" /></div>
                <small>{{ duo.ta.count }} 次 · {{ duo.ta.top ? duo.ta.top.label + '最多' : '还没有记录' }}</small>
              </div>
            </div>

            <div class="mp-block">
              <header>
                <small>最近 14 天电量</small>
                <b>{{ spark.filter(s => s.value).length }} 天有记录</b>
              </header>
              <svg v-if="avgEnergy" class="mp-spark" viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true">
                <polyline :points="sparkPoints" />
              </svg>
              <p v-else class="mp-spark-empty">还没有电量记录，今天打卡时点一下电量就有啦</p>
              <div class="mp-spark-days">
                <span>{{ sparkStart }}</span>
                <span>{{ sparkEnd }}</span>
              </div>
            </div>
          </section>

          <footer class="mp-foot">
            <span>每天一张，首页打卡 · 电量会一起记下</span>
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.mp-overlay{position:fixed;z-index:64;inset:0;display:flex;align-items:flex-end;justify-content:center;padding:14px;background:rgba(24,16,32,.44);backdrop-filter:blur(10px);animation:mpFade .22s ease}
@keyframes mpFade{from{opacity:0}to{opacity:1}}
.mp-sheet{width:min(100%,560px);max-height:calc(100vh - 24px);overflow:auto;padding:18px 16px 14px;border:1px solid var(--line);border-radius:26px;background:var(--surface-solid);color:var(--ink);box-shadow:0 30px 80px rgba(20,16,30,.36);animation:mpUp .32s cubic-bezier(.22,.9,.3,1);scrollbar-width:none}
.mp-sheet::-webkit-scrollbar{display:none}
@keyframes mpUp{from{transform:translateY(26px);opacity:0}to{transform:none;opacity:1}}
.mp-head{display:flex;align-items:center;gap:10px}
.mp-kicker{margin:0 0 3px;font-size:8px;letter-spacing:2.2px;font-weight:800;color:var(--muted)}
.mp-head h2{margin:0;font-size:20px;font-weight:900;letter-spacing:.4px}
.mp-total{margin-left:auto;padding:5px 11px;border-radius:999px;border:1px solid var(--line);background:var(--pink-soft);font-size:9.5px;font-weight:800;color:var(--ink)}
.mp-close{display:grid;place-items:center;width:32px;height:32px;padding:0;border:0;border-radius:11px;background:var(--pink-soft);color:var(--ink);cursor:pointer}

.mp-tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin-top:14px;padding:4px;border-radius:15px;background:var(--surface);border:1px solid var(--line)}
.mp-tabs button{height:32px;border:0;border-radius:11px;background:transparent;color:var(--muted);font-size:10.5px;font-weight:800;cursor:pointer;transition:background .2s,color .2s,box-shadow .2s}
.mp-tabs button.on{background:var(--surface-solid);color:var(--pink);box-shadow:0 4px 12px rgba(150,100,150,.14)}
.mp-error,.mp-loading{margin:12px 0 0;font-size:10.5px;color:var(--muted);text-align:center}
.mp-pane{margin-top:13px;animation:mpIn .26s ease}
@keyframes mpIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}

.mp-cards{display:grid;grid-template-columns:repeat(3,1fr);gap:7px}
.mp-cards>div{display:flex;flex-direction:column;align-items:center;gap:3px;padding:9px 4px;border-radius:15px;background:var(--surface);border:1px solid var(--line)}
.mp-cards b{font-size:17px;line-height:1.1;font-weight:900;color:var(--pink)}
.mp-cards span{font-size:8.5px;font-weight:700;color:var(--muted)}

.mp-today{display:flex;align-items:center;gap:10px;margin-top:9px;padding:10px 12px;border-radius:16px;background:var(--surface);border:1px solid var(--line)}
.mp-today-mood{display:flex;align-items:center;gap:7px}
.mp-today-mood .mp-emoji{font-size:21px;line-height:1}
.mp-today-mood .mp-emoji.dim{opacity:.5}
.mp-today-mood strong{font-size:12px;font-weight:800}
.mp-scale{margin-left:auto;display:flex;flex-direction:column;align-items:flex-end;gap:3px}
.mp-scale small{font-size:8px;font-weight:700;color:var(--muted)}
.mp-scale em{font-style:normal;font-size:8.5px;font-weight:800;color:var(--pink)}
.mp-dots{display:flex;gap:3px}
.mp-dots i{width:7px;height:7px;border-radius:50%;background:var(--line);transition:background .3s,box-shadow .3s}
.mp-dots i.on{background:linear-gradient(135deg,var(--lavender),var(--pink));box-shadow:0 0 6px rgba(240,150,195,.7)}

.mp-cal{margin-top:9px;padding:11px 10px 10px;border-radius:18px;background:var(--surface);border:1px solid var(--line)}
.mp-cal>header{display:flex;align-items:center;justify-content:center;gap:12px}
.mp-cal>header strong{font-size:11.5px;font-weight:900;letter-spacing:.4px}
.mp-cal>header button{display:grid;place-items:center;width:24px;height:24px;padding:0;border:0;border-radius:8px;background:var(--surface-solid);color:var(--muted);cursor:pointer}
.mp-week{display:grid;grid-template-columns:repeat(7,1fr);margin-top:8px}
.mp-week span{text-align:center;font-size:8.5px;font-weight:700;color:var(--muted)}
.mp-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;margin-top:4px}
.mp-cell{position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;padding:4px 0 5px;border-radius:10px;min-height:34px}
.mp-cell.empty{opacity:0}
.mp-day{font-size:9.5px;font-weight:700;color:var(--ink);opacity:.78;font-variant-numeric:tabular-nums}
.mp-cell.today{background:var(--pink-soft);box-shadow:0 0 0 1px var(--pink) inset}
.mp-cell.today .mp-day{color:var(--pink);font-weight:900;opacity:1}
.mp-cell-dots{display:flex;gap:2px;height:5px;align-items:center}
.mp-cell-dots i{width:4.5px;height:4.5px;border-radius:50%;box-shadow:0 0 4px rgba(200,140,180,.35)}
.mp-legend{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px;padding-top:8px;border-top:1px dashed var(--line)}
.mp-legend span{display:inline-flex;align-items:center;gap:4px;font-size:8.5px;font-weight:700;color:var(--muted)}
.mp-legend i{width:5px;height:5px;border-radius:50%}

.mp-duo{display:flex;gap:7px;margin-top:9px}
.mp-duo-row{flex:1;display:flex;align-items:center;gap:6px;padding:8px 9px;border-radius:14px;background:var(--surface);border:1px solid var(--line)}
.mp-avatar{display:grid;place-items:center;width:20px;height:20px;border-radius:50%;background:linear-gradient(135deg,var(--pink),var(--lavender));color:#fff;font-size:8.5px;font-weight:900}
.mp-avatar.ta{background:linear-gradient(135deg,var(--lavender),#8fbfe8)}
.mp-duo-name{font-size:9px;font-weight:800;color:var(--ink);opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mp-duo-row b{margin-left:auto;font-size:9.5px;font-weight:900;color:var(--pink);white-space:nowrap}

.mp-latest{margin-top:9px;padding:10px 12px;border-radius:15px;background:var(--surface);border:1px solid var(--line)}
.mp-latest small{font-size:8px;font-weight:700;color:var(--muted);letter-spacing:.3px}
.mp-latest p{display:flex;align-items:center;gap:6px;margin:5px 0 0;font-size:11px;font-weight:800;color:var(--ink);flex-wrap:wrap}
.mp-latest em{font-style:normal;font-size:10px;font-weight:600;color:var(--muted)}
.mp-empty{margin:14px 0;text-align:center;font-size:10.5px;color:var(--muted)}

.mp-topbar{display:flex;align-items:center;gap:8px;padding:9px 12px;border-radius:15px;background:var(--surface);border:1px solid var(--line)}
.mp-topbar small{font-size:8.5px;font-weight:700;color:var(--muted)}
.mp-topbar em{margin-left:auto;font-style:normal;font-size:8.5px;font-weight:800;color:var(--pink)}

.mp-timeline{position:relative;margin-top:11px;padding-left:15px}
.mp-timeline::before{content:'';position:absolute;left:4px;top:6px;bottom:10px;width:1px;background:linear-gradient(180deg,var(--pink),transparent)}
.mp-item{position:relative;margin-bottom:8px;padding:10px 11px;border-radius:16px;background:var(--surface);border:1px solid var(--line);box-shadow:0 6px 16px rgba(150,110,150,.07)}
.mp-item::before{content:'';position:absolute;left:-14px;top:15px;width:6px;height:6px;border-radius:50%;background:var(--pink);box-shadow:0 0 0 3px var(--pink-soft)}
.mp-item-head{display:flex;align-items:center;gap:6px}
.mp-item-date{font-size:9.5px;font-weight:900;color:var(--ink)}
.mp-item-week{font-size:8px;font-weight:700;color:var(--muted)}
.mp-item-who{margin-left:auto;padding:2px 7px;border-radius:999px;background:var(--pink-soft);font-size:8px;font-weight:800;color:var(--pink)}
.mp-item-who.ta{background:rgba(140,170,220,.16);color:#6a86b8}
.mp-item-body{display:flex;align-items:flex-start;gap:8px;margin-top:6px}
.mp-item-emoji{font-size:20px;line-height:1.2}
.mp-item-copy{flex:1;min-width:0}
.mp-item-copy strong{display:block;font-size:11.5px;font-weight:900;color:var(--ink)}
.mp-item-copy p{margin:2px 0 0;font-size:9.5px;line-height:1.55;color:var(--muted);word-break:break-word}
.mp-item-copy p.dim{opacity:.7}
.mp-item-power{display:flex;flex-direction:column-reverse;gap:2px;padding-top:2px}
.mp-item-power i{width:5px;height:5px;border-radius:50%;background:var(--line)}
.mp-item-power i.on{background:var(--pink)}

.mp-report{display:flex;align-items:center;gap:14px;padding:13px 12px;border-radius:18px;background:var(--surface);border:1px solid var(--line)}
.mp-donut{position:relative;flex:0 0 auto;width:104px;height:104px;border-radius:50%;display:grid;place-items:center;box-shadow:0 10px 26px rgba(170,120,180,.22);animation:mpSpinIn .8s cubic-bezier(.2,.9,.3,1)}
@keyframes mpSpinIn{from{transform:rotate(-24deg) scale(.86);opacity:0}to{transform:none;opacity:1}}
.mp-donut-in{display:flex;flex-direction:column;align-items:center;justify-content:center;width:70px;height:70px;border-radius:50%;background:var(--surface-solid);box-shadow:inset 0 2px 8px rgba(160,120,160,.12)}
.mp-donut-in b{font-size:21px;line-height:1;font-weight:900;color:var(--pink);font-variant-numeric:tabular-nums}
.mp-donut-in small{margin-top:2px;font-size:7.5px;font-weight:700;color:var(--muted)}
.mp-report-legend{flex:1;display:grid;grid-template-columns:1fr 1fr;gap:6px 10px}
.mp-report-legend span{display:flex;align-items:center;gap:5px;font-size:9px;font-weight:700;color:var(--ink)}
.mp-report-legend i{width:6px;height:6px;border-radius:2px}
.mp-report-legend em{font-style:normal;opacity:.8}
.mp-report-legend b{margin-left:auto;font-size:9.5px;font-weight:900}
.mp-block{margin-top:9px;padding:10px 12px;border-radius:15px;background:var(--surface);border:1px solid var(--line)}
.mp-block header{display:flex;align-items:baseline;gap:6px}
.mp-block header small{font-size:8.5px;font-weight:700;color:var(--muted)}
.mp-block header b{margin-left:auto;font-size:13px;font-weight:900;color:var(--pink)}
.mp-block header b em{font-style:normal;font-size:8px;color:var(--muted)}
.mp-block header b.dim{color:var(--muted);font-size:10px}
.mp-bars{display:flex;gap:4px;margin-top:7px}
.mp-bars i{flex:1;height:14px;border-radius:5px;background:var(--line)}
.mp-bars i.on{background:linear-gradient(180deg,var(--lavender),var(--pink));box-shadow:0 3px 8px rgba(230,140,190,.35)}
.mp-duo-bars{display:grid;gap:8px;margin-top:9px}
.mp-duo-bar{position:relative;padding:9px 11px;border-radius:15px;background:var(--surface);border:1px solid var(--line)}
.mp-duo-bar>span{font-size:9.5px;font-weight:800}
.mp-duo-bar>b{position:absolute;right:11px;top:9px;font-size:10px;font-weight:900;color:var(--pink)}
.mp-duo-bar.ta>b{color:#6a86b8}
.mp-bar{height:7px;margin-top:6px;border-radius:999px;background:var(--line);overflow:hidden}
.mp-bar i{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,var(--lavender),var(--pink));animation:mpGrow .7s cubic-bezier(.2,.9,.3,1)}
.mp-duo-bar.ta .mp-bar i{background:linear-gradient(90deg,#a9c9f0,#8fbfe8)}
@keyframes mpGrow{from{width:0 !important}}
.mp-duo-bar small{display:block;margin-top:5px;font-size:8px;color:var(--muted)}
.mp-spark{width:100%;height:52px;margin-top:8px;overflow:visible}
.mp-spark polyline{fill:none;stroke:var(--pink);stroke-width:1.6;stroke-linejoin:round;stroke-linecap:round;filter:drop-shadow(0 0 3px rgba(240,150,195,.8));vector-effect:non-scaling-stroke}
.mp-spark-days{display:flex;justify-content:space-between;margin-top:2px;font-size:7.5px;color:var(--muted)}
.mp-spark-empty{margin:12px 0 4px;text-align:center;font-size:9px;color:var(--muted)}

.mp-foot{margin-top:12px;padding-top:10px;border-top:1px dashed var(--line);text-align:center;font-size:8.5px;color:var(--muted)}

.mp-enter-active,.mp-leave-active{transition:opacity .24s ease}
.mp-enter-from,.mp-leave-to{opacity:0}
.mp-enter-active .mp-sheet{animation:mpUp .32s cubic-bezier(.22,.9,.3,1)}

@media (prefers-reduced-motion: reduce){
  .mp-sheet,.mp-pane,.mp-donut,.mp-bar i,.mp-spark polyline{animation:none !important}
}
</style>
