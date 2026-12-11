-- Shadow Evolution: read-only audit. Run as project administrator in staging.
-- Results are confidential operational metadata; do not publish them.
begin read only;
-- 1. Tables exposed via the API without row level security.
select n.nspname as schema_name,c.relname as table_name,c.relrowsecurity as rls_enabled
from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace
where n.nspname in ('public','storage') and c.relkind in ('r','p')
and not c.relrowsecurity order by 1,2;
-- 2. Policies: check broad USING/WITH CHECK rules and role applicability manually.
select schemaname,tablename,policyname,permissive,roles,cmd,qual,with_check
from pg_catalog.pg_policies where schemaname in ('public','storage') order by 1,2,3;
-- 3. Effective table grants for API roles (including inherited permissions).
select n.nspname,c.relname,r.rolname,
 has_table_privilege(r.oid,c.oid,'SELECT') as can_select,
 has_table_privilege(r.oid,c.oid,'INSERT') as can_insert,
 has_table_privilege(r.oid,c.oid,'UPDATE') as can_update,
 has_table_privilege(r.oid,c.oid,'DELETE') as can_delete,
 has_table_privilege(r.oid,c.oid,'TRUNCATE') as can_truncate
from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace
cross join pg_catalog.pg_roles r
where n.nspname in ('public','storage') and c.relkind in ('r','p','v','m')
and r.rolname in ('anon','authenticated') order by 1,2,3;
-- 4. Security definer RPCs: confirm caller checks, safe search_path and grants.
select n.nspname,p.proname,pg_get_function_identity_arguments(p.oid) as arguments,
 p.proconfig as configuration,
 has_function_privilege('anon',p.oid,'EXECUTE') as anon_execute,
 has_function_privilege('authenticated',p.oid,'EXECUTE') as authenticated_execute
from pg_catalog.pg_proc p join pg_catalog.pg_namespace n on n.oid=p.pronamespace
where n.nspname='public' and p.prosecdef order by 2,3;
-- 5. Views: review invoker mode, grants and whether underlying RLS is honored.
select n.nspname,c.relname,c.reloptions
from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace
where n.nspname='public' and c.relkind in ('v','m') order by 2;
-- 6. Bucket configuration, never object contents or signed links.
select id,public,file_size_limit,allowed_mime_types from storage.buckets order by id;
-- 7. Scheduled jobs, backups and edge function authorization require separate review
-- in the Supabase dashboard; this query does not certify their security.
rollback;
