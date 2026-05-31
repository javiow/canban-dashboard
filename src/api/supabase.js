import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// 환경변수가 실제 값인지 확인
const isConfigured =
  supabaseUrl &&
  supabaseAnonKey &&
  supabaseUrl.startsWith('https://') &&
  supabaseAnonKey.length > 20

export const supabase = isConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null

export { isConfigured }

export async function fetchLanes() {
  if (!isConfigured) return getMockLanes()

  const { data, error } = await supabase
    .from('lanes')
    .select('*, tasks(*)')
    .order('order_index', { ascending: true })
    .order('order_index', { ascending: true, foreignTable: 'tasks' })

  if (error) throw error
  return data
}

export async function createTask({ laneId, title, orderIndex }) {
  if (!isConfigured) return mockCreateTask(laneId, title, orderIndex)

  const { data, error } = await supabase
    .from('tasks')
    .insert({ lane_id: laneId, title, order_index: orderIndex })
    .select()
    .single()

  if (error) throw error
  return data
}

export async function updateTask(taskId, updates) {
  if (!isConfigured) return { id: taskId, ...updates }

  const { data, error } = await supabase
    .from('tasks')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', taskId)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function deleteTask(taskId) {
  if (!isConfigured) return

  const { error } = await supabase
    .from('tasks')
    .delete()
    .eq('id', taskId)

  if (error) throw error
}

// 드래그 후 영향받은 카드들의 order_index를 일괄 업데이트
// upsert 대신 update를 병렬 실행 — upsert는 NOT NULL 컬럼 누락 시 제약 위반 가능
export async function bulkUpdateTaskOrder(tasks) {
  if (!isConfigured) return

  const now = new Date().toISOString()
  const results = await Promise.all(
    tasks.map(({ id, lane_id, order_index }) =>
      supabase
        .from('tasks')
        .update({ lane_id, order_index, updated_at: now })
        .eq('id', id)
    )
  )

  const failed = results.find((r) => r.error)
  if (failed) throw failed.error
}

// --- 개발용 Mock 데이터 ---
let mockTaskIdCounter = 100

const MOCK_LANES = [
  {
    id: 'lane-todo',
    title: '할 일',
    order_index: 0,
    tasks: [
      { id: 'task-1', lane_id: 'lane-todo', title: 'API 명세서 작성', description: 'REST API 엔드포인트 정의', order_index: 0 },
      { id: 'task-2', lane_id: 'lane-todo', title: 'UI 디자인 검토', description: '', order_index: 1 },
    ],
  },
  {
    id: 'lane-doing',
    title: '진행 중',
    order_index: 1,
    tasks: [
      { id: 'task-3', lane_id: 'lane-doing', title: '칸반 보드 개발', description: 'Realtime + DnD 구현', order_index: 0 },
    ],
  },
  {
    id: 'lane-done',
    title: '완료',
    order_index: 2,
    tasks: [
      { id: 'task-4', lane_id: 'lane-done', title: '프로젝트 초기 설정', description: 'Vite + Tailwind 설치', order_index: 0 },
    ],
  },
]

function getMockLanes() {
  return structuredClone(MOCK_LANES)
}

function mockCreateTask(laneId, title, orderIndex) {
  const newTask = {
    id: `task-mock-${++mockTaskIdCounter}`,
    lane_id: laneId,
    title,
    description: '',
    order_index: orderIndex,
  }
  const lane = MOCK_LANES.find((l) => l.id === laneId)
  if (lane) lane.tasks.push(newTask)
  return newTask
}
