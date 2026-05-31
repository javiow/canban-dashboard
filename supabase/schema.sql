-- 1. 열(Lane) 테이블
CREATE TABLE lanes (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  title TEXT NOT NULL,
  order_index INT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. 업무(Task) 테이블
CREATE TABLE tasks (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  lane_id UUID REFERENCES lanes(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  order_index INT NOT NULL,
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

-- 5. 초기 Lane 데이터 삽입
INSERT INTO lanes (title, order_index) VALUES
  ('할 일', 0),
  ('진행 중', 1),
  ('완료', 2);
