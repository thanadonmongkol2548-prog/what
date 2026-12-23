-- โครงการฟาร์มของผู้ใช้แต่ละคน: ตัวแบบทั้งชุดเก็บเป็น jsonb
create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) < 1000000),
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index projects_user_updated_idx on public.projects (user_id, updated_at desc);

-- เลขรุ่นเพิ่มเองทุกครั้งที่แก้ ใช้กันสองเครื่องบันทึกทับกัน
create function public.projects_touch() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.version := old.version + 1;
  new.created_at := old.created_at;
  new.updated_at := now();
  return new;
end $$;
revoke execute on function public.projects_touch() from public, anon, authenticated;
create trigger projects_touch before update on public.projects
  for each row execute function public.projects_touch();

alter table public.projects enable row level security;
revoke all on public.projects from anon, authenticated;
grant select, delete on public.projects to authenticated;
grant insert (id, name, data) on public.projects to authenticated;
grant update (name, data) on public.projects to authenticated;

create policy "read own projects" on public.projects for select to authenticated using ((select auth.uid()) = user_id);
create policy "add own projects" on public.projects for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "edit own projects" on public.projects for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "delete own projects" on public.projects for delete to authenticated using ((select auth.uid()) = user_id);

-- ภาพถ่ายทางอากาศ: <user id>/<project id>.jpg ไม่เปิดสาธารณะ
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('backgrounds', 'backgrounds', false, 5242880, array['image/jpeg']);
create policy "read own backgrounds" on storage.objects for select to authenticated using (bucket_id = 'backgrounds' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "add own backgrounds" on storage.objects for insert to authenticated with check (bucket_id = 'backgrounds' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "edit own backgrounds" on storage.objects for update to authenticated using (bucket_id = 'backgrounds' and (storage.foldername(name))[1] = (select auth.uid())::text) with check (bucket_id = 'backgrounds' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "delete own backgrounds" on storage.objects for delete to authenticated using (bucket_id = 'backgrounds' and (storage.foldername(name))[1] = (select auth.uid())::text);
