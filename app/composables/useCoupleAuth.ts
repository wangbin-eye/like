import type { User } from '@supabase/supabase-js'

export type CoupleStage = 'signed-out' | 'awaiting-confirmation' | 'unpaired' | 'paired'
export type OAuthProvider = 'google' | 'github'

type CoupleProfile = {
  id: string
  displayName: string
  email: string
  partnerName?: string
  coupleId?: string
}

const user = ref<User | null>(null)
const profile = ref<CoupleProfile | null>(null)
const stage = ref<CoupleStage>('signed-out')
const loading = ref(false)
const initialized = ref(false)
const demoMode = ref(false)
const DEMO_KEY = 'cs-demo-session'

function saveDemoSession() {
  if (!import.meta.client) return
  try { localStorage.setItem(DEMO_KEY, JSON.stringify({ profile: profile.value, stage: stage.value })) } catch {}
}
function clearDemoSession() {
  if (!import.meta.client) return
  try { localStorage.removeItem(DEMO_KEY) } catch {}
}

export function useCoupleAuth() {
  const { $supabase } = useNuxtApp()
  const configured = computed(() => Boolean($supabase))

  async function loadMembership(userId: string, email: string) {
    if (!$supabase) return
    const [{ data: member }, { data: prof }] = await Promise.all([
      $supabase
        .from('couple_members')
        .select('couple_id, couples(name)')
        .eq('user_id', userId)
        .maybeSingle(),
      $supabase
        .from('profiles')
        .select('display_name')
        .eq('id', userId)
        .maybeSingle(),
    ])

    const memberData = member as any
    const profData = prof as any
    profile.value = {
      id: userId,
      email,
      displayName: profData?.display_name || user.value?.user_metadata?.display_name || email.split('@')[0],
      coupleId: memberData?.couple_id,
    }
    stage.value = memberData?.couple_id ? 'paired' : 'unpaired'
  }

  async function initialize() {
    if (initialized.value || !import.meta.client) return
    initialized.value = true
    if (!$supabase) {
      const raw = import.meta.client ? localStorage.getItem(DEMO_KEY) : null
      if (raw) {
        try {
          const saved = JSON.parse(raw)
          if (saved?.profile) {
            demoMode.value = true
            profile.value = saved.profile
            stage.value = saved.stage || 'paired'
            return
          }
        } catch {}
      }
      // 没配置 Supabase 时不做注册门槛：直接进入一个本地空间
      demoMode.value = true
      profile.value = { id: 'local-user', email: 'local@device', displayName: '我', coupleId: 'demo-couple', partnerName: '常景琪' }
      stage.value = 'paired'
      saveDemoSession()
      return
    }
    const { data } = await $supabase.auth.getSession()
    user.value = data.session?.user || null
    if (user.value) await loadMembership(user.value.id, user.value.email || '')
    $supabase.auth.onAuthStateChange((_event, session) => {
      user.value = session?.user || null
      if (user.value) void loadMembership(user.value.id, user.value.email || '')
      else { profile.value = null; stage.value = 'signed-out' }
    })
  }

  async function signIn(email: string, password: string) {
    loading.value = true
    try {
      if (!$supabase) {
        demoMode.value = true
        profile.value = { id: 'demo-user', email, displayName: email.split('@')[0] || '小林' }
        stage.value = 'unpaired'
        saveDemoSession()
        return
      }
      const { error } = await $supabase.auth.signInWithPassword({ email, password })
      if (error) throw error
    } finally { loading.value = false }
  }

  async function signInWithOAuth(provider: OAuthProvider) {
    loading.value = true
    try {
      if (!$supabase) throw new Error('演示模式不支持第三方登录，请切换到邮箱或账号登录')
      const { error } = await $supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: `${window.location.origin}/` },
      })
      if (error) throw error
    } finally { loading.value = false }
  }

  const accountEmail = (username: string) => `account.${username.trim().toLowerCase()}@users.love-home.invalid`
  async function signInWithAccount(username: string, password: string) { return signIn(accountEmail(username), password) }

  function friendlyAuthError(message: string) {
    const text = String(message || '')
    if (/already registered|already exists|User already/i.test(text)) return '这个账号名已经被占用了，换一个试试'
    if (/Invalid login credentials/i.test(text)) return '账号名或密码不对，再核对一下'
    if (/Password should be at least/i.test(text)) return '密码太短了，至少 8 位'
    if (/Email address .* is invalid/i.test(text)) return '账号名只能用 4-20 位字母、数字或下划线'
    if (/rate limit|too many/i.test(text)) return '尝试次数太多，等一两分钟再试'
    return text
  }

  // 不依赖云端函数：直接用「账号名 → 固定邮箱」的方式在前端注册
  async function signUpWithAccount(displayName: string, username: string, password: string) {
    loading.value = true
    try {
      if (!$supabase) {
        demoMode.value = true
        profile.value = { id: 'demo-user', email: accountEmail(username), displayName: displayName || username }
        stage.value = 'unpaired'
        saveDemoSession()
        return { recoveryCode: '' }
      }
      const { data, error } = await $supabase.auth.signUp({
        email: accountEmail(username),
        password,
        options: { data: { display_name: displayName || username, username } },
      })
      if (error) throw new Error(friendlyAuthError(error.message))
      if (!data.session) throw new Error('注册成功，但还需要邮箱验证。请把「确认电子邮件」关掉后再注册一次。')
      return { recoveryCode: '' }
    }
    finally { loading.value = false }
  }

  async function recoverAccount(_username: string, _recoveryCode: string, _newPassword: string) {
    throw new Error('恢复码功能暂未开放，忘记密码请联系我帮你重置')
  }

  async function signUp(displayName: string, email: string, password: string) {
    loading.value = true
    try {
      if (!$supabase) {
        demoMode.value = true
        profile.value = { id: 'demo-user', email, displayName }
        stage.value = 'unpaired'
        saveDemoSession()
        return
      }
      const { data, error } = await $supabase.auth.signUp({
        email,
        password,
        options: {
          data: { display_name: displayName },
          emailRedirectTo: `${window.location.origin}/`,
        },
      })
      if (error) throw error
      if (!data.session) stage.value = 'awaiting-confirmation'
    } finally { loading.value = false }
  }

  async function resendConfirmation(email: string) {
    if (!$supabase) throw new Error('Supabase 尚未配置')
    const { error } = await $supabase.auth.resend({
      type: 'signup',
      email,
      options: { emailRedirectTo: `${window.location.origin}/` },
    })
    if (error) throw error
  }

  async function updatePassword(password: string) {
    if (password.length < 8) throw new Error('新密码至少需要 8 位')
    if (!$supabase || demoMode.value) return
    const { error } = await $supabase.auth.updateUser({ password })
    if (error) throw error
  }

  async function createCouple(displayName: string, relationshipStart: string) {
    loading.value = true
    try {
      if (!$supabase || demoMode.value) {
        profile.value = { ...profile.value!, coupleId: 'demo-couple', partnerName: '等待加入' }
        stage.value = 'paired'
        saveDemoSession()
        return 'LOVE-7286'
      }
      const { data, error } = await $supabase.rpc('create_couple_with_invitation', {
        couple_name: displayName,
        relationship_start: relationshipStart,
      })
      if (error) throw error
      await loadMembership(user.value!.id, user.value!.email || '')
      return data as string
    } finally { loading.value = false }
  }

  async function joinCouple(code: string) {
    loading.value = true
    try {
      if (!$supabase || demoMode.value) {
        if (code.trim().length < 6) throw new Error('邀请码至少需要 6 位')
        profile.value = { ...profile.value!, coupleId: 'demo-couple', partnerName: '小许' }
        stage.value = 'paired'
        saveDemoSession()
        return
      }
      const { error } = await $supabase.rpc('accept_couple_invitation', { invitation_code: code.trim().toUpperCase() })
      if (error) throw error
      await loadMembership(user.value!.id, user.value!.email || '')
    } finally { loading.value = false }
  }

  async function signOut() {
    if ($supabase) await $supabase.auth.signOut()
    clearDemoSession()
    user.value = null
    profile.value = null
    stage.value = 'signed-out'
    demoMode.value = false
  }

  return { configured, demoMode, initialized, loading, profile, stage, initialize, signIn, signUp, signInWithAccount, signUpWithAccount, signInWithOAuth, recoverAccount, resendConfirmation, updatePassword, createCouple, joinCouple, signOut }
}
