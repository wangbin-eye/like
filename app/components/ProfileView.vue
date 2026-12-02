<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Camera, Crown, Sparkles } from '@lucide/vue'
import { useAnniversaries } from '../composables/useAnniversaries'
import { useAccountManagement } from '../composables/useAccountManagement'
import { useCoupleAuth } from '../composables/useCoupleAuth'
import { prepareImageForUpload } from '../composables/useMediaUrls'
import { useTheme } from '../composables/useTheme'

const { loveDays, relationshipStart, loadAnniversaries } = useAnniversaries()
const { profile, demoMode } = useCoupleAuth()
const { members, loadMembers, uploadAvatar } = useAccountManagement()
const { current, themes, setTheme } = useTheme()

const fileInput = ref<HTMLInputElement | null>(null)
const busy = ref(false)
const hint = ref('')
const preview = ref('')

const selfMember = computed(() => members.value.find(m => m.id === profile.value?.id) || members.value[0])
const avatar = computed(() => preview.value || selfMember.value?.avatarUrl || '')
const avatarLetter = computed(() => '琪')
const startLabel = computed(() => {
  const [y, m, d] = (relationshipStart.value || '2025-10-06').split('-')
  return `从 ${y}年${Number(m)}月${Number(d)}日 开始`
})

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
})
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
        <button
          type="button"
          class="pv-avatar"
          :class="{ loading: busy }"
          aria-label="更换头像"
          @click="pickAvatar"
        >
          <img v-if="avatar" :src="avatar" alt="常景琪的头像" />
          <span v-else class="pv-avatar-letter">{{ avatarLetter }}</span>
          <i class="pv-avatar-cam" aria-hidden="true"><Camera :size="11" /></i>
        </button>
        <input
          ref="fileInput"
          class="pv-file"
          type="file"
          accept="image/*"
          @change="onFileChange"
        >
        <div class="pv-owner-copy">
          <strong>{{ profile?.displayName && profile.displayName !== 'wbcjq' ? profile.displayName : '常景琪' }}</strong>
          <small>{{ hint || '点一下头像，就能换成她的照片' }}</small>
        </div>
        <span class="pv-tag">THE ONE</span>
      </div>

      <div class="pv-days">
        <b>{{ loveDays }}</b>
        <div>
          <span>天 · 在一起</span>
          <small>{{ startLabel }}</small>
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
.pv-owner{display:flex;align-items:center;gap:12px;padding:12px;border-radius:18px;background:linear-gradient(135deg,#fff6fb,#f7eeff);border:1px solid #f7e6f2}
.pv-avatar{position:relative;flex:0 0 auto;width:54px;height:54px;padding:0;border-radius:18px;border:2px solid #fff;display:grid;place-items:center;overflow:visible;cursor:pointer;background:linear-gradient(135deg,var(--lavender,#b184e0),var(--pink,#f19bc0));box-shadow:0 8px 18px rgba(198,132,176,.28);transition:transform .18s ease}
.pv-avatar:active{transform:scale(.96)}
.pv-avatar.loading{opacity:.55}
.pv-avatar img{width:100%;height:100%;border-radius:16px;object-fit:cover;display:block}
.pv-avatar-letter{font-size:20px;font-weight:900;color:#fff}
.pv-avatar-cam{position:absolute;right:-5px;bottom:-5px;width:21px;height:21px;border-radius:50%;display:grid;place-items:center;background:#fff;color:#c2729f;border:1px solid #f6dfe9;box-shadow:0 4px 10px rgba(190,130,170,.25)}
.pv-file{display:none}
.pv-owner-copy{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.pv-owner-copy strong{font-size:14px;color:#3f3340;font-weight:900}
.pv-owner-copy small{font-size:10px;color:#a394a2}
.pv-tag{font-size:8px;letter-spacing:1.4px;font-weight:800;color:var(--pink,#c48bbe);border:1px solid #eed7ea;border-radius:999px;padding:4px 9px;background:#fff}
.pv-days{display:flex;align-items:center;gap:12px;margin-top:12px;padding:14px 16px;border-radius:18px;background:linear-gradient(120deg,#fff2f9,#f7efff 70%,#fff6fb);border:1px solid #f7e3f0}
.pv-days b{font-size:34px;line-height:1;font-weight:900;color:var(--pink,#d95f95);letter-spacing:-1px;font-variant-numeric:tabular-nums}
.pv-days div{display:flex;flex-direction:column;gap:3px}
.pv-days span{font-size:12px;font-weight:800;color:#6f4a70}
.pv-days small{font-size:9.5px;color:#b0a1b0}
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
