# [TRD] 기술 요구사항 상세 명세서

## 1. 기술 스택 및 라이브러리
*   **Frontend:** React.js (Vite), Tailwind CSS
*   **State & Interaction:** `@hello-pangea/dnd` (드래그 앤 드롭), `Zustand` (전역 상태 관리 - 선택 사항)
*   **Backend (BaaS):** Supabase (PostgreSQL, Realtime API)

## 2. 폴더 구조 (Minimal Setup)
```text
kanban-project/
├── src/
│   ├── api/
│   │   └── supabase.js       # Supabase Client & API Functions (fetchLanes, updateTask)
│   ├── components/
│   │   ├── Board.jsx         # 메인 컨테이너 (DragDropContext 제공)
│   │   ├── Lane.jsx          # Droppable 영역 (할 일/진행 중/완료)
│   │   ├── TaskCard.jsx      # Draggable 카드 (F-06 상세 팝업 포함)
│   │   └── AddTaskForm.jsx   # 신규 카드 입력창
│   ├── hooks/
│   │   └── useKanban.js      # Realtime 구독 및 CRUD 로직 커스텀 훅
│   ├── App.jsx               # 레이아웃 구성
│   └── main.jsx
└── supabase/
    └── schema.sql            # DB 테이블 및 RLS 정책 스크립트
```

## 4. 핵심 기능 구현 상세

### 4.1 드래그 앤 드롭 정렬 로직 (order_index)
*   **이동 시 계산:** 사용자가 카드를 2번 위치에서 5번 위치로 옮기면, 프론트엔드에서는 해당 Lane 내의 영향을 받는 다른 카드들의 `order_index`를 재계산하여 DB에 `bulk update` 하거나, Supabase의 `rpc` (Stored Procedure)를 사용하여 서버측에서 순서를 재정렬함.
*   **최소화 전략:** MVP 단계에서는 단순히 이동한 카드의 `lane_id`와 새로운 `order_index`만 업데이트함.

### 4.2 실시간 동기화 전략
*   **Subscription:** React의 `useEffect`에서 `tasks` 테이블의 모든 변화(`*`)를 구독.
*   **Update UI:** 이벤트가 발생할 때마다 로컬의 `tasks` 상태값(State)을 최신화하여 화면을 리렌더링.

### 4.3 F-07 익명 사용자 지원
*   별도의 `auth` 기능을 구현하지 않고, Supabase 대시보드에서 `Anon Key`를 통해 모든 `INSERT/UPDATE`가 가능하도록 RLS(Row Level Security)를 설정함. 이는 "1시간 내 구현"이라는 제약 조건을 만족시키기 위함.