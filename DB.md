## 3. 데이터베이스 및 관계 설계

### 3.1 ERD 요약
*   **`lanes` (1) : (N) `tasks`** 관계
*   `lanes.id`가 `tasks.lane_id`의 외래키(FK)로 연결됨.

### 3.2 상세 스키마 (SQL)
```sql
-- 1. 열(Lane) 테이블
CREATE TABLE lanes (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title TEXT NOT NULL,                -- '할 일', '진행 중' 등
  order_index INT NOT NULL,           -- 가로 정렬 순서
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. 업무(Task) 테이블
CREATE TABLE tasks (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  lane_id UUID REFERENCES lanes(id) ON DELETE CASCADE, -- 소속 Lane
  title TEXT NOT NULL,
  description TEXT DEFAULT '',        -- F-06 요구사항 대비
  order_index INT NOT NULL,           -- Lane 내에서의 세로 정렬 순서
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. 실시간 감시 활성화
ALTER PUBLICATION supabase_realtime ADD TABLE lanes, tasks;

-- 4. 보안 정책 (익명 접근 허용)
ALTER TABLE lanes ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public Read/Write" ON lanes FOR ALL USING (true);
CREATE POLICY "Public Read/Write" ON tasks FOR ALL USING (true);
```