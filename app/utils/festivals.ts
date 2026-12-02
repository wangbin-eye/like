export type FestivalKind = 'solar' | 'lunar' | 'love'

export type Festival = {
  name: string
  kind: FestivalKind
}

const SOLAR: Record<string, string> = {
  '01-01': '元旦',
  '02-14': '情人节',
  '03-08': '女神节',
  '05-01': '劳动节',
  '05-20': '520 表白日',
  '06-01': '儿童节',
  '08-01': '建军节',
  '09-10': '教师节',
  '10-01': '国庆节',
  '10-31': '万圣夜',
  '11-11': '双十一',
  '12-24': '平安夜',
  '12-25': '圣诞节',
  '12-31': '跨年',
}

const LUNAR: Record<string, string> = {
  '1-1': '春节',
  '1-15': '元宵节',
  '2-2': '龙抬头',
  '5-5': '端午节',
  '7-7': '七夕',
  '7-15': '中元节',
  '8-15': '中秋节',
  '9-9': '重阳节',
  '12-8': '腊八节',
}

const LUNAR_MONTH: Record<string, number> = {
  正月: 1, 二月: 2, 三月: 3, 四月: 4, 五月: 5, 六月: 6,
  七月: 7, 八月: 8, 九月: 9, 十月: 10, 十一月: 11, 十二月: 12,
}

const DAY_NAME = [
  '初一', '初二', '初三', '初四', '初五', '初六', '初七', '初八', '初九', '初十',
  '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
  '廿一', '廿二', '廿三', '廿四', '廿五', '廿六', '廿七', '廿八', '廿九', '三十',
]

let lunarFormatter: Intl.DateTimeFormat | null | undefined
const lunarCache = new Map<string, { month: number; day: number; monthName: string } | null>()

function lunarOf(date: Date) {
  const key = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`
  if (lunarCache.has(key)) return lunarCache.get(key)!
  if (lunarFormatter === undefined) {
    try {
      lunarFormatter = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', { month: 'long', day: 'numeric' })
    } catch {
      lunarFormatter = null
    }
  }
  let result: { month: number; day: number; monthName: string } | null = null
  if (lunarFormatter) {
    try {
      const parts = lunarFormatter.formatToParts(date)
      const rawMonth = parts.find(p => p.type === 'month')?.value || ''
      const monthName = rawMonth.replace('闰', '')
      const month = LUNAR_MONTH[monthName] || 0
      const day = Number(parts.find(p => p.type === 'day')?.value || 0)
      if (month && day) result = { month, day, monthName }
    } catch {
      result = null
    }
  }
  lunarCache.set(key, result)
  return result
}

function nthWeekday(year: number, month: number, weekday: number, nth: number) {
  const first = new Date(year, month - 1, 1)
  const offset = (weekday - first.getDay() + 7) % 7
  return 1 + offset + (nth - 1) * 7
}

export function lunarDayLabel(date: Date) {
  const l = lunarOf(date)
  if (!l) return ''
  if (l.day === 1) return l.monthName
  return DAY_NAME[l.day - 1] || ''
}

export function festivalsOf(date: Date, startISO?: string): Festival[] {
  const list: Festival[] = []
  const key = `${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
  const solar = SOLAR[key]
  if (solar) list.push({ name: solar, kind: 'solar' })

  const year = date.getFullYear()
  const md = date.getMonth() + 1
  const dom = date.getDate()
  if (md === 5 && dom === nthWeekday(year, 5, 0, 2)) list.push({ name: '母亲节', kind: 'solar' })
  if (md === 6 && dom === nthWeekday(year, 6, 0, 3)) list.push({ name: '父亲节', kind: 'solar' })
  if (md === 11 && dom === nthWeekday(year, 11, 4, 4)) list.push({ name: '感恩节', kind: 'solar' })

  const lunar = lunarOf(date)
  if (lunar) {
    const name = LUNAR[`${lunar.month}-${lunar.day}`]
    if (name) list.push({ name, kind: 'lunar' })
    if (lunar.month === 12) {
      const tomorrow = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1)
      const nextLunar = lunarOf(tomorrow)
      if (nextLunar && nextLunar.month === 1 && nextLunar.day === 1) list.push({ name: '除夕', kind: 'lunar' })
    }
  }

  if (startISO) {
    const [, sm, sd] = startISO.split('-').map(Number)
    if (sm === md && sd === dom) {
      const years = date.getFullYear() - Number(startISO.slice(0, 4))
      list.push({ name: years > 0 ? `相恋 ${years} 周年` : '在一起的第 1 天', kind: 'love' })
    }
  }

  return list
}

export function festivalsInMonth(year: number, month: number, startISO?: string) {
  const total = new Date(year, month, 0).getDate()
  const items: { day: number; date: Date; name: string; kind: FestivalKind }[] = []
  for (let d = 1; d <= total; d += 1) {
    const date = new Date(year, month - 1, d)
    for (const item of festivalsOf(date, startISO)) {
      items.push({ day: d, date, name: item.name, kind: item.kind })
    }
  }
  return items
}

export function nextFestival(startISO: string, from = new Date()) {
  const base = new Date(from.getFullYear(), from.getMonth(), from.getDate())
  for (let i = 0; i < 400; i += 1) {
    const date = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i)
    const list = festivalsOf(date, startISO)
    if (list.length) return { name: list[0]!.name, kind: list[0]!.kind, days: i, date }
  }
  return null
}
