-- SUPABASE UNLOCK - Permissoes (GRANT + RLS) e SuperAdmin (idempotente)
-- Cardapio Petry 3D
--
-- Rode este script no SQL Editor do seu projeto Supabase.
-- https://app.supabase.com/project/_/sql
--
-- E SEGURO executar quantas vezes for necessario: usa IF NOT EXISTS,
-- DROP POLICY IF EXISTS e CREATE OR REPLACE em tudo.
--
-- O que este script garante em uma unica execucao:
--  1. GRANT SELECT/INSERT/UPDATE/DELETE para anon e authenticated em
--     restaurante, comandas, pedidos, mesas, cupons, configuracao,
--     favoritos e avaliacoes (acaba o "permission denied for table ...").
--  2. Politicas RLS em todas as tabelas acima (leitura publica do cardapio
--     e escrita publica de pedidos/comandas, conforme o contexto da app).
--  3. Tabela public.superadmins, funcao RPC is_superadmin() e semente ativa
--     para testpetrytech@gmail.com (dona da SaaS / super admin).

-- ------------------------------------------------------------
-- 0. Contexto de sessao (RLS) - usado pelas politicas de comandas
-- ------------------------------------------------------------
create or replace function public.set_config(setting_name text, setting_value text, is_local boolean default true)
returns void
language plpgsql
as $$
begin
  perform pg_catalog.set_config(setting_name, setting_value, is_local);
end
$$;

grant execute on function public.set_config(text, text, boolean) to anon;
grant execute on function public.set_config(text, text, boolean) to authenticated;

-- ------------------------------------------------------------
-- 1. Garantir que as tabelas-base existam (nao recria colunas)
-- ------------------------------------------------------------
create table if not exists public.restaurante (
  id          integer primary key default 1,
  nome        text default 'Petry',
  endereco    text,
  endereco_maps text,
  horario     text,
  telefone    text,
  mesa        text,
  pix         text,
  pratos      jsonb default '[]'::jsonb,
  slug        text,
  owner_id    uuid references auth.users(id),
  updated_at  timestamptz default now()
);

create table if not exists public.comandas (
  id                   bigint primary key generated always as identity,
  restaurante_id       integer references public.restaurante(id),
  codigo_comanda       text not null unique,
  mesa                 text not null,
  numero_mesa          integer,
  nome_cliente         text default '',
  pin                  text default '',
  status               text default 'aberta',
  consumo_total        numeric default 0,
  fechamento_solicitado boolean default false,
  fechado_em           timestamptz default null,
  created_at           timestamptz default now(),
  updated_at           timestamptz default now()
);

create table if not exists public.pedidos (
  id                bigint primary key generated always as identity,
  mesa              text default '',
  obs               text default '',
  subtotal          numeric default 0,
  desconto          numeric default 0,
  total             numeric default 0,
  status            text default 'recebido',
  status_pedido     text default 'pendente',
  modalidade        text,
  horario_agendamento text,
  numero_mesa       text,
  data              timestamptz default now(),
  itens             jsonb default '[]'::jsonb,
  comprovante       text default null,
  restaurante_id    bigint references public.restaurante(id),
  comanda_id        bigint references public.comandas(id),
  nome_cliente      text default '',
  created_at        timestamptz default now(),
  updated_at        timestamptz default now()
);

create table if not exists public.mesas (
  id          bigint primary key generated always as identity,
  numero      text not null,
  ativa       boolean default true,
  restaurante_id bigint references public.restaurante(id),
  updated_at  timestamptz default now()
);

create table if not exists public.cupons (
  id          bigint primary key generated always as identity,
  codigo      text not null unique,
  tipo        text default 'percentual',
  valor       numeric default 0,
  valido_ate  timestamptz default null,
  ativo       boolean default true,
  restaurante_id bigint references public.restaurante(id),
  updated_at  timestamptz default now()
);

create table if not exists public.configuracao (
  id                   integer primary key default 1,
  restaurante_id       integer references public.restaurante(id),
  tema                 text default 'escuro',
  idioma               text default 'pt-BR',
  modo                 text default '3d',
  ar                   boolean default true,
  quiosque             boolean default false,
  updated_at           timestamptz default now()
);

create table if not exists public.favoritos (
  id          bigint primary key generated always as identity,
  prato_id    integer not null,
  restaurante_id integer references public.restaurante(id),
  updated_at  timestamptz default now()
);

create table if not exists public.avaliacoes (
  id          bigint primary key generated always as identity,
  prato_id    integer not null,
  restaurante_id integer references public.restaurante(id),
  nota        integer check (nota >= 1 and nota <= 5),
  created_at  timestamptz default now()
);

-- Chamados de garcom (usado pelo recurso "Chamar Garçom" do modo mesa).
-- Idempotente: nao recria se ja existir.
create table if not exists public.chamados_garcom (
  id              bigint primary key generated always as identity,
  restaurante_id  bigint references public.restaurante(id),
  mesa            text not null,
  status          text default 'aguardando',
  created_at      timestamptz default now(),
  updated_at      timestamptz default now()
);

-- ------------------------------------------------------------
-- 2. GRANT - anon e authenticated podem ler/gravar nas tabelas
-- ------------------------------------------------------------
do $$
declare tbl text;
begin
  for tbl in select unnest(array[
    'restaurante','pedidos','comandas','chamados_garcom','mesas','cupons',
    'configuracao','favoritos','avaliacoes'
  ]) loop
    execute format('grant select, insert, update, delete on table public.%I to anon, authenticated', tbl);
  end loop;
end $$;

-- ------------------------------------------------------------
-- 3. RLS - ativar em todas as tabelas (idempotente)
-- ------------------------------------------------------------
do $$
declare tbl text;
begin
  for tbl in select unnest(array[
    'restaurante','pedidos','comandas','chamados_garcom','mesas','cupons',
    'configuracao','favoritos','avaliacoes'
  ]) loop
    execute format('alter table public.%I enable row level security', tbl);
  end loop;
end $$;

-- ------------------------------------------------------------
-- 4. POLITICAS PUBLICAS (cardapio e pedidos acessiveis sem login)
-- ------------------------------------------------------------
-- restaurante: leitura publica (cardapio)
drop policy if exists restaurante_select_all on public.restaurante;
create policy restaurante_select_all on public.restaurante
  for select using (true);

-- pedidos: leitura e insercao publica (cliente faz pedido; admin ve tudo via superadmin)
drop policy if exists pedidos_select_all on public.pedidos;
create policy pedidos_select_all on public.pedidos
  for select using (true);
drop policy if exists pedidos_insert_all on public.pedidos;
create policy pedidos_insert_all on public.pedidos
  for insert with check (true);

-- mesas: leitura publica (cliente ve mesas)
drop policy if exists mesas_select_all on public.mesas;
create policy mesas_select_all on public.mesas
  for select using (true);

-- cupons: leitura publica
drop policy if exists cupons_select_all on public.cupons;
create policy cupons_select_all on public.cupons
  for select using (true);

-- configuracao: leitura publica (identidade visual do cardapio)
drop policy if exists configuracao_select_all on public.configuracao;
create policy configuracao_select_all on public.configuracao
  for select using (true);

-- favoritos / avaliacoes: leitura publica
drop policy if exists favoritos_select_all on public.favoritos;
create policy favoritos_select_all on public.favoritos
  for select using (true);
drop policy if exists avaliacoes_select_all on public.avaliacoes;
create policy avaliacoes_select_all on public.avaliacoes
  for select using (true);

-- ------------------------------------------------------------
-- 5. POLITICAS - comandas (contexto de codigo de comanda / restaurante)
-- ------------------------------------------------------------
drop policy if exists comandas_select_por_codigo on public.comandas;
create policy comandas_select_por_codigo on public.comandas
  for select using (
    codigo_comanda = current_setting('app.codigo_comanda', true)
    or current_setting('app.restaurante_id', true) is not null
  );
drop policy if exists comandas_insert_por_restaurante on public.comandas;
create policy comandas_insert_por_restaurante on public.comandas
  for insert with check (
    restaurante_id = current_setting('app.restaurante_id', true)::int
  );
drop policy if exists comandas_update_por_codigo on public.comandas;
create policy comandas_update_por_codigo on public.comandas
  for update using (
    codigo_comanda = current_setting('app.codigo_comanda', true)
    or current_setting('app.restaurante_id', true) is not null
  );
drop policy if exists comandas_delete_por_restaurante on public.comandas;
create policy comandas_delete_por_restaurante on public.comandas
  for delete using (
    current_setting('app.restaurante_id', true) is not null
  );

-- ------------------------------------------------------------
-- 5b. POLITICAS - chamados_garcom (cliente insere; restaurante lê/atualiza)
-- ------------------------------------------------------------
drop policy if exists chamados_garcom_select on public.chamados_garcom;
create policy chamados_garcom_select on public.chamados_garcom
  for select using (
    current_setting('app.restaurante_id', true) is not null
  );
drop policy if exists chamados_garcom_insert on public.chamados_garcom;
create policy chamados_garcom_insert on public.chamados_garcom
  for insert with check (true);
drop policy if exists chamados_garcom_update on public.chamados_garcom;
create policy chamados_garcom_update on public.chamados_garcom
  for update using (
    current_setting('app.restaurante_id', true) is not null
  );

-- ------------------------------------------------------------
-- 6. Tabela public.superadmins - dona da SaaS (idempotente)
-- ------------------------------------------------------------
create table if not exists public.superadmins (
  id uuid default gen_random_uuid() primary key,
  email text unique not null,
  ativo boolean default true,
  created_at timestamptz default now()
);

alter table public.superadmins enable row level security;

drop policy if exists superadmins_self_manage on public.superadmins;
create policy superadmins_self_manage on public.superadmins
  for all
  using (auth.jwt() ->> 'email' = (
    select email from public.superadmins
    where email = auth.jwt() ->> 'email' and ativo = true limit 1
  ))
  with check (auth.jwt() ->> 'email' = (
    select email from public.superadmins
    where email = auth.jwt() ->> 'email' and ativo = true limit 1
  ));

-- Semente idempotente do e-mail do dono da SaaS.
insert into public.superadmins (email, ativo)
values ('testpetrytech@gmail.com', true)
on conflict (email) do update set ativo = excluded.ativo;

-- ------------------------------------------------------------
-- 7. Funcao RPC is_superadmin() - validacao central de acesso
-- ------------------------------------------------------------
create or replace function public.is_superadmin()
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  return exists (
    select 1 from public.superadmins
    where email = auth.jwt() ->> 'email'
      and ativo = true
  );
end;
$$;

grant execute on function public.is_superadmin() to authenticated;
grant execute on function public.is_superadmin() to anon;

-- ------------------------------------------------------------
-- 8. POLITICAS DE SUPERADMIN - acesso total em todas as tabelas
-- ------------------------------------------------------------
do $$
declare tbl text;
begin
  for tbl in select unnest(array[
    'restaurante','pedidos','comandas','chamados_garcom','mesas','cupons',
    'configuracao','favoritos','avaliacoes'
  ]) loop
    execute format($f$
      drop policy if exists %I_superadmin_all on public.%I;
      create policy %I_superadmin_all on public.%I
        for all
        using (public.is_superadmin())
        with check (public.is_superadmin());
    $f$, tbl, tbl, tbl, tbl);
  end loop;
end $$;

-- ------------------------------------------------------------
-- 9. Storage - buckets para modelos (.glb) e imagens de pratos
-- ------------------------------------------------------------
-- O cardapio petry 3D referencia modelos e imagens por caminhos locais
-- (assets/models/, assets/img/pratos/), mas o Storage do Supabase e usado
-- para upload de fotos/arquivos pelo dono do restaurante. Garante a
-- existencia dos buckets esperados sem falhar o script se o Storage
-- ainda nao estiver provisionado no projeto.
do $$
declare
  bucket text;
begin
  for bucket in select unnest(array['modelos','imagens']) loop
    begin
      insert into storage.buckets (id, name, public)
      values (bucket, bucket, true)
      on conflict (id) do nothing;
    exception when others then
      raise notice 'Bucket %: nao foi possível garantir criacao automaticamente (verifique no painel do Supabase). Detalhe: %', bucket, sqlerrm;
    end;
  end loop;
end $$;

-- Leitura publica dos objetos dos buckets (qualquer cliente pode ver as fotos/modelos).
-- Idempotente: remove e recria a policy a cada execucao.
do $$
begin
  if exists (select 1 from pg_tables where schemaname = 'storage' and tablename = 'objects') then
    drop policy if exists storage_objects_select_public on storage.objects;
    create policy storage_objects_select_public on storage.objects
      for select using ( bucket_id in ('modelos','imagens') );
  end if;
end $$;

-- ------------------------------------------------------------
-- 10. Confirmacao
-- ------------------------------------------------------------
select 'Supabase UNLOCK aplicado: GRANT + RLS em restaurante/pedidos/comandas/etc., tabela superadmins, RPC is_superadmin(), semente testpetrytech@gmail.com (ativo) e buckets storage.modelos / storage.imagens.' as status;

select id, name, public from storage.buckets
where id in ('modelos','imagens')
order by id;
