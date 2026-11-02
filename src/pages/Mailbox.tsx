// 우체통 (GT 5단계 "나누기"): 내 일기는 나만 보고, 나눔은 "털어놓기" 대신 "건네기"
//   - 바람 편지: 오늘 내가 듣고 싶었던 말을, 오늘 비슷한 날씨인 누군가에게 대신 해줌 → 바람(환기 캐릭터)이 데려다줌. 하루 한 통씩 나에게도 도착
//   - 미션을 하면 그 미션 우표가 생기고, 미션 끝에 그 우표로 편지 쓰자고 권함 (MissionGuide)
//   - 답장은 짧은 한 마디 하나만. 고를 수 있는 세 개는 편지 내용을 보고 매번 다르게 (data/replies.ts)
//   - 느린 편지: 30일 뒤의 나에게
// 참고: Kind Words · Slowly · 온기우편함 · 느린 우체통. 측정: GT-R01(마음 나누기), GT-R02(연결감)
// 익명 유지 (멘토 피드백): 처음엔 이름, 프로필, 대화 없이 익명으로만. 이용자가 쌓인 뒤에 커뮤니티로 키울지 정함
//   참여자가 적을 때 같은 사람 편지만 계속 오면 스팸처럼, 닫힌 서비스처럼 느껴지므로 매칭 규칙 (서버에서):
//   - 같은 사람 편지는 7일에 한 번까지만 받음, 보낸 사람이 누군지 알 만한 정보(워크숍, 시간대 등)는 안 보여줌
//   - 받을 편지가 모자라면 그린테라피 선생님, 이전 기수 참여자가 미리 써둔 익명 편지를 섞음 (목 데이터 MOCK_LETTERS 가 이 역할)
//   - 하루 한 통만 받음 (부담 없게)
// TODO(개발): 위 매칭 규칙, 신고 처리, 아무도 답 안 하면 그린테라피 선생님이 대신 답장
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import BrandIcon from '../components/BrandIcon'
import Envelope, { ENVELOPE_OPEN_MS } from '../components/Envelope'
import { StampMark } from '../components/LetterPaper'
import PageHeader from '../components/PageHeader'
import ReplyArrow from '../components/ReplyArrow'
import Speech from '../components/Speech'
import PictureBox from '../components/diary/PictureBox'
import { currentMood, letterStatus, listInbox, listSelfLetters, listSentLetters, sentLetterToday, todayKey, unreadLetter } from '../data/store'
import { replyIcon } from '../data/replies'

const md = (iso: string) => {
  const d = new Date(iso)
  return `${d.getMonth() + 1}.${d.getDate()}`
}

export default function Mailbox() {
  const toast = (useLocation().state as { toast?: string } | null)?.toast
  // 우체통엔 이번 주 편지만 (안 읽은 편지, 날아가는 중인 편지는 늘). 지난 편지는 기록 탭 그날 일기 장에
  const [now] = useState(() => Date.now())
  const thisWeek = (iso: string) => now - Date.parse(iso) < 7 * 86400000
  const allInbox = listInbox()
  const allSent = listSentLetters()
  const inbox = allInbox.filter((l) => !l.read || thisWeek(l.arrivedAt))
  const sent = allSent.filter((l) => letterStatus(l) === 'flying' || thisWeek(l.sentAt))
  const older = allInbox.length - inbox.length + allSent.length - sent.length
  const self = listSelfLetters()
  const unread = unreadLetter()
  const navigate = useNavigate()
  const [opening, setOpening] = useState(false)
  // 새 편지: 봉투 뚜껑 열리는 걸 보여주고 나서 읽기 화면으로
  const openLetter = (id: string) => {
    if (opening) return
    setOpening(true)
    setTimeout(() => navigate(`/mail/${id}`), ENVELOPE_OPEN_MS)
  }

  const say = toast ?? (unread ? '바람이 편지 한 통 데려왔어!\n봉투 열어볼래?' : !sentLetterToday() ? '오늘 네가 듣고 싶었던 말,\n누군가한테 대신 해줄래?' : '편지는 바람이 잘 데려다줄게.\n내일 또 한 통 올 거야.')

  return (
    <div>
      <PageHeader title="우체통" />
      <div className="flex flex-col gap-8 px-5 pb-10 pt-2">
        {/* 그림 칸: 우체부 바람. 새 편지가 오면 봉투를 들고 옴 */}
        <section className="flex flex-col items-center">
          <PictureBox className="w-full" mood={currentMood()}>
          {unread ? (
            <>
              <button onClick={() => openLetter(unread.id)} className="max-w-full">
                <Speech className="[&_.sketch]:[--sketch-line:var(--app-primary)]">{say}</Speech>
              </button>
              <button onClick={() => openLetter(unread.id)} aria-label="새 편지 열기" className="relative mt-5 flex items-end">
                <BrandIcon name="wind" className="anim-wiggle -mr-4 mb-6 w-28 max-w-none bg-primary" />
                <span className={`block ${opening ? '' : 'anim-bob'}`}>
                  <Envelope open={opening} className="w-28" />
                </span>
              </button>
            </>
          ) : (
            <>
              <Link to="/mail/write" className="max-w-full">
                <Speech className="[&_.sketch]:[--sketch-line:var(--app-primary)]">{say}</Speech>
              </Link>
              <span className="anim-drift mt-5 inline-flex">
                <BrandIcon name="wind" className="anim-breathe w-40 max-w-none bg-primary" label="바람 우체부" />
              </span>
            </>
          )}
          </PictureBox>
          <div className="mt-5 flex items-center gap-6 text-[21px]">
            <Link to="/mail/write" className="sketch px-5 py-2 text-on-primary [--sketch-fill:var(--app-primary)] [--sketch-line:var(--app-primary)]">
              편지 쓰기
            </Link>
            <Link to="/mail/write?self=1" className="text-muted underline underline-offset-4">
              30일 뒤의 나에게
            </Link>
          </div>
        </section>

        {/* 받은 편지 */}
        <section>
          <p className="text-[20px] text-muted">바람이 데려온 편지</p>
          {inbox.length === 0 && <p className="py-3 text-[19px] text-muted">이번 주엔 아직 안 왔어</p>}
          {inbox.map((l) => (
            <Link
              key={l.id}
              to={`/mail/${l.id}`}
              onClick={(e) => {
                if (l.read) return
                e.preventDefault()
                openLetter(l.id)
              }}
              className="flex items-center gap-3 border-b-2 border-dashed border-line py-3"
            >
              <StampMark stamp={l.stamp} className="size-11 scale-90" />
              <span className="min-w-0 flex-1">
                <span className={`block truncate text-[21px] ${l.read ? 'text-muted' : 'font-bold'}`}>{l.read ? l.text : '새 편지가 도착했어!'}</span>
                <span className="block text-[18px] text-muted">{todayKey(new Date(l.arrivedAt)) === todayKey() ? '오늘' : md(l.arrivedAt)}</span>
              </span>
              {!l.read && <span className="size-2.5 rounded-full bg-primary" aria-label="새 편지" />}
              {l.myReply && <BrandIcon name={replyIcon(l.myReply)} className="h-6 max-w-8 bg-muted" label={`'${l.myReply.mark}' 보냄`} />}
            </Link>
          ))}
        </section>

        {/* 보낸 편지 */}
        {sent.length > 0 && (
          <section>
            <p className="text-[20px] text-muted">내가 보낸 편지</p>
            {sent.map((l) => {
              const st = letterStatus(l)
              return (
                <div key={l.id} className="flex items-center gap-3 border-b-2 border-dashed border-line py-3">
                  <StampMark stamp={l.stamp} className="size-11 scale-90" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[21px]">{l.text}</span>
                    <span className="block text-[18px] text-muted">
                      {st === 'flying' ? '바람이 데려가는 중…' : st === 'arrived' ? `${md(l.sentAt)} 누군가한테 닿았어` : ''}
                    </span>
                    {st === 'replied' && (
                      <span className="flex items-center gap-1.5 text-[19px] text-primary">
                        <ReplyArrow />
                        <BrandIcon name={replyIcon(l.reply!)} className="h-5 max-w-7 bg-primary" />
                        {l.reply!.mark}
                      </span>
                    )}
                  </span>
                </div>
              )
            })}
          </section>
        )}

        {older > 0 && (
          <Link to="/journal" className="-mt-4 self-start text-[18px] text-muted underline underline-offset-4">
            지난 편지 {older}통은 기록에 있어
          </Link>
        )}

        {/* 나에게 쓴 느린 편지 */}
        {self.length > 0 && (
          <section>
            <p className="text-[20px] text-muted">30일 뒤의 나에게</p>
            {self.map((l) => {
              const left = Math.ceil((Date.parse(l.openAt) - Date.now()) / 86400000)
              return (
                <p key={l.id} className="border-b-2 border-dashed border-line py-3 text-[21px]">
                  {left > 0 ? `${left}일 뒤에 열려` : l.text}
                </p>
              )
            })}
          </section>
        )}
      </div>
    </div>
  )
}
