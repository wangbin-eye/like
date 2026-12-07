export type ThemeId = 'sakura' | 'dream' | 'cream' | 'starry' | 'winter'

export const THEMES: { id: ThemeId; label: string; color: string; hint: string }[] = [
  { id: 'sakura', label: '樱花粉', color: '#f0a3c0', hint: '粉色心动' },
  { id: 'dream', label: '梦幻紫', color: '#b184e0', hint: '温柔梦境' },
  { id: 'cream', label: '奶油白', color: '#d8b184', hint: '暖调奶白' },
  { id: 'starry', label: '星空蓝', color: '#5f74c8', hint: '深夜星光' },
  { id: 'winter', label: '初雪', color: '#9ec3e8', hint: '第一场雪' },
]

const KEY = 'cs-theme'
const current = ref<ThemeId>('sakura')

function apply(id: ThemeId) {
  if (!import.meta.client) return
  document.documentElement.dataset.theme = id
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', id === 'starry' ? '#1d2440' : id === 'winter' ? '#eaf3fc' : '#fff9fd')
}

export function useTheme() {
  function init() {
    if (!import.meta.client) return
    const saved = (localStorage.getItem(KEY) as ThemeId | null) || 'sakura'
    const id = THEMES.some(item => item.id === saved) ? saved : 'sakura'
    current.value = id
    apply(id)
  }

  function setTheme(id: ThemeId) {
    current.value = id
    if (import.meta.client) {
      localStorage.setItem(KEY, id)
      apply(id)
    }
  }

  return { current, themes: THEMES, init, setTheme }
}
