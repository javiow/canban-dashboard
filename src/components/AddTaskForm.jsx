import { useState } from 'react'

export default function AddTaskForm({ laneId, onAdd }) {
  const [title, setTitle] = useState('')
  const [open, setOpen] = useState(false)

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!title.trim()) return
    onAdd(laneId, title.trim())
    setTitle('')
    setOpen(false)
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="w-full mt-2 py-1.5 text-sm text-slate-500 hover:text-slate-700 hover:bg-slate-200 rounded-md transition-colors flex items-center gap-1"
      >
        <span className="text-lg leading-none">+</span> 카드 추가
      </button>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="mt-2 flex flex-col gap-2">
      <input
        autoFocus
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="카드 제목 입력..."
        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400"
      />
      <div className="flex gap-2">
        <button
          type="submit"
          className="px-3 py-1.5 text-sm bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors"
        >
          추가
        </button>
        <button
          type="button"
          onClick={() => { setTitle(''); setOpen(false) }}
          className="px-3 py-1.5 text-sm text-slate-500 hover:text-slate-700 transition-colors"
        >
          취소
        </button>
      </div>
    </form>
  )
}
