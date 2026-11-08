// 설문(Google Form) 링크. 나 탭 "설문하러 가기"
// VITE_SURVEY_URL 이 없으면 버튼을 숨김(null). VITE_SURVEY_CODE_ENTRY(entry.xxxx)가 있으면 참여자 번호를 미리 채운 링크로
const SURVEY_URL = import.meta.env.VITE_SURVEY_URL as string | undefined
const CODE_ENTRY = import.meta.env.VITE_SURVEY_CODE_ENTRY as string | undefined

export function surveyUrl(code: string): string | null {
  if (!SURVEY_URL) return null
  if (!CODE_ENTRY || !code) return SURVEY_URL
  const sep = SURVEY_URL.includes('?') ? '&' : '?'
  return `${SURVEY_URL}${sep}usp=pp_url&${encodeURIComponent(CODE_ENTRY)}=${encodeURIComponent(code)}`
}
