// 카카오톡으로 보내기 (그린 그림, 편지 카드, 워크숍 초대 링크)
// 1) VITE_KAKAO_JS_KEY 가 있으면 카카오 SDK 로 카톡 공유 창을 바로 띄움
//    (카카오 디벨로퍼스에 앱 등록 + 사이트 도메인 등록 필요. 도메인이 안 맞으면 2로 넘어감)
// 2) 없으면 폰 공유 시트(navigator.share). 안드로이드·iOS 모두 목록에 카카오톡이 뜸
// 3) 그것도 안 되면(PC, 미리보기 창) 그림은 저장, 글·링크는 복사
// 익명 우체통과 달리 "아는 사람한테 내가 직접" 보내는 길. 앱 안에 공개 게시판을 만들지 않음
const KAKAO_SDK = 'https://t1.kakaocdn.net/kakao_js_sdk/2.7.2/kakao.min.js'
const KAKAO_KEY = import.meta.env.VITE_KAKAO_JS_KEY as string | undefined

export interface ShareInput {
  title: string
  text: string
  /** 받은 사람이 눌러서 열 주소. 없으면 앱 주소, null 이면 글만 (카카오 SDK 는 버튼 링크로 앱 주소를 씀) */
  url?: string | null
  /** 카드 그림 (makeCard) */
  image?: Blob
}

export type ShareResult = 'kakao' | 'sheet' | 'saved' | 'copied' | 'cancelled' | 'failed'

/** 받은 사람이 열 앱 주소. 정식 배포 주소가 있으면 VITE_PUBLIC_URL 로 */
export function appUrl(params?: Record<string, string>): string {
  const base = (import.meta.env.VITE_PUBLIC_URL as string | undefined) || `${location.origin}${import.meta.env.BASE_URL}`
  const u = new URL(base, location.href)
  for (const [k, v] of Object.entries(params ?? {})) u.searchParams.set(k, v)
  return u.toString()
}

interface KakaoSDK {
  isInitialized(): boolean
  init(key: string): void
  Share: {
    uploadImage(o: { file: File[] }): Promise<{ infos: { original: { url: string } } }>
    sendDefault(o: unknown): void
  }
}

let kakaoLoading: Promise<KakaoSDK | null> | null = null
function loadKakao(): Promise<KakaoSDK | null> {
  if (!KAKAO_KEY) return Promise.resolve(null)
  kakaoLoading ??= new Promise((resolve) => {
    const done = () => {
      const k = (window as unknown as { Kakao?: KakaoSDK }).Kakao
      if (!k) return resolve(null)
      if (!k.isInitialized()) k.init(KAKAO_KEY)
      resolve(k)
    }
    const s = document.createElement('script')
    s.src = KAKAO_SDK
    s.crossOrigin = 'anonymous'
    s.onload = done
    s.onerror = () => resolve(null)
    document.head.appendChild(s)
  })
  return kakaoLoading
}

async function viaKakao({ title, text, url, image }: ShareInput): Promise<boolean> {
  const k = await loadKakao()
  if (!k) return false
  const to = url ?? appUrl()
  const link = { mobileWebUrl: to, webUrl: to }
  try {
    if (image) {
      const up = await k.Share.uploadImage({ file: [new File([image], 'saeip.png', { type: 'image/png' })] })
      k.Share.sendDefault({
        objectType: 'feed',
        content: { title, description: text, imageUrl: up.infos.original.url, link },
        buttons: [{ title: '새 잎 열기', link }],
      })
    } else {
      k.Share.sendDefault({ objectType: 'text', text: `${title}\n${text}`, link, buttonTitle: '새 잎 열기' })
    }
    return true
  } catch {
    return false
  }
}

async function viaSheet({ title, text, url, image }: ShareInput): Promise<ShareResult | null> {
  if (!navigator.share) return null
  const file = image ? new File([image], 'saeip.png', { type: 'image/png' }) : null
  const withFile = file && navigator.canShare?.({ files: [file] })
  try {
    // 그림과 링크를 같이 넣으면 카톡이 링크만 보내는 경우가 있어서, 그림이 있으면 주소는 글 안에
    if (withFile) await navigator.share({ files: [file], title, text: url ? `${text}\n${url}` : text })
    else await navigator.share(url ? { title, text, url } : { text })
    return 'sheet'
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled'
    return null // 막혀 있으면(미리보기 창 등) 다음 방법으로
  }
}

async function viaFallback({ text, url, image }: ShareInput): Promise<ShareResult> {
  if (image) {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(image)
    a.download = 'saeip.png'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 10_000)
    return 'saved'
  }
  try {
    await navigator.clipboard.writeText(url ? `${text}\n${url}` : text)
    return 'copied'
  } catch {
    return 'failed'
  }
}

export async function share(input: ShareInput): Promise<ShareResult> {
  const full = { ...input, url: input.url === undefined ? appUrl() : input.url }
  if (await viaKakao(full)) return 'kakao'
  return (await viaSheet(full)) ?? viaFallback(full)
}

/** 결과를 새 잎 말투 한 줄로 */
export function shareResultLine(r: ShareResult): string | null {
  return {
    kakao: '카톡 창 열었어!',
    sheet: null,
    saved: '그림 저장했어. 카톡에 붙여서 보내줘',
    copied: '복사했어. 카톡에 붙여넣어줘',
    cancelled: null,
    failed: '지금은 못 보냈어. 다음에 다시 해보자',
  }[r]
}
