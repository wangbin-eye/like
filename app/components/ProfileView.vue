<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { Crown, Sparkles } from '@lucide/vue'
import { useAnniversaries } from '../composables/useAnniversaries'
import { useTheme } from '../composables/useTheme'

const { loveDays, anniversaries, loadAnniversaries } = useAnniversaries()
const { current, themes, setTheme } = useTheme()

const stats = computed(() => [
  { value: loveDays.value, label: '在一起' },
  { value: anniversaries.value.length, label: '个纪念日' },
])

onMounted(() => { void loadAnniversaries() })
</script>

<template>
  <main class="pv-page">
    <header class="pv-top">
      <div>
        <p class="pv-made">MADE WITH LOVE · FOR HER</p>
        <h1 class="pv-title">常景琪的专属时光</h1>
      </div>
      <span class="pv-crown" aria-hidden="true"><Crown :size="19" /></span>
    </header>

    <section class="pv-space" aria-label="专属空间">
      <h2>专属空间</h2>
      <p class="pv-space-sub">这里的一切，都为常景琪准备。</p>

      <div class="pv-owner">
        <span class="pv-avatar">琪</span>
        <div class="pv-owner-copy">
          <strong>常景琪</strong>
          <small>今日身份：被认真珍藏的女主角</small>
        </div>
        <span class="pv-tag">THE ONE</span>
      </div>

      <div class="pv-stats">
        <div v-for="item in stats" :key="item.label">
          <b>{{ item.value }}</b>
          <span>{{ item.label }}</span>
        </div>
      </div>
    </section>

    <section class="pv-theme" aria-label="主题">
      <header>
        <h2><Sparkles :size="15" /> 主题</h2>
        <span>THEME</span>
      </header>
      <div class="pv-swatches">
        <button
          v-for="theme in themes"
          :key="theme.id"
          type="button"
          class="pv-swatch"
          :class="{ active: current === theme.id }"
          @click="setTheme(theme.id)"
        >
          <span class="pv-dot" :style="{ background: theme.color }" />
          <strong>{{ theme.label }}</strong>
          <small>{{ theme.hint }}</small>
        </button>
      </div>
    </section>
  </main>
</template>

<style scoped>
.pv-page{display:flex;flex-direction:column;gap:14px;padding-bottom:8px}
.pv-top{display:flex;justify-content:space-between;align-items:flex-start;gap:10px}
.pv-made{margin:0;font-size:9.5px;letter-spacing:2.2px;color:#b99cb0;font-weight:700}
.pv-title{margin:5px 0 0;font-size:clamp(20px,5.6vw,25px);color:#3f3340;font-weight:900}
.pv-crown{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;background:#fff;border:1px solid #f6e2ee;box-shadow:0 6px 16px rgba(206,148,180,.18);color:#d98bb0}
.pv-space{border-radius:24px;padding:16px;background:#fffdfe;border:1px solid #f5e4ee;box-shadow:0 12px 30px rgba(160,120,160,.13)}
.pv-space h2{margin:0;font-size:18px;font-weight:900;color:#3f3340}
.pv-space-sub{margin:6px 0 14px;font-size:11px;color:#a091a0}
.pv-owner{display:flex;align-items:center;gap:11px;padding:12px;border-radius:18px;background:linear-gradient(135deg,#fff6fb,#f7eeff);border:1px solid #f7e6f2}
.pv-avatar{width:46px;height:46px;border-radius:14px;display:grid;place-items:center;font-size:18px;font-weight:900;color:#fff;background:linear-gradient(135deg,var(--lavender,#b184e0),var(--pink,#f19bc0))}
.pv-owner-copy{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.pv-owner-copy strong{font-size:14px;color:#3f3340;font-weight:900}
.pv-owner-copy small{font-size:10px;color:#a394a2}
.pv-tag{font-size:8px;letter-spacing:1.4px;font-weight:800;color:var(--pink,#c48bbe);border:1px solid #eed7ea;border-radius:999px;padding:4px 9px;background:#fff}
.pv-stats{display:grid;grid-template-columns:1fr 1fr;margin-top:12px;border-radius:16px;background:#fff;border:1px solid #f6e9f2}
.pv-stats div{display:flex;flex-direction:column;align-items:center;gap:3px;padding:11px 6px}
.pv-stats div + div{border-left:1px solid #f6e9f2}
.pv-stats b{font-size:22px;font-weight:900;color:var(--pink,#d95f95);letter-spacing:-.5px}
.pv-stats span{font-size:9.5px;color:#a89aa8}
.pv-theme{border-radius:24px;padding:16px;background:#fffdfe;border:1px solid #f3e3f0;box-shadow:0 12px 28px rgba(150,110,160,.12)}
.pv-theme header{display:flex;align-items:center;justify-content:space-between}
.pv-theme h2{display:flex;align-items:center;gap:6px;margin:0;font-size:14.5px;font-weight:900;color:#6f4a70}
.pv-theme header > span{font-size:8.5px;letter-spacing:1.6px;color:#c8a6bb;font-weight:700}
.pv-swatches{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:12px}
.pv-swatch{display:flex;flex-direction:column;align-items:center;gap:5px;padding:11px 4px;border-radius:16px;border:1px solid #f4e6f0;background:#fff;cursor:pointer;transition:transform .18s ease,box-shadow .18s ease}
.pv-swatch.active{border-color:#f0b7cf;box-shadow:0 10px 22px rgba(224,140,180,.22);transform:translateY(-2px)}
.pv-dot{width:26px;height:26px;border-radius:50%;box-shadow:inset 0 0 0 3px rgba(255,255,255,.7)}
.pv-swatch strong{font-size:10px;color:#59465a;font-weight:800}
.pv-swatch small{font-size:8px;color:#b6a7b3}
</style>
