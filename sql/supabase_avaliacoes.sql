-- ============================================================================
-- SUPABASE MIGRAÇÃO — AVALIAÇÕES PÓS-VENDA (NPS + Prova Social)
-- Cardápio Petry 3D (com Row Level Security)
--
-- Rode este script NO SQL Editor do seu projeto Supabase, APÓS o
-- supabase_schema.sql (e após supabase_multitenant.sql, se usar multi-tenant).
-- https://app.supabase.com/project/_/sql
--
-- O que faz:
--   1. Recria a tabela public.avaliacoes no modelo pós-venda:
--      id (uuid PK), restaurante_id, pedido_id (nullable), nome_cliente,
--      nota (1-5), comentario, aprovado_vitrine, created_at.
--   2. Ativa RLS com políticas:
--      • INSERT público  → qualquer cliente pode enviar uma avaliação
--      • SELECT público  → exibe apenas testemunhos aprovados (aprovado_vitrine = true)
--      • UPDATE/DELETE   → restritos ao dono autenticado do restaurante (owner_id)
--   3. O dono moderar pelo painel admin: avaliações com nota 1-3 entram
--      com aprovado_vitrine = false (moderação); notas 4-5 entram aprovadas.
-- ============================================================================

-- pgcrypto é necessário para gen_random_uuid() (já vem ativo por padrão no Supabase)
create extension if not exists pgcrypto;

-- ------------------------------------------------------------
-- 1. Tabela avaliacoes — modelo pós-venda (substitui o modelo antigo por prato)
-- ------------------------------------------------------------
-- Nota: o modelo antigo (id bigint identity, prato_id not null) é substituído,
-- pois avaliações pós-venda estão vinculadas ao restaurante e ao pedido, não ao prato.
drop table if exists public.avaliacoes cascade;

create table public.avaliacoes (
  id             uuid        primary key default gen_random_uuid(),
  restaurante_id bigint      not null references public.restaurante(id), -- FK: isolamento por restaurante (restaurante.id é integer)
  pedido_id      bigint      references public.pedidos(id), -- nullable: avaliação pode vir via link público
  nome_cliente   text        not null default 'Cliente',
  nota           integer     not null check (nota >= 1 and nota <= 5),
  comentario     text,                 -- opcional
  aprovado_vitrine boolean      not null default true, -- true para notas 4-5 via app; admin modera 1-3
  created_at     timestamptz not null default now()
);

-- ------------------------------------------------------------
-- 2. Índices
-- ------------------------------------------------------------
create index if not exists idx_avaliacoes_restaurante_id on public.avaliacoes(restaurante_id);
create index if not exists idx_avaliacoes_pedido_id on public.avaliacoes(pedido_id);
create index if not exists idx_avaliacoes_aprovado_vitrine on public.avaliacoes(aprovado_vitrine);
create index if not exists idx_avaliacoes_created_at on public.avaliacoes(created_at desc);

-- ------------------------------------------------------------
-- 3. Row Level Security
-- ------------------------------------------------------------
alter table public.avaliacoes enable row level security;

-- Remover políticas antigas, se existirem
drop policy if exists avaliacoes_select_all on public.avaliacoes;
drop policy if exists avaliacoes_insert_all on public.avaliacoes;
drop policy if exists avaliacoes_update_all on public.avaliacoes;
drop policy if exists avaliacoes_delete_all on public.avaliacoes;
drop policy if exists avaliacoes_select_public on public.avaliacoes;
drop policy if exists avaliacoes_insert_public on public.avaliacoes;
drop policy if exists avaliacoes_update_owner on public.avaliacoes;
drop policy if exists avaliacoes_delete_owner on public.avaliacoes;

-- Qualquer cliente (anon) pode enviar sua avaliação
create policy avaliacoes_insert_public on public.avaliacoes
  for insert with check (true);

-- Qualquer um lê apenas testemunhos aprovados (vitrine pública);
-- o dono autenticado (owner_id) lê todas as avaliações do seu restaurante (moderação).
create policy avaliacoes_select_public on public.avaliacoes
  for select using (
    aprovado_vitrine = true
    or exists (
      select 1
      from public.restaurante r
      where r.id = avaliacoes.restaurante_id
        and r.owner_id = auth.uid()
    )
  );

-- Dono edita (ex.: aprovar/ocultar na vitrine) apenas as avaliações do seu restaurante
create policy avaliacoes_update_owner on public.avaliacoes
  for update using (
    exists (
      select 1
      from public.restaurante r
      where r.id = avaliacoes.restaurante_id
        and r.owner_id = auth.uid()
    )
  );

-- Dono exclui apenas as avaliações do seu restaurante
create policy avaliacoes_delete_owner on public.avaliacoes
  for delete using (
    exists (
      select 1
      from public.restaurante r
      where r.id = avaliacoes.restaurante_id
        and r.owner_id = auth.uid()
    )
  );

-- ============================================================================
-- Fim da migração de avaliações pós-venda
-- ============================================================================
select 'Migração de avaliações pós-venda aplicada: tabela avaliacoes (uuid) + RLS pública/dona pronta!' as status;
