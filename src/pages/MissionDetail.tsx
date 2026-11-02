// 미션 소개: 시작 전에 "지금 할 수 있나"만 판단하게 소요시간, 준비물, 장소
// 단계 목록은 보여주지 않음. "해볼게요"를 누르면 가이드(MissionGuide)가 한 장면씩 안내
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import BrandIcon from '../components/BrandIcon'
import Button from '../components/Button'
import PageHeader from '../components/PageHeader'
import Speech from '../components/Speech'
import PictureBox from '../components/diary/PictureBox'
import { CATEGORY_META } from '../data/mockData'
import { clearGuideProgress, currentMood, getGuideProgress, getMission, getUser, inviteFor, isOffTime } from '../data/store'

export default function MissionDetail() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const entry = (useLocation().state as { entry?: 'recommend' | 'list' } | null)?.entry
  const mission = getMission(id)

  if (!mission) return <Navigate to="/missions" replace />
  const noPlant = mission.needsPlant && !(getUser()?.hasPlant ?? true)
  const progress = getGuideProgress(mission.id)
  const totalScenes = mission.guide.length + 3

  const start = () => {
    clearGuideProgress()
    navigate(`/missions/${mission.id}/go`, { state: { entry } })
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <PageHeader title="" back />
      <div className="flex flex-1 flex-col px-5 pb-4">
        {/* 그림 칸: 새 잎이 이 미션을 권하는 말 + 미션 그림이 숨 쉼 */}
        <PictureBox mood={currentMood()} className="pb-4 pt-10">
          <Speech className="max-w-full" typing>
            {inviteFor(mission)}
          </Speech>
          <span className="anim-wiggle mt-5 inline-flex">
            <BrandIcon name={CATEGORY_META[mission.category].icon} className="anim-breathe h-24 max-w-36 bg-primary" />
          </span>
        </PictureBox>
        <h1 className="t-title mt-6">{mission.title}</h1>
        <p className="t-body mt-2 whitespace-pre-line text-muted">{mission.description}</p>

        <dl className="mt-6 flex flex-col text-[16px]">
          {[
            ['소요시간', `${mission.minutes}분`],
            ['준비물', mission.prep],
            ['어디서', mission.place],
          ]
            .filter(([, v]) => v)
            .map(([k, v]) => (
              <div key={k} className="flex gap-4 border-dashed border-line py-3 not-last:border-b-2">
                <dt className="t-label w-20 shrink-0 font-medium text-muted">{k}</dt>
                <dd className="font-semibold">{v}</dd>
              </div>
            ))}
        </dl>
        {noPlant && <p className="mt-4 text-[15px] font-medium text-soil">식물이 있어야 하는 미션이야</p>}
        {isOffTime(mission) && <p className="mt-4 text-[15px] font-medium text-soil">낮에 하기 좋은 미션이야</p>}
      </div>

      <div className="sticky bottom-0 flex flex-col gap-2 paper px-5 pb-[max(env(safe-area-inset-bottom),16px)] pt-3">
        {progress ? (
          <>
            <Link
              to={`/missions/${mission.id}/go`}
              className="sketch flex min-h-14 items-center justify-center text-[17px] font-bold text-on-primary [--sketch-fill:var(--app-primary)] [--sketch-line:var(--app-primary)]"
            >
              하던 거 이어서 ({progress.scene + 1}/{totalScenes})
            </Link>
            <Button full variant="ghost" onClick={start}>
              처음부터 할래
            </Button>
          </>
        ) : (
          <Button full onClick={start}>
            해볼래
          </Button>
        )}
      </div>
    </div>
  )
}
