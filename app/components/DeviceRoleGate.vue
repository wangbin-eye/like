<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { Heart, Smartphone } from '@lucide/vue'
import { useDeviceRole, type DeviceRole } from '../composables/useDeviceRole'

const { role, init, setRole } = useDeviceRole()
const { stage } = useCoupleAuth()

const visible = computed(() => Boolean(stage.value && stage.value !== 'signed-out' && !role.value))

function choose(next: DeviceRole) {
  setRole(next)
}

onMounted(() => {
  init()
})
</script>

<template>
  <Transition name="role-fade">
    <div v-if="visible" class="role-overlay" role="dialog" aria-modal="true" aria-label="选择这台手机的使用者">
      <section class="role-card">
        <span class="role-icon"><Smartphone :size="22" /></span>
        <p class="role-eyebrow">THIS PHONE BELONGS TO</p>
        <h2>这台手机是谁在用呀？</h2>
        <p class="role-tip">你们共用同一个账号，这里只是告诉 App「现在说话的是谁」，用来区分聊天气泡和问候视角。<br>只保存在这台手机上，随时可以改。</p>
        <div class="role-options">
          <button type="button" class="role-option boy" @click="choose('boy')">
            <span class="role-emoji">🧑</span>
            <strong>我是王彬</strong>
            <small>男朋友</small>
          </button>
          <button type="button" class="role-option girl" @click="choose('girl')">
            <span class="role-emoji">👧</span>
            <strong>我是常景琪</strong>
            <small>女朋友</small>
          </button>
        </div>
        <p class="role-foot"><Heart :size="12" fill="currentColor" /> 只属于你们两个人的小空间</p>
      </section>
    </div>
  </Transition>
</template>

<style scoped>
.role-overlay{position:fixed;inset:0;z-index:120;display:flex;align-items:center;justify-content:center;padding:22px;background:linear-gradient(160deg,rgba(255,240,247,.96),rgba(243,234,255,.96))}
.role-card{width:min(100%,380px);background:#fff;border:1px solid #fff;border-radius:26px;padding:24px 22px 20px;text-align:center;box-shadow:0 24px 60px rgba(150,100,140,.24)}
.role-icon{width:46px;height:46px;border-radius:16px;display:grid;place-items:center;margin:0 auto 12px;background:linear-gradient(135deg,#ffe6f2,#f1e7ff);color:#cf7ba4}
.role-eyebrow{margin:0;font-size:9px;letter-spacing:2.4px;color:#c19ab2;font-weight:800}
.role-card h2{margin:6px 0 8px;font-size:19px;color:#8f3f66}
.role-tip{margin:0 0 18px;font-size:11.5px;line-height:1.75;color:#a4819a}
.role-options{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.role-option{display:flex;flex-direction:column;align-items:center;gap:3px;padding:16px 8px;border-radius:20px;border:1px solid #f7dcea;background:#fffbfd;transition:transform .18s ease,box-shadow .18s ease}
.role-option:active{transform:scale(.97)}
.role-option.boy{background:linear-gradient(160deg,#f2f6ff,#fff8fc)}
.role-option.girl{background:linear-gradient(160deg,#fff1f7,#f7efff)}
.role-emoji{font-size:30px;line-height:1.1}
.role-option strong{font-size:14px;color:#5b3a4a}
.role-option small{font-size:10px;color:#b08fa0}
.role-foot{display:flex;align-items:center;justify-content:center;gap:5px;margin:16px 0 0;font-size:10px;color:#c3a4b4}
.role-fade-enter-active,.role-fade-leave-active{transition:opacity .25s ease}
.role-fade-enter-from,.role-fade-leave-to{opacity:0}
</style>
