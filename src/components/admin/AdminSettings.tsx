// 운영자 설정: 워크숍 코드(참여자 판정), 금칙어(편지 자동 검수). 펼칠 때만 그려져서 그때 읽음
import { useCallback, useEffect, useState } from 'react'
import Button from '../Button'
import {
  addBannedWord,
  addWorkshopCode,
  listBannedWords,
  listWorkshopCodes,
  removeBannedWord,
  toggleWorkshopCode,
  type BannedWordRow,
  type WorkshopCodeRow,
} from '../../data/admin'

export default function AdminSettings() {
  const [codes, setCodes] = useState<WorkshopCodeRow[]>([])
  const [words, setWords] = useState<BannedWordRow[]>([])
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [code, setCode] = useState('')
  const [name, setName] = useState('')
  const [heldOn, setHeldOn] = useState('')
  const [word, setWord] = useState('')

  const load = useCallback(async () => {
    try {
      const [c, w] = await Promise.all([listWorkshopCodes(), listBannedWords()])
      setCodes(c)
      setWords(w)
      setErr(null)
    } catch (e) {
      setErr((e as Error).message)
    }
  }, [])
  useEffect(() => {
    let alive = true
    Promise.all([listWorkshopCodes(), listBannedWords()]).then(
      ([c, w]) => {
        if (!alive) return
        setCodes(c)
        setWords(w)
      },
      (e: Error) => alive && setErr(e.message),
    )
    return () => {
      alive = false
    }
  }, [])

  const run = async (f: () => Promise<void>) => {
    setBusy(true)
    try {
      await f()
      await load()
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {err && <p className="t-desc text-danger">오류: {err}</p>}

      <div className="flex flex-col gap-2">
        <h3 className="t-label">워크숍 코드</h3>
        <ul className="flex flex-col">
          {codes.map((c) => (
            <li key={c.code} className="flex items-center justify-between gap-2 border-b-2 border-dashed border-line py-2">
              <span className={`min-w-0 ${c.active ? '' : 'text-muted line-through'}`}>
                <b>{c.code}</b> <span className="t-desc">{c.name}{c.held_on ? ` · ${c.held_on}` : ''}</span>
              </span>
              <button type="button" disabled={busy} className="t-desc shrink-0 underline" onClick={() => void run(() => toggleWorkshopCode(c.code, !c.active))}>
                {c.active ? '끄기' : '켜기'}
              </button>
            </li>
          ))}
          {codes.length === 0 && <li className="t-desc">코드 없음</li>}
        </ul>
        <div className="grid grid-cols-2 gap-2">
          <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="코드 (예: GT1116)" className="blank py-1.5 text-[16px]" />
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="이름 (예: 11/16 워크숍)" className="blank py-1.5 text-[16px]" />
          <input type="date" value={heldOn} onChange={(e) => setHeldOn(e.target.value)} className="blank py-1.5 text-[16px]" />
          <Button
            variant="ink"
            disabled={busy || !code.trim() || !name.trim()}
            onClick={() =>
              void run(async () => {
                await addWorkshopCode(code, name, heldOn || null)
                setCode('')
                setName('')
                setHeldOn('')
              })
            }
          >
            코드 추가
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <h3 className="t-label">금칙어</h3>
        <p className="t-desc">편지에 이 낱말이 있으면 검수 대기로 감 (띄어쓰기 무시). 연락처·링크는 따로 자동으로 걸림</p>
        <ul className="flex flex-wrap gap-2">
          {words.map((w) => (
            <li key={w.word} className="sketch sketch-alt flex items-center gap-2 px-3 py-1 text-[15px] [--sketch-w:1.5px]">
              {w.word}
              <button type="button" disabled={busy} aria-label={`${w.word} 삭제`} className="text-muted" onClick={() => void run(() => removeBannedWord(w.word))}>
                ×
              </button>
            </li>
          ))}
          {words.length === 0 && <li className="t-desc">금칙어 없음</li>}
        </ul>
        <div className="flex gap-2">
          <input value={word} onChange={(e) => setWord(e.target.value)} placeholder="낱말" className="blank min-w-0 flex-1 py-1.5 text-[16px]" />
          <Button
            variant="ink"
            disabled={busy || !word.trim()}
            onClick={() =>
              void run(async () => {
                await addBannedWord(word)
                setWord('')
              })
            }
          >
            추가
          </Button>
        </div>
      </div>
    </div>
  )
}
