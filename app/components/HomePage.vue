<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import {
  CalendarDays,
  CloudSun,
  Crown,
  Heart,
  History,
  Image as ImageIcon,
  MapPin,
  MessageCircleHeart,
  NotebookPen,
  RefreshCw,
  Sparkles,
} from '@lucide/vue'
import { useAnniversaries } from '../composables/useAnniversaries'
import { useMessages } from '../composables/useMessages'
import { useAlbums } from '../composables/useAlbums'
import { buildWeatherReminder, useWeather, weatherIcon, weatherText } from '../composables/useWeather'

const props = defineProps<{ navigate: (label: string) => void }>()
const emit = defineEmits<{ timeline: [] }>()

const { relationshipStart, loveDays } = useAnniversaries()
const { unreadCount } = useMessages()
const { allPhotos } = useAlbums()
const { place, snapshot, loading, load, restoreCache } = useWeather()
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
const clockLabel = computed(() => `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`)
const todayLabel = computed(() => new Intl.DateTimeFormat('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' }).format(now))

const reminder = computed(() => buildWeatherReminder(snapshot.value))
const weatherHeadline = computed(() => {
  if (!snapshot.value) return loading.value ? '正在获取天气…' : '看看今天的天气'
  return `${Math.round(snapshot.value.current.temperature)}° ${weatherText(snapshot.value.current.code)}`
})
const todayRange = computed(() => {
  const today = snapshot.value?.daily?.[0]
  return today ? `${Math.round(today.min)}° ~ ${Math.round(today.max)}°` : ''
})
const rainChance = computed(() => Math.round(snapshot.value?.daily?.[0]?.precipProbability ?? 0))
const recentPhotos = computed(() => allPhotos.value.filter(photo => photo.url).slice(0, 4))

const entries = computed(() => [
  { label: '纪念日', icon: CalendarDays, hint: `第 ${loveDays.value} 天`, target: '纪念日' },
  { label: '日历', icon: NotebookPen, hint: todayLabel.value, target: '日历' },
  { label: '天气', icon: CloudSun, hint: place.value?.name || '实时天气', target: '天气' },
  { label: '时光', icon: History, hint: '我们的故事', target: '时光' },
  { label: '相册', icon: ImageIcon, hint: `${allPhotos.value.length} 张`, target: '相册' },
  { label: '聊天', icon: MessageCircleHeart, hint: unreadCount.value ? `${unreadCount.value} 条未读` : '说说话', target: '聊天' },
])

function refreshWeather() {
  void load(undefined, true)
}

onMounted(() => {
  restoreCache()
  void load()
})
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
      <span class="hv-hero-pill">MY PRINCESS · 专属时光</span>
      <div class="hv-hero-copy">
        <p class="hv-kicker">A LITTLE WORLD BUILT FOR YOU</p>
        <h2>常景琪</h2>
        <p class="hv-sub">今天也想把最好的，都给你。</p>
        <button class="hv-days" type="button" @click="props.navigate('纪念日')">
          <Heart :size="14" fill="currentColor" />
          在一起的第 <b>{{ loveDays }}</b> 天
        </button>
      </div>
    </section>

    <section class="hv-welcome">
      <span class="hv-welcome-icon"><Sparkles :size="19" /></span>
      <div>
        <strong>欢迎回来，常景琪</strong>
        <p>{{ clockLabel }} · {{ greetingWord }}，今天也辛苦啦</p>
      </div>
    </section>

    <p class="hv-greet">{{ dailyGreeting }}</p>

    <section class="hv-entries" aria-label="功能入口">
      <button
        v-for="entry in entries"
        :key="entry.label"
        class="hv-entry"
        type="button"
        @click="props.navigate(entry.target)"
      >
        <span class="hv-entry-icon"><component :is="entry.icon" :size="20" :stroke-width="1.9" /></span>
        <strong>{{ entry.label }}</strong>
        <small>{{ entry.hint }}</small>
        <em v-if="entry.label === '聊天' && unreadCount" class="hv-badge">{{ unreadCount > 9 ? '9+' : unreadCount }}</em>
      </button>
    </section>

    <section class="hv-weather" :class="`tone-${reminder.tone}`" @click="props.navigate('天气')">
      <header class="hv-weather-head">
        <div class="hv-weather-place">
          <MapPin :size="13" />
          <span>{{ place?.name || '定位中' }}</span>
        </div>
        <button class="hv-refresh" type="button" aria-label="刷新天气" @click.stop="refreshWeather">
          <RefreshCw :size="14" :class="{ spin: loading }" />
        </button>
      </header>
      <div class="hv-weather-main">
        <span class="hv-weather-emoji">{{ snapshot ? weatherIcon(snapshot.current.code, snapshot.current.isDay) : '🌤️' }}</span>
        <div>
          <strong>{{ weatherHeadline }}</strong>
          <small v-if="todayRange">今天 {{ todayRange }} · 降雨 {{ rainChance }}%</small>
          <small v-else>允许定位或手动选城市，就能看到真实天气</small>
        </div>
      </div>
      <p class="hv-reminder"><span>{{ reminder.icon }}</span>{{ reminder.text }}</p>
      <footer class="hv-weather-foot">Open-Meteo 实时数据 · 只看你这台设备</footer>
    </section>

    <section v-if="recentPhotos.length" class="hv-recent">
      <header>
        <h2>最近的回忆</h2>
        <button type="button" @click="props.navigate('相册')">全部照片</button>
      </header>
      <div class="hv-recent-grid">
        <button v-for="photo in recentPhotos" :key="photo.id" type="button" @click="props.navigate('相册')">
          <img :src="photo.url" :alt="photo.mediaType === 'video' ? '最近的视频' : '最近的合影'" loading="lazy" decoding="async">
        </button>
      </div>
    </section>

    <p class="hv-sign">只属于王彬和常景琪的小小空间 ♡</p>
  </main>
</template>

<style scoped>
.home-v2{display:flex;flex-direction:column;gap:13px;padding-bottom:6px}
.hv-top{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}
.hv-made{margin:0;font-size:9.5px;letter-spacing:2.2px;color:#b99cb0;font-weight:700}
.hv-title{margin:5px 0 0;font-size:clamp(20px,5.6vw,25px);color:#3f3340;font-weight:900;letter-spacing:.3px}
.hv-crown{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;background:#fff;border:1px solid #f6e2ee;box-shadow:0 6px 16px rgba(206,148,180,.18);color:#d98bb0}
.hv-hero{position:relative;border-radius:26px;overflow:hidden;aspect-ratio:1/1.16;box-shadow:0 16px 38px rgba(120,86,140,.22);border:1px solid #fff;background:#ead9ea}
.hv-hero-art{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 30%}
.hv-hero::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(30,18,40,0) 38%,rgba(38,20,48,.42) 72%,rgba(30,14,40,.72) 100%)}
.hv-hero-pill{position:absolute;z-index:2;top:14px;left:14px;padding:6px 13px;border-radius:999px;background:rgba(255,255,255,.22);border:1px solid rgba(255,255,255,.5);backdrop-filter:blur(10px);color:#fff;font-size:10px;letter-spacing:1.6px;font-weight:700}
.hv-hero-copy{position:absolute;z-index:2;left:0;right:0;bottom:0;padding:0 18px 18px;color:#fff}
.hv-kicker{margin:0 0 6px;font-size:9px;letter-spacing:2.6px;opacity:.82}
.hv-hero-copy h2{margin:0;font-size:clamp(30px,9vw,38px);letter-spacing:2px;text-shadow:0 4px 18px rgba(0,0,0,.35)}
.hv-sub{margin:7px 0 14px;font-size:12.5px;opacity:.9}
.hv-days{display:inline-flex;align-items:center;gap:6px;border:1px solid rgba(255,255,255,.55);background:rgba(255,255,255,.18);backdrop-filter:blur(10px);border-radius:999px;padding:8px 15px;color:#fff;font-size:11.5px}
.hv-days b{font-size:14px;margin:0 2px}
.hv-welcome{display:flex;align-items:center;gap:12px;background:#fff;border:1px solid #f7e6ef;border-radius:20px;padding:13px 15px;box-shadow:0 10px 24px rgba(199,123,165,.1)}
.hv-welcome-icon{width:40px;height:40px;border-radius:14px;display:grid;place-items:center;background:linear-gradient(135deg,#ffe9f3,#f2e9ff);color:#d177a1}
.hv-welcome strong{display:block;font-size:14px;color:#4c3b49}
.hv-welcome p{margin:3px 0 0;font-size:11px;color:#a6899b}
.hv-greet{margin:0;padding:0 4px;font-size:12px;line-height:1.7;color:#9b7b8e}
.hv-entries{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px}
.hv-entry{position:relative;display:flex;flex-direction:column;align-items:flex-start;gap:3px;padding:12px 11px;border-radius:19px;border:1px solid #fff;background:#fffbfd;box-shadow:0 8px 20px rgba(199,123,165,.12);text-align:left}
.hv-entry-icon{width:32px;height:32px;border-radius:12px;display:grid;place-items:center;background:linear-gradient(135deg,#ffe6f1,#f2e6ff);color:#b4597f;margin-bottom:4px}
.hv-entry strong{font-size:13px;color:#5a3f4e}
.hv-entry small{font-size:10px;color:#bb96a8;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hv-badge{position:absolute;top:9px;right:9px;font-style:normal;font-size:9px;color:#fff;background:#ee6e9c;border-radius:999px;padding:2px 6px;font-weight:800}
.hv-weather{border-radius:22px;padding:15px 16px;background:linear-gradient(140deg,#fff4f9,#f3ecff 75%,#fff7f1);border:1px solid #fff;box-shadow:0 10px 26px rgba(199,123,165,.14);cursor:pointer}
.hv-weather.tone-rain{background:linear-gradient(140deg,#f3f7ff,#eef3ff 70%,#f7f2ff)}
.hv-weather.tone-hot,.hv-weather.tone-sun{background:linear-gradient(140deg,#fff8ef,#fff2e6 70%,#fff6fb)}
.hv-weather.tone-cold,.hv-weather.tone-snow{background:linear-gradient(140deg,#f2f8ff,#eaf3ff 70%,#f7f4ff)}
.hv-weather-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}
.hv-weather-place{display:flex;align-items:center;gap:4px;font-size:11px;color:#a97e93}
.hv-refresh{width:26px;height:26px;border-radius:50%;border:1px solid rgba(255,255,255,.9);background:rgba(255,255,255,.7);color:#a97e93;display:grid;place-items:center}
.hv-weather-main{display:flex;align-items:center;gap:11px}
.hv-weather-emoji{font-size:40px;line-height:1}
.hv-weather-main strong{display:block;font-size:21px;color:#6c4359}
.hv-weather-main small{display:block;margin-top:3px;font-size:11px;color:#a97e93}
.hv-reminder{display:flex;gap:8px;margin:12px 0 0;padding:10px 12px;border-radius:15px;background:rgba(255,255,255,.72);font-size:12.5px;line-height:1.7;color:#7f4c64}
.hv-weather-foot{margin:9px 0 0;font-size:9.5px;color:#c2a5b3;text-align:right}
.hv-recent header{display:flex;justify-content:space-between;align-items:center;margin-bottom:9px}
.hv-recent h2{margin:0;font-size:14px;color:#8f4d6f}
.hv-recent button{background:transparent;border:0;color:#b4839b;font-size:11px}
.hv-recent-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.hv-recent-grid button{padding:0;border:0;border-radius:14px;overflow:hidden;aspect-ratio:1;background:#f8e8f1}
.hv-recent-grid img{width:100%;height:100%;object-fit:cover;display:block}
.hv-sign{margin:2px 0 0;text-align:center;font-size:10.5px;color:#c3a4b3;letter-spacing:.6px}
.spin{animation:hv-spin 1s linear infinite}
@keyframes hv-spin{to{transform:rotate(360deg)}}
@media(min-width:900px){.hv-hero{aspect-ratio:auto;min-height:440px}.hv-entries{grid-template-columns:repeat(6,minmax(0,1fr))}.home-v2{max-width:1080px;margin:0 auto}}
@media(max-width:390px){.hv-hero-copy{padding:0 14px 15px}.hv-entries{gap:7px}.hv-entry{padding:10px 9px}.hv-entry strong{font-size:12px}.hv-title{font-size:20px}}
</style>
