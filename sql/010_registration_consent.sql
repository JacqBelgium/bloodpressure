-- 010_registration_consent.sql
-- Akkoord met de privacyverklaring en de algemene voorwaarden bij registratie.
-- Bestaande gebruikers houden null. Kan veilig opnieuw worden uitgevoerd.
-- Voer dit uit VOORDAT de bijbehorende code live gaat: de registratie schrijft naar deze kolommen.
--
-- Geen rechtenwijzigingen nodig: 009_grants.sql geeft rechten op de hele tabel public.users
-- (select aan authenticated; select, insert, update aan service_role) en die gelden ook voor
-- nieuwe kolommen.

alter table public.users add column if not exists consent_at timestamptz;
alter table public.users add column if not exists consent_version text;
