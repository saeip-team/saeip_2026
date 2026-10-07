/** 로컬 기준 YYYY-MM-DD */
export function todayKey(d: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** 두 시점 사이 날짜 차이 (로컬 자정 기준) */
export function daysBetween(fromIso: string, to: Date = new Date()): number {
  const a = new Date(fromIso)
  a.setHours(0, 0, 0, 0)
  const b = new Date(to)
  b.setHours(0, 0, 0, 0)
  return Math.round((b.getTime() - a.getTime()) / 86_400_000)
}
