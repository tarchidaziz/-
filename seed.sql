insert into public.actors (actor_name, character_name, episodes)
select v.actor_name, v.character_name, v.episodes
from (
  values
    ('ماحي عبد النور', 'الإمام عبد القادر', array['2','9','12','15','19','20','25']::text[]),
    ('بوخالفي نصر الله', 'سفيان', array['1','2','4','5','6','7','8','10','11','12','19','22']::text[]),
    ('منصور الصي', 'نذير', array['1','2','3','7','10','11','13','21','22']::text[]),
    ('الياس حوحاط', 'شاب الحي', array['9','15','23']::text[]),
    ('صي انور', 'جار الحي (1)', array['12','14','15']::text[]),
    ('عبد الفتاح مزندي', 'أنيس', array['1','3','4','7','8','10','12','14','15','23','25']::text[]),
    ('اسلام بوخالفي', 'زاكي', array['1','2','4','8','9','10','12','14','15','23','25']::text[]),
    ('سرخاد ياسين', 'السمسار', array['6','7']::text[]),
    ('سرخاد نصر الدين', 'غير محدد بعد', array[]::text[]),
    ('أنس بخيرة', 'غير محدد بعد', array[]::text[])
) as v(actor_name, character_name, episodes)
where not exists (
  select 1 from public.actors a where a.actor_name = v.actor_name
);
