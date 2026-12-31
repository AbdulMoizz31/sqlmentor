-- Table names, so a list of databases can be shown without opening every file.
-- They never change after a database is made: students cannot create or drop tables later.
alter table public.databases add column tables text[] not null default '{}';

update public.databases set tables = case sample_name
  when 'campus' then array['departments', 'students', 'courses', 'enrollments']
  when 'shop' then array['customers', 'products', 'orders', 'order_items', 'payments']
  when 'clinic' then array['doctors', 'patients', 'rooms', 'appointments']
  else tables
end;
