// 설문(Google Form). 설문 기간 동안 모든 화면 맨 위 띠(SurveyBar)와 프로필 "설문하러 가기"
// 링크는 11/25 받은 구글 폼(짧은 주소). 배포 설정(VITE_SURVEY_URL)에 예전 링크가 남아 있어도 이 링크가 먼저
// VITE_SURVEY_CODE_ENTRY(entry.xxxx)가 있으면 참여자 번호를 미리 채운 링크로 (긴 docs.google.com 주소일 때만 동작)
const SURVEY_URL: string = 'https://forms.gle/Fr7gRJa57KmWRWxi8'
const CODE_ENTRY = import.meta.env.VITE_SURVEY_CODE_ENTRY as string | undefined

/** 설문 기간 (한국 시간, 마지막 날 포함). 약관(Terms) 설문 기간과 같게. 끝나면 맨 위 띠가 사라짐 */
export const SURVEY_END = '2026-11-28'

export function surveyUrl(code: string): string | null {
  if (!SURVEY_URL) return null
  if (!CODE_ENTRY || !code || SURVEY_URL.includes('forms.gle')) return SURVEY_URL
  const sep = SURVEY_URL.includes('?') ? '&' : '?'
  return `${SURVEY_URL}${sep}usp=pp_url&${encodeURIComponent(CODE_ENTRY)}=${encodeURIComponent(code)}`
}

/** 지금 설문 기간인지 (기기 시각을 한국 날짜로) */
export function surveyOpen(now = new Date()): boolean {
  const kst = new Date(now.getTime() + 9 * 3600_000).toISOString().slice(0, 10)
  return kst <= SURVEY_END
}
