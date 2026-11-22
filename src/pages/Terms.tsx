// 서비스 안내 · 개인정보 처리 안내 (/terms). 온보딩 첫 장·마지막 장과 나 탭에서 링크
// 이 페이지만 담백한 존댓말 (앱의 반말 안내와 달리 공식 안내문). 소제목 t-q + 본문 t-body
// TODO(디자인·PM): 문구 확정 후 그린테라피 대표님 확인
// TODO(PM): 팀 문의 이메일 확정 (지금은 saeip.team@example.com 자리 표시)
import type { ReactNode } from 'react'
import PageHeader from '../components/PageHeader'

const CONTACT_EMAIL = 'saeip.team@example.com'

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="t-q">{title}</h2>
      <div className="t-body mt-2 flex flex-col gap-2">{children}</div>
    </section>
  )
}

export default function Terms() {
  return (
    <div>
      <PageHeader title="새 잎 안내" back />
      <div className="flex flex-col gap-8 px-5 pb-10">
        <Part title="새 잎은">
          <p>
            새 잎은 KAIST 테크포임팩트 2026 가을 "새 잎" 팀이 그린테라피와 함께 만드는 시범 서비스입니다. 워크숍에서 시작한 식물 돌봄과 마음 돌봄을 일상에서 이어가도록
            돕습니다.
          </p>
          <p>설문 기간은 2026년 11월 16일부터 11월 28일까지입니다.</p>
        </Part>

        <Part title="수집하는 정보">
          <ul className="list-disc pl-5">
            <li>닉네임, 워크숍 코드</li>
            <li>날씨(감정)·점수·글·그림·사진 중 동의하신 항목</li>
            <li>보내신 편지와 커뮤니티 글</li>
            <li>화면 사용 기록 (어떤 화면을 열었는지 등)</li>
          </ul>
          <p>동의하지 않은 항목은 기기에만 남고 서버로 보내지 않습니다. 프로필 탭에서 항목별로 언제든 바꿀 수 있습니다.</p>
        </Part>

        <Part title="수집하지 않는 정보">
          <p>이름, 전화번호, 이메일, 위치는 수집하지 않습니다.</p>
        </Part>

        <Part title="쓰는 곳">
          <p>그린테라피 프로그램이 참여자의 마음에 어떤 도움이 되는지 확인하는 데 씁니다.</p>
          <p>수업 최종발표와 보고서에는 개인을 알아볼 수 없는 통계만 싣습니다.</p>
        </Part>

        <Part title="보관 기간">
          <p>2027년 3월 31일까지 보관한 뒤 삭제합니다.</p>
          <p>프로필 탭의 "기록 전부 지우기"를 누르시면 그 즉시 삭제됩니다.</p>
        </Part>

        <Part title="제3자 제공">
          <p>파트너인 그린테라피에 동의하신 항목만 제공합니다. 그 밖의 곳에는 제공하지 않습니다.</p>
        </Part>

        <Part title="편지·글 검수">
          <p>편지는 보내는 즉시 자동 검사를 거칩니다. 욕설·연락처·링크가 보이는 편지는 운영자가 확인한 뒤에만 전달되고, 그 밖의 편지는 바로 전달됩니다. 커뮤니티 글은 바로 게시되며 운영자가 내릴 수 있습니다.</p>
          <p>불편한 편지나 글은 숨기거나 신고하실 수 있으며, 신고된 내용은 운영자가 확인해 처리합니다.</p>
        </Part>

        <Part title="힘든 마음이 보일 때">
          <p>글에서 위기 신호가 보이면 전문 상담 연락처를 먼저 안내합니다.</p>
          <ul className="list-disc pl-5">
            <li>자살예방 상담전화 109</li>
            <li>정신건강 위기상담 1577-0199</li>
          </ul>
        </Part>

        <Part title="만 14세 미만">
          <p>만 14세 미만은 보호자의 동의가 있어야 이용하실 수 있습니다.</p>
        </Part>

        <Part title="운영과 문의">
          <p>운영: KAIST 테크포임팩트 새 잎 팀 (파트너: 그린테라피)</p>
          <p>
            문의:{' '}
            <a href={`mailto:${CONTACT_EMAIL}`} className="underline underline-offset-4">
              {CONTACT_EMAIL}
            </a>
          </p>
        </Part>

        <p className="t-desc">이 안내는 초안이며 그린테라피 확인 후 확정됩니다.</p>
      </div>
    </div>
  )
}
