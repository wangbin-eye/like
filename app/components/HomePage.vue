<script setup lang="ts">
import { computed } from 'vue'
import { Crown, Heart, Sparkles } from '@lucide/vue'
import { useAnniversaries } from '../composables/useAnniversaries'

const props = defineProps<{ navigate?: (label: string) => void }>()
defineEmits<{ timeline: [] }>()

const { loveDays } = useAnniversaries()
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
        <div class="hv-days">
          <Heart :size="14" fill="currentColor" />
          在一起的第 <b>{{ loveDays }}</b> 天
        </div>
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
.hv-hero-copy{position:absolute;z-index:2;left:18px;right:18px;bottom:18px;color:#fff}
.hv-kicker{margin:0;font-size:9px;letter-spacing:2px;opacity:.86;font-weight:700}
.hv-hero-copy h2{margin:6px 0 0;font-size:clamp(28px,8.4vw,36px);font-weight:900;letter-spacing:1px}
.hv-sub{margin:6px 0 0;font-size:11.5px;opacity:.92}
.hv-days{display:inline-flex;align-items:center;gap:6px;margin-top:12px;padding:8px 14px;border-radius:999px;background:rgba(255,255,255,.2);border:1px solid rgba(255,255,255,.45);font-size:10.5px;font-weight:700;backdrop-filter:blur(8px)}
.hv-days b{margin:0 2px;font-size:14px;font-weight:900}
.hv-welcome{display:flex;align-items:center;gap:11px;padding:13px 15px;border-radius:22px;background:#fffdfe;border:1px solid #f6e5f1;box-shadow:0 12px 26px rgba(190,140,180,.12)}
.hv-welcome-icon{width:36px;height:36px;border-radius:12px;display:grid;place-items:center;background:linear-gradient(135deg,#ffdcea,#f1e0ff);color:#c169a4}
.hv-welcome strong{display:block;font-size:12.5px;color:#3f3340;font-weight:800}
.hv-welcome p{margin:3px 0 0;font-size:10.5px;color:#a394a2}
.hv-greet{margin:0 2px;font-size:11.5px;line-height:1.7;color:#7d6b80}
.hv-sign{margin:6px 0 0;text-align:center;font-size:9.5px;color:#c0adbd}
</style>
