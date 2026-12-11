-- With the staff two-step rule on, staff powers need an aal2 session.
\set ON_ERROR_STOP 1
create or replace function pg_temp.act_as(p_user uuid, p_aal text default 'aal1') returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', coalesce(p_user::text, ''), false);
  perform set_config('request.jwt.claims', json_build_object('sub', p_user, 'aal', p_aal)::text, false);
  if p_user is null then execute 'set role anon'; else execute 'set role authenticated'; end if;
end $$;
create or replace function pg_temp.expect_error(p_sql text, p_label text) returns void language plpgsql as $$
begin
  execute p_sql;
  raise exception 'FAIL: expected an error: %', p_label;
exception
  when raise_exception then
    if sqlerrm like 'FAIL:%' then raise; end if;
  when others then null;
end $$;

reset role;
insert into auth.users (id, email) values ('97000000-0000-0000-0000-0000000000a1', 'root@m.test');
update public.profiles set role = 'super_admin' where id = '97000000-0000-0000-0000-0000000000a1';

-- Rule off: an ordinary session works.
select pg_temp.act_as('97000000-0000-0000-0000-0000000000a1');
do $$ begin
  if not public.is_super_admin() then raise exception 'FAIL: super admin works while the rule is off'; end if;
end $$;
-- Cannot turn it on without the code.
select pg_temp.expect_error($$select public.admin_set_staff_mfa(true)$$, 'turning on without aal2');
select pg_temp.act_as('97000000-0000-0000-0000-0000000000a1', 'aal2');
select public.admin_set_staff_mfa(true);

-- Rule on: aal1 loses the powers, aal2 keeps them.
select pg_temp.act_as('97000000-0000-0000-0000-0000000000a1', 'aal1');
do $$ begin
  if public.is_super_admin() then raise exception 'FAIL: aal1 session must not be super admin'; end if;
end $$;
select pg_temp.expect_error($$select * from public.admin_users()$$, 'admin_users on aal1');
select pg_temp.act_as('97000000-0000-0000-0000-0000000000a1', 'aal2');
do $$ begin
  if not public.is_super_admin() then raise exception 'FAIL: aal2 session keeps super admin'; end if;
end $$;
select count(*) from public.admin_users();
reset role;
\echo staff_mfa_test passed
