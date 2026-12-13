-- 예시 데이터(발표·시연용)를 한 줄로 지울 수 있게 표시하는 칸. 사람과 다이어리에만 붙이고, 글·연필·책갈피는 이 둘이 지워질 때 같이 지워진다(on delete cascade).
-- 예시 데이터 지우기:  delete from ilgi_users where is_sample;   (예시 다이어리는 만든 사람이 예시 사용자라 같이 지워진다)
-- 다시 실행해도 되게 if not exists 를 썼다. 적용은 지휘 세션이 한다.
alter table ilgi_users add column if not exists is_sample boolean not null default false;
alter table ilgi_books add column if not exists is_sample boolean not null default false;
create index if not exists ilgi_users_sample on ilgi_users (is_sample) where is_sample;
