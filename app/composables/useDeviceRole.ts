import { computed, ref } from 'vue'

/**
 * 一台设备的使用者身份。
 * 两个人共用同一个账号，后端只凭 auth uid 无法分辨谁在说话，
 * 所以每台手机在第一次登录后选择「我是王彬 / 我是常景琪」，只存在本机。
 * 这个身份只用于：聊天气泡方向、发送者名字、问候视角，不参与权限。
 */
export type DeviceRole = 'boy' | 'girl'

export const ROLE_META: Record<DeviceRole, { name: string; short: string; emoji: string }> = {
  boy: { name: '王彬', short: '彬', emoji: '🧑' },
  girl: { name: '常景琪', short: '琪', emoji: '👧' },
}

const STORAGE_KEY = 'cs-device-role'
const role = ref<DeviceRole | null>(null)
const loaded = ref(false)

export function useDeviceRole() {
  function init() {
    if (!import.meta.client || loaded.value) return
    loaded.value = true
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored === 'boy' || stored === 'girl') role.value = stored
  }

  function setRole(next: DeviceRole) {
    role.value = next
    if (import.meta.client) localStorage.setItem(STORAGE_KEY, next)
  }

  function clearRole() {
    role.value = null
    if (import.meta.client) localStorage.removeItem(STORAGE_KEY)
  }

  const isReady = computed(() => role.value !== null)
  const myName = computed(() => (role.value ? ROLE_META[role.value].name : ''))
  const otherName = computed(() => (role.value === 'boy' ? ROLE_META.girl.name : role.value === 'girl' ? ROLE_META.boy.name : 'TA'))

  return { role, loaded, isReady, myName, otherName, init, setRole, clearRole }
}
