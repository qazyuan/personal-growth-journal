create table public.journal_tags (
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 30 and name = btrim(name) and name !~ '[,，\n\r]'),
  primary key (user_id, name)
);
alter table public.journal_tags enable row level security;
revoke all on public.journal_tags from anon, authenticated;
grant select, insert on public.journal_tags to authenticated;
create policy "Read own tag catalog" on public.journal_tags for select to authenticated using (user_id = (select auth.uid()));
create policy "Create own tag catalog" on public.journal_tags for insert to authenticated with check (user_id = (select auth.uid()));
insert into public.journal_tags(user_id, name)
select distinct user_id, unnest(tags) from public.entries
on conflict do nothing;
