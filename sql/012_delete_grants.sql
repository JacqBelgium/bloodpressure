-- 012_delete_grants.sql
-- Verwijderrechten voor de server (service_role), nodig voor:
-- - het verwijderen van een account door de gebruiker zelf (users en support_log);
-- - het opschonen van support_log na 90 dagen (/api/keep-alive).
-- 009_grants.sql geeft op deze twee tabellen nog geen delete. weekly_send_log heeft
-- delete al via 008_weekly_send_log.sql en staat daarom niet hieronder.
-- Voer dit uit VOORDAT de bijbehorende code live gaat. Kan veilig opnieuw worden uitgevoerd.

grant delete on table public.users to service_role;
grant delete on table public.support_log to service_role;
