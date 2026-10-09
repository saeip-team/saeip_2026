import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig, type Plugin } from 'vite'

// 손글씨 폰트(Gaegu) 글자 깨짐 방지
// 구글 폰트는 한글을 조각 수십 개로 나눠 필요할 때 받는데, Safari(특히 아티팩트 같은 iframe 안)에선
// 늦게 온 조각이 반영 안 돼 '얘', '촉' 같은 글자만 기본 고딕으로 보이는 일이 있음.
// 그래서 앱 문구에 실제로 쓰인 글자만 모아 한 파일로 먼저 받는 링크를 하나 더 붙임 (문구가 바뀌면 빌드할 때 자동 반영).
// 사용자가 입력한 드문 글자는 원래 조각 방식으로 받음.
function appGlyphs(dir = 'src'): string {
  const chars = new Set<string>()
  const walk = (d: string) => {
    for (const name of readdirSync(d)) {
      const p = join(d, name)
      if (statSync(p).isDirectory()) walk(p)
      else if (/\.(tsx?|css)$/.test(name)) for (const c of readFileSync(p, 'utf8').match(/[가-힣ㄱ-ㆎ]/g) ?? []) chars.add(c)
    }
  }
  walk(dir)
  // 숫자, 영문, 문장부호도 같이 (같은 파일에서 바로 그려지게)
  for (let i = 32; i < 127; i++) chars.add(String.fromCharCode(i))
  for (const c of '…·→←↶') chars.add(c)
  return [...chars].sort().join('')
}

const gaeguAppGlyphs = (): Plugin => ({
  name: 'gaegu-app-glyphs',
  transformIndexHtml(html) {
    const href = `https://fonts.googleapis.com/css2?family=Gaegu:wght@400;700&display=swap&text=${encodeURIComponent(appGlyphs())}`
    // 기본 Gaegu 링크보다 뒤에 둬야 이 파일이 먼저 쓰임
    return html.replace('</head>', `    <link rel="stylesheet" href="${href}" />\n  </head>`)
  },
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), gaeguAppGlyphs()],
})
