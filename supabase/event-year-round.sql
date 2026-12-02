-- 定期開催イベント（日付固定でない開催）。何度 Run しても同じ結果。
alter table public.events
  add column if not exists is_year_round boolean not null default false;

alter table public.events
  add column if not exists year_round_text text;
