import { computed, ref } from 'vue'

/**
 * 天气：真实数据来自 Open-Meteo（无需 Key）。
 * - 定位：浏览器 Geolocation（每台设备各自获取，不同步）
 * - 手动选城市：Open-Meteo Geocoding
 * - 缓存：localStorage 20 分钟，弱网/失败时回退到上次成功的数据
 */

export type WeatherPlaceSource = 'geo' | 'manual'

export type WeatherPlace = {
  name: string
  latitude: number
  longitude: number
  source: WeatherPlaceSource
  admin?: string
}

export type WeatherCurrent = {
  temperature: number
  apparent: number
  humidity: number
  wind: number
  precipitation: number
  precipProbability: number
  code: number
  isDay: boolean
  time: string
}

export type WeatherHour = {
  time: string
  temperature: number
  precipProbability: number
  code: number
}

export type WeatherDay = {
  date: string
  max: number
  min: number
  code: number
  precipProbability: number
  uvMax: number
}

export type WeatherSnapshot = {
  place: WeatherPlace
  current: WeatherCurrent
  hourly: WeatherHour[]
  daily: WeatherDay[]
  updatedAt: number
}

export type WeatherReminder = {
  text: string
  tone: 'sun' | 'rain' | 'cold' | 'hot' | 'wind' | 'snow' | 'calm' | 'change'
  icon: string
}

const PLACE_KEY = 'cs-weather-place-v1'
const CACHE_KEY = 'cs-weather-cache-v1'
const CACHE_TTL = 20 * 60 * 1000

/** 没有定位、也没有手动选过城市时的兜底城市，保证首屏就有真实天气 */
const DEFAULT_PLACE: WeatherPlace = {
  name: '大同',
  admin: '山西 · 中国',
  latitude: 40.0903,
  longitude: 113.2997,
  source: 'manual',
}

const place = ref<WeatherPlace | null>(null)
const snapshot = ref<WeatherSnapshot | null>(null)
const loading = ref(false)
const error = ref('')
const locating = ref(false)

let inflight: Promise<void> | null = null

function isClient() {
  return import.meta.client
}

export function weatherIcon(code: number, isDay = true) {
  if (code === 0) return isDay ? '☀️' : '🌙'
  if (code === 1) return isDay ? '🌤️' : '🌙'
  if (code === 2) return '⛅'
  if (code === 3) return '☁️'
  if (code === 45 || code === 48) return '🌫️'
  if (code >= 51 && code <= 57) return '🌦️'
  if (code >= 61 && code <= 67) return '🌧️'
  if (code >= 71 && code <= 77) return '❄️'
  if (code >= 80 && code <= 82) return '🌧️'
  if (code === 85 || code === 86) return '🌨️'
  if (code >= 95) return '⛈️'
  return '🌈'
}

export function weatherText(code: number) {
  if (code === 0) return '晴'
  if (code === 1) return '晴间多云'
  if (code === 2) return '多云'
  if (code === 3) return '阴'
  if (code === 45 || code === 48) return '有雾'
  if (code >= 51 && code <= 57) return '毛毛雨'
  if (code >= 61 && code <= 65) return '下雨'
  if (code === 66 || code === 67) return '冻雨'
  if (code >= 71 && code <= 77) return '下雪'
  if (code >= 80 && code <= 82) return '阵雨'
  if (code === 85 || code === 86) return '阵雪'
  if (code >= 95) return '雷雨'
  return '多云'
}

function readJSON<T>(key: string): T | null {
  if (!isClient()) return null
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

function writeJSON(key: string, value: unknown) {
  if (!isClient()) return
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* 配额不足时静默失败，不影响主流程 */
  }
}

async function reverseGeocode(latitude: number, longitude: number) {
  // Open-Meteo 只提供正向地理编码，这里用 BigDataCloud 的免费反向接口补充城市名。
  // 失败也不影响天气本身，只是标题显示「当前位置」。
  try {
    const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=zh`
    const res = await fetch(url, { signal: AbortSignal.timeout(6000) })
    if (!res.ok) return null
    const data = (await res.json()) as { city?: string; locality?: string; principalSubdivision?: string }
    const name = data.city || data.locality || data.principalSubdivision
    if (!name) return null
    return { name, admin: data.principalSubdivision || '' }
  } catch {
    return null
  }
}

async function fetchForecast(target: WeatherPlace): Promise<WeatherSnapshot> {
  const params = new URLSearchParams({
    latitude: String(target.latitude),
    longitude: String(target.longitude),
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,precipitation_probability,weather_code,wind_speed_10m,is_day',
    hourly: 'temperature_2m,precipitation_probability,weather_code',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max',
    timezone: 'auto',
    forecast_days: '5',
  })
  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`, {
    signal: AbortSignal.timeout(12000),
  })
  if (!res.ok) throw new Error('天气服务暂时不可用')
  const data = (await res.json()) as any

  const now = new Date()
  const hourStart = now.getHours()
  const hourly: WeatherHour[] = (data.hourly?.time || [])
    .map((time: string, index: number) => ({
      time,
      temperature: Number(data.hourly.temperature_2m?.[index] ?? 0),
      precipProbability: Number(data.hourly.precipitation_probability?.[index] ?? 0),
      code: Number(data.hourly.weather_code?.[index] ?? 0),
    }))
    .filter((item: WeatherHour) => new Date(item.time).getTime() >= now.getTime() - 3600 * 1000)
    .slice(0, 24)

  const daily: WeatherDay[] = (data.daily?.time || []).map((date: string, index: number) => ({
    date,
    max: Number(data.daily.temperature_2m_max?.[index] ?? 0),
    min: Number(data.daily.temperature_2m_min?.[index] ?? 0),
    code: Number(data.daily.weather_code?.[index] ?? 0),
    precipProbability: Number(data.daily.precipitation_probability_max?.[index] ?? 0),
    uvMax: Number(data.daily.uv_index_max?.[index] ?? 0),
  }))

  return {
    place: target,
    current: {
      temperature: Number(data.current?.temperature_2m ?? 0),
      apparent: Number(data.current?.apparent_temperature ?? 0),
      humidity: Number(data.current?.relative_humidity_2m ?? 0),
      wind: Number(data.current?.wind_speed_10m ?? 0),
      precipitation: Number(data.current?.precipitation ?? 0),
      precipProbability: Number(data.current?.precipitation_probability ?? hourly[0]?.precipProbability ?? 0),
      code: Number(data.current?.weather_code ?? 0),
      isDay: Boolean(data.current?.is_day ?? (hourStart >= 6 && hourStart < 18)),
      time: String(data.current?.time || ''),
    },
    hourly,
    daily,
    updatedAt: Date.now(),
  }
}

export function useWeather() {
  const hasData = computed(() => Boolean(snapshot.value))
  const today = computed<WeatherDay | null>(() => snapshot.value?.daily?.[0] || null)
  const nextHours = computed(() => snapshot.value?.hourly?.slice(0, 12) || [])

  function restoreCache() {
    if (!isClient() || snapshot.value) return
    const cached = readJSON<WeatherSnapshot>(CACHE_KEY)
    if (!cached) return
    snapshot.value = cached
    if (!place.value) place.value = cached.place
  }

  function savedPlace() {
    const stored = readJSON<WeatherPlace>(PLACE_KEY)
    if (stored) place.value = stored
    return stored
  }

  async function load(target?: WeatherPlace, force = false) {
    restoreCache()
    const active = target || place.value || savedPlace() || DEFAULT_PLACE
    if (!active) return
    if (!force && snapshot.value && snapshot.value.place.latitude === active.latitude && Date.now() - snapshot.value.updatedAt < CACHE_TTL) {
      return
    }
    loading.value = true
    error.value = ''
    try {
      const result = await fetchForecast(active)
      snapshot.value = result
      place.value = active
      writeJSON(CACHE_KEY, result)
      writeJSON(PLACE_KEY, active)
    } catch (e) {
      error.value = e instanceof Error ? e.message : '天气加载失败'
      // 网络失败时保留旧数据，页面照常可用
      if (!snapshot.value) {
        const cached = readJSON<WeatherSnapshot>(CACHE_KEY)
        if (cached) snapshot.value = cached
      }
    } finally {
      loading.value = false
    }
  }

  async function useMyLocation() {
    if (!isClient() || !navigator.geolocation) {
      error.value = '这台设备不支持定位，可以手动选择城市'
      return
    }
    locating.value = true
    error.value = ''
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: false,
          timeout: 9000,
          maximumAge: 10 * 60 * 1000,
        })
      })
      const { latitude, longitude } = position.coords
      const geo = await reverseGeocode(latitude, longitude)
      const next: WeatherPlace = {
        name: geo?.name || '当前位置',
        admin: geo?.admin || '',
        latitude,
        longitude,
        source: 'geo',
      }
      await load(next, true)
    } catch {
      error.value = '没有拿到定位权限，可以手动选一个城市'
    } finally {
      locating.value = false
    }
  }

  async function searchCity(keyword: string) {
    const q = keyword.trim()
    if (!q) return []
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=zh&format=json`
    const res = await fetch(url, { signal: AbortSignal.timeout(9000) })
    if (!res.ok) throw new Error('城市搜索失败')
    const data = (await res.json()) as any
    return (data.results || []).map((item: any) => ({
      name: item.name as string,
      admin: [item.admin1, item.country].filter(Boolean).join(' · '),
      latitude: Number(item.latitude),
      longitude: Number(item.longitude),
      source: 'manual' as const,
    })) as WeatherPlace[]
  }

  async function chooseCity(city: WeatherPlace) {
    await load(city, true)
  }

  async function refresh() {
    await load(place.value || savedPlace() || DEFAULT_PLACE, true)
  }

  return {
    place,
    snapshot,
    loading,
    locating,
    error,
    hasData,
    today,
    nextHours,
    restoreCache,
    load,
    refresh,
    useMyLocation,
    searchCity,
    chooseCity,
    weatherIcon,
    weatherText,
  }
}

/** 根据真实天气生成「今日天气提醒」，文案是男朋友口吻，不是播报腔。 */
export function buildWeatherReminder(data: WeatherSnapshot | null): WeatherReminder {
  if (!data) {
    return { text: '正在看一眼今天的天气，等我看清楚了再提醒你呀。', tone: 'calm', icon: '🌙' }
  }
  const { current, daily, hourly } = data
  const today = daily[0]
  const tomorrow = daily[1]
  const max = today?.max ?? current.temperature
  const min = today?.min ?? current.temperature
  const uv = today?.uvMax ?? 0
  const rainNow = current.precipitation > 0 || [51, 53, 55, 61, 63, 65, 80, 81, 82, 95, 96, 99].includes(current.code)
  const rainSoon = hourly.slice(0, 6).some(hour => hour.precipProbability >= 55 || [51, 53, 55, 61, 63, 65, 80, 81, 82, 95, 96, 99].includes(hour.code))
  const rainProb = Math.max(current.precipProbability || 0, today?.precipProbability || 0)
  const snow = [71, 73, 75, 77, 85, 86].includes(current.code) || [71, 73, 75, 77, 85, 86].includes(today?.code ?? -1)
  const wind = current.wind
  const cooling = Boolean(tomorrow && today && tomorrow.max <= today.max - 5)

  if (snow) {
    return { text: `今天会下雪诶，路上会滑，出门穿厚一点、走慢一点，回来我给你捂手 ☃️`, tone: 'snow', icon: '❄️' }
  }
  if (rainNow) {
    return { text: `外面正在下雨，伞别忘了带，鞋子也穿不怕湿的那双，别让自己冷到呀 ☔`, tone: 'rain', icon: '🌧️' }
  }
  if (rainSoon || rainProb >= 60) {
    return { text: `今天可能会下雨，出门记得带上小伞哦，不要淋湿啦 ☔`, tone: 'rain', icon: '🌧️' }
  }
  if (min <= 3 || current.apparent <= 2) {
    return { text: `今天有点冷，出门记得穿暖和一点，我可不想你着凉。`, tone: 'cold', icon: '🧥' }
  }
  if (max >= 33 || current.apparent >= 33) {
    return { text: `今天很热，记得多喝水，中午尽量别在外面晒着，防晒也别忘了 💗`, tone: 'hot', icon: '🥵' }
  }
  if (wind >= 30) {
    return { text: `今天风有点大，出门把头发扎起来吧，骑车和过马路都慢一点 🌬️`, tone: 'wind', icon: '🌬️' }
  }
  if (cooling) {
    return { text: `今天还挺舒服，不过明天要降温了，包里先放件薄外套，别感冒啦 🍃`, tone: 'change', icon: '🍃' }
  }
  if (uv >= 6) {
    return { text: `今天太阳有点热，出门记得做好防晒，也要乖乖喝水呀 💗`, tone: 'sun', icon: '🧴' }
  }
  if (max >= 20 && max <= 27 && rainProb < 30) {
    return { text: `今天天气刚刚好，适合出去走走，记得把好心情也带上 🌸`, tone: 'calm', icon: '🌸' }
  }
  if (current.code === 3) {
    return { text: `今天有点阴，光线软软的，记得吃点热乎的，别让心情也跟着阴下来呀 ☁️`, tone: 'calm', icon: '☁️' }
  }
  return { text: `今天天气还不错，记得好好吃饭、好好喝水，我一直都在 💗`, tone: 'calm', icon: '💗' }
}
