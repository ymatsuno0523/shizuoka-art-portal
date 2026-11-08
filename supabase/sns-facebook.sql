-- 施設・団体に Facebook 欄を戻す。何度 Run しても同じ結果。

alter table public.venues add column if not exists sns_facebook text;
alter table public.circles add column if not exists sns_facebook text;
