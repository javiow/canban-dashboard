import { useState, useEffect, useCallback, useRef } from 'react'
import { supabase, isConfigured, fetchLanes, createTask, updateTask, deleteTask, bulkUpdateTaskOrder } from '../api/supabase'

function sortTasks(tasks) {
  return [...tasks].sort((a, b) => a.order_index - b.order_index)
}

// T9.1: 이벤트 타입별 순수 상태 변환 함수
function applyInsert(lanes, newTask) {
  return lanes.map((lane) => {
    if (lane.id !== newTask.lane_id) return lane
    if (lane.tasks.some((t) => t.id === newTask.id)) return lane
    return { ...lane, tasks: sortTasks([...lane.tasks, newTask]) }
  })
}

function applyUpdate(lanes, updatedTask) {
  const removed = lanes.map((lane) => ({
    ...lane,
    tasks: lane.tasks.filter((t) => t.id !== updatedTask.id),
  }))
  return removed.map((lane) => {
    if (lane.id !== updatedTask.lane_id) return lane
    return { ...lane, tasks: sortTasks([...lane.tasks, updatedTask]) }
  })
}

function applyDelete(lanes, deletedId) {
  return lanes.map((lane) => ({
    ...lane,
    tasks: lane.tasks.filter((t) => t.id !== deletedId),
  }))
}

function applyRealtimeEvent(lanes, eventType, payload) {
  switch (eventType) {
    case 'INSERT': return applyInsert(lanes, payload.new)
    case 'UPDATE': return applyUpdate(lanes, payload.new)
    case 'DELETE': return applyDelete(lanes, payload.old?.id)
    default: return lanes
  }
}

export function useKanban() {
  const [lanes, setLanes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  // 현재 lanes 상태를 동기적으로 읽기 위한 ref (handleDragEnd 내 계산용)
  const lanesRef = useRef([])
  useEffect(() => { lanesRef.current = lanes }, [lanes])

  // T9.2: 드래그 상태 및 이벤트 큐 (ref → 리렌더 없이 동기적으로 추적)
  const isDraggingRef = useRef(false)
  const pendingEventsRef = useRef([])
  const ownUpdateIdsRef = useRef(new Set())

  // T9.2: 큐에 쌓인 타인의 이벤트를 드래그 종료 후 일괄 적용
  const flushPendingEvents = useCallback(() => {
    const events = pendingEventsRef.current
    pendingEventsRef.current = []
    if (events.length === 0) return
    setLanes((prev) =>
      events.reduce((acc, { eventType, payload }) => applyRealtimeEvent(acc, eventType, payload), prev)
    )
  }, [])

  // 서버에서 전체 데이터를 다시 가져옴 (오류 롤백용)
  const reload = useCallback(() => {
    let cancelled = false
    setLoading(true)
    fetchLanes()
      .then((data) => { if (!cancelled) { setLanes(data); setError(null) } })
      .catch((err) => { if (!cancelled) setError(err.message) })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [])

  // T1: 최초 데이터 로드
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        setLoading(true)
        const data = await fetchLanes()
        if (!cancelled) { setLanes(data); setError(null) }
      } catch (err) {
        if (!cancelled) setError(err.message)
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => { cancelled = true }
  }, [])

  // T9.1 + T9.2: 실시간 구독 (Supabase 미설정 시 건너뜀)
  useEffect(() => {
    if (!isConfigured) return

    const makeHandler = (eventType) => (payload) => {
      const taskId = payload.new?.id || payload.old?.id

      // T9.2: 자신이 발생시킨 이벤트 무시 (Optimistic UI 중복 방지)
      if (ownUpdateIdsRef.current.has(taskId)) {
        ownUpdateIdsRef.current.delete(taskId)
        return
      }

      // T9.2: 드래그 중에는 큐에 저장
      if (isDraggingRef.current) {
        pendingEventsRef.current.push({ eventType, payload })
        return
      }

      // T9.1: 전체 리로드 없이 해당 task만 부분 업데이트
      setLanes((prev) => applyRealtimeEvent(prev, eventType, payload))
    }

    const channel = supabase
      .channel('kanban-realtime')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'tasks' }, makeHandler('INSERT'))
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'tasks' }, makeHandler('UPDATE'))
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'tasks' }, makeHandler('DELETE'))
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [])

  // T9.2: 드래그 시작 - 실시간 이벤트 큐잉 시작
  const handleDragStart = useCallback(() => {
    isDraggingRef.current = true
    pendingEventsRef.current = []
  }, [])

  // T8.2 + T8.3 + T9.2: 드래그 종료
  const handleDragEnd = useCallback(async (result) => {
    isDraggingRef.current = false

    const { destination, source } = result
    if (
      !destination ||
      (destination.droppableId === source.droppableId && destination.index === source.index)
    ) {
      flushPendingEvents()
      return
    }

    // T8.2: lanesRef로 현재 상태를 동기적으로 읽어 새 순서를 계산
    const currentLanes = lanesRef.current
    const next = currentLanes.map((lane) => ({ ...lane, tasks: [...lane.tasks] }))
    const srcLane = next.find((l) => l.id === source.droppableId)
    const dstLane = next.find((l) => l.id === destination.droppableId)

    if (!srcLane || !dstLane) {
      flushPendingEvents()
      return
    }

    const [moved] = srcLane.tasks.splice(source.index, 1)
    dstLane.tasks.splice(destination.index, 0, moved)

    // T8.3: 영향받은 레인의 모든 카드에 새 order_index 부여
    // 이동한 카드 1개만 업데이트하면 다른 카드와 order_index가 충돌하므로 일괄 처리
    const affectedTasks = [
      ...srcLane.tasks.map((task, i) => ({ id: task.id, lane_id: srcLane.id, order_index: i })),
      ...dstLane.tasks.map((task, i) => ({ id: task.id, lane_id: dstLane.id, order_index: i })),
    ]

    // Optimistic UI: 계산된 새 상태를 즉시 반영
    setLanes(next)

    // DB 일괄 동기화
    try {
      affectedTasks.forEach((t) => ownUpdateIdsRef.current.add(t.id))
      await bulkUpdateTaskOrder(affectedTasks)
    } catch (err) {
      affectedTasks.forEach((t) => ownUpdateIdsRef.current.delete(t.id))
      setError(err.message)
      reload()
      return
    } finally {
      flushPendingEvents()
    }
  }, [flushPendingEvents, reload])

  // T4: 카드 추가 — 낙관적 업데이트 후 DB 동기화
  // realtime INSERT 이벤트가 오면 applyInsert의 중복 체크로 자동 무시됨
  const handleAddTask = useCallback(async (laneId, title) => {
    const currentLane = lanesRef.current.find((l) => l.id === laneId)
    const orderIndex = currentLane ? currentLane.tasks.length : 0

    // 임시 ID로 낙관적 업데이트 (연속 추가 시 order_index 중복 방지)
    const tempId = `temp-${Date.now()}`
    const tempTask = { id: tempId, lane_id: laneId, title, description: '', order_index: orderIndex }
    setLanes((prev) => applyInsert(prev, tempTask))

    try {
      const created = await createTask({ laneId, title, orderIndex })
      // realtime INSERT 이벤트가 중복 반영되지 않도록 마킹
      ownUpdateIdsRef.current.add(created.id)
      // 임시 카드를 실제 DB 레코드로 교체
      setLanes((prev) =>
        prev.map((lane) => ({
          ...lane,
          tasks: lane.tasks.map((t) => (t.id === tempId ? created : t)),
        }))
      )
    } catch (err) {
      // 실패 시 임시 카드 제거
      setLanes((prev) => applyDelete(prev, tempId))
      setError(err.message)
    }
  }, [])

  // T4: 카드 삭제 (Optimistic)
  const handleDeleteTask = useCallback(async (taskId) => {
    setLanes((prev) => applyDelete(prev, taskId))
    try {
      await deleteTask(taskId)
    } catch (err) {
      setError(err.message)
      reload()
    }
  }, [reload])

  // T4: 카드 내용 업데이트 (description 등)
  const handleUpdateTask = useCallback(async (taskId, updates) => {
    try {
      await updateTask(taskId, updates)
    } catch (err) {
      setError(err.message)
    }
  }, [])

  const dismissError = useCallback(() => setError(null), [])

  return {
    lanes,
    loading,
    error,
    dismissError,
    handleAddTask,
    handleDragStart,
    handleDragEnd,
    handleDeleteTask,
    handleUpdateTask,
  }
}
