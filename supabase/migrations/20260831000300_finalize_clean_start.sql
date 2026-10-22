-- Estado inicial limpio: conserva usuarios/perfiles y deja un período listo para operar.
delete from public.audit_logs;
insert into public.periodos_caja (codigo_periodo, fondo_inicial, estado)
values ('PER-2026-08-31', 15000000, 'ABIERTO')
on conflict (codigo_periodo) do nothing;

