-- 013_faq_contact.sql
-- FAQ-regel over contact opnemen, in NL en EN, voor de AI-helpdesk (/api/support).
-- Kolommen zoals de app ze leest: question_nl, answer_nl, question_en, answer_en; id vult de database zelf.
-- Kan veilig opnieuw worden uitgevoerd: voegt niets toe als deze vraag (NL) er al staat.
--
-- Geen aparte grants nodig: 009_grants.sql geeft al rechten op public.support_faq.

insert into public.support_faq (question_nl, answer_nl, question_en, answer_en)
select
  'Hoe neem ik contact met jullie op?',
  'Je kunt ons mailen op info@staticiso.eu. Je kunt je vraag ook stellen via de helpdesk op de site. Als de helpdesk het antwoord niet weet, wordt je vraag doorgestuurd naar onze beheerder. Ben je ingelogd, dan krijg je persoonlijk antwoord per e-mail. Ben je niet ingelogd, mail ons dan op info@staticiso.eu of log in en stel je vraag opnieuw.',
  'How do I contact you?',
  'You can email us at info@staticiso.eu. You can also ask your question through the helpdesk on the site. If the helpdesk doesn''t know the answer, your question is forwarded to our administrator. If you''re logged in, you''ll get a personal reply by email. If you''re not logged in, email us at info@staticiso.eu or log in and ask again.'
where not exists (
  select 1 from public.support_faq where question_nl = 'Hoe neem ik contact met jullie op?'
);
