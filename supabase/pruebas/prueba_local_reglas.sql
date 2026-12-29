\set ON_ERROR_STOP 1
-- datos
insert into auth.users (id) values ('00000000-0000-0000-0000-00000000000a'),('00000000-0000-0000-0000-00000000000b'),('00000000-0000-0000-0000-00000000000c'),('00000000-0000-0000-0000-0000000000ad');
insert into negocios (id,tipo,nombre,slug,activo) values ('10000000-0000-0000-0000-00000000000a','agencia','Agencia A','a',true),('10000000-0000-0000-0000-00000000000b','agencia','Agencia B','b',true),('10000000-0000-0000-0000-00000000000e','agencia','Apagada','e',false);
update perfiles set tipo='agencia', negocio_id='10000000-0000-0000-0000-00000000000a' where id='00000000-0000-0000-0000-00000000000a';
update perfiles set tipo='agencia', negocio_id='10000000-0000-0000-0000-00000000000b' where id='00000000-0000-0000-0000-00000000000b';
update perfiles set tipo='admin' where id='00000000-0000-0000-0000-0000000000ad';
insert into autos (id,agencia_id,rubro,marca,modelo,anio,precio) values ('20000000-0000-0000-0000-00000000000a','10000000-0000-0000-0000-00000000000a','pickup','Toyota','Hilux',2021,46500000),('20000000-0000-0000-0000-00000000000b','10000000-0000-0000-0000-00000000000b','sedan','Fiat','Cronos',2022,19800000),('20000000-0000-0000-0000-00000000000e','10000000-0000-0000-0000-00000000000e','sedan','X','Y',2020,1000);
-- 1. visitante sin cuenta
set role anon; select '1 anon ve autos' t, count(*) from autos; reset role;
-- 2. agencia A
set role authenticated; set request.jwt.claim.sub='00000000-0000-0000-0000-00000000000a';
update autos set precio=1 where id='20000000-0000-0000-0000-00000000000b';
select '2 A cambió auto de B?' t, precio from autos where id='20000000-0000-0000-0000-00000000000b';
update autos set precio=44000000 where id='20000000-0000-0000-0000-00000000000a';
select '3 baja de precio' t, precio, precio_anterior from autos where id='20000000-0000-0000-0000-00000000000a';
do $$ begin insert into autos (agencia_id,rubro,marca,modelo,anio) values ('10000000-0000-0000-0000-00000000000b','sedan','x','y',2020); raise notice '4 FALLA: A cargó auto a nombre de B'; exception when others then raise notice '4 ok: A no puede cargar autos a nombre de B'; end $$;
do $$ begin update negocios set activo=false where id='10000000-0000-0000-0000-00000000000a'; raise notice '5 FALLA'; exception when others then raise notice '5 ok: la agencia no puede tocar activo'; end $$;
do $$ begin update perfiles set tipo='admin' where id='00000000-0000-0000-0000-00000000000a'; raise notice '6 FALLA'; exception when others then raise notice '6 ok: nadie se hace admin solo'; end $$;
-- 3. comprador
set request.jwt.claim.sub='00000000-0000-0000-0000-00000000000c';
insert into pedidos (id,tipo,cliente_id,para,auto_id,titulo) values ('30000000-0000-0000-0000-000000000001','apartado','00000000-0000-0000-0000-00000000000c','{10000000-0000-0000-0000-00000000000a}','20000000-0000-0000-0000-00000000000a','Apartar Hilux');
-- B no lo ve
set request.jwt.claim.sub='00000000-0000-0000-0000-00000000000b';
select '7 B ve pedido de A?' t, count(*) from pedidos;
-- A dice que sí
set request.jwt.claim.sub='00000000-0000-0000-0000-00000000000a';
select '8 A ve el pedido' t, count(*) from pedidos;
update pedidos set paso=1 where id='30000000-0000-0000-0000-000000000001';
select '9 auto tras apartar' t, estado from autos where id='20000000-0000-0000-0000-00000000000a';
reset role;
update pedidos set vence=now()-interval '1 minute' where id='30000000-0000-0000-0000-000000000001';
select '10 liberados' t, privado.soltar_vencidos();
select '11 auto tras vencer' t, estado from autos where id='20000000-0000-0000-0000-00000000000a';
select '12 avisos en cola' t, count(*) from avisos;
set role authenticated; set request.jwt.claim.sub='00000000-0000-0000-0000-0000000000ad';
select admin_negocio('10000000-0000-0000-0000-00000000000e', true, 'Socio Fundador');
select 'admin activó' t, activo, plan from negocios where slug='e';
set request.jwt.claim.sub='00000000-0000-0000-0000-00000000000a';
do $$ begin perform admin_negocio('10000000-0000-0000-0000-00000000000b', false, null); raise notice 'FALLA'; exception when others then raise notice 'ok: agencia no usa botón admin'; end $$;
