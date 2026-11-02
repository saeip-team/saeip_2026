import type { ReactNode } from 'react'

/** 손으로 그린 말풍선. 꼬리는 아래 가운데(식물 쪽). 속은 흰색 (날씨 배경 위에서도 꼬리와 몸통 색이 같게)
 *  typing: 글자가 한 자씩 써지듯 나타남 (새 잎이 말하는 느낌). 문자열일 때만 */
export default function Speech({ children, className = '', typing = false }: { children: ReactNode; className?: string; typing?: boolean }) {
  const text = typing && typeof children === 'string' ? children : null
  return (
    <div className={`relative ${className}`}>
      <div className="sketch sketch-alt px-3.5 py-2 text-center font-hand text-[20px] leading-snug whitespace-pre-line [--sketch-fill:#fff]" aria-label={text ?? undefined}>
        {text
          ? (() => {
              // 글자마다 따로 나타나게 쪼개되, 줄은 단어(띄어쓰기) 단위로만 바뀌게 단어를 한 덩어리로 묶음
              let n = 0
              return text.split('\n').map((line, li, lines) => (
                <span key={li} aria-hidden>
                  {line.split(' ').map((word, wi, words) => (
                    <span key={wi}>
                      <span className="inline-block whitespace-nowrap">
                        {[...word].map((c, ci) => (
                          <span key={ci} className="anim-ink" style={{ animationDelay: `${n++ * 32}ms` }}>
                            {c}
                          </span>
                        ))}
                      </span>
                      {wi < words.length - 1 && ' '}
                    </span>
                  ))}
                  {li < lines.length - 1 && '\n'}
                </span>
              ))
            })()
          : children}
      </div>
      <svg aria-hidden viewBox="0 0 30 18" className="absolute -bottom-[15px] left-1/2 h-[18px] w-[30px] -translate-x-1/2 text-text" style={{ filter: 'url(#wobble)' }}>
        <path d="M3 1c5 6 8 11 13 16 1-6 4-11 11-16" fill="#fff" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  )
}
