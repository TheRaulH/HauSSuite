-- HauSSuite · Cargar (o actualizar) métricas desde tu CSV
-- 1) Abre tu CSV en el Bloc de notas, copia TODO el texto (con o sin la fila de títulos).
-- 2) Pégalo entre las dos líneas con signos de dólar, reemplazando las 4 filas de ejemplo.
-- 3) Run. Si cargas un mes otra vez, actualiza el valor en vez de duplicar.
-- Solo se importan las filas con el formato  red;metrica;valor;dd/mm/aaaa
-- (los títulos y las líneas vacías se ignoran). Al final, verifica el conteo.

insert into public.metricas_redes_mensuales (red_social, metrica, valor, periodo)
select
  lower(btrim(split_part(l, ';', 1))),
  lower(btrim(split_part(l, ';', 2))),
  btrim(split_part(l, ';', 3))::bigint,
  date_trunc('month', to_date(btrim(split_part(l, ';', 4)), 'DD/MM/YYYY'))::date
from regexp_split_to_table($csv$
facebook;seguidores;115218;01/04/2026
facebook;seguidores;115352;01/05/2026
facebook;seguidores;115636;01/06/2026
facebook;seguidores;115724;01/07/2026
$csv$, '\r?\n') as l
where l ~* '^\s*[a-z_]+\s*;\s*[a-z_]+\s*;\s*[0-9]+\s*;\s*[0-9]{1,2}/[0-9]{1,2}/[0-9]{4}\s*$'
on conflict (periodo, red_social, metrica)
do update set valor = excluded.valor, actualizado_en = now();

-- Verificación: debe dar el total de filas de tu CSV (80)
select count(*) as filas_cargadas from public.metricas_redes_mensuales;
