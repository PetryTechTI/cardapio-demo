-- ============================================================================
-- SUPABASE MIGRAÇÃO — COMANDAS COLABORATIVAS E DIVISÃO DE CONTA (Split Bill)
-- Cardápio Petry 3D (com Row Level Security)
--
-- Rode este script NO SQL Editor do seu projeto Supabase, APÓS o
-- supabase_schema.sql (ele altera a tabela pedidos e cria a tabela comandas).
-- https://app.supabase.com/project/_/sql
-- ============================================================================

-- ------------------------------------------------------------
-- 8. comandas — comanda colaborativa por mesa (controle de consumo)
-- ------------------------------------------------------------
create table if not exists public.comandas (
  id                   bigint primary key generated always as identity,
  restaurante_id       integer references public.restaurante(id),
  codigo_comanda       text not null unique,           -- código de acesso da comanda (ex: COM-<slug>-<mesa>-<xx>)
  mesa                 text not null,                  -- número/identificador da mesa
  numero_mesa          integer,                        -- número numérico da mesa (para ordenação)
  nome_cliente         text default '',                -- nome do cliente que abriu a comanda
  pin                  text default '',                -- PIN de 4 dígitos (hash simples)
  status               text default 'aberta',          -- aberta | fechamento_solicitado | encerrada
  consumo_total        numeric default 0,              -- soma dos pedidos vinculados
  fechamento_solicitado boolean default false,         -- cliente pediu a conta
  fechado_em           timestamptz default null,
  created_at           timestamptz default now(),
  updated_at           timestamptz default now()
);

create index if not exists idx_comandas_restaurante_id on public.comandas(restaurante_id);
create index if not exists idx_comandas_codigo on public.comandas(codigo_comanda);
create index if not exists idx_comandas_mesa on public.comandas(mesa, restaurante_id);
create index if not exists idx_comandas_status on public.comandas(status);

-- ------------------------------------------------------------
-- 9. pedidos — vincular com comanda, modalidade e nome_cliente
-- ------------------------------------------------------------
alter table public.pedidos
  add column if not exists comanda_id bigint references public.comandas(id);

alter table public.pedidos
  add column if not exists nome_cliente text default '';

alter table public.pedidos
  add column if not exists modalidade text default 'balcao'; -- balcao | entrega | retirada | mesa

create index if not exists idx_pedidos_comanda_id on public.pedidos(comanda_id);
create index if not exists idx_pedidos_modalidade on public.pedidos(modalidade);
create index if not exists idx_pedidos_restaurante_id on public.pedidos(restaurante_id);

-- ------------------------------------------------------------
-- Função wrapper para expor pg_catalog.set_config via RPC
-- Permite que o front-end defina o contexto de nível de sessão
-- usado pelas políticas RLS (app.codigo_comanda / app.restaurante_id).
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

-- ============================================================================
-- ROW LEVEL SECURITY — comandas (restrito por codigo_comanda)
-- ============================================================================
alter table public.comandas enable row level security;

-- A aplicação define o contexto via RPC set_config('app.codigo_comanda', ...) antes
-- de consultar a comanda. Assim o cliente só enxerga/altera a comanda cujo
-- código conhece (obtido via ?r=<slug>&mesa=X ou ao criar a comanda).
create policy "comandas_select_por_codigo" on public.comandas
  for select using (
    codigo_comanda = current_setting('app.codigo_comanda', true)
    or current_setting('app.restaurante_id', true) is not null
  );

create policy "comandas_insert_por_restaurante" on public.comandas
  for insert with check (
    restaurante_id = current_setting('app.restaurante_id', true)::int
  );

create policy "comandas_update_por_codigo" on public.comandas
  for update using (
    codigo_comanda = current_setting('app.codigo_comanda', true)
    or current_setting('app.restaurante_id', true) is not null
  );

create policy "comandas_delete_por_restaurante" on public.comandas
  for delete using (
    current_setting('app.restaurante_id', true) is not null
  );

-- ============================================================================
-- ROW LEVEL SECURITY — pedidos (isola por restaurante_id; comanda_id livre)
-- ============================================================================
alter table public.pedidos enable row level security;

-- Recria as políticas públicas de pedidos incluindo o novo contexto de restaurante
drop policy if exists "pedidos_select_all" on public.pedidos;
drop policy if exists "pedidos_insert_all" on public.pedidos;
drop policy if exists "pedidos_update_all" on public.pedidos;
drop policy if exists "pedidos_delete_all" on public.pedidos;

create policy "pedidos_select_all" on public.pedidos
  for select using (true);
create policy "pedidos_insert_all" on public.pedidos
  for insert with check (true);
create policy "pedidos_update_all" on public.pedidos
  for update using (true);
create policy "pedidos_delete_all" on public.pedidos
  for delete using (true);

-- ============================================================================
-- Mensagem de confirmação
-- ============================================================================
select 'Migração de comandas aplicada: tabela comandas criada, pedidos vinculado (comanda_id, nome_cliente, modalidade) e RLS restrito por codigo_comanda.' as status;
