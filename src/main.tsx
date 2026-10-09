import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, HashRouter } from 'react-router-dom'
import './index.css'
import App from './App.tsx'

// 공유용 링크(Claude 아티팩트 등 주소 경로를 못 쓰는 곳)로 빌드할 땐 VITE_ROUTER=hash → 주소 뒤 #/login 식으로 화면 이동
const Router = import.meta.env.VITE_ROUTER === 'hash' ? HashRouter : BrowserRouter

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Router>
      <App />
    </Router>
  </StrictMode>,
)
