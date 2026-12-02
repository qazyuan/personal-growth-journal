alter table public.entries add column if not exists tags text[] not null default '{}';

create or replace function public.validate_entry_tags(p_tags text[])
returns boolean language sql immutable set search_path = '' as $$
  select p_tags is not null and cardinality(p_tags) <= 10
    and not exists (select 1 from unnest(p_tags) t
      where t is null or char_length(btrim(t)) not between 1 and 30
      or t <> btrim(t) or t ~ '[,，\n\r]')
    and cardinality(p_tags) = (select count(distinct t) from unnest(p_tags) t);
$$;
alter table public.entries add constraint entries_tags_valid check (public.validate_entry_tags(tags));
create index entries_tags_idx on public.entries using gin(tags);

-- Keep the old create_entry signature for older clients and Excel imports.
-- This wrapper saves tags and the journal atomically and makes retries safe.
create or replace function public.create_tagged_entry(
  p_entry_id uuid, p_operation_id uuid, p_occurred_at timestamptz,
  p_local_date date, p_timezone text, p_source text, p_mode text,
  p_content text, p_tags text[]
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := auth.uid();
  v_old jsonb;
  v_result jsonb;
begin
  if v_user is null then raise exception 'authentication_required'; end if;
  if not public.validate_entry_tags(p_tags) then raise exception 'invalid_tags'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_user::text || ':' || p_operation_id::text, 0));
  select response_json into v_old from public.client_operations
    where user_id = v_user and operation_id = p_operation_id;
  if v_old is not null and coalesce(v_old->'initial_tags', '[]'::jsonb) <> to_jsonb(p_tags) then
    raise exception 'operation_id_conflict';
  end if;
  v_result := public.create_entry(p_entry_id, p_operation_id, p_occurred_at, p_local_date, p_timezone, p_source, p_mode, p_content);
  if v_old is null then
    update public.entries set tags = p_tags where id = p_entry_id and user_id = v_user;
    update public.client_operations set response_json = response_json || jsonb_build_object('initial_tags', p_tags)
      where user_id = v_user and operation_id = p_operation_id;
  end if;
  return v_result;
end;
$$;
revoke execute on function public.create_tagged_entry(uuid,uuid,timestamptz,date,text,text,text,text,text[]) from public, anon;
grant execute on function public.create_tagged_entry(uuid,uuid,timestamptz,date,text,text,text,text,text[]) to authenticated;

create or replace function public.set_entry_tags(p_entry_id uuid, p_tags text[])
returns text[] language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'authentication_required'; end if;
  if not public.validate_entry_tags(p_tags) then raise exception 'invalid_tags'; end if;
  update public.entries set tags = p_tags, updated_at = now()
    where id = p_entry_id and user_id = auth.uid() and status = 'active';
  if not found then raise exception 'entry_not_found'; end if;
  return p_tags;
end;
$$;
revoke execute on function public.set_entry_tags(uuid,text[]) from public, anon;
grant execute on function public.set_entry_tags(uuid,text[]) to authenticated;
