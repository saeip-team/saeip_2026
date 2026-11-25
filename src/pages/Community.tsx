// 커뮤니티 (11/7 회의): 100자 + 그림이나 사진 1장. 닉네임만, 프로필·댓글 없음. 워크숍 참여자 배지. 신고·숨김
// "커뮤니티" 탭(Together.tsx)의 첫 화면, 우체통과 토글. 데이터는 data/community.ts (서버 없으면 목 데이터 + 기기 저장)
import { useCallback, useEffect, useState } from 'react'
import BrandIcon from '../components/BrandIcon'
import Button from '../components/Button'
import Chip from '../components/Chip'
import ConfirmSheet from '../components/ConfirmSheet'
import PageHeader from '../components/PageHeader'
import PhotoPicker from '../components/PhotoPicker'
import SketchPad from '../components/SketchPad'
import Speech from '../components/Speech'
import { addPost, hideMyPost, listPosts, myAuthorId, reportPost, toggleEmpathy, updateMyPost } from '../data/community'
import { hasCrisisWords, hasHardWords, listMissionLogs, todayKey } from '../data/store'
import { alertCrisis } from '../data/sync'
import { GentleSheet, HelpSheet } from '../components/SupportNote'
import type { Post } from '../data/types'
import { type Flag, moderate } from '../lib/moderation'

const MAX = 100
const REASONS = ['욕설·비방', '개인정보', '광고·기타']
type AttachKind = 'none' | 'draw' | 'photo' | 'today'

const md = (iso: string) => {
  const d = new Date(iso)
  return `${d.getMonth() + 1}.${d.getDate()}`
}

/** 오늘 미션에서 남긴 그림(또는 사진) 중 마지막 것 */
function todayMissionPicture(): { dataUrl: string; kind: 'draw' | 'photo' } | null {
  const today = todayKey()
  const log = listMissionLogs()
    .filter((l) => l.photo && todayKey(new Date(l.completedAt)) === today)
    .at(-1)
  return log?.photo ? { dataUrl: log.photo, kind: log.photoKind ?? 'draw' } : null
}

export default function Community() {
  const [posts, setPosts] = useState<Post[] | null>(null)
  const [failed, setFailed] = useState(false)
  const [me, setMe] = useState<string | null>(null)

  const load = useCallback(async () => {
    const [list, id] = await Promise.all([listPosts(), myAuthorId()])
    setMe(id)
    if (list) {
      setPosts(list)
      setFailed(false)
    } else setFailed(true)
  }, [])

  // 화면이 보일 때마다 새로 불러옴 (다른 앱 갔다 돌아올 때 포함)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 서버에서 불러오는 비동기 갱신
    void load()
    const onVis = () => document.visibilityState === 'visible' && void load()
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [load])

  // 글쓰기
  const [writing, setWriting] = useState(false)
  const [text, setText] = useState('')
  const [attach, setAttach] = useState<AttachKind>('none')
  const [drawUrl, setDrawUrl] = useState<string | null>(null)
  const [photoUrl, setPhotoUrl] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const [sendFailed, setSendFailed] = useState(false)
  const [todayPic] = useState(todayMissionPicture)

  const pickAttach = (k: AttachKind) => {
    if (k !== 'draw') setDrawUrl(null) // 그림판은 다시 열면 빈 칸이라 같이 비움
    setAttach(k)
  }

  const image =
    attach === 'draw' && drawUrl
      ? { dataUrl: drawUrl, kind: 'draw' as const }
      : attach === 'photo' && photoUrl
        ? { dataUrl: photoUrl, kind: 'photo' as const }
        : attach === 'today'
          ? todayPic
          : null

  // 위기 단어가 있으면 올리지 않고 도움 안내부터 (편지와 같음, 글 내용은 운영자에게 안 보냄)
  const [help, setHelp] = useState(false)
  // 힘들다는 말이면 글은 그대로 올리고, 올린 뒤 가벼운 상담 안내
  const [gentle, setGentle] = useState(false)
  // 자동 검열: 남의 번호·개인정보·욕설이 있으면 무엇이 가려지는지 보여주고, 가린 글로 올리거나 고치게
  const [review, setReview] = useState<{ flags: Flag[]; masked: string; go: () => void } | null>(null)
  const screen = (raw: string, go: (body: string) => void) => {
    const r = moderate(raw)
    if (!r.flags.length) return go(raw)
    setReview({ flags: r.flags, masked: r.masked, go: () => go(r.masked) })
  }

  const send = async () => {
    if (sending || !text.trim()) return
    if (hasCrisisWords(text)) {
      alertCrisis()
      setHelp(true)
      return
    }
    screen(text, (body) => void doSend(body))
  }
  const doSend = async (body: string) => {
    setSending(true)
    setSendFailed(false)
    const post = await addPost(body, image)
    setSending(false)
    if (!post) {
      setSendFailed(true)
      return
    }
    setPosts((ps) => [post, ...(ps ?? [])])
    setMe(post.authorId)
    if (hasHardWords(text)) setGentle(true)
    setWriting(false)
    setText('')
    setAttach('none')
    setDrawUrl(null)
    setPhotoUrl(null)
  }

  // 공감: 화면 먼저 바꾸고 서버에 보냄
  const empathize = (id: string) => {
    setPosts((ps) =>
      ps?.map((p) => (p.id === id ? { ...p, empathizedByMe: !p.empathizedByMe, empathyCount: Math.max(0, p.empathyCount + (p.empathizedByMe ? -1 : 1)) } : p)) ?? ps,
    )
    void toggleEmpathy(id)
  }

  // "…" 메뉴: 내 글이면 지우기, 남 글이면 신고
  const [menu, setMenu] = useState<Post | null>(null)
  const [reason, setReason] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const mine = (p: Post) => !!me && p.authorId === me
  const closeMenu = () => {
    setMenu(null)
    setReason(null)
  }
  const confirmMenu = () => {
    if (!menu) return
    const p = menu
    setPosts((ps) => ps?.filter((x) => x.id !== p.id) ?? ps)
    if (mine(p)) {
      void hideMyPost(p.id)
      setNotice('지웠어.')
    } else {
      void reportPost(p.id, reason)
      setNotice('알려줘서 고마워. 확인해볼게.')
    }
    closeMenu()
  }

  const len = text.length

  // 내 글 고치기 (글만, 그림·사진은 그대로)
  const [editing, setEditing] = useState<string | null>(null)
  const [editText, setEditText] = useState('')
  const [editFailed, setEditFailed] = useState(false)
  const startEdit = (p: Post) => {
    setEditing(p.id)
    setEditText(p.text)
    setEditFailed(false)
  }
  const saveEdit = (p: Post) => {
    const raw = editText.trim()
    if (!raw) return
    if (hasCrisisWords(raw)) {
      alertCrisis()
      setHelp(true)
      return
    }
    screen(raw, async (body) => {
      const ok = await updateMyPost(p.id, body)
      if (!ok) return setEditFailed(true)
      setPosts((ps) => ps?.map((x) => (x.id === p.id ? { ...x, text: body, editedAt: new Date().toISOString() } : x)) ?? ps)
      setEditing(null)
      setNotice('고쳤어.')
      if (hasHardWords(body)) setGentle(true)
    })
  }

  return (
    <div>
      <PageHeader title="커뮤니티" sticky={false} />
      <div className="flex flex-col gap-5 px-5 pb-10 pt-2">
        <Speech className="self-center [&_.sketch]:[--sketch-line:var(--app-primary)]">오늘 네 하루 한 조각, 여기 두고 가.</Speech>

        {/* 글쓰기 */}
        <section className="mt-3" data-help="write">
          {!writing ? (
            <Button full onClick={() => setWriting(true)}>
              게시물 작성
            </Button>
          ) : (
            <div className="sketch flex flex-col gap-3 p-4 [--sketch-fill:#fff]">
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value.slice(0, MAX))}
                maxLength={MAX}
                rows={3}
                autoFocus
                placeholder="오늘 있었던 작은 일 하나"
                aria-label="남길 글 (100자까지)"
                className="t-body w-full resize-none bg-transparent outline-none"
              />
              <p className={`t-meta text-right ${len > 90 ? 'text-danger' : ''}`}>{MAX - len}자 남았어</p>
              <div className="flex flex-wrap gap-2">
                <Chip selected={attach === 'none'} onClick={() => pickAttach('none')}>
                  없음
                </Chip>
                <Chip selected={attach === 'draw'} onClick={() => pickAttach('draw')}>
                  그림
                </Chip>
                <Chip selected={attach === 'photo'} onClick={() => pickAttach('photo')}>
                  사진
                </Chip>
                {todayPic && (
                  <Chip selected={attach === 'today'} onClick={() => pickAttach('today')}>
                    {todayPic.kind === 'photo' ? '오늘 찍은 사진 쓰기' : '오늘 그린 그림 쓰기'}
                  </Chip>
                )}
              </div>
              {attach === 'draw' && <SketchPad onChange={setDrawUrl} />}
              {attach === 'photo' && <PhotoPicker value={photoUrl} onChange={setPhotoUrl} />}
              {attach === 'today' && todayPic && (
                <img src={todayPic.dataUrl} alt="오늘 미션에서 남긴 그림" className={`w-full rounded-xl ${todayPic.kind === 'draw' ? 'bg-white' : ''}`} />
              )}
              {sendFailed && <p className="t-help text-danger">지금은 못 올렸어. 잠시 뒤 다시 해줘.</p>}
              <div className="flex items-center gap-3">
                <Button variant="ghost" onClick={() => setWriting(false)}>
                  접기
                </Button>
                <Button className="flex-1" disabled={!text.trim() || sending} onClick={() => void send()}>
                  {sending ? '올리는 중…' : '올릴래'}
                </Button>
              </div>
            </div>
          )}
          <p className="t-help mt-2">닉네임만 보여. 번호·주소 같은 개인정보나 욕설은 자동으로 가려져.</p>
        </section>

        {notice && (
          <p className="t-help" role="status">
            {notice}
          </p>
        )}

        {/* 목록 */}
        <section className="flex flex-col gap-4" aria-busy={!posts && !failed}>
          {failed && !posts && <p className="t-desc py-6 text-center">지금은 못 불러왔어. 잠시 뒤 다시 열어줘</p>}
          {!posts &&
            !failed &&
            [0, 1].map((i) => (
              <div key={i} className="sketch flex animate-pulse flex-col gap-3 p-4" aria-hidden>
                <span className="h-4 w-24 rounded bg-line" />
                <span className="h-4 w-full rounded bg-line" />
                <span className="h-4 w-2/3 rounded bg-line" />
              </div>
            ))}
          {posts?.length === 0 && <p className="t-desc py-6 text-center">아직 아무도 안 남겼어. 네가 첫 조각 남겨볼래?</p>}
          {posts?.map((p, i) => (
            <article key={p.id} data-help={i === 0 ? 'feed' : undefined} className="sketch flex flex-col gap-2 p-4 [--sketch-fill:#fff]">
              <header className="flex items-center gap-2">
                <span className="t-item">{p.author}</span>
                {p.isParticipant && (
                  <span className="flex items-center gap-1 rounded-full bg-[#eef5ef] px-2 py-0.5 text-[12px] font-semibold text-primary">
                    <BrandIcon name="sprout" className="h-3 bg-primary" />
                    워크숍
                  </span>
                )}
                <span className="t-meta ml-auto">
                  {md(p.createdAt)}
                  {p.editedAt && ' · 수정됨'}
                </span>
              </header>
              {editing === p.id ? (
                <div className="flex flex-col gap-2">
                  <textarea
                    value={editText}
                    onChange={(e) => setEditText(e.target.value.slice(0, MAX))}
                    maxLength={MAX}
                    rows={3}
                    autoFocus
                    aria-label="고칠 글 (100자까지)"
                    className="t-body w-full resize-none rounded-lg bg-[#fafaf6] p-2 outline-none"
                  />
                  <p className={`t-meta text-right ${editText.length > 90 ? 'text-danger' : ''}`}>{MAX - editText.length}자 남았어</p>
                  {editFailed && <p className="t-help text-danger">지금은 못 고쳤어. 잠시 뒤 다시 해줘.</p>}
                  <div className="flex items-center gap-3">
                    <Button variant="ghost" onClick={() => setEditing(null)}>
                      그만둘래
                    </Button>
                    <Button className="flex-1" disabled={!editText.trim() || editText.trim() === p.text} onClick={() => saveEdit(p)}>
                      고친 걸로 올릴래
                    </Button>
                  </div>
                </div>
              ) : (
                <p className="t-body whitespace-pre-line break-words">{p.text}</p>
              )}
              {p.image && (
                <img src={p.image} alt={p.imageKind === 'draw' ? '그림' : '사진'} loading="lazy" className={`w-full rounded-xl ${p.imageKind === 'draw' ? 'bg-white' : ''}`} />
              )}
              <footer className="mt-1 flex items-center">
                <button
                  onClick={() => empathize(p.id)}
                  aria-pressed={p.empathizedByMe}
                  aria-label={`공감 ${p.empathyCount}`}
                  className={`sketch sketch-alt flex min-h-10 items-center gap-1.5 px-3 text-[15px] font-semibold ${
                    p.empathizedByMe ? 'text-on-primary [--sketch-fill:var(--app-primary)] [--sketch-line:var(--app-primary)]' : 'text-text [--sketch-fill:#fff]'
                  }`}
                >
                  <BrandIcon name="sprout" className={`h-4 ${p.empathizedByMe ? 'bg-on-primary' : 'bg-primary'}`} />
                  공감 {p.empathyCount}
                </button>
                {mine(p) && editing !== p.id && (
                  <button onClick={() => startEdit(p)} className="ml-auto min-h-10 px-2 text-[14px] font-semibold text-muted underline underline-offset-4">
                    수정
                  </button>
                )}
                <button onClick={() => setMenu(p)} aria-label="더 보기" className={`${mine(p) && editing !== p.id ? '' : 'ml-auto '}flex size-10 items-center justify-center text-[20px] text-muted`}>
                  …
                </button>
              </footer>
            </article>
          ))}
        </section>
      </div>

      <ConfirmSheet
        open={!!menu}
        title={menu && mine(menu) ? '이 글 지울래?' : '이 글 신고할래?'}
        body={
          menu && !mine(menu) ? (
            <span className="mt-2 flex flex-wrap gap-2">
              {REASONS.map((r) => (
                <Chip key={r} selected={reason === r} onClick={() => setReason(r)}>
                  {r}
                </Chip>
              ))}
            </span>
          ) : (
            '지우면 다른 사람한테 안 보여.'
          )
        }
        confirmLabel={menu && mine(menu) ? '지울래' : '신고할래'}
        cancelLabel="그만둘래"
        onConfirm={confirmMenu}
        onCancel={closeMenu}
      />
      {/* 자동 검열 안내: 무엇이 가려지는지 보여주고 고르게 */}
      <ConfirmSheet
        open={!!review}
        title="이 부분은 가려서 올라가"
        body={
          review && (
            <span className="mt-1 block">
              다른 사람 번호나 개인정보, 욕설은 올릴 수 없어. ({review.flags.join(', ')})
              <span className="mt-3 block rounded-lg bg-[#fafaf6] p-3 text-[15px] text-text">{review.masked}</span>
            </span>
          )
        }
        confirmLabel="가리고 올릴래"
        cancelLabel="고칠래"
        onConfirm={() => {
          const r = review
          setReview(null)
          r?.go()
        }}
        onCancel={() => setReview(null)}
      />
      <HelpSheet open={help} onClose={() => setHelp(false)} body="이 마음은 여럿이 보는 곳보다, 지금 바로 얘기할 수 있는 곳에 먼저 꺼내줬으면 해." />
      <GentleSheet open={gentle} onClose={() => setGentle(false)} />
    </div>
  )
}
