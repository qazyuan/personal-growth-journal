create table public.expression_practices (
  id uuid not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_id uuid not null references public.entries(id) on delete cascade,
  first_draft text not null check (char_length(first_draft) between 1 and 500),
  feedback jsonb check (feedback is null or jsonb_typeof(feedback) = 'object'),
  revision text check (revision is null or char_length(revision) between 1 and 500),
  created_at timestamptz not null default now(),
  primary key (user_id, id)
);

create index expression_practices_entry_idx
  on public.expression_practices (user_id, entry_id, created_at desc);

alter table public.expression_practices enable row level security;
revoke all on public.expression_practices from public, anon, authenticated;
grant select, insert on public.expression_practices to authenticated;

create policy "Read own expression practices" on public.expression_practices
  for select to authenticated using (user_id = (select auth.uid()));

create policy "Save practice for own active entry" on public.expression_practices
  for insert to authenticated with check (
    user_id = (select auth.uid()) and exists (
      select 1 from public.entries e
      where e.id = entry_id and e.user_id = (select auth.uid()) and e.status = 'active'
    )
  );
