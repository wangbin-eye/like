<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { MapPin, RefreshCw, Search, LocateFixed, CloudSun } from '@lucide/vue'
import { useWeather, buildWeatherReminder, weatherIcon, weatherText, type WeatherPlace } from '../composables/useWeather'

const { place, snapshot, loading, locating, error, today, nextHours, load, refresh, useMyLocation, searchCity, chooseCity } = useWeather()

const pickerOpen = ref(false)
const keyword = ref('')
const results = ref<WeatherPlace[]>([])
const searching = ref(false)
const searchError = ref('')

const reminder = computed(() => buildWeatherReminder(snapshot.value))
const updatedLabel = computed(() => {
  if (!snapshot.value) return ''
  const date = new Date(snapshot.value.updatedAt)
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')} 更新`
})
const weekLabel = (date: string) => {
  const target = new Date(`${date}T12:00:00`)
  const todayDate = new Date()
  if (target.toDateString() === todayDate.toDateString()) return '今天'
  const tomorrow = new Date(todayDate.getTime() + 86400000)
  if (target.toDateString() === tomorrow.toDateString()) return '明天'
  return target.toLocaleDateString('zh-CN', { weekday: 'short' })
}
const hourLabel = (time: string) => {
  const date = new Date(time)
  return `${String(date.getHours()).padStart(2, '0')}:00`
}

async function doSearch() {
  if (!keyword.value.trim()) return
  searching.value = true
  searchError.value = ''
  try {
    results.value = await searchCity(keyword.value)
    if (!results.value.length) searchError.value = '没有找到这个城市，换个说法试试'
  } catch {
    searchError.value = '搜索失败了，检查一下网络'
  } finally {
    searching.value = false
  }
}

async function pick(city: WeatherPlace) {
  pickerOpen.value = false
  results.value = []
  keyword.value = ''
  await chooseCity(city)
}

onMounted(() => {
  void load()
})
</script>

<template>
  <div class="weather-page">
    <header class="weather-head">
      <div>
        <p class="weather-eyebrow">TODAY'S WEATHER</p>
        <h1><CloudSun :size="22" /> 今天天气</h1>
        <button class="place-button" type="button" @click="pickerOpen = true">
          <MapPin :size="14" /> {{ place?.name || '选择城市' }}
          <span v-if="place?.admin">· {{ place.admin }}</span>
        </button>
      </div>
      <div class="weather-head-actions">
        <button class="round-button" type="button" aria-label="使用当前位置" title="使用当前位置" @click="useMyLocation">
          <LocateFixed :size="18" :class="{ spin: locating }" />
        </button>
        <button class="round-button" type="button" aria-label="刷新天气" title="刷新" @click="refresh">
          <RefreshCw :size="18" :class="{ spin: loading }" />
        </button>
      </div>
    </header>

    <p v-if="error" class="weather-tip">{{ error }}</p>

    <section v-if="snapshot" class="weather-hero">
      <div class="weather-now">
        <span class="weather-emoji">{{ weatherIcon(snapshot.current.code, snapshot.current.isDay) }}</span>
        <div>
          <strong>{{ Math.round(snapshot.current.temperature) }}°</strong>
          <p>{{ weatherText(snapshot.current.code) }} · 体感 {{ Math.round(snapshot.current.apparent) }}°</p>
        </div>
      </div>
      <div class="weather-metrics">
        <div><span>最高 / 最低</span><b>{{ Math.round(today?.max ?? 0) }}° / {{ Math.round(today?.min ?? 0) }}°</b></div>
        <div><span>降雨概率</span><b>{{ Math.round(today?.precipProbability ?? 0) }}%</b></div>
        <div><span>湿度</span><b>{{ Math.round(snapshot.current.humidity) }}%</b></div>
        <div><span>风速</span><b>{{ Math.round(snapshot.current.wind) }} km/h</b></div>
      </div>
      <p class="weather-updated">Open-Meteo · {{ updatedLabel }}</p>
    </section>

    <section v-else class="weather-skeleton">
      <p>{{ loading ? '正在看今天的天气…' : '还没有天气数据' }}</p>
      <button class="primary-soft" type="button" @click="load()">重新获取</button>
    </section>

    <section v-if="snapshot" class="weather-reminder" :class="`tone-${reminder.tone}`">
      <div class="reminder-icon">{{ reminder.icon }}</div>
      <div>
        <p class="reminder-label">今日天气提醒</p>
        <p class="reminder-text">{{ reminder.text }}</p>
      </div>
    </section>

    <section v-if="nextHours.length" class="weather-block">
      <h2>接下来几小时</h2>
      <div class="hour-strip">
        <div v-for="hour in nextHours" :key="hour.time" class="hour-cell">
          <span>{{ hourLabel(hour.time) }}</span>
          <b>{{ weatherIcon(hour.code) }}</b>
          <em>{{ Math.round(hour.temperature) }}°</em>
          <small v-if="hour.precipProbability >= 30">{{ hour.precipProbability }}%</small>
        </div>
      </div>
    </section>

    <section v-if="snapshot" class="weather-block">
      <h2>未来几天</h2>
      <div class="day-list">
        <div v-for="day in snapshot.daily" :key="day.date" class="day-row">
          <span class="day-name">{{ weekLabel(day.date) }}</span>
          <b class="day-icon">{{ weatherIcon(day.code) }}</b>
          <span class="day-text">{{ weatherText(day.code) }}</span>
          <span class="day-temp">{{ Math.round(day.min) }}° / {{ Math.round(day.max) }}°</span>
          <small class="day-rain">{{ Math.round(day.precipProbability) }}%</small>
        </div>
      </div>
      <p class="weather-source">天气数据来源：Open-Meteo。定位只在你这台设备上使用，不会同步给对方。</p>
    </section>

    <div v-if="pickerOpen" class="city-overlay" @click.self="pickerOpen = false">
      <section class="city-panel">
        <header>
          <h2>选择城市</h2>
          <button type="button" aria-label="关闭" @click="pickerOpen = false">✕</button>
        </header>
        <div class="city-search">
          <Search :size="16" />
          <input v-model="keyword" type="search" placeholder="输入城市，例如：大同" @keyup.enter="doSearch">
          <button type="button" :disabled="searching" @click="doSearch">{{ searching ? '搜索中' : '搜索' }}</button>
        </div>
        <p v-if="searchError" class="city-error">{{ searchError }}</p>
        <ul v-if="results.length" class="city-results">
          <li v-for="city in results" :key="`${city.name}-${city.latitude}`">
            <button type="button" @click="pick(city)">
              <strong>{{ city.name }}</strong>
              <span>{{ city.admin }}</span>
            </button>
          </li>
        </ul>
        <button class="city-locate" type="button" @click="pickerOpen = false; useMyLocation()">
          <LocateFixed :size="16" /> 用我现在的位置
        </button>
      </section>
    </div>
  </div>
</template>

<style scoped>
.weather-page{display:flex;flex-direction:column;gap:14px;padding-bottom:12px}
.weather-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}
.weather-eyebrow{margin:0;font-size:10px;letter-spacing:2px;color:#c58aa6;font-weight:800}
.weather-head h1{margin:4px 0 6px;font-size:22px;color:#a24d75;display:flex;align-items:center;gap:7px}
.place-button{display:inline-flex;align-items:center;gap:5px;border:1px solid #f3d3e2;background:#fff8fc;color:#b2708e;border-radius:999px;padding:6px 11px;font-size:12px}
.weather-head-actions{display:flex;gap:8px}
.round-button{width:38px;height:38px;border-radius:50%;border:1px solid #f3d3e2;background:#fff8fc;color:#b2708e;display:grid;place-items:center}
.weather-tip{margin:0;padding:9px 12px;border-radius:14px;background:#fff4f6;color:#b8627f;font-size:12px}
.weather-hero{border-radius:24px;padding:18px;background:linear-gradient(135deg,#fff2f8,#f4ecff 70%,#fff6ef);border:1px solid #fff;box-shadow:0 10px 28px rgba(199,123,165,.14)}
.weather-now{display:flex;align-items:center;gap:14px}
.weather-emoji{font-size:54px;line-height:1}
.weather-now strong{font-size:46px;line-height:1;color:#8c4263}
.weather-now p{margin:4px 0 0;color:#a1738a;font-size:13px}
.weather-metrics{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:16px}
.weather-metrics div{background:rgba(255,255,255,.66);border-radius:14px;padding:9px 11px;display:flex;justify-content:space-between;gap:6px;font-size:12px;color:#a67b90}
.weather-metrics b{color:#7c4b63}
.weather-updated{margin:12px 0 0;font-size:10.5px;color:#bda0af;text-align:right}
.weather-skeleton{border-radius:22px;background:#fff8fc;border:1px dashed #f0cadb;padding:26px;text-align:center;color:#b1849c;font-size:13px}
.primary-soft{margin-top:10px;border:0;border-radius:999px;padding:9px 18px;background:#f8cfe2;color:#8c4263;font-weight:700;font-size:13px}
.weather-reminder{display:flex;gap:12px;align-items:flex-start;border-radius:20px;padding:15px;background:#fff6fa;border:1px solid #fad7e6}
.weather-reminder.tone-rain{background:#f2f6ff;border-color:#dbe4fb}
.weather-reminder.tone-hot,.weather-reminder.tone-sun{background:#fff8ee;border-color:#fbe3c6}
.weather-reminder.tone-cold,.weather-reminder.tone-snow{background:#f2f8ff;border-color:#d7e6f7}
.weather-reminder.tone-wind{background:#f4f7f6;border-color:#dbe8e3}
.reminder-icon{font-size:26px;line-height:1.2}
.reminder-label{margin:0;font-size:11px;letter-spacing:1px;color:#c085a1;font-weight:800}
.reminder-text{margin:5px 0 0;font-size:13.5px;line-height:1.75;color:#7b4a62}
.weather-block h2{margin:0 0 10px;font-size:15px;color:#a24d75}
.hour-strip{display:flex;gap:8px;overflow-x:auto;padding-bottom:6px;scrollbar-width:none}
.hour-strip::-webkit-scrollbar{display:none}
.hour-cell{flex:0 0 62px;display:flex;flex-direction:column;align-items:center;gap:3px;background:#fffafd;border:1px solid #f7dbe9;border-radius:16px;padding:9px 4px;font-size:11px;color:#a97e93}
.hour-cell b{font-size:19px;font-weight:400}
.hour-cell em{font-style:normal;color:#7d4a63;font-weight:700;font-size:12.5px}
.hour-cell small{color:#5b8fc0;font-size:10px}
.day-list{background:#fffafd;border:1px solid #f7dbe9;border-radius:20px;overflow:hidden}
.day-row{display:grid;grid-template-columns:48px 30px 1fr auto 40px;align-items:center;gap:8px;padding:11px 13px;font-size:12.5px;color:#9a6c83;border-bottom:1px solid #fbe8f1}
.day-row:last-child{border-bottom:0}
.day-name{font-weight:700;color:#8f5672}
.day-icon{font-size:17px;font-weight:400}
.day-temp{color:#7c4b63;font-weight:700}
.day-rain{text-align:right;color:#6f9bc4}
.weather-source{margin:10px 0 0;font-size:10.5px;color:#c0a3b1;line-height:1.6}
.city-overlay{position:fixed;inset:0;z-index:60;background:rgba(58,26,44,.45);display:flex;align-items:flex-end;justify-content:center;padding:0}
.city-panel{width:min(100%,460px);background:#fffafd;border-radius:24px 24px 0 0;padding:18px 18px calc(18px + env(safe-area-inset-bottom));max-height:82vh;overflow:auto}
.city-panel header{display:flex;justify-content:space-between;align-items:center}
.city-panel h2{margin:0;font-size:16px;color:#a24d75}
.city-panel header button{border:0;background:transparent;color:#b1849c;font-size:16px}
.city-search{display:flex;align-items:center;gap:8px;margin:14px 0;background:#fff;border:1px solid #f2d3e2;border-radius:14px;padding:8px 11px}
.city-search input{flex:1;border:0;outline:0;font-size:13.5px;color:#75445d;background:transparent}
.city-search button{border:0;border-radius:10px;background:#f8d3e4;color:#8c4263;font-size:12px;padding:6px 10px;font-weight:700}
.city-error{margin:0;color:#c76d86;font-size:12px}
.city-results{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
.city-results button{width:100%;display:flex;justify-content:space-between;gap:10px;border:1px solid #f7dbe9;background:#fff;border-radius:13px;padding:11px 13px;text-align:left;font-size:13px;color:#7c4b63}
.city-results span{color:#b99cac;font-size:11px}
.city-locate{width:100%;margin-top:12px;border:1px dashed #e9bfd4;background:#fff5fa;color:#a25a7c;border-radius:14px;padding:11px;font-size:13px;display:flex;align-items:center;justify-content:center;gap:6px}
.spin{animation:weather-spin 1s linear infinite}
@keyframes weather-spin{to{transform:rotate(360deg)}}
@media(max-width:390px){.weather-metrics{grid-template-columns:1fr}.day-row{grid-template-columns:44px 26px 1fr auto 36px;font-size:12px}}
</style>
