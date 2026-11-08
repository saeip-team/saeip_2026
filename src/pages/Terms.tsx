// 서비스 안내 · 개인정보 처리 안내 (/terms). 온보딩 첫 장과 나 탭에서 링크
// TODO(디자인·PM): 문구 확정 후 그린테라피 대표님 확인. 아래는 뼈대 초안
import PageHeader from '../components/PageHeader'

export default function Terms() {
  return (
    <div>
      <PageHeader title="새 잎 안내" back />
      <div className="t-body flex flex-col gap-5 px-5 pb-10">
        <p className="t-desc">초안입니다. 문구는 팀과 그린테라피가 확정합니다.</p>
      </div>
    </div>
  )
}
