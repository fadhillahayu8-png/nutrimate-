create table nutri_data (
  user_id uuid references auth.users on delete cascade,
  kind text,
  data jsonb,
  primary key (user_id, kind)
);
alter table nutri_data enable row level security;
create policy "data milik sendiri" on nutri_data
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);