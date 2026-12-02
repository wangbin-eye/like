export type MoodId = 'happy' | 'tired' | 'love' | 'sad'

export type MoodRecord = {
  mood: MoodId
  note: string
  createdAt: string
  userId: string
}

export const MOODS: { id: MoodId; emoji: string; label: string; hint: string }[] = [
  { id: 'happy', emoji: '😊', label: '开心', hint: '今天有好事' },
  { id: 'tired', emoji: '😪', label: '有点累', hint: '想被抱一下' },
  { id: 'love', emoji: '🥰', label: '想你了', hint: '突然很想你' },
  { id: 'sad', emoji: '🌧️', label: 'emo 了', hint: '需要哄哄' },
]

const todayMood = ref<MoodRecord | null>(null)
const loading = ref(false)
const saving = ref(false)
let channel: any = null
let loaded = false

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
      todayMood.value = row
        ? { mood: row.mood, note: row.note || '', createdAt: row.created_at, userId: row.user_id }
        : null
      loaded = true
    } finally {
      loading.value = false
    }
  }

  async function submit(mood: MoodId, note: string) {
    if (saving.value || todayMood.value) return null
    saving.value = true
    const record: MoodRecord = {
      mood,
      note: note.trim(),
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
        note: note.trim() || null,
        mood_date: todayKey(),
      })
      // 23505 = 今天已经打过卡，视为已记录
      if (error && error.code !== '23505') throw error
      return record
    } catch (err) {
      todayMood.value = null
      throw err
    } finally {
      saving.value = false
    }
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
          todayMood.value = { mood: row.mood, note: row.note || '', createdAt: row.created_at, userId: row.user_id }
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

  return { todayMood, loading, saving, load, submit, subscribe, disconnect }
}
