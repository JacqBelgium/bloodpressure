-- 011_mail_preference.sql
-- Afmelden voor de weekmail: mail_actief = false betekent geen weekmail meer.
-- Bestaande gebruikers krijgen true en blijven dus aangemeld. Kan veilig opnieuw worden uitgevoerd.
-- Voer dit uit VOORDAT de bijbehorende code live gaat: de weekmail leest deze kolommen.
--
-- Geen aparte grants nodig: 009_grants.sql geeft rechten op de hele tabel public.users
-- (select aan authenticated; select, insert, update aan service_role) en die gelden ook voor
-- nieuwe kolommen.

alter table public.users add column if not exists mail_actief boolean not null default true;
alter table public.users add column if not exists mail_afgemeld_at timestamptz;
