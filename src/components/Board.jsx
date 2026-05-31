import { DragDropContext } from '@hello-pangea/dnd'
import Lane from './Lane'
import { useKanban } from '../hooks/useKanban'

export default function Board() {
  const {
    lanes,
    loading,
    error,
    dismissError,
    handleAddTask,
    handleDragStart,
    handleDragEnd,
    handleDeleteTask,
    handleUpdateTask,
  } = useKanban()

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full text-slate-400">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-blue-400 border-t-transparent rounded-full animate-spin" />
          <span className="text-sm">보드 불러오는 중...</span>
        </div>
      </div>
    )
  }

  return (
    <div className="relative h-full">
      {/* T9.2: 에러 토스트 (자동 닫기 가능) */}
      {error && (
        <div className="absolute top-0 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-2.5 rounded-lg shadow-md">
          <span>오류: {error}</span>
          <button
            onClick={dismissError}
            className="ml-1 text-red-400 hover:text-red-600 font-bold leading-none"
          >
            ✕
          </button>
        </div>
      )}

      <DragDropContext onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div className="flex gap-4 h-full overflow-x-auto pb-4 px-6 items-start">
          {lanes.map((lane) => (
            <Lane
              key={lane.id}
              lane={lane}
              onAddTask={handleAddTask}
              onDeleteTask={handleDeleteTask}
              onUpdateTask={handleUpdateTask}
            />
          ))}
        </div>
      </DragDropContext>
    </div>
  )
}
