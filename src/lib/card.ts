// 공유용 카드 그림: 공책 종이 위에 내 그림(있으면) + 손글씨 몇 줄 + "새 잎"
// 그린테라피 아이콘은 외부 재배포 금지라 카드에 넣지 않음 (글씨와 선만)
const W = 1080
const H = 1350
const PAD = 90
const FONT = '"Gaegu", "Apple SD Gothic Neo", sans-serif'

function css(name: string, fallback: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

export interface CardInput {
  /** 위 작은 글씨 (예: "잎 하나 들여다보기") */
  label: string
  /** 큰 글씨. \n 으로 줄바꿈 */
  text: string
  /** 그린 그림 data URL */
  drawing?: string | null
  /** 맨 아래 작은 글씨 */
  footer?: string
}

export async function makeCard({ label, text, drawing, footer = '새 잎 · 매일 마음 날씨 적는 그림일기' }: CardInput): Promise<Blob> {
  await Promise.all([document.fonts?.load(`700 64px Gaegu`), document.fonts?.load(`400 40px Gaegu`)]).catch(() => {})
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')!
  const primary = css('--app-primary', '#046e3d')
  const ink = css('--app-text', '#333333')
  const muted = css('--app-text-muted', '#4d4942')

  // 종이 + 공책 줄
  g.fillStyle = css('--app-bg', '#fcfbf6')
  g.fillRect(0, 0, W, H)
  g.strokeStyle = css('--app-border', '#e6e6e6')
  g.lineWidth = 2
  for (let y = 120; y < H; y += 72) {
    g.beginPath()
    g.moveTo(0, y)
    g.lineTo(W, y)
    g.stroke()
  }
  // 위 초록 띠
  g.fillStyle = primary
  g.fillRect(0, 0, W, 24)

  let y = PAD + 30
  g.fillStyle = muted
  g.font = `400 40px ${FONT}`
  g.fillText(label, PAD, y)
  y += 40

  // 그림 칸 (흰 속지 + 손그림 테두리 느낌의 두 겹 선)
  if (drawing) {
    const img = await loadImage(drawing).catch(() => null)
    if (img) {
      const bw = W - PAD * 2
      const bh = Math.min(680, (bw * img.height) / img.width)
      g.fillStyle = '#ffffff'
      g.fillRect(PAD, y, bw, bh)
      const s = Math.min(bw / img.width, bh / img.height)
      g.drawImage(img, PAD + (bw - img.width * s) / 2, y + (bh - img.height * s) / 2, img.width * s, img.height * s)
      g.strokeStyle = ink
      g.lineWidth = 5
      g.strokeRect(PAD, y, bw, bh)
      g.lineWidth = 2
      g.strokeRect(PAD + 4, y + 3, bw - 6, bh - 4)
      y += bh + 40
    }
  }

  // 큰 글씨: 폭에 맞춰 줄바꿈
  g.fillStyle = ink
  const size = drawing ? 60 : 76
  g.font = `700 ${size}px ${FONT}`
  // 띄어쓰기 단위로 줄바꿈 (한 낱말이 한 줄보다 길 때만 글자 단위로 자름)
  const max = W - PAD * 2
  const lines: string[] = []
  for (const para of text.split('\n')) {
    let line = ''
    for (const word of para.split(' ')) {
      const next = line ? `${line} ${word}` : word
      if (g.measureText(next).width <= max) {
        line = next
        continue
      }
      if (line) lines.push(line)
      line = ''
      for (const ch of word) {
        if (g.measureText(line + ch).width > max && line) {
          lines.push(line)
          line = ''
        }
        line += ch
      }
    }
    lines.push(line)
  }
  // 그림이 없으면 글씨를 종이 가운데쯤에
  if (!drawing) y = Math.max(y, (H - lines.length * size * 1.35) / 2 - size / 2)
  y += size
  for (const l of lines.slice(0, 7)) {
    g.fillText(l, PAD, y)
    y += size * 1.35
  }

  // 아래: 새 잎 + 설명
  g.fillStyle = primary
  g.font = `700 56px ${FONT}`
  g.fillText('새 잎', PAD, H - PAD - 10)
  g.fillStyle = muted
  g.font = `400 34px ${FONT}`
  g.fillText(footer.replace(/^새 잎 · /, ''), PAD + 150, H - PAD - 14)

  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob'))), 'image/png'))
}
