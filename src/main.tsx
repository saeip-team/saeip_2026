import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, HashRouter, MemoryRouter } from 'react-router-dom'
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css'
import './index.css'
import App from './App.tsx'

// 공유 링크용 빌드: 주소 경로를 못 쓰는 곳(Claude 아티팩트 등)에선
//   VITE_ROUTER=memory → 주소는 그대로 두고 화면만 바뀜 (링크를 열면 늘 첫 화면=로그인부터)
//   VITE_ROUTER=hash   → 주소 뒤 #/login 식으로 화면 이동
const Router = import.meta.env.VITE_ROUTER === 'memory' ? MemoryRouter : import.meta.env.VITE_ROUTER === 'hash' ? HashRouter : BrowserRouter

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Router>
      <App />
    </Router>
  </StrictMode>,
)
