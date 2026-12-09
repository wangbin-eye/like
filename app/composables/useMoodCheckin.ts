export type MoodId = 'happy' | 'tired' | 'love' | 'sad'

export type MoodRecord = {
  mood: MoodId
  /** 原始 note（可能带电量前缀 e3|） */
  note: string
  energy: number
  createdAt: string
  userId: string
}

export type MoodRow = {
  mood: MoodId
  note: string
  energy: number
  date: string
  userId: string
  createdAt: string
}

export const MOODS: { id: MoodId; emoji: string; label: string; hint: string; tone: string }[] = [
  { id: 'happy', emoji: '😊', label: '开心', hint: '今天有好事', tone: '#ffb072' },
  { id: 'tired', emoji: '😪', label: '有点累', hint: '想被抱一下', tone: '#8db6ee' },
  { id: 'love', emoji: '🥰', label: '想你了', hint: '突然很想你', tone: '#f4649f' },
  { id: 'sad', emoji: '🌧️', label: 'emo 了', hint: '需要哄哄', tone: '#a795d9' },
]

/** 情绪刻度（今天电量）1–5 */
export const ENERGY_STEPS: { level: number; label: string }[] = [
  { level: 1, label: '没电' },
  { level: 2, label: '偏低' },
  { level: 3, label: '还行' },
  { level: 4, label: '不错' },
  { level: 5, label: '满格' },
]

const ENERGY_RE = /^e([1-5])\|/

export function encodeNote(text: string, energy: number) {
  const body = (text || '').trim()
  return energy >= 1 && energy <= 5 ? `e${energy}|${body}` : body
}

export function decodeNote(raw?: string | null): { energy: number; text: string } {
  const value = raw || ''
  const hit = ENERGY_RE.exec(value)
  if (!hit) return { energy: 0, text: value }
  return { energy: Number(hit[1]), text: value.replace(ENERGY_RE, '') }
}

export function energyLabel(level: number) {
  return ENERGY_STEPS.find(step => step.level === level)?.label || ''
}

const todayMood = ref<MoodRecord | null>(null)
const loading = ref(false)
const totalCheckins = ref(0)
const recent = ref<MoodRow[]>([])
const allRows = ref<MoodRow[]>([])
const saving = ref(false)
let channel: any = null
let loaded = false
let allLoaded = false

function todayKey() {
  return new Date().toLocaleDateString('sv-SE')
}

function demoStorageKey() {
  return `cs-mood-${todayKey()}`
}

export function moodById(id: string) {
  return MOODS.find(item => item.id === id) || MOODS[0]!
}

export function useMoodCheckin() {
  const { $supabase } = useNuxtApp()
  const { profile, demoMode } = useCoupleAuth()

  function toRow(row: any): MoodRow {
    const parsed = decodeNote(row.note || '')
    return {
      mood: row.mood,
      note: parsed.text,
      energy: parsed.energy,
      date: row.mood_date || todayKey(),
      userId: row.user_id,
      createdAt: row.created_at || '',
    }
  }

  async function load(force = false) {
    if (!import.meta.client) return
    if (loaded && !force) return
    if (!$supabase || demoMode.value) {
      try {
        const raw = localStorage.getItem(demoStorageKey())
        todayMood.value = raw ? JSON.parse(raw) as MoodRecord : null
      } catch {
        todayMood.value = null
      }
      loaded = true
      return
    }
    if (!profile.value?.coupleId) return
    loading.value = true
    try {
      const { data, error } = await $supabase
        .from('mood_checkins')
        .select('mood, note, created_at, user_id')
        .eq('couple_id', profile.value.coupleId)
        .eq('mood_date', todayKey())
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()
      if (error) throw error
      const row = data as any
      if (row) {
        const note = row.note || ''
        todayMood.value = {
          mood: row.mood,
          note,
          energy: decodeNote(note).energy,
          createdAt: row.created_at,
          userId: row.user_id,
        }
      } else {
        todayMood.value = null
      }
      loaded = true
    } finally {
      loading.value = false
    }
  }

  async function submit(mood: MoodId, note: string, energy = 0) {
    if (saving.value || todayMood.value) return null
    saving.value = true
    const payloadNote = encodeNote(note, energy)
    const record: MoodRecord = {
      mood,
      note: payloadNote,
      energy,
      createdAt: new Date().toISOString(),
      userId: profile.value?.id || 'demo',
    }
    // 先乐观更新，交互和特效不等网络
    todayMood.value = record
    try {
      if (!$supabase || demoMode.value) {
        localStorage.setItem(demoStorageKey(), JSON.stringify(record))
        return record
      }
      const { error } = await $supabase.from('mood_checkins').insert({
        couple_id: profile.value!.coupleId,
        user_id: profile.value!.id,
        mood,
        note: payloadNote || null,
        mood_date: todayKey(),
      })
      // 23505 = 今天已经打过卡，视为已记录
      if (error && error.code !== '23505') throw error
      allLoaded = false
      return record
    } catch (err) {
      todayMood.value = null
      throw err
    } finally {
      saving.value = false
    }
  }

  async function loadStats() {
    if (!import.meta.client) return
    if (!$supabase || demoMode.value || !profile.value?.coupleId) {
      totalCheckins.value = allRows.value.length
      return
    }
    const { count } = await $supabase
      .from('mood_checkins')
      .select('id', { count: 'exact', head: true })
      .eq('couple_id', profile.value.coupleId)
    totalCheckins.value = count || 0
  }

  async function loadRecent() {
    if (!import.meta.client) return
    if (!$supabase || demoMode.value || !profile.value?.coupleId) {
      recent.value = []
      return
    }
    const { data } = await $supabase
      .from('mood_checkins')
      .select('mood, note, mood_date, user_id, created_at')
      .eq('couple_id', profile.value.coupleId)
      .order('mood_date', { ascending: false })
      .limit(4)
    recent.value = ((data || []) as any[]).map(toRow)
  }

  /** 面板用：拉最近 400 条，前端做月历 / 时间轴 / 报告 */
  async function loadAll(force = false) {
    if (!import.meta.client) return
    if (allLoaded && !force) return
    if (!$supabase || demoMode.value || !profile.value?.coupleId) {
      try {
        const raw = localStorage.getItem(demoStorageKey())
        const one = raw ? JSON.parse(raw) as MoodRecord : null
        const parsed = one ? decodeNote(one.note) : { energy: 0, text: '' }
        allRows.value = one
          ? [{ mood: one.mood, note: parsed.text, energy: parsed.energy, date: todayKey(), userId: one.userId, createdAt: one.createdAt }]
          : []
      } catch {
        allRows.value = []
      }
      totalCheckins.value = allRows.value.length
      allLoaded = true
      return
    }
    const { data, error } = await $supabase
      .from('mood_checkins')
      .select('mood, note, mood_date, user_id, created_at')
      .eq('couple_id', profile.value.coupleId)
      .order('mood_date', { ascending: false })
      .limit(400)
    if (error) throw error
    allRows.value = ((data || []) as any[]).map(toRow)
    totalCheckins.value = allRows.value.length
    allLoaded = true
  }

  async function subscribe() {
    if (!$supabase || demoMode.value || channel || !profile.value?.coupleId) return
    const coupleId = profile.value.coupleId
    channel = $supabase.channel(`mood:${coupleId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'mood_checkins', filter: `couple_id=eq.${coupleId}` },
        (payload: any) => {
          const row = payload?.new
          if (!row || row.mood_date !== todayKey()) return
          const note = row.note || ''
          todayMood.value = {
            mood: row.mood,
            note,
            energy: decodeNote(note).energy,
            createdAt: row.created_at,
            userId: row.user_id,
          }
          allLoaded = false
        },
      )
      .subscribe()
  }

  async function disconnect() {
    if (channel && $supabase) await $supabase.removeChannel(channel)
    channel = null
  }

  if (import.meta.client) {
    watch(() => profile.value?.coupleId, (coupleId) => {
      if (!coupleId) return
      void load(true)
      void subscribe()
    })
  }

  return { todayMood, loading, saving, totalCheckins, recent, allRows, load, loadStats, loadRecent, loadAll, submit, subscribe, disconnect }
}
