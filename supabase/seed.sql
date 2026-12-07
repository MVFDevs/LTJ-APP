-- Catálogos iniciales de LTJ APP.
-- Aplicar una vez por proyecto; el script es idempotente.

insert into public.constructoras (nombre) values
  ('Constructora EBCO'),
  ('Pacífico'),
  ('Andes'),
  ('Ingeniería del Sur')
on conflict (nombre) do nothing;

insert into public.obras (constructora_id, nombre, plazo_pago_dias)
select c.id, v.nombre, v.plazo_pago_dias
from (values
  ('Constructora EBCO', 'Los Militares', 30),
  ('Pacífico', 'Edificio Mirador', 30),
  ('Andes', 'Parque Norte', 30),
  ('Pacífico', 'Costanera Sur', 45)
) as v(constructora, nombre, plazo_pago_dias)
join public.constructoras c on c.nombre = v.constructora
on conflict (constructora_id, nombre) do nothing;

insert into public.camiones (patente, tonelaje) values
  ('ABCD-12', 1.8),
  ('EFGH-34', 1.8)
on conflict (patente) do nothing;

insert into public.conductores (nombre)
select v.nombre
from (values ('Carlos Muñoz'), ('Luis Rojas')) as v(nombre)
where not exists (
  select 1 from public.conductores c where c.nombre = v.nombre
);
