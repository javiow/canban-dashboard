import { Droppable } from '@hello-pangea/dnd'
import TaskCard from './TaskCard'
import AddTaskForm from './AddTaskForm'

export default function Lane({ lane, onAddTask, onDeleteTask, onUpdateTask }) {
  const taskCount = lane.tasks?.length ?? 0

  return (
    <div className="flex flex-col bg-slate-100 rounded-xl p-3 w-72 shrink-0">
      {/* 헤더 */}
      <div className="flex items-center justify-between mb-3 px-1">
        <h2 className="text-sm font-semibold text-slate-700">{lane.title}</h2>
        <span className="text-xs text-slate-400 bg-slate-200 rounded-full px-2 py-0.5">
          {taskCount}
        </span>
      </div>

      {/* 카드 목록 (Droppable 영역) */}
      <Droppable droppableId={lane.id}>
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className={`flex-1 min-h-[4px] rounded-lg transition-colors ${
              snapshot.isDraggingOver ? 'bg-blue-50' : ''
            }`}
          >
            {lane.tasks?.map((task, index) => (
              <TaskCard
                key={task.id}
                task={task}
                index={index}
                onDelete={onDeleteTask}
                onUpdate={onUpdateTask}
              />
            ))}
            {provided.placeholder}
          </div>
        )}
      </Droppable>

      {/* 카드 추가 폼 */}
      <AddTaskForm laneId={lane.id} onAdd={onAddTask} />
    </div>
  )
}
