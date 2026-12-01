<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { CalendarDays, ChevronLeft, ChevronRight } from '@lucide/vue'
import { useAnniversaries } from '../composables/useAnniversaries'

const { anniversaries, loadAnniversaries } = useAnniversaries()

const cursor = ref(new Date())
const today = new Date()

const monthLabel = computed(() => `${cursor.value.getFullYear()} 年 ${cursor.value.getMonth() + 1} 月`)

const cells = computed(() => {
  const year = cursor.value.getFullYear()
  const month = cursor.value.getMonth()
  const first = new Date(year, month, 1)
  const startPad = (first.getDay() + 6) % 7
  const total = new Date(year, month + 1, 0).getDate()
  const marks = new Set<number>()
  for (const item of anniversaries.value) {
    const [, m, d] = item.eventDate.split('-').map(Number)
    if (m === month + 1) marks.add(d!)
  }
  const list: { day: number | null; mark: boolean; isToday: boolean }[] = []
  for (let i = 0; i < startPad; i += 1) list.push({ day: null, mark: false, isToday: false })
  for (let d = 1; d <= total; d += 1) {
    list.push({
      day: d,
      mark: marks.has(d),
      isToday: today.getFullYear() === year && today.getMonth() === month && today.getDate() === d,
    })
  }
  return list
})

function shift(step: number) {
  cursor.value = new Date(cursor.value.getFullYear(), cursor.value.getMonth() + step, 1)
}

onMounted(() => { void loadAnniversaries() })
</script>

<template>
  <section class="hc-card" aria-label="日历">
    <header class="hc-head">
      <h2><CalendarDays :size="15" /> 日历</h2>
      <div class="hc-nav">
        <button type="button" aria-label="上个月" @click="shift(-1)"><ChevronLeft :size="15" /></button>
        <span>{{ monthLabel }}</span>
        <button type="button" aria-label="下个月" @click="shift(1)"><ChevronRight :size="15" /></button>
      </div>
    </header>

    <div class="hc-week" aria-hidden="true">
      <span v-for="w in ['一','二','三','四','五','六','日']" :key="w">{{ w }}</span>
    </div>

    <div class="hc-grid">
      <span
        v-for="(cell, index) in cells"
        :key="index"
        class="hc-cell"
        :class="{ empty: !cell.day, today: cell.isToday, mark: cell.mark }"
      >
        <template v-if="cell.day">
          {{ cell.day }}
          <i v-if="cell.mark" aria-hidden="true" />
        </template>
      </span>
    </div>

    <p class="hc-foot">粉色小点 = 纪念日</p>
  </section>
</template>

<style scoped>
.hc-card{border-radius:24px;padding:15px 14px 12px;background:#fffdfe;border:1px solid #f3e3f0;box-shadow:0 12px 28px rgba(150,110,160,.13)}
.hc-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.hc-head h2{display:flex;align-items:center;gap:6px;margin:0;font-size:14.5px;font-weight:900;color:#6f4a70}
.hc-nav{display:flex;align-items:center;gap:6px;font-size:10.5px;font-weight:800;color:#a17fa5}
.hc-nav button{width:24px;height:24px;border-radius:50%;border:1px solid #f2e2ee;background:#fff;display:grid;place-items:center;color:#b481ae;cursor:pointer}
.hc-week{display:grid;grid-template-columns:repeat(7,1fr);margin-top:12px;font-size:9px;color:#c1a9be;text-align:center;font-weight:700}
.hc-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:3px;margin-top:5px}
.hc-cell{position:relative;height:30px;display:grid;place-items:center;font-size:11px;font-weight:700;color:#6d5a70;border-radius:10px}
.hc-cell.empty{visibility:hidden}
.hc-cell.today{background:linear-gradient(135deg,#ffd9ea,#f0dcff);color:#a63d75;font-weight:900}
.hc-cell.mark i{position:absolute;bottom:4px;width:4px;height:4px;border-radius:50%;background:#ef7ba9}
.hc-foot{margin:9px 2px 0;font-size:9px;color:#c0adbd}
</style>
