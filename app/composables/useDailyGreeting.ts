import { ref } from 'vue'
import { useDeviceRole } from './useDeviceRole'
import { festivalsOf } from '../utils/festivals'

/**
 * 每日问候（普通 / 凌晨）
 * - 两个时段独立计算：06:00-23:59 普通问候；00:00-05:59 凌晨问候
 * - 每天每个时段只弹一次；两台设备通过云端 greeting_claims 表的唯一约束原子领取，
 *   只有一台能领取成功，另一台静默跳过。
 */
export type GreetingSlot = 'day' | 'late'

const activeSlot = ref<GreetingSlot | null>(null)
const claimed = ref(false)

export const NORMAL_GREETINGS = [
  '今天也要被温柔和好运包围呀，愿你每一天都闪闪发光。',
  '今天的任务：开心一点，再开心一点，我会一直站在你这边。',
  '把今天的小烦恼交给风，把大大的快乐留给自己，你值得所有美好。',
  '新的一天也要记得吃饭、喝水、好好爱自己，想你啦。',
  '愿今天的阳光、晚风和所有小惊喜，都刚好属于你。',
  '不管今天忙不忙，都要记得：你是我心里最特别的小公主。',
  '今天也一起收集生活里的小星星吧，每一个平凡日子都值得纪念。',
  '你负责可可爱爱，我负责把你宠成小女皇。',
  '如果今天有点累，就把头靠过来，剩下的交给我。',
  '今天也请尽情做自己，我永远是你最忠实的观众。',
  '看到这条的时候，记得笑一下，你笑起来最好看。',
  '今天也要好好吃饭呀，不吃饱哪有力气被我宠。',
]

export const LATE_GREETINGS = [
  '景琪，凌晨好呀。今天辛苦啦，先把烦恼放一放，给自己一个软软的拥抱。',
  '这么晚还没睡呀，是不是又偷偷想事情了。别怕，我陪着你。',
  '夜里的风有点凉，被子盖好一点，我在梦这边等你。',
  '今天不管发生了什么，都已经过去啦，剩下的交给明天。',
  '你不用一直很坚强，在我这里，你可以软软的。',
  '睡不着也没关系，闭上眼睛听我说说话，慢慢就困了。',
  '晚安呀，我的小公主，明天醒来又是被爱包围的一天。',
]

/**
 * 特殊日子的专属问候：节日、纪念日、周年。
 * 没有特殊日子时返回 null，调用方回落到普通的每日问候。
 */
export function specialGreetingFor(startISO: string, date = new Date()) {
  const list = festivalsOf(date, startISO)
  const item = list[0]
  if (!item) return null
  if (item.kind === 'love') {
    return {
      name: item.name,
      title: `今天是${item.name}`,
      text: `第 ${Math.max(1, Math.floor((new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime() - new Date(startISO).getTime()) / 86400000))} 天了。从那天到现在，我一天都没后悔过。`,
    }
  }
  return {
    name: item.name,
    title: `今天是${item.name}`,
    text: `${item.name}快乐呀。今天所有的热闹和甜，都想分你一半，剩下的我自己留着想你。`,
  }
}

function dateKey(date = new Date()) {  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function localKey(slot: GreetingSlot, day: string) {
  return `cs-greeting:${slot}:${day}`
}

export function useDailyGreeting() {
  const { $supabase } = useNuxtApp()
  const { profile, demoMode } = useCoupleAuth()
  const { role } = useDeviceRole()

  function currentSlot(date = new Date()): GreetingSlot {
    const hour = date.getHours()
    return hour < 6 ? 'late' : 'day'
  }

  function greetingFor(slot: GreetingSlot, date = new Date()) {
    const list = slot === 'late' ? LATE_GREETINGS : NORMAL_GREETINGS
    const dayNumber = Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(date.getFullYear(), 0, 0)) / 86400000)
    return list[dayNumber % list.length]!
  }

  async function claim(slot: GreetingSlot): Promise<boolean> {
    if (!import.meta.client) return false
    const day = dateKey()
    if (localStorage.getItem(localKey(slot, day)) === '1') return false
    if (!$supabase || demoMode.value || !profile.value?.coupleId) {
      localStorage.setItem(localKey(slot, day), '1')
      return true
    }
    try {
      const { data, error } = await $supabase
        .from('greeting_claims')
        .insert({ couple_id: profile.value.coupleId, slot, claim_date: day, claimed_role: role.value || null })
        .select('id')
      if (error) {
        // 唯一约束冲突 = 另一台设备已经弹过了，这台安静跳过
        localStorage.setItem(localKey(slot, day), '1')
        return false
      }
      if (!data || !data.length) {
        localStorage.setItem(localKey(slot, day), '1')
        return false
      }
      localStorage.setItem(localKey(slot, day), '1')
      return true
    } catch {
      // 云端不可用时退化为本机每天一次，不让问候彻底消失
      localStorage.setItem(localKey(slot, day), '1')
      return true
    }
  }

  async function maybeShow() {
    if (!import.meta.client) return
    const slot = currentSlot()
    const ok = await claim(slot)
    if (!ok) return
    activeSlot.value = slot
    claimed.value = true
  }

  function dismiss() {
    activeSlot.value = null
  }

  return { activeSlot, claimed, maybeShow, dismiss, greetingFor, currentSlot }
}
