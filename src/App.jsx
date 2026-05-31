import Board from './components/Board'
import { isConfigured } from './api/supabase'

export default function App() {
  return (
    <div className="flex flex-col h-screen bg-gradient-to-br from-slate-50 to-slate-200">
      {/* Mock 모드 안내 배너 */}
      {!isConfigured && (
        <div className="bg-amber-50 border-b border-amber-200 px-6 py-2 text-xs text-amber-700 flex items-center gap-2">
          <span>⚠️</span>
          <span>
            <strong>개발 Mock 모드</strong> — Supabase 미연결 상태입니다.{' '}
            <code className="bg-amber-100 px-1 rounded">.env.local</code>에 실제 키를 입력하면 실시간 동기화가 활성화됩니다.
          </span>
        </div>
      )}

      {/* 헤더 */}
      <header className="flex items-center px-6 py-4 bg-white border-b border-slate-200 shadow-sm shrink-0">
        <h1 className="text-lg font-bold text-slate-800 tracking-tight">
          📋 칸반 보드
        </h1>
        <span className={`ml-3 text-xs px-2 py-0.5 rounded-full font-medium ${isConfigured ? 'bg-green-100 text-green-600' : 'bg-slate-100 text-slate-400'}`}>
          {isConfigured ? '실시간 동기화' : 'Mock 모드'}
        </span>
      </header>

      {/* 보드 */}
      <main className="flex-1 overflow-hidden pt-6">
        <Board />
      </main>
    </div>
  )
}
