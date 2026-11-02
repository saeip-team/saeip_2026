// 그리기 대신 사진: 카메라로 찍거나 앨범에서 고르기
// 기기에 저장하므로 작게 줄여서(긴 변 640px, JPEG) data URL 로 넘김. 원본 업로드는 스토리지 연결 후 (TODO)
import { useRef, useState } from 'react'

const MAX = 640

function shrink(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const s = Math.min(1, MAX / Math.max(img.width, img.height))
      const c = document.createElement('canvas')
      c.width = Math.round(img.width * s)
      c.height = Math.round(img.height * s)
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height)
      URL.revokeObjectURL(url)
      resolve(c.toDataURL('image/jpeg', 0.78))
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('image'))
    }
    img.src = url
  })
}

export default function PhotoPicker({ value, onChange }: { value: string | null; onChange: (dataUrl: string | null) => void }) {
  const camera = useRef<HTMLInputElement>(null)
  const album = useRef<HTMLInputElement>(null)
  const [error, setError] = useState(false)

  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = '' // 같은 사진을 다시 골라도 반응하게
    if (!f) return
    try {
      setError(false)
      onChange(await shrink(f))
    } catch {
      setError(true)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <input ref={camera} type="file" accept="image/*" capture="environment" onChange={pick} className="hidden" aria-hidden tabIndex={-1} />
      <input ref={album} type="file" accept="image/*" onChange={pick} className="hidden" aria-hidden tabIndex={-1} />
      {value ? (
        <div className="sketch p-1.5 [--sketch-fill:#fff]">
          <img src={value} alt="고른 사진" className="max-h-[46dvh] w-full object-contain" />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => camera.current?.click()}
          className="sketch flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 text-[18px] font-bold [--sketch-fill:#fff]"
        >
          <svg aria-hidden viewBox="0 0 24 24" className="size-12 text-primary" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 8h3l2-2.5h6L17 8h3v11H4z" />
            <circle cx="12" cy="13" r="3.6" />
          </svg>
          눌러서 사진 찍기
        </button>
      )}
      <div className="flex justify-center gap-6 text-[15px] font-bold text-primary">
        {value && (
          <button type="button" onClick={() => camera.current?.click()}>
            다시 찍기
          </button>
        )}
        <button type="button" onClick={() => album.current?.click()}>
          앨범에서 고르기
        </button>
        {value && (
          <button type="button" onClick={() => onChange(null)} className="text-muted">
            지우기
          </button>
        )}
      </div>
      {error && <p className="text-center text-[15px] text-danger">이 사진은 못 열었어. 다른 걸로 골라줄래?</p>}
    </div>
  )
}
