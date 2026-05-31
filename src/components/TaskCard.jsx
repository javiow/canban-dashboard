import { useState } from 'react'
import { Draggable } from '@hello-pangea/dnd'

export default function TaskCard({ task, index, onDelete, onUpdate }) {
  const [detailOpen, setDetailOpen] = useState(false)
  const [description, setDescription] = useState(task.description || '')
  const [editing, setEditing] = useState(false)

  const handleSave = () => {
    onUpdate(task.id, { description })
    setEditing(false)
  }

  return (
    <>
      <Draggable draggableId={task.id} index={index}>
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.draggableProps}
            {...provided.dragHandleProps}
            onClick={() => setDetailOpen(true)}
            className={`bg-white rounded-lg px-3 py-2.5 mb-2 shadow-sm border border-slate-200 cursor-pointer select-none transition-shadow ${
              snapshot.isDragging ? 'shadow-lg rotate-1' : 'hover:shadow-md'
            }`}
          >
            <p className="text-sm text-slate-800 font-medium">{task.title}</p>
            {task.description && (
              <p className="text-xs text-slate-400 mt-1 line-clamp-2">{task.description}</p>
            )}
          </div>
        )}
      </Draggable>

      {/* 상세 팝업 (F-06) */}
      {detailOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40"
          onClick={() => setDetailOpen(false)}
        >
          <div
            className="bg-white rounded-xl shadow-2xl w-full max-w-md mx-4 p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-base font-semibold text-slate-800 mb-4">{task.title}</h2>

            {editing ? (
              <textarea
                autoFocus
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none"
              />
            ) : (
              <p
                className="text-sm text-slate-500 min-h-[60px] cursor-text"
                onClick={() => setEditing(true)}
              >
                {description || '설명을 추가하려면 클릭하세요...'}
              </p>
            )}

            <div className="flex justify-between mt-4 pt-3 border-t border-slate-100">
              <button
                onClick={() => { onDelete(task.id); setDetailOpen(false) }}
                className="text-sm text-red-400 hover:text-red-600 transition-colors"
              >
                삭제
              </button>
              <div className="flex gap-2">
                {editing && (
                  <button
                    onClick={handleSave}
                    className="px-3 py-1.5 text-sm bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors"
                  >
                    저장
                  </button>
                )}
                <button
                  onClick={() => setDetailOpen(false)}
                  className="px-3 py-1.5 text-sm text-slate-500 hover:text-slate-700 transition-colors"
                >
                  닫기
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
